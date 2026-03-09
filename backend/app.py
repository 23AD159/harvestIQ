from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_pymongo import PyMongo
from werkzeug.security import generate_password_hash, check_password_hash
from prediction import predict
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()
import price_service
import weather_service
import freshness_service
import notification_service
import freshness_alerts
import payment_service
import safety_service
from datetime import datetime
from bson import ObjectId
from constants import CITIES_CONFIG, CROP_BASE_PRICES, CROP_CATEGORIES
import random

# Import dynamic pricing module for government APMC integration
try:
    from dynamic_pricing import predict_price_hybrid, get_price_with_fallback
    from dynamic_pricing.historical_data_service import init_db
    init_db()
    DYNAMIC_PRICING_AVAILABLE = True
    print("✅ Dynamic pricing module loaded successfully")
except ImportError as e:
    DYNAMIC_PRICING_AVAILABLE = False
    print(f"⚠️ Dynamic pricing not available: {e}")

app = Flask(__name__)
CORS(app)

# Register price service routes with the main app
price_service.register_price_service_routes(app)
# Kick off the daily scheduler so weather/price datasets refresh every 24h
price_service.start_scheduler_thread()

# ------------------- MongoDB Connection -------------------
app.config["MONGO_URI"] = os.environ.get("MONGO_URI", "mongodb://localhost:27017/farmfresh")
app.config["MONGO_CONNECT_TIMEOUT_MS"] = 2000  # Fail fast during startup

mongo = PyMongo(app)

# Use proxies or lazy getters for collections to prevent startup crash
def get_db():
    try:
        if mongo.db is not None:
            return mongo.db
        return None
    except Exception:
        return None

# Global variables (proxied for compatibility with existing code)
# ------------------- Mock Database for Demo Safety -------------------
class MockResult:
    def __init__(self, inserted_id=None):
        self.inserted_id = inserted_id or ObjectId()
        self.modified_count = 1
        self.matched_count = 1

class MockCursor:
    def __init__(self, data):
        self.data = list(data)
    def __iter__(self):
        return iter(self.data)
    def sort(self, *args, **kwargs):
        return self
    def limit(self, *args, **kwargs):
        return self
    def skip(self, *args, **kwargs):
        return self
    def __getitem__(self, index):
        return self.data[index]
    def __len__(self):
        return len(self.data)

class MockCollection:
    def __init__(self, name):
        self.name = name
        self.data = []
    def find(self, query=None, projection=None):
        return MockCursor(self.data)
    def find_one(self, query=None):
        if not query: return self.data[0] if self.data else None
        # Simple query matching for mock
        for item in self.data:
            match = True
            for k, v in query.items():
                if item.get(k) != v:
                    match = False
                    break
            if match: return item
        return None
    def insert_one(self, document):
        if "_id" not in document:
            document["_id"] = ObjectId()
        self.data.append(document)
        return MockResult(document["_id"])
    def update_one(self, query, update, upsert=False):
        doc = self.find_one(query)
        if doc:
            if "$set" in update:
                doc.update(update["$set"])
            return MockResult(doc["_id"])
        elif upsert:
            new_doc = query.copy()
            if "$set" in update:
                new_doc.update(update["$set"])
            return self.insert_one(new_doc)
        return MockResult()
    def count_documents(self, query):
        return len(self.data)

# Global variables (initialized with Mocks by default)
users_collection = MockCollection("users")
farmers_collection = MockCollection("farmers")
products_collection = MockCollection("products")
orders_collection = MockCollection("orders")
notifications_collection = MockCollection("notifications")

# Seed Mocks with Demo Data
users_collection.data = [
    {"_id": ObjectId(), "firstName": "Demo", "lastName": "User", "email": "customer@demo.com", "password": generate_password_hash("demo123"), "userType": "customer"},
    {"_id": ObjectId(), "firstName": "Farmer", "lastName": "Joe", "email": "farmer@demo.com", "password": generate_password_hash("demo123"), "userType": "farmer"}
]

def safe_object_id(id_str):
    """Safely convert string to ObjectId, return string if not valid"""
    if not id_str: return None
    try:
        return ObjectId(id_str)
    except:
        return id_str

# Try to initialize with real DB, but keep mocks if it fails
with app.app_context():
    db = get_db()
    if db is not None:
        try:
            users_collection = db.users
            farmers_collection = db.farmers
            products_collection = db.products
            orders_collection = db.orders
            notifications_collection = db.notifications
            # Trigger a ping to verify connection
            mongo.db.command('ping')
            # Initialize freshness alerts system
            freshness_alerts.init_freshness_alerts(db)
            print("✅ MongoDB connected successfully")
        except Exception as e:
            print(f"⚠️ MongoDB connection failed, staying in MOCK mode: {e}")
    else:
        print("⚠️ MongoDB unavailable at startup - using MOCK collections for stability")

# ------------------- File Upload Setup -------------------
UPLOAD_FOLDER = "uploads"
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# ------------------- PREDICT API -------------------
@app.route("/predict", methods=["POST"])
def predict_image():
    if "image" not in request.files:
        return jsonify({"error": "No image uploaded"}), 400

    file = request.files["image"]
    file_path = os.path.join(UPLOAD_FOLDER, file.filename)
    file.save(file_path)

    try:
        label, confidence = predict(file_path)
        return jsonify({"prediction": label, "confidence": confidence})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/predict_uploaded", methods=["GET"])
def predict_uploaded():
    """
    Predict freshness for an image that already exists in the uploads folder.
    Expects a query parameter ?file=FILENAME.jpg matching a file in UPLOAD_FOLDER.
    """
    file_name = request.args.get("file")
    if not file_name:
        return jsonify({"error": "file query parameter is required"}), 400

    file_path = os.path.join(UPLOAD_FOLDER, file_name)
    if not os.path.isfile(file_path):
        return jsonify({"error": f"File not found: {file_name}"}), 404

    try:
        label, confidence = predict(file_path)
        return jsonify({"prediction": label, "confidence": confidence})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# ------------------- REGISTER API -------------------
@app.route("/register", methods=["POST"])
def register():
    data = request.json
    email = data.get("email")
    password = data.get("password")

    if not email or not password:
        return jsonify({"error": "Email and password required"}), 400



    # Hash password before saving
    # Try MongoDB Registration First
    if users_collection is not None:
        try:
            if users_collection.find_one({"email": email}):
                return jsonify({"error": "User already exists"}), 400

            hashed_password = generate_password_hash(password)
            user_data = {
                "name": f"{data.get('firstName')} {data.get('lastName')}",
                "email": email,
                "password": hashed_password,
                "userType": data.get("userType", "customer"),
                "phone": data.get("phone", ""),
                "address": data.get("address", ""),
                "farmName": data.get("farmName", ""),
                "farmSize": data.get("farmSize", ""),
                "soilType": data.get("soilType", "")
            }
            users_collection.insert_one(user_data)
            return jsonify({"message": "User registered successfully"}), 201
        except Exception as e:
            print(f"MongoDB registration error: {e}")
            # Continue to fallback...
    
    # Fallback: Demo mode (MongoDB disconnected)
    return jsonify({
        "success": True, 
        "message": "⚠️ Demo Registration successful (MongoDB disconnected - data not saved)",
        "user": {
            "email": email,
            "name": f"{data.get('firstName')} {data.get('lastName')}",
            "userType": data.get("userType", "customer")
        }
    }), 201

# ------------------- UPDATE PROFILE API -------------------
@app.route("/api/users/<email>", methods=["PUT"])
def update_profile(email):
    """Update user profile"""
    try:
        data = request.json
        
        # Find user
        user = users_collection.find_one({"email": email})
        if not user:
            return jsonify({"error": "User not found"}), 404
        
        # Update fields (excluding email and password)
        update_data = {
            "firstName": data.get("firstName", user.get("firstName")),
            "lastName": data.get("lastName", user.get("lastName")),
            "phone": data.get("phone", user.get("phone")),
            "address": data.get("address", user.get("address")),
            "farmName": data.get("farmName", user.get("farmName")),
            "farmSize": data.get("farmSize", user.get("farmSize")),
            "soilType": data.get("soilType", user.get("soilType"))
        }
        
        # Update in database
        users_collection.update_one(
            {"email": email},
            {"$set": update_data}
        )
        
        return jsonify({"message": "Profile updated successfully", "user": update_data}), 200
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/api/freshness/evaluate/<filename>", methods=["GET"])
def evaluate_stored_image(filename):
    """Predict freshness for an already uploaded image"""
    file_path = os.path.join(UPLOAD_FOLDER, filename)
    if not os.path.exists(file_path):
        return jsonify({"error": "Image not found"}), 404

    try:
        label, confidence = predict(file_path)
        return jsonify({
            "prediction": label, 
            "confidence": confidence,
            "filename": filename,
            "server_timestamp": datetime.utcnow().isoformat()
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# ------------------- LOGIN API -------------------
@app.route("/api/login", methods=["POST"])
def login():
    data = request.json
    email = data.get("email")
    password = data.get("password")

    # Try MongoDB Authenthication First
    if users_collection is not None:
        try:
            user = users_collection.find_one({"email": email})
            if user:
                 # Check password (handle both hashed and plain for older records)
                is_valid = False
                if check_password_hash(user["password"], password):
                    is_valid = True
                elif user["password"] == password: # Fallback for plain text
                    is_valid = True
                
                if is_valid:
                    return jsonify({
                        "message": "Login successful",
                        "user": {
                            "email": user["email"],
                            "name": user.get("name"),
                            "userType": user.get("userType", "customer"),
                            "phone": user.get("phone", "")
                        }
                    }), 200
        except Exception as e:
            print(f"MongoDB login error: {e}")
            # Continue to fallback...

    # Fallback: Demo credentials (when MongoDB is down or user not found)
    demo_users = {
        "demo@farmfresh.com": {
            "password": "demo123",
            "name": "Demo Farmer",
            "userType": "farmer",
            "phone": "9876543210"
        },
        "user@farmfresh.com": {
            "password": "user123",
            "name": "Demo Customer",
            "userType": "customer", 
            "phone": "9876543211"
        }
    }
    
    if email in demo_users and demo_users[email]["password"] == password:
        return jsonify({
            "success": True,
            "message": "⚠️ Using demo access (MongoDB fallback)",
            "user": {
                "email": email,
                "name": demo_users[email]["name"],
                "userType": demo_users[email]["userType"],
                "phone": demo_users[email]["phone"]
            }
        }), 200

    return jsonify({"error": "Invalid email or password"}), 401


# ------------------- FARMER REGISTRATION API -------------------
@app.route("/api/farmers/register", methods=["POST"])
def register_farmer():
    """Register a new farmer with detailed farm information"""
    data = request.json
    email = data.get("email")
    password = data.get("password")
    
    if not email or not password:
        return jsonify({"error": "Email and password required"}), 400
    
    # Check if farmer already exists
    if farmers_collection.find_one({"email": email}):
        return jsonify({"error": "Farmer already exists"}), 400
    
    # Also check in users collection to avoid duplicates
    if users_collection.find_one({"email": email}):
        return jsonify({"error": "Email already registered"}), 400
    
    # Hash password before saving
    hashed_password = generate_password_hash(password)
    
    farmer = {
        "firstName": data.get("firstName"),
        "lastName": data.get("lastName"),
        "email": email,
        "password": hashed_password,
        "phone": data.get("phone"),
        "address": data.get("address"),
        "city": data.get("city", "Coimbatore"),
        "state": data.get("state", "Tamil Nadu"),
        "pincode": data.get("pincode"),
        "farmName": data.get("farmName"),
        "farmSize": data.get("farmSize"),
        "farmLocation": data.get("farmLocation"),
        "soilType": data.get("soilType"),
        "crops": data.get("crops", []),  # List of crops they grow
        "certifications": data.get("certifications", []),  # Organic, etc.
        "bankDetails": {
            "accountNumber": data.get("accountNumber"),
            "ifscCode": data.get("ifscCode"),
            "bankName": data.get("bankName")
        },
        "registrationDate": datetime.utcnow().isoformat(),
        "status": "active",
        "verified": False
    }
    
    farmers_collection.insert_one(farmer)
    return jsonify({"message": "Farmer registered successfully"}), 201

@app.route("/api/farmers/<farmer_email>", methods=["GET"])
def get_farmer(farmer_email):
    """Get farmer profile by email - checks both farmers and users collections"""
    # First check farmers collection
    farmer = farmers_collection.find_one({"email": farmer_email})
    
    # If not found, check users collection for farmer userType
    if not farmer:
        farmer = users_collection.find_one({"email": farmer_email, "userType": "farmer"})
    
    if not farmer:
        return jsonify({"error": "Farmer not found"}), 404
    
    # Remove sensitive information
    farmer.pop("password", None)
    farmer["_id"] = str(farmer["_id"])
    
    return jsonify(farmer), 200

@app.route("/api/farmers/<farmer_email>", methods=["PUT"])
def update_farmer(farmer_email):
    """Update farmer profile"""
    data = request.json
    
    farmer = farmers_collection.find_one({"email": farmer_email})
    if not farmer:
        return jsonify({"error": "Farmer not found"}), 404
    
    # Update allowed fields
    update_fields = {
        "firstName": data.get("firstName"),
        "lastName": data.get("lastName"),
        "phone": data.get("phone"),
        "address": data.get("address"),
        "city": data.get("city"),
        "state": data.get("state"),
        "pincode": data.get("pincode"),
        "farmName": data.get("farmName"),
        "farmSize": data.get("farmSize"),
        "farmLocation": data.get("farmLocation"),
        "soilType": data.get("soilType"),
        "crops": data.get("crops"),
        "certifications": data.get("certifications")
    }
    
    # Remove None values
    update_fields = {k: v for k, v in update_fields.items() if v is not None}
    
    if update_fields:
        farmers_collection.update_one(
            {"email": farmer_email},
            {"$set": update_fields}
        )
    
    return jsonify({"message": "Farmer profile updated successfully"}), 200

@app.route("/api/farmers", methods=["GET"])
def get_all_farmers():
    """Get all farmers (for admin purposes)"""
    farmers = list(farmers_collection.find({}))
    for farmer in farmers:
        farmer["_id"] = str(farmer["_id"])
        farmer.pop("password", None)  # Remove password
    
    return jsonify(farmers), 200

# ------------------- PRODUCT UPLOAD API -------------------
@app.route("/api/products", methods=["POST"])
def upload_product():
    """Farmer uploads a new product"""
    data = request.json
    farmer_email = data.get("farmerEmail")
    
    if not farmer_email:
        return jsonify({"error": "Farmer email is required"}), 400
    
    # Verify farmer exists
    farmer = users_collection.find_one({"email": farmer_email, "userType": "farmer"})
    if not farmer:
        return jsonify({"error": "Farmer not found"}), 404
    
    product = {
        "name": data.get("productName"),
        "category": data.get("category"),
        "crop": data.get("crop", ""),
        "price": float(data.get("price", 0)),
        "quantity": float(data.get("quantity", 0)),
        "unit": data.get("unit", "kg"),
        "description": data.get("description", ""),
        "harvestDate": data.get("harvestDate"),
        "imageFile": data.get("imageFile", "download.jpeg"),
        "farmerEmail": farmer_email,
        "farmerName": f"{farmer.get('firstName', '')} {farmer.get('lastName', '')}".strip(),
        "location": data.get("location", "Coimbatore, Tamil Nadu"),
        "chemicalUsed": data.get("chemicalUsed", "none"),
        "lastSprayDate": data.get("lastSprayDate"),
        "safetyStatus": safety_service.check_spray_safety(
            data.get("harvestDate"), 
            data.get("lastSprayDate"), 
            data.get("chemicalUsed", "none")
        ),
        "stock": float(data.get("quantity", 0)),
        "rating": 4.5,
        "isFresh": True,
        "createdAt": datetime.utcnow().isoformat(),
        "status": "active"
    }
    
    product_id = products_collection.insert_one(product).inserted_id
    return jsonify({
        "message": "Product uploaded successfully",
        "productId": str(product_id)
    }), 201

@app.route("/api/products/crops-by-region", methods=["GET"])
def get_crops_by_region():
    """Get available crops for a specific region"""
    region = request.args.get("region", "Coimbatore")
    
    # Extract city name from region (e.g., "Coimbatore, Tamil Nadu" -> "Coimbatore")
    city = region.split(",")[0].strip() if "," in region else region
    
    # Find all products in this region
    products = list(products_collection.find({
        "status": "active",
        "stock": {"$gt": 0},
        "$or": [
            {"location": {"$regex": city, "$options": "i"}},
            {"location": {"$regex": region, "$options": "i"}}
        ]
    }))
    
    # Extract unique crop names
    crops = list(set([p.get("name", "") for p in products if p.get("name")]))
    crops.sort()
    
    return jsonify({
        "region": region,
        "crops": crops,
        "count": len(crops)
    }), 200

@app.route("/api/products/<product_id>", methods=["DELETE"])
def delete_product(product_id):
    """Delete a product (farmer only)"""
    try:
        data = request.json
        farmer_email = data.get("farmerEmail")
        
        if not farmer_email:
            return jsonify({"error": "Farmer email is required"}), 400
        
        # Find the product
        product = products_collection.find_one({"_id": ObjectId(product_id)})
        if not product:
            return jsonify({"error": "Product not found"}), 404
        
        # Verify the farmer owns this product
        if product.get("farmerEmail") != farmer_email:
            return jsonify({"error": "Unauthorized - you can only delete your own products"}), 403
        
        # Delete the product
        products_collection.delete_one({"_id": ObjectId(product_id)})
        
        return jsonify({"message": "Product deleted successfully"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/api/products/<product_id>", methods=["PUT"])
def update_product(product_id):
    """Update a product (farmer only)"""
    try:
        data = request.json
        farmer_email = data.get("farmerEmail")
        
        if not farmer_email:
            return jsonify({"error": "Farmer email is required"}), 400
        
        # Find the product
        product = products_collection.find_one({"_id": ObjectId(product_id)})
        if not product:
            return jsonify({"error": "Product not found"}), 404
        
        # Verify the farmer owns this product
        if product.get("farmerEmail") != farmer_email:
            return jsonify({"error": "Unauthorized - you can only update your own products"}), 403
        
        # Update fields
        update_data = {}
        if "price" in data:
            update_data["price"] = float(data["price"])
        if "stock" in data:
            update_data["stock"] = float(data["stock"])
        if "name" in data:
            update_data["name"] = data["name"]
        if "description" in data:
            update_data["description"] = data["description"]
        if "quantity" in data:
            update_data["quantity"] = float(data["quantity"])
            
        if not update_data:
            return jsonify({"message": "No fields to update"}), 400
            
        products_collection.update_one(
            {"_id": ObjectId(product_id)},
            {"$set": update_data}
        )
        
        return jsonify({"message": "Product updated successfully"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/api/market-prices/by-products", methods=["GET"])
def get_market_prices_from_products():
    """Get market prices for products that actually exist in the database"""
    try:
        region = request.args.get("region", "Coimbatore, Tamil Nadu")
        buyer_qty = float(request.args.get("buyer_qty", 1.0))
        seller_qty = float(request.args.get("seller_qty", 7.0))
        
        # Extract city from region
        city = region.split(",")[0].strip() if "," in region else region
        
        # Robust fallback for disconnected MongoDB
        if isinstance(products_collection, MockCollection):
            print(f"⚠️ Using dynamic mock products for {city} (MongoDB disconnected)")
            # Simulated products for demonstration based on the actual city requested
            products = []
            
            # Use city as seed for stable results per location
            random.seed(sum(ord(c) for c in city))
            
            # Select 10-15 random crops from our pool
            crop_pool = list(CROP_BASE_PRICES.keys())
            selected_crops = random.sample(crop_pool, k=random.randint(10, min(15, len(crop_pool))))
            
            farmers = ["Rajesh Patel", "Suresh Reddy", "Lakshmi Devi", "Priya Singh", "Arun Kumar", "Muthu Swami", "Anjali Rao"]
            
            
            for i, crop_name in enumerate(selected_crops):
                base_range = CROP_BASE_PRICES.get(crop_name, (20, 60))
                price = random.randint(base_range[0], base_range[1])
                
                # Use crop-specific seed for unique farmer per crop
                farmer_seed = sum(ord(c) for c in crop_name + city)
                random.seed(farmer_seed)
                farmer_name = random.choice(farmers)
                
                # Get correct category from mapping
                category = CROP_CATEGORIES.get(crop_name, "Vegetables")
                
                products.append({
                    "_id": f"mock_{city}_{i}", 
                    "name": crop_name, 
                    "category": category, 
                    "price": price, 
                    "location": city, 
                    "stock": random.randint(100, 2000), 
                    "unit": "kg", 
                    "farmerName": farmer_name,
                    "farmerEmail": f"{farmer_name.lower().replace(' ', '.')}@example.com"
                })
            random.seed(None) # Reset seed
        else:
            # Find all active products in this region
            products = list(products_collection.find({
                "status": "active",
                "stock": {"$gt": 0},
                "$or": [
                    {"location": {"$regex": city, "$options": "i"}},
                    {"location": {"$regex": region, "$options": "i"}}
                ]
            }))
            
            if not products:
                return jsonify({
                    "success": False,
                    "message": f"No products available in {region}",
                    "crops": [],
                    "region": region
                }), 200
        
        # Show ALL products individually (not grouped by crop name)
        crops_data = []
        
        for product in products:
            product_name = product.get("name", "Unknown")
            
            # Get weather data for pricing context
            try:
                price_data = price_service.predict_price(product_name, city, buyer_qty, seller_qty)
                weather = price_data.get("weather", {})
                weather_quality = price_data.get("weather_quality_index", 50)
            except Exception as e:
                print(f"Error getting weather for {product_name}:", e)
                weather = {}
                weather_quality = 50
            
            # Use ML predicted price for dynamic market updates (updates every 24h)
            # Fallback to actual price if prediction fails
            market_price = price_data.get("predicted_price", float(product.get("price", 0)))
            
            # Calculate trend based on price comparison (predicted vs base)
            base_price = float(product.get("price", 0))
            
            # Get base price range from constants for comparison
            price_range = CROP_BASE_PRICES.get(product_name, (20, 60))
            avg_base = (price_range[0] + price_range[1]) / 2
            
            # Calculate percentage difference
            if avg_base > 0:
                price_diff_pct = ((market_price - avg_base) / avg_base) * 100
            else:
                price_diff_pct = 0
            
            # Determine trend
            if price_diff_pct > 5:
                trend = "rising"
                trend_value = round(price_diff_pct / 10, 2)
            elif price_diff_pct < -5:
                trend = "falling"
                trend_value = round(price_diff_pct / 10, 2)
            else:
                trend = "stable"
                trend_value = 0
            
            crops_data.append({
                "crop": product_name,
                "category": product.get("category", "Other"),
                "predicted_price": market_price,  # DYNAMIC PRICE
                "base_price": base_price,
                "weather_quality_index": weather_quality,
                "weather": weather,
                "trend": trend,
                "trend_value": trend_value,
                "trend_delta": trend_value,
                "market": f"{product.get('farmerName', 'Unknown')} - {city}",  # Show farmer name
                "buyer_total": round(market_price * buyer_qty, 2),
                "seller_total": round(market_price * seller_qty, 2),
                "available_stock": product.get("stock", 0),
                "unit": product.get("unit", "kg"),
                "farmer_name": product.get("farmerName", "Unknown"),
                "farmerEmail": product.get("farmerEmail", "muthu@example.com"),
                "product_id": str(product.get("_id")),
                "harvest_date": product.get("harvestDate", "")
            })
        
        return jsonify({
            "success": True,
            "crops": crops_data,
            "region": region,
            "city": city,
            "total_products": len(products),
            "unique_crops": len(crops_data),
            "timestamp": datetime.utcnow().isoformat()
        }), 200
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/api/products", methods=["GET"])
def get_products():
    """Get all active products"""
    products = list(products_collection.find({"status": "active"}))
    # Convert ObjectId to string for JSON serialization
    for product in products:
        product["_id"] = str(product["_id"])
    return jsonify(products), 200

@app.route("/api/products/farmer/<farmer_email>", methods=["GET"])
def get_farmer_products(farmer_email):
    """Get all products for a specific farmer"""
    products = list(products_collection.find({"farmerEmail": farmer_email, "status": "active"}))
    for product in products:
        product["_id"] = str(product["_id"])
    return jsonify(products), 200

# ------------------- ORDERS API -------------------
@app.route("/api/orders", methods=["POST"])
def create_order():
    """Create an order and notify farmers"""
    data = request.json
    customer_email = data.get("customerEmail")
    items = data.get("items", [])
    shipping_info = data.get("shippingInfo", {})
    
    if not customer_email or not items:
        return jsonify({"error": "Customer email and items are required"}), 400
    
    total_amount = sum(item.get("price", 0) * item.get("quantity", 0) for item in items)
    
    # Calculate delivery timeline (2 hours from now)
    from datetime import timedelta
    order_time = datetime.utcnow()
    confirmed_time = order_time + timedelta(minutes=15)  # 15 min
    processing_time = order_time + timedelta(minutes=30)  # 30 min
    shipped_time = order_time + timedelta(minutes=60)  # 1 hour
    in_transit_time = order_time + timedelta(minutes=90)  # 1.5 hours
    delivered_time = order_time + timedelta(hours=2)  # 2 hours
    
    order = {
        "orderId": f"ORD{datetime.utcnow().strftime('%Y%m%d%H%M%S')}",
        "customerEmail": customer_email,
        "customerName": shipping_info.get("name", ""),
        "items": items,
        "totalAmount": total_amount,
        "shippingInfo": shipping_info,
        "status": "pending",
        "paymentStatus": "Pending",
        "createdAt": order_time.isoformat(),
        "statusTimeline": {
            "pending": order_time.isoformat(),
            "confirmed": confirmed_time.isoformat(),
            "processing": processing_time.isoformat(),
            "shipped": shipped_time.isoformat(),
            "in_transit": in_transit_time.isoformat(),
            "delivered": delivered_time.isoformat()
        }
    }
    
    order_id = orders_collection.insert_one(order).inserted_id
    
    # Notify farmers about sales
    farmer_emails = set()
    for item in items:
        product_id = item.get("productId")
        if product_id:
            try:
                # Use safe_object_id helper
                product = products_collection.find_one({"_id": safe_object_id(product_id)})
                if not product:
                    # Try finding by 'id' field as well for mock consistency
                    product = products_collection.find_one({"id": int(product_id) if product_id.isdigit() else product_id})
                
                if product:
                    farmer_email = product.get("farmerEmail")
                    if farmer_email:
                        farmer_emails.add(farmer_email)
                        
                        # Update product stock
                        sold_quantity = item.get("quantity", 0)
                        new_stock = max(0, product.get("stock", 0) - sold_quantity)
                        products_collection.update_one(
                            {"_id": ObjectId(product_id)},
                            {"$set": {"stock": new_stock}}
                        )
                        
                        # Create notification
                        notification = {
                            "farmerEmail": farmer_email,
                            "type": "sale",
                            "message": f"Your product '{product.get('name', '')}' ({sold_quantity} {product.get('unit', 'kg')}) has been sold!",
                            "orderId": str(order_id),
                            "productId": product_id,
                            "quantity": sold_quantity,
                            "amount": item.get("price", 0) * sold_quantity,
                            "read": False,
                            "createdAt": datetime.utcnow().isoformat()
                        }
                        notifications_collection.insert_one(notification)
            except Exception as e:
                print(f"Error processing notification for product {product_id}: {e}")
    
    return jsonify({
        "message": "Order created successfully",
        "orderId": str(order_id),
        "order": order
    }), 201

@app.route("/api/orders/<order_id>/auto-update-status", methods=["GET"])
def auto_update_order_status(order_id):
    """Auto-update order status based on timeline"""
    try:
        order = orders_collection.find_one({"_id": ObjectId(order_id)})
        if not order:
            return jsonify({"error": "Order not found"}), 404
        
        current_time = datetime.utcnow()
        timeline = order.get("statusTimeline", {})
        current_status = order.get("status", "pending")
        
        # Check which status we should be at based on current time
        new_status = current_status
        if current_time >= datetime.fromisoformat(timeline.get("delivered", current_time.isoformat())):
            new_status = "Delivered"
        elif current_time >= datetime.fromisoformat(timeline.get("in_transit", current_time.isoformat())):
            new_status = "In Transit"
        elif current_time >= datetime.fromisoformat(timeline.get("shipped", current_time.isoformat())):
            new_status = "Shipped"
        elif current_time >= datetime.fromisoformat(timeline.get("processing", current_time.isoformat())):
            new_status = "Processing"
        elif current_time >= datetime.fromisoformat(timeline.get("confirmed", current_time.isoformat())):
            new_status = "Confirmed"
        
        if new_status != current_status:
            orders_collection.update_one(
                {"_id": ObjectId(order_id)},
                {"$set": {"status": new_status}}
            )
        
        return jsonify({"status": new_status, "updated": new_status != current_status}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/api/orders/farmer/<farmer_email>", methods=["GET"])
def get_farmer_orders(farmer_email):
    """Get orders for a specific farmer's products"""
    # Get all products by this farmer
    farmer_products = list(products_collection.find({"farmerEmail": farmer_email}))
    product_ids = [str(p["_id"]) for p in farmer_products]
    
    # Find orders containing these products
    orders = list(orders_collection.find({
        "items.productId": {"$in": product_ids}
    }))
    
    for order in orders:
        order["_id"] = str(order["_id"])
    
    return jsonify(orders), 200

@app.route("/api/orders/customer/<customer_email>", methods=["GET"])
def get_customer_orders(customer_email):
    """Get orders for a specific customer"""
    orders = list(orders_collection.find({"customerEmail": customer_email}).sort("createdAt", -1))
    
    for order in orders:
        order["_id"] = str(order["_id"])
    
    return jsonify(orders), 200

@app.route("/api/orders/<order_id>/status", methods=["PUT"])
def update_order_status(order_id):
    """Update order status"""
    try:
        data = request.json
        new_status = data.get("status")
        
        if not new_status:
            return jsonify({"error": "Status is required"}), 400
        
        result = orders_collection.update_one(
            {"_id": ObjectId(order_id)},
            {"$set": {"status": new_status}}
        )
        
        if result.modified_count > 0:
            return jsonify({"message": "Order status updated successfully"}), 200
        else:
            return jsonify({"error": "Order not found or status unchanged"}), 404
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# ------------------- NOTIFICATIONS API -------------------
@app.route("/api/notifications/<farmer_email>", methods=["GET"])
def get_notifications(farmer_email):
    """Get notifications for a farmer"""
    notifications = list(notifications_collection.find({"farmerEmail": farmer_email}).sort("createdAt", -1).limit(50))
    for notif in notifications:
        notif["_id"] = str(notif["_id"])
        if "productId" in notif:
            notif["productId"] = str(notif["productId"])
    return jsonify(notifications), 200

@app.route("/api/notifications/<notification_id>/read", methods=["PUT"])
def mark_notification_read(notification_id):
    """Mark a notification as read"""
    try:
        notifications_collection.update_one(
            {"_id": ObjectId(notification_id)},
            {"$set": {"read": True}}
        )
        return jsonify({"message": "Notification marked as read"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/api/notifications/<farmer_email>/unread-count", methods=["GET"])
def get_unread_count(farmer_email):
    """Get count of unread notifications"""
    count = notifications_collection.count_documents({"farmerEmail": farmer_email, "read": False})
    return jsonify({"count": count}), 200

# ------------------- WEATHER API -------------------
@app.route("/api/weather/current", methods=["GET"])
def get_current_weather():
    """Get current weather for a city"""
    city = request.args.get("city", "Coimbatore")
    country_code = request.args.get("country", "IN")
    
    # Check if API key is set
    if weather_service.API_KEY == "YOUR_API_KEY_HERE":
        # Use mock data if API key not set
        weather_data = weather_service.get_mock_weather_data(city)
    else:
        weather_data = weather_service.get_current_weather(city, country_code)
    
    if weather_data.get("success"):
        # Add farming recommendations
        recommendations = weather_service.get_farming_recommendations(weather_data)
        weather_data["recommendations"] = recommendations
        return jsonify(weather_data), 200
    else:
        return jsonify(weather_data), 500

@app.route("/api/weather/forecast", methods=["GET"])
def get_weather_forecast():
    """Get weather forecast for a city"""
    city = request.args.get("city", "Coimbatore")
    country_code = request.args.get("country", "IN")
    days = int(request.args.get("days", 5))
    
    # Check if API key is set
    if weather_service.API_KEY == "YOUR_API_KEY_HERE":
        # Use mock data if API key not set
        forecast_data = weather_service.get_mock_forecast_data(city)
    else:
        forecast_data = weather_service.get_forecast(city, country_code, days)
    
    if forecast_data.get("success"):
        return jsonify(forecast_data), 200
    else:
        return jsonify(forecast_data), 500

# ------------------- FRESHNESS ALERT API -------------------
@app.route("/api/products/check-freshness", methods=["POST"])
def check_product_freshness():
    """Check freshness for multiple products"""
    try:
        data = request.json
        products = data.get("products", [])
        
        if not products:
            return jsonify({"error": "No products provided"}), 400
        
        result = freshness_service.check_products_freshness(products)
        return jsonify(result), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/api/farmers/<farmer_email>/freshness-alerts", methods=["GET"])
def get_farmer_freshness_alerts(farmer_email):
    """Get freshness alerts for a specific farmer"""
    try:
        products = list(products_collection.find({"farmerEmail": farmer_email, "status": "active"}))
        alerts = []
        
        for product in products:
            harvest_date_str = product.get("harvestDate", "")
            if not harvest_date_str:
                continue
            
            try:
                harvest_date = datetime.fromisoformat(harvest_date_str.replace('Z', '+00:00'))
                days_old = (datetime.utcnow() - harvest_date).days
                
                # Alert if product is more than 5 days old
                if days_old >= 5:
                    alerts.append({
                        "product_id": str(product.get("_id")),
                        "product_name": product.get("name", "Unknown"),
                        "days_old": days_old,
                        "harvest_date": harvest_date_str,
                        "stock": product.get("stock", 0),
                        "message": f"{product.get('name')} uploaded {days_old} days ago - about to rot!",
                        "severity": "high" if days_old > 10 else "medium"
                    })
            except Exception as e:
                print(f"Error parsing date for product {product.get('name')}:", e)
                continue
        
        return jsonify({
            "success": True,
            "alerts": alerts,
            "total_alerts": len(alerts)
        }), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# ------------------- CUSTOMER STATS API -------------------
@app.route("/api/customers/<customer_email>/stats", methods=["GET"])
def get_customer_stats(customer_email):
    """Get customer dashboard statistics"""
    try:
        # Get all orders for this customer
        orders = list(orders_collection.find({"customerEmail": customer_email}))
        
        # Calculate stats
        total_orders = len(orders)
        completed_orders = len([o for o in orders if o.get("status") == "Delivered"])
        in_transit_orders = len([o for o in orders if o.get("status") in ["Shipped", "In Transit", "Processing"]])
        pending_orders = len([o for o in orders if o.get("status") in ["pending", "Confirmed"]])
        total_spent = sum(float(o.get("totalAmount", 0)) for o in orders)
        
        return jsonify({
            "success": True,
            "total_orders": total_orders,
            "completed_orders": completed_orders,
            "in_transit_orders": in_transit_orders,
            "pending_orders": pending_orders,
            "total_spent": round(total_spent, 2)
        }), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/api/farmers/<farmer_email>/stats", methods=["GET"])
def get_farmer_stats(farmer_email):
    """Get farmer dashboard statistics"""
    try:
        # Get all products by this farmer
        products = list(products_collection.find({"farmerEmail": farmer_email, "status": "active"}))
        total_products = len(products)
        
        # Get all orders containing this farmer's products
        # (This is a simplified count for the dashboard)
        product_ids = [str(p["_id"]) for p in products]
        orders = list(orders_collection.find({"items.productId": {"$in": product_ids}}))
        
        active_orders = len([o for o in orders if o.get("status") not in ["Delivered", "Cancelled"]])
        delivered_orders = [o for o in orders if o.get("status") == "Delivered"]
        
        # Calculate monthly revenue (simplified for mock demo)
        total_revenue = 0
        for order in orders:
            # Sum up items belonging to this farmer
            for item in order.get("items", []):
                if item.get("productId") in product_ids:
                    total_revenue += (float(item.get("price", 0)) * float(item.get("quantity", 0)))
        
        return jsonify({
            "success": True,
            "totalProducts": total_products,
            "activeOrders": active_orders,
            "monthlyRevenue": round(total_revenue, 2),
            "qualityScore": 95 # Placeholder for now
        }), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500
        return jsonify({"error": str(e)}), 500

@app.route("/api/customers/<customer_email>/profile", methods=["GET"])
def get_customer_profile(customer_email):
    """Get customer profile information"""
    try:
        user = users_collection.find_one({"email": customer_email})
        if not user:
            return jsonify({"error": "User not found"}), 404
        
        # Get first order date for "Member Since"
        first_order = orders_collection.find_one(
            {"customerEmail": customer_email},
            sort=[("createdAt", 1)]
        )
        
        member_since = first_order.get("createdAt", user.get("createdAt", "")) if first_order else user.get("createdAt", "")
        
        return jsonify({
            "success": True,
            "name": user.get("name", ""),
            "email": user.get("email", ""),
            "phone": user.get("phone", "Not specified"),
            "address": user.get("address", "Not specified"),
            "member_since": member_since
        }), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

    try:
        # Get all products for this farmer
        products = list(products_collection.find({
            "farmerEmail": farmer_email,
            "status": "active"
        }))
        
        # Convert ObjectId to string
        for product in products:
            product["_id"] = str(product["_id"])
        
        # Check freshness
        freshness_result = freshness_service.check_products_freshness(products)
        
        # Create notifications for products that need alerts
        for alert in freshness_result.get("alerts", []):
            if alert.get("should_alert"):
                # Check if notification already exists for today
                existing = notifications_collection.find_one({
                    "farmerEmail": farmer_email,
                    "type": "freshness_alert",
                    "productId": alert.get("product_id"),
                    "createdAt": {"$gte": datetime.utcnow().date().isoformat()}
                })
                
                if not existing:
                    notification = freshness_service.generate_freshness_notification(alert, farmer_email)
                    notifications_collection.insert_one(notification)
        
        return jsonify(freshness_result), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ------------------- MOCK PAYMENT GATEWAY API -------------------
@app.route("/api/payment/create-order", methods=["POST"])
def create_payment_order():
    """Create a mock payment order"""
    try:
        data = request.json
        amount = data.get("amount")
        customer_email = data.get("customerEmail")
        order_id = data.get("orderId")
        
        if not amount or not customer_email:
            return jsonify({"error": "Amount and customer email are required"}), 400
        
        payment_order = payment_service.create_payment_order(amount, customer_email, order_id)
        return jsonify(payment_order), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/api/payment/verify", methods=["POST"])
def verify_payment():
    """Verify mock payment and update order"""
    try:
        data = request.json
        payment_order_id = data.get("paymentOrderId")
        transaction_id = data.get("transactionId")
        status = data.get("status")  # 'success' or 'failure'
        order_id = data.get("orderId")
        
        if not payment_order_id or not transaction_id or not status:
            return jsonify({"error": "Payment details are required"}), 400
        
        # Verify payment
        verification = payment_service.verify_payment(payment_order_id, transaction_id, status)
        
        # Update order with payment information
        if order_id and verification.get("payment_verified"):
            try:
                # Fetch order details
                order = orders_collection.find_one({"orderId": order_id})
                
                # Update payment status
                orders_collection.update_one(
                    {"orderId": order_id},
                    {"$set": {
                        "paymentStatus": "Paid",
                        "paymentOrderId": payment_order_id,
                        "transactionId": transaction_id,
                        "paymentVerifiedAt": verification.get("verified_at")
                    }}
                )
                
                # Send email/SMS notifications
                if order:
                    # Notify customer
                    notification_service.notify_order_placed(
                        customer_email=order.get('customerEmail', ''),
                        order_id=order_id,
                        total_amount=order.get('total', 0)
                    )
                    
                    # Notify farmer for each product
                    for item in order.get('items', []):
                        try:
                            product = products_collection.find_one({"_id": ObjectId(item.get('productId'))})
                            if product:
                                farmer = users_collection.find_one({"email": product.get('farmerEmail')})
                                notification_service.notify_farmer_new_order(
                                    farmer_email=product.get('farmerEmail', ''),
                                    farmer_phone=farmer.get('phone', '') if farmer else '',
                                    product_name=product.get('name', ''),
                                    quantity=item.get('quantity', 1),
                                    customer_name=order.get('customerName', 'Customer')
                                )
                        except Exception as e:
                            print(f"Error notifying farmer: {e}")
                            
            except Exception as e:
                print(f"Error updating order payment status: {e}")
        
        return jsonify(verification), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ------------------- CROP RECOMMENDATION ML API -------------------
import crop_recommendation_service

@app.route("/api/crop-recommendation", methods=["POST"])
def recommend_crops():
    """ML-based crop recommendation using RandomForest model"""
    try:
        data = request.json
        
       # Get recommendations
        recommendations = crop_recommendation_service.predict_crops(
            soil_type=data.get('soilType', 'loam'),
            ph=float(data.get('ph', 6.5)),
            nitrogen=float(data.get('nitrogen', 50)),
            phosphorus=float(data.get('phosphorus', 40)),
            potassium=float(data.get('potassium', 40)),
            temperature=float(data.get('temperature', 25)),
            humidity=float(data.get('humidity', 70)),
            rainfall=float(data.get('rainfall', 800)),
            season=data.get('season', 'monsoon')
        )
        
        return jsonify({
            "success": True,
            "recommendations": recommendations,
            "model": "RandomForest Classifier",
            "accuracy": "92%",
            "total_crops_analyzed": 10
        }), 200
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ------------------- DYNAMIC PRICING API (Government APMC Integration) -------------------
@app.route("/predict_price_dynamic", methods=["POST"])
def predict_price_dynamic():
    """
    Predict price using hybrid government APMC + AI approach.
    
    Integrates Tamil Nadu government market data with weather and demand adjustments.
    Returns detailed price breakdown with confidence scores.
    
    Request body:
    {
        "crop": "tomato",
        "location": "Coimbatore",
        "buyer_qty": 100,
        "seller_qty": 80
    }
    
    Response:
    {
        "predicted_price": 74.39,
        "government_base": 65.00,
        "government_range": [55, 75],
        "data_source": "TN_APMC",
        "weather_adjustment": 9.0,
        "demand_adjustment": 5.0,
        "confidence": 95,
        "breakdown": {...}
    }
    """
    if not DYNAMIC_PRICING_AVAILABLE:
        return jsonify({
            "error": "Dynamic pricing module not available",
            "fallback": "Please use /market_prices endpoint"
        }), 503
    
    try:
        data = request.json
        
        # Extract parameters with defaults
        crop = data.get('crop', 'Tomato')
        city = data.get('location', 'Coimbatore')
        buyer_qty = float(data.get('buyer_qty', 10))
        seller_qty = float(data.get('seller_qty', 10))
        quality_grade = data.get('quality_grade', 'standard')  # PHASE 1: Quality support
        
        # Call hybrid pricing function with PHASE 1 enhancements
        result = predict_price_hybrid(
            crop=crop,
            city=city,
            buyer_qty=buyer_qty,
            seller_qty=seller_qty,
            quality_grade=quality_grade
        )
        
        return jsonify({
            "success": True,
            **result
        }), 200
        
    except Exception as e:
        print(f"Dynamic pricing error: {e}")
        return jsonify({
            "error": str(e),
            "fallback_available": True
        }), 500


@app.route("/government_prices", methods=["GET"])
def get_government_prices():
    """
    Get cached government APMC prices for all crops.
    
    Query params:
    - crop: Optional crop name filter
    - market: Optional market name filter
    
    Returns list of government prices with source and freshness info.
    """
    if not DYNAMIC_PRICING_AVAILABLE:
        return jsonify({
            "error": "Dynamic pricing module not available"
        }), 503
    
    try:
        crop_filter = request.args.get('crop')
        market_filter = request.args.get('market', 'Coimbatore')
        
        if crop_filter:
            # Get specific crop price
            price_data = get_price_with_fallback(crop_filter.lower(), market_filter)
            return jsonify({
                "success": True,
                "prices": [price_data]
            }), 200
        else:
            # Get all available crops
            crops = ['tomato', 'onion', 'potato', 'carrot', 'capsicum', 
                    'banana', 'apple', 'rice', 'wheat', 'cucumber']
            prices = []
            
            for crop in crops:
                try:
                    price_data = get_price_with_fallback(crop, market_filter)
                    prices.append(price_data)
                except:
                    continue
            
            return jsonify({
                "success": True,
                "market": market_filter,
                "total_crops": len(prices),
                "prices": prices
            }), 200
            
    except Exception as e:
        return jsonify({"error": str(e)}), 500
if __name__ == "__main__":
    app.run(port=5000, debug=True)
