# Central constants for the backend
# This helps prevent circular imports between services

CITIES_CONFIG = {
    "Coimbatore": (11.0168, 76.9558),
    "Pollachi": (10.6686, 77.0064),
    "Tiruppur": (11.1085, 77.3411),
    "Erode": (11.3410, 77.7172),
    "Salem": (11.6643, 78.1460),
    "Madurai": (9.9252, 78.1198),
    "Karur": (10.9603, 78.0766),
    "Dindigul": (10.3676, 77.9800),
    "Nilgiris": (11.4000, 76.7000),
    "Udumalpet": (10.9450, 77.2800)
}

# Crop-specific base price ranges (in ₹/kg) - realistic market prices
CROP_BASE_PRICES = {
    "Tomato": (25, 45),
    "Carrot": (30, 50),
    "Potato": (20, 35),
    "Onion": (15, 40),
    "Capsicum": (40, 70),
    "Banana": (30, 50),
    "Apple": (80, 150),
    "Rice": (35, 55),
    "Wheat": (25, 40),
    "Cucumber": (20, 35),
    "Watermelon": (40, 75),
    "Papaya": (35, 60),
    "Mango": (80, 180),
    "Cauliflower": (30, 55),
    "Spinach": (20, 40),
    "Eggplant": (25, 50),
    "Ginger": (80, 140)
}

# Crop-to-Category mapping for accurate classification
CROP_CATEGORIES = {
    # Vegetables
    "Tomato": "Vegetables",
    "Carrot": "Vegetables", 
    "Potato": "Vegetables",
    "Onion": "Vegetables",
    "Capsicum": "Vegetables",
    "Cucumber": "Vegetables",
    "Cauliflower": "Vegetables",
    "Spinach": "Vegetables",
    "Eggplant": "Vegetables",
    "Ginger": "Vegetables",
    
    # Fruits
    "Banana": "Fruits",
    "Apple": "Fruits",
    "Watermelon": "Fruits",
    "Papaya": "Fruits",
    "Mango": "Fruits",
    
    # Grains
    "Rice": "Grains",
    "Wheat": "Grains"
}

