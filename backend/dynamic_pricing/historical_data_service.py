"""
Historical Price Data Service
Stores and retrieves government price history for ML forecasting
"""

from datetime import datetime, timedelta
from pymongo import MongoClient, ASCENDING
import os
from dotenv import load_dotenv

load_dotenv()

# MongoDB connection
MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017/")
client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=2000)
db = client['farmfresh']
price_history_collection = db['price_history']

# Init flag to avoid multiple attempts
_indices_created = False

def init_db():
    """Initialize database indexes safely"""
    global _indices_created
    if _indices_created:
        return
    
    try:
        # Create indexes for efficient queries - only if connected
        price_history_collection.create_index([("crop", ASCENDING), ("market", ASCENDING), ("date", ASCENDING)], timeoutMS=2000)
        price_history_collection.create_index([("date", ASCENDING)], timeoutMS=2000)
        _indices_created = True
        print("✅ Database indexes verified")
    except Exception as e:
        print(f"⚠️ Warning: Could not create database indexes (MongoDB likely unreachable): {e}")


def store_price_history(crop, market, price_data, date=None):
    """
    Store historical price data in MongoDB.
    
    Args:
        crop: Crop name (e.g., 'tomato')
        market: Market name (e.g., 'Coimbatore')
        price_data: Dict with modal_price, min_price, max_price
        date: Date of the price (defaults to today)
    
    Returns:
        Inserted document ID
    """
    if date is None:
        date = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
    
    document = {
        "crop": crop.lower(),
        "market": market,
        "date": date,
        "modal_price": price_data.get('modal_price'),
        "min_price": price_data.get('min_price'),
        "max_price": price_data.get('max_price'),
        "source": price_data.get('source', 'TN_APMC'),
        "created_at": datetime.now()
    }
    
    # Upsert to avoid duplicates
    result = price_history_collection.update_one(
        {"crop": crop.lower(), "market": market, "date": date},
        {"$set": document},
        upsert=True
    )
    
    return result.upserted_id or result.modified_count


def get_price_history(crop, market, days=30):
    """
    Retrieve historical prices for a crop in a market.
    
    Args:
        crop: Crop name
        market: Market name
        days: Number of days of history to retrieve
    
    Returns:
        List of price records sorted by date
    """
    start_date = datetime.now() - timedelta(days=days)
    
    cursor = price_history_collection.find({
        "crop": crop.lower(),
        "market": market,
        "date": {"$gte": start_date}
    }).sort("date", ASCENDING)
    
    return list(cursor)


def get_all_crops_history(market, days=30):
    """
    Get price history for all crops in a market.
    
    Args:
        market: Market name
        days: Number of days of history
    
    Returns:
        Dict mapping crop names to price history lists
    """
    start_date = datetime.now() - timedelta(days=days)
    
    cursor = price_history_collection.find({
        "market": market,
        "date": {"$gte": start_date}
    }).sort([("crop", ASCENDING), ("date", ASCENDING)])
    
    history_by_crop = {}
    for record in cursor:
        crop = record['crop']
        if crop not in history_by_crop:
            history_by_crop[crop] = []
        history_by_crop[crop].append(record)
    
    return history_by_crop


def calculate_price_statistics(crop, market, days=7):
    """
    Calculate statistical metrics for price history.
    
    Args:
        crop: Crop name
        market: Market name
        days: Number of days to analyze
    
    Returns:
        Dict with avg, min, max, trend
    """
    history = get_price_history(crop, market, days)
    
    if not history:
        return None
    
    prices = [h['modal_price'] for h in history if h.get('modal_price')]
    
    if not prices:
        return None
    
    # Calculate statistics
    avg_price = sum(prices) / len(prices)
    min_price = min(prices)
    max_price = max(prices)
    
    # Calculate trend (simple: compare first half vs second half)
    if len(prices) >= 4:
        mid = len(prices) // 2
        first_half_avg = sum(prices[:mid]) / mid
        second_half_avg = sum(prices[mid:]) / (len(prices) - mid)
        
        if second_half_avg > first_half_avg * 1.05:
            trend = "rising"
        elif second_half_avg < first_half_avg * 0.95:
            trend = "falling"
        else:
            trend = "stable"
    else:
        trend = "insufficient_data"
    
    return {
        "avg_price": round(avg_price, 2),
        "min_price": round(min_price, 2),
        "max_price": round(max_price, 2),
        "trend": trend,
        "data_points": len(prices),
        "days_analyzed": days
    }


def seed_historical_data():
    """
    Seed some historical data for testing (simulated data).
    In production, this would be replaced by daily API fetches.
    """
    import random
    
    crops = ['tomato', 'onion', 'potato', 'carrot', 'banana']
    markets = ['Coimbatore', 'Salem', 'Madurai']
    
    # Generate 30 days of historical data
    for days_ago in range(30, 0, -1):
        date = datetime.now() - timedelta(days=days_ago)
        date = date.replace(hour=0, minute=0, second=0, microsecond=0)
        
        for crop in crops:
            for market in markets:
                # Simulate realistic price variations
                base_price = {
                    'tomato': 60,
                    'onion': 40,
                    'potato': 35,
                    'carrot': 45,
                    'banana': 50
                }[crop]
                
                # Add some randomness and trend
                trend_factor = 1.0 + (30 - days_ago) * 0.002  # Slight upward trend
                random_factor = random.uniform(0.9, 1.1)
                modal_price = base_price * trend_factor * random_factor
                
                price_data = {
                    'modal_price': round(modal_price, 2),
                    'min_price': round(modal_price * 0.9, 2),
                    'max_price': round(modal_price * 1.1, 2),
                    'source': 'TN_APMC'
                }
                
                store_price_history(crop, market, price_data, date)
    
    print(f"✅ Seeded historical data for {len(crops)} crops across {len(markets)} markets (30 days)")


# Example usage
if __name__ == "__main__":
    print("Historical Price Data Service")
    print("="*60)
    
    # Seed data for testing
    print("\n1. Seeding historical data...")
    seed_historical_data()
    
    # Test retrieval
    print("\n2. Retrieving tomato price history (Coimbatore, 7 days)...")
    history = get_price_history('tomato', 'Coimbatore', days=7)
    print(f"   Found {len(history)} records")
    
    # Test statistics
    print("\n3. Calculating price statistics...")
    stats = calculate_price_statistics('tomato', 'Coimbatore', days=7)
    if stats:
        print(f"   Average: ₹{stats['avg_price']}/kg")
        print(f"   Range: ₹{stats['min_price']} - ₹{stats['max_price']}")
        print(f"   Trend: {stats['trend']}")
    
    print("\n" + "="*60)
    print("✅ Historical data service ready!")
