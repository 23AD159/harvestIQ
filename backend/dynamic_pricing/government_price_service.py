"""
Government Price Service
Integrates with Tamil Nadu APMC and data.gov.in APIs to fetch real-time market prices
"""

import requests
from datetime import datetime, timedelta
from typing import Dict, Optional, List
import os
from pymongo import MongoClient

# MongoDB connection
MONGO_URI = os.getenv('MONGO_URI', 'mongodb://localhost:27017/')
try:
    mongo_client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=2000)
    db = mongo_client['farmfresh']
    govt_prices_collection = db['government_prices']
    # Trigger a quick connection test
    mongo_client.server_info() 
    print("✅ Connected to MongoDB for government prices")
except Exception as e:
    govt_prices_collection = None
    print(f"⚠️ MongoDB not available for government prices: {e}")

# API Configuration
DATA_GOV_API_KEY = os.getenv('DATA_GOV_API_KEY', '')  # Register at data.gov.in
AGMARKNET_API_URL = "https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070"

# Cache TTL: 24 hours (government prices update daily)
CACHE_TTL_HOURS = 24

# Crop name mapping (API uses different names)
CROP_NAME_MAPPING = {
    'tomato': 'Tomato',
    'onion': 'Onion',
    'potato': 'Potato',
    'carrot': 'Carrot',
    'capsicum': 'Capsicum',
    'banana': 'Banana',
    'apple': 'Apple',
    'rice': 'Rice',
    'wheat': 'Wheat',
    'cucumber': 'Cucumber',
    'watermelon': 'Water Melon',
    'papaya': 'Papaya',
    'mango': 'Mango',
    'cauliflower': 'Cauliflower',
    'spinach': 'Spinach',
    'eggplant': 'Brinjal',
    'ginger': 'Ginger'
}

# Market name mapping
MARKET_NAME_MAPPING = {
    'Coimbatore': 'Coimbatore',
    'Pollachi': 'Pollachi',
    'Tiruppur': 'Tiruppur',
    'Erode': 'Erode',
    'Salem': 'Salem',
    'Madurai': 'Madurai',
    'Karur': 'Karur',
    'Dindigul': 'Dindigul'
}


def fetch_apmc_prices(crop: str, market: str = 'Coimbatore') -> Optional[Dict]:
    """
    Fetch real-time prices from Tamil Nadu APMC markets via data.gov.in API
    
    Args:
        crop: Crop name (e.g., 'tomato', 'onion')
        market: Market name (e.g., 'Coimbatore', 'Salem')
    
    Returns:
        Dict with price data or None if fetch fails
    """
    if not DATA_GOV_API_KEY:
        print("⚠️ DATA_GOV_API_KEY not set. Using fallback prices.")
        return None
    
    # Map crop and market names to API format
    api_crop = CROP_NAME_MAPPING.get(crop.lower(), crop.capitalize())
    api_market = MARKET_NAME_MAPPING.get(market, market)
    
    try:
        params = {
            'api-key': DATA_GOV_API_KEY,
            'format': 'json',
            'filters[state]': 'Tamil Nadu',
            'filters[market]': api_market,
            'filters[commodity]': api_crop,
            'limit': 10,
            'offset': 0
        }
        
        response = requests.get(AGMARKNET_API_URL, params=params, timeout=10)
        response.raise_for_status()
        
        data = response.json()
        
        if data.get('records') and len(data['records']) > 0:
            # Get the most recent record
            latest = data['records'][0]
            
            # Parse prices (handle string to float conversion)
            try:
                min_price = float(latest.get('min_price', 0))
                max_price = float(latest.get('max_price', 0))
                modal_price = float(latest.get('modal_price', 0))
            except (ValueError, TypeError):
                print(f"⚠️ Invalid price data for {crop} in {market}")
                return None
            
            # Validate prices
            if min_price <= 0 or max_price <= 0 or modal_price <= 0:
                print(f"⚠️ Invalid price values for {crop} in {market}")
                return None
            
            if min_price > max_price or modal_price < min_price or modal_price > max_price:
                print(f"⚠️ Inconsistent price range for {crop} in {market}")
                return None
            
            price_data = {
                'crop': crop.lower(),
                'market': market,
                'min_price': min_price,
                'max_price': max_price,
                'modal_price': modal_price,
                'arrival_date': latest.get('arrival_date', datetime.now().isoformat()),
                'source': 'TN_APMC',
                'fetched_at': datetime.utcnow().isoformat(),
                'api_commodity': api_crop,
                'api_market': api_market
            }
            
            # Cache in MongoDB
            if govt_prices_collection is not None:
                cache_government_price(price_data)
            
            print(f"✅ Fetched govt price for {crop} in {market}: ₹{modal_price}")
            return price_data
        else:
            print(f"⚠️ No APMC data found for {crop} in {market}")
            return None
            
    except requests.exceptions.RequestException as e:
        print(f"❌ API request failed for {crop} in {market}: {e}")
        return None
    except Exception as e:
        print(f"❌ Unexpected error fetching govt prices: {e}")
        return None


def cache_government_price(price_data: Dict) -> None:
    """Cache government price data in MongoDB"""
    if govt_prices_collection is None:
        return
    
    try:
        # Set TTL expiry
        ttl_expiry = datetime.utcnow() + timedelta(hours=CACHE_TTL_HOURS)
        price_data['ttl'] = ttl_expiry
        
        # Upsert (update if exists, insert if not)
        govt_prices_collection.update_one(
            {'crop': price_data['crop'], 'market': price_data['market']},
            {'$set': price_data},
            upsert=True
        )
        print(f"💾 Cached govt price for {price_data['crop']} in {price_data['market']}")
    except Exception as e:
        print(f"⚠️ Failed to cache govt price: {e}")


def get_cached_government_price(crop: str, market: str = 'Coimbatore') -> Optional[Dict]:
    """
    Retrieve cached government price from MongoDB
    
    Args:
        crop: Crop name
        market: Market name
    
    Returns:
        Cached price data if valid, None otherwise
    """
    if govt_prices_collection is None:
        return None
    
    try:
        cached = govt_prices_collection.find_one({
            'crop': crop.lower(),
            'market': market
        })
        
        if cached:
            # Check if cache is still valid
            ttl = cached.get('ttl')
            if ttl and datetime.utcnow() < ttl:
                print(f"📦 Using cached govt price for {crop} in {market}")
                return cached
            else:
                print(f"⏰ Cached govt price expired for {crop} in {market}")
                return None
        
        return None
    except Exception as e:
        print(f"⚠️ Failed to retrieve cached govt price: {e}")
        return None


def get_price_with_fallback(crop: str, market: str = 'Coimbatore') -> Dict:
    """
    Get government price with automatic fallback to static prices
    
    Args:
        crop: Crop name
        market: Market name
    
    Returns:
        Price data dict with source indicator
    """
    # Try cache first
    cached = get_cached_government_price(crop, market)
    if cached:
        return cached
    
    # Try fresh API fetch
    fresh = fetch_apmc_prices(crop, market)
    if fresh:
        return fresh
    
    # Fallback to static prices
    print(f"⚠️ Using static fallback price for {crop}")
    
    # Ensure parent directory is in path for imports
    import sys
    import os
    sys.path.append(os.path.dirname(os.path.dirname(__file__)))
    from constants import CROP_BASE_PRICES
    
    base_range = CROP_BASE_PRICES.get(crop.capitalize(), (20, 50))
    modal_price = (base_range[0] + base_range[1]) / 2
    
    return {
        'crop': crop.lower(),
        'market': market,
        'min_price': base_range[0],
        'max_price': base_range[1],
        'modal_price': modal_price,
        'arrival_date': datetime.now().isoformat(),
        'source': 'STATIC_FALLBACK',
        'fetched_at': datetime.utcnow().isoformat()
    }


def refresh_all_government_prices(markets: List[str] = None) -> Dict[str, int]:
    """
    Batch refresh government prices for all tracked crops
    Should be run daily via cron job
    
    Args:
        markets: List of markets to refresh (default: all configured markets)
    
    Returns:
        Dict with success/failure counts
    """
    if markets is None:
        markets = list(MARKET_NAME_MAPPING.keys())
    
    crops = list(CROP_NAME_MAPPING.keys())
    
    stats = {
        'success': 0,
        'failed': 0,
        'total': len(crops) * len(markets)
    }
    
    print(f"🔄 Starting batch refresh for {stats['total']} crop-market combinations...")
    
    for market in markets:
        for crop in crops:
            try:
                price_data = fetch_apmc_prices(crop, market)
                if price_data:
                    stats['success'] += 1
                else:
                    stats['failed'] += 1
            except Exception as e:
                print(f"❌ Failed to refresh {crop} in {market}: {e}")
                stats['failed'] += 1
    
    print(f"✅ Batch refresh complete: {stats['success']} success, {stats['failed']} failed")
    return stats


def get_all_government_prices(market: str = 'Coimbatore') -> List[Dict]:
    """
    Get all available government prices for a market
    
    Args:
        market: Market name
    
    Returns:
        List of price data dicts
    """
    if govt_prices_collection is None:
        return []
    
    try:
        prices = list(govt_prices_collection.find(
            {'market': market, 'ttl': {'$gt': datetime.utcnow()}},
            {'_id': 0}
        ))
        return prices
    except Exception as e:
        print(f"⚠️ Failed to retrieve all govt prices: {e}")
        return []


# Example usage
if __name__ == "__main__":
    print("Testing Government Price Service...")
    
    # Test single crop fetch
    tomato_price = get_price_with_fallback('tomato', 'Coimbatore')
    print(f"\nTomato price in Coimbatore: {tomato_price}")
    
    # Test batch refresh (commented out to avoid API quota usage)
    # stats = refresh_all_government_prices(['Coimbatore', 'Salem'])
    # print(f"\nBatch refresh stats: {stats}")
