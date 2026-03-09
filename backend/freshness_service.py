"""
Freshness Alert Service
Tracks product shelf life and generates alerts for farmers
"""
from datetime import datetime, timedelta

# Product shelf life in days
PRODUCT_SHELF_LIFE = {
    # Vegetables
    "tomato": 5,
    "onion": 7,
    "potato": 14,
    "carrot": 10,
    "cucumber": 5,
    "capsicum": 7,
    "cabbage": 7,
    "cauliflower": 5,
    "brinjal": 5,
    "beans": 3,
    "peas": 3,
    "spinach": 2,
    "lettuce": 3,
    "beetroot": 10,
    "radish": 7,
    
    # Fruits
    "banana": 3,
    "apple": 14,
    "orange": 10,
    "mango": 5,
    "grapes": 7,
    "watermelon": 7,
    "papaya": 5,
    "guava": 5,
    "pomegranate": 14,
    
    # Grains (longer shelf life)
    "rice": 180,
    "wheat": 180,
    "corn": 90,
    
    # Default for unknown products
    "default": 7
}

def get_shelf_life(product_name):
    """
    Get shelf life for a product in days
    
    Args:
        product_name (str): Name of the product
    
    Returns:
        int: Shelf life in days
    """
    # Normalize product name to lowercase and get first word
    normalized = product_name.lower().strip().split()[0] if product_name else ""
    
    # Check if product exists in database
    return PRODUCT_SHELF_LIFE.get(normalized, PRODUCT_SHELF_LIFE["default"])

def calculate_freshness_status(harvest_date_str, product_name):
    """
    Calculate freshness status of a product
    
    Args:
        harvest_date_str (str): Harvest date in ISO format (YYYY-MM-DD)
        product_name (str): Name of the product
    
    Returns:
        dict: Freshness information including days remaining, status, alert level
    """
    try:
        harvest_date = datetime.fromisoformat(harvest_date_str.split('T')[0])
        current_date = datetime.now()
        
        days_since_harvest = (current_date - harvest_date).days
        shelf_life = get_shelf_life(product_name)
        days_remaining = shelf_life - days_since_harvest
        
        # Determine status and alert level
        if days_remaining > 3:
            status = "fresh"
            alert_level = "green"
            message = f"Product is fresh ({days_remaining} days remaining)"
        elif days_remaining > 1:
            status = "warning"
            alert_level = "yellow"
            message = f"Product will expire soon ({days_remaining} days remaining)"
        elif days_remaining >= 0:
            status = "urgent"
            alert_level = "red"
            message = f"Product expires today or tomorrow ({days_remaining} days remaining)"
        else:
            status = "expired"
            alert_level = "red"
            message = f"Product has expired ({abs(days_remaining)} days ago)"
        
        return {
            "product_name": product_name,
            "harvest_date": harvest_date_str,
            "shelf_life_days": shelf_life,
            "days_since_harvest": days_since_harvest,
            "days_remaining": days_remaining,
            "status": status,
            "alert_level": alert_level,
            "message": message,
            "should_alert": status in ["warning", "urgent", "expired"]
        }
    except Exception as e:
        return {
            "product_name": product_name,
            "error": str(e),
            "status": "unknown",
            "alert_level": "gray",
            "message": "Unable to calculate freshness",
            "should_alert": False
        }

def check_products_freshness(products):
    """
    Check freshness for multiple products
    
    Args:
        products (list): List of product dictionaries with 'name' and 'harvestDate'
    
    Returns:
        dict: Summary of freshness checks with alerts
    """
    results = []
    alerts = []
    
    for product in products:
        product_name = product.get("name", "")
        harvest_date = product.get("harvestDate", "")
        product_id = product.get("_id", "")
        
        if not harvest_date:
            continue
        
        freshness = calculate_freshness_status(harvest_date, product_name)
        freshness["product_id"] = str(product_id)
        freshness["price"] = product.get("price", 0)
        freshness["quantity"] = product.get("quantity", 0)
        freshness["unit"] = product.get("unit", "kg")
        
        results.append(freshness)
        
        if freshness.get("should_alert"):
            alerts.append(freshness)
    
    # Sort alerts by urgency (expired first, then urgent, then warning)
    alert_priority = {"expired": 0, "urgent": 1, "warning": 2}
    alerts.sort(key=lambda x: alert_priority.get(x.get("status", "warning"), 3))
    
    return {
        "total_products": len(products),
        "products_checked": len(results),
        "fresh_count": len([r for r in results if r.get("status") == "fresh"]),
        "warning_count": len([r for r in results if r.get("status") == "warning"]),
        "urgent_count": len([r for r in results if r.get("status") == "urgent"]),
        "expired_count": len([r for r in results if r.get("status") == "expired"]),
        "alerts": alerts,
        "all_results": results
    }

def generate_freshness_notification(freshness_data, farmer_email):
    """
    Generate a notification object for a product freshness alert
    
    Args:
        freshness_data (dict): Freshness information from calculate_freshness_status
        farmer_email (str): Email of the farmer
    
    Returns:
        dict: Notification object ready to be inserted into database
    """
    return {
        "farmerEmail": farmer_email,
        "type": "freshness_alert",
        "productId": freshness_data.get("product_id"),
        "productName": freshness_data.get("product_name"),
        "message": freshness_data.get("message"),
        "status": freshness_data.get("status"),
        "alert_level": freshness_data.get("alert_level"),
        "days_remaining": freshness_data.get("days_remaining"),
        "read": False,
        "createdAt": datetime.utcnow().isoformat()
    }
