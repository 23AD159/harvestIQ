"""
Automated Freshness Alert System
Checks products daily and sends notifications to farmers
"""

from apscheduler.schedulers.background import BackgroundScheduler
from datetime import datetime
from flask_pymongo import PyMongo
import notification_service
import os

# Will be initialized from app.py
products_collection = None
users_collection = None

def init_freshness_alerts(mongo_db):
    """Initialize collections and start scheduler"""
    global products_collection, users_collection
    products_collection = mongo_db.products
    users_collection = mongo_db.users
    
    # Start scheduler
    scheduler = BackgroundScheduler()
    scheduler.add_job(check_product_freshness, 'cron', hour=9)  # Run daily at 9 AM
    scheduler.start()
    print("✅ Freshness alert scheduler started (runs daily at 9 AM)")

def check_product_freshness():
    """Check all products for freshness and send alerts"""
    if not products_collection:
        return
    
    try:
        products = products_collection.find({"status": "active", "stock": {"$gt": 0}})
        
        for product in products:
            try:
                harvest_date = datetime.strptime(product.get('harvestDate', ''), '%Y-%m-%d')
                days_old = (datetime.now() - harvest_date).days
                
                # Alert at 5 days and 7 days
                if days_old in [5, 7, 10]:
                    # Get farmer details
                    farmer = users_collection.find_one({"email": product.get('farmerEmail')})
                    if farmer:
                        notification_service.notify_freshness_alert(
                            farmer_email=product.get('farmerEmail'),
                            farmer_phone=farmer.get('phone', ''),
                            product_name=product.get('name', 'Product'),
                            days_old=days_old
                        )
                        print(f"✅ Freshness alert sent for {product.get('name')} ({days_old} days old)")
            except Exception as e:
                print(f"⚠️ Error processing product {product.get('name', 'Unknown')}: {e}")
                continue
                
    except Exception as e:
        print(f"❌ Freshness check error: {e}")

def manual_check():
    """Manual trigger for testing"""
    check_product_freshness()
