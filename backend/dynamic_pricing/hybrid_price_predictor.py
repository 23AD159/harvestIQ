"""
Hybrid Price Predictor - PHASE 2 ENHANCED
Combines:
1. Tamil Nadu APMC government data
2. Multi-market price comparison (Phase 1)
3. Seasonal pattern recognition (Phase 1)
4. Quality-based pricing (Phase 1)
5. ML Price Forecasting (Phase 2) ← NEW!
"""

from datetime import datetime
import numpy as np
from .government_price_service import get_price_with_fallback

# Import from parent price_service
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(__file__)))
from constants import CROP_BASE_PRICES, CITIES_CONFIG

# Phase 2: Import ML forecasting
try:
    from .price_forecasting import get_ml_enhanced_price, get_price_trend_analysis
    ML_FORECASTING_AVAILABLE = True
except ImportError:
    ML_FORECASTING_AVAILABLE = False
    print("⚠️ ML forecasting not available. Install Prophet: pip install prophet")


# Multi-market stability check cities (Major TN centers)
MULTI_MARKET_CITIES = ["Coimbatore", "Chennai", "Madurai", "Trichy", "Salem"]

# ===== PHASE 1 ENHANCEMENTS =====

SEASONAL_PATTERNS = {
    "tomato": {
        "peak_months": [11, 12, 1, 2],
        "off_months": [5, 6, 7, 8],
        "peak_adjustment": -0.08,
        "off_adjustment": 0.12
    },
    "onion": {
        "peak_months": [3, 4, 5],
        "off_months": [9, 10, 11],
        "peak_adjustment": -0.10,
        "off_adjustment": 0.15
    },
    "potato": {
        "peak_months": [1, 2, 3],
        "off_months": [7, 8, 9],
        "peak_adjustment": -0.07,
        "off_adjustment": 0.10
    },
    "carrot": {
        "peak_months": [12, 1, 2],
        "off_months": [6, 7, 8],
        "peak_adjustment": -0.06,
        "off_adjustment": 0.09
    },
    "banana": {
        "peak_months": [6, 7, 8, 9],
        "off_months": [12, 1, 2],
        "peak_adjustment": -0.05,
        "off_adjustment": 0.08
    }
}

QUALITY_MULTIPLIERS = {
    "premium": 1.15,
    "standard": 1.00,
    "economy": 0.88
}

# ===== PHASE 3: FARMER PROTECTION (MSP) =====
# Minimum Support Prices (Cost of Production + Fair Margin)
# If dynamic price drops below this, we enforce a floor to protect farmers.
MINIMUM_SUPPORT_PRICES = {
    "tomato": 40.0,   # Minimum protection price
    "onion": 30.0,
    "potato": 25.0,
    "carrot": 35.0,
    "banana": 20.0,
    "brinjal": 30.0,
    "cabbage": 20.0,
    "cauliflower": 30.0,
    "chilli": 45.0,
    "garlic": 80.0,
    "ginger": 60.0,
    "ladiesfinger": 30.0
}


def get_multi_market_price(crop, primary_city):
    """Multi-market price comparison for stability."""
    prices = []
    sources = []
    
    for market in MULTI_MARKET_CITIES:
        try:
            data = get_price_with_fallback(crop.lower(), market)
            if data and data.get('modal_price'):
                prices.append(data['modal_price'])
                sources.append(data.get('source', 'UNKNOWN'))
        except:
            continue
    
    if len(prices) >= 2:
        median_price = np.median(prices)
        price_range = (min(prices), max(prices))
        data_source = 'TN_APMC' if 'TN_APMC' in sources else sources[0]
        return median_price, price_range, len(prices), data_source
    elif len(prices) == 1:
        return prices[0], (prices[0] * 0.9, prices[0] * 1.1), 1, sources[0]
    else:
        return None, None, 0, None


def get_seasonal_adjustment(crop, current_month=None):
    """Calculate seasonal price adjustment."""
    if current_month is None:
        current_month = datetime.now().month
    
    crop_lower = crop.lower()
    if crop_lower not in SEASONAL_PATTERNS:
        return 1.0
    
    pattern = SEASONAL_PATTERNS[crop_lower]
    
    if current_month in pattern['peak_months']:
        return 1.0 + pattern['peak_adjustment']
    elif current_month in pattern['off_months']:
        return 1.0 + pattern['off_adjustment']
    else:
        return 1.0


def predict_price_hybrid(crop, city="Coimbatore", buyer_qty=10, seller_qty=10, weather=None, quality_grade="standard", use_ml=True):
    """
    PHASE 3 ENHANCED: Hybrid price prediction with ML and Farmer Protection (MSP)
    
    Args:
        crop: Crop name
        city: Market city
        buyer_qty: Buyer quantity
        seller_qty: Seller quantity
        weather: Optional weather dict
        quality_grade: 'premium', 'standard', or 'economy'
        use_ml: Whether to use ML forecasting (Phase 2)
    
    Returns:
        Dict with predicted price and detailed breakdown
    """
    
    from price_service import WEATHER_CACHE, fetch_weather
    
    # ===== STEP 1: Get Weather Data =====
    if weather is None:
        if city not in WEATHER_CACHE and city in CITIES_CONFIG:
            lat, lon = CITIES_CONFIG[city]
            w = fetch_weather(lat, lon)
            if w:
                WEATHER_CACHE[city] = w
        weather = WEATHER_CACHE.get(city, {})
    
    # ===== STEP 2: Get Government Base Price (Multi-Market) =====
    multi_price, multi_range, markets_used, multi_source = get_multi_market_price(crop, city)
    
    if multi_price and markets_used >= 2:
        base_price = multi_price
        price_range = multi_range
        data_source = f"{multi_source}_MULTI"
        last_updated = datetime.now().isoformat()
    else:
        govt_data = None
        try:
            govt_data = get_price_with_fallback(crop.lower(), city)
        except Exception as e:
            print(f"⚠️ Government price fetch failed: {e}")
        
        if govt_data and govt_data.get('source') in ['TN_APMC', 'STATIC_FALLBACK']:
            base_price = govt_data['modal_price']
            price_range = (govt_data['min_price'], govt_data['max_price'])
            data_source = govt_data['source']
            markets_used = 1
            last_updated = govt_data.get('arrival_date', datetime.now().isoformat())
        else:
            price_range = CROP_BASE_PRICES.get(crop, (30, 60))
            base_price = (price_range[0] + price_range[1]) / 2
            data_source = 'STATIC'
            markets_used = 0
            last_updated = datetime.now().isoformat()
    
    # ===== STEP 3: Apply ML Forecasting (PHASE 2) =====
    ml_data = None
    ml_adjustment_pct = 0.0
    
    if use_ml and ML_FORECASTING_AVAILABLE:
        try:
            ml_result = get_ml_enhanced_price(crop, city, base_price)
            if ml_result['ml_available']:
                ml_data = ml_result
                # Use ML-blended price as new base
                base_price = ml_result['final_price']
                ml_adjustment_pct = ml_result.get('ml_adjustment', 0.0)
        except Exception as e:
            print(f"⚠️ ML forecasting failed: {e}")
    
    # ===== STEP 4: Apply Seasonal Adjustment =====
    seasonal_factor = get_seasonal_adjustment(crop)
    seasonal_adjustment_pct = (seasonal_factor - 1.0) * 100
    base_price_after_seasonal = base_price * seasonal_factor
    
    # ===== STEP 5: Calculate AI Adjustment Factors =====
    quality = weather.get("weather_quality_index", 50.0)
    weather_factor = 1.0 + ((100.0 - quality) / 200.0) * 0.3
    weather_adjustment_pct = (weather_factor - 1.0) * 100
    
    demand_ratio = buyer_qty / max(seller_qty, 1)
    demand_factor = 1.0 + min(max((demand_ratio - 1.0) * 0.1, -0.1), 0.1)
    demand_adjustment_pct = (demand_factor - 1.0) * 100
    
    # ===== STEP 6: Apply Adjustments =====
    after_seasonal = base_price_after_seasonal
    after_weather = after_seasonal * weather_factor
    after_demand = after_weather * demand_factor
    
    # ===== STEP 7: Apply Quality Multiplier =====
    quality_multiplier = QUALITY_MULTIPLIERS.get(quality_grade, 1.0)
    after_quality = after_demand * quality_multiplier
    quality_adjustment_pct = (quality_multiplier - 1.0) * 100
    
    # ===== STEP 8: Constrain to Range ±20% =====
    lower_bound = price_range[0] * 0.8
    upper_bound = price_range[1] * 1.2
    
    bounds_applied = False
    if after_quality < lower_bound:
        final_price = lower_bound
        bounds_applied = True
    elif after_quality > upper_bound:
        final_price = upper_bound
        bounds_applied = True
    else:
        final_price = after_quality

    # ===== PHASE 3: FARMER PROTECTION (MSP CHECK) =====
    msp_price = MINIMUM_SUPPORT_PRICES.get(crop.lower(), 0.0)
    is_msp_triggered = False
    
    if final_price < msp_price:
        final_price = msp_price
        is_msp_triggered = True
        print(f"🛡️ MSP Triggered for {crop}: Price floor set to ₹{msp_price}")
    
    # ===== PHASE 4: COMMUNITY ALERTS (SURPLUS DETECTION) =====
    # Detect "Bumper Harvest" when price is low OR supply is very high
    is_surplus = False
    surplus_reason = ""
    
    # Condition 1: Price is significantly below seasonal norm (e.g. >20% drop)
    seasonal_norm = CROP_BASE_PRICES.get(crop, (40, 60))[0] * seasonal_factor
    if final_price < (seasonal_norm * 0.8):
        is_surplus = True
        surplus_reason = "Massive Price Drop"
        
    # Condition 2: Supply significantly exceeds demand (Supply > 1.5x Demand)
    if seller_qty > (buyer_qty * 1.5) and seller_qty > 20:
        is_surplus = True
        surplus_reason = "High Supply (Bumper Harvest)"
    
    # ===== STEP 9: Calculate Confidence Score =====
    if ml_data and ml_data['ml_available']:
        base_confidence = ml_data['confidence']  # ML provides confidence
    elif markets_used >= 3:
        base_confidence = 95
    elif markets_used == 2:
        base_confidence = 90
    elif data_source == 'TN_APMC':
        base_confidence = 85
    elif data_source == 'STATIC_FALLBACK':
        base_confidence = 70
    else:
        base_confidence = 50
    
    try:
        data_date = datetime.fromisoformat(last_updated.split('T')[0])
        data_age_days = (datetime.now() - data_date).days
        confidence = max(0, min(100, base_confidence - (data_age_days * 5)))
    except:
        confidence = base_confidence
    
    # ===== STEP 10: Get Price Trend (PHASE 2) =====
    trend_data = None
    if ML_FORECASTING_AVAILABLE:
        try:
            trend_data = get_price_trend_analysis(crop, city, days=7)
        except:
            pass
    
    # ===== STEP 11: Return Enhanced Response =====
    response = {
        "crop": crop,
        "city": city,
        "predicted_price": round(final_price, 2),
        
        # Government data
        "government_base": round((price_range[0] + price_range[1]) / 2, 2),
        "government_range": [round(price_range[0], 2), round(price_range[1], 2)],
        "data_source": data_source,
        "markets_used": markets_used,
        "last_updated": last_updated,
        
        # Phase 1 adjustments
        "seasonal_adjustment": round(seasonal_adjustment_pct, 1),
        "quality_grade": quality_grade,
        "quality_adjustment": round(quality_adjustment_pct, 1),
        
        # AI adjustments
        "weather_adjustment": round(weather_adjustment_pct, 1),
        "demand_adjustment": round(demand_adjustment_pct, 1),
        "weather_quality_index": round(quality, 1),
        
        # Phase 2: ML data
        "ml_forecasting": {
            "enabled": use_ml and ML_FORECASTING_AVAILABLE,
            "available": ml_data is not None,
            "ml_adjustment": round(ml_adjustment_pct, 1) if ml_data else 0.0,
            "ml_confidence": ml_data['ml_confidence'] if ml_data else None,
            "ml_predicted": ml_data['ml_predicted'] if ml_data else None
        },
        
        # Breakdown
        "breakdown": {
            "base": round(base_price, 2),
            "after_ml": round(base_price, 2) if ml_data else None,
            "after_seasonal": round(after_seasonal, 2),
            "after_weather": round(after_weather, 2),
            "after_demand": round(after_demand, 2),
            "after_quality": round(after_quality, 2),
            "final": round(final_price, 2),
            "bounds_applied": bounds_applied,
            "lower_bound": round(lower_bound, 2),
            "upper_bound": round(upper_bound, 2)
        },
        
        # Metadata
        "confidence": confidence,
        "buyer_qty": buyer_qty,
        "seller_qty": seller_qty,
        "weather": weather,
        
        # Trust indicators
        "trust_indicators": {
            "multi_market": markets_used >= 2,
            "seasonal_aware": crop.lower() in SEASONAL_PATTERNS,
            "quality_adjusted": quality_grade != "standard",
            "government_backed": "TN_APMC" in data_source,
            "ml_enhanced": ml_data is not None,
            "msp_protected": is_msp_triggered, # NEW: Phase 3
            "fair_price": final_price >= msp_price # NEW: Phase 3
        },
        "msp_data": {
            "triggered": is_msp_triggered,
            "msp_price": msp_price
        }
    }
    
    # Add trend data if available
    if trend_data:
        response["price_trend"] = trend_data
    
    # ===== STEP 12: Final Sanitization for JSON (Fix numpy types) =====
    def sanitize(v):
        if hasattr(v, 'item'): return v.item() # numpy types
        if isinstance(v, dict): return {k: sanitize(item) for k, item in v.items()}
        if isinstance(v, list): return [sanitize(item) for item in v]
        return v
    
    return sanitize(response)


# Example usage
if __name__ == "__main__":
    print("\n" + "="*70)
    print("  PHASE 2 ENHANCED HYBRID PRICING")
    print("="*70)
    
    result = predict_price_hybrid('tomato', 'Coimbatore', buyer_qty=100, seller_qty=80, quality_grade="premium", use_ml=True)
    
    print(f"\nCrop: {result['crop']} | City: {result['city']}")
    print(f"Quality: {result['quality_grade']}")
    print(f"\nGovernment Data:")
    print(f"  Markets Used: {result['markets_used']}")
    print(f"  Source: {result['data_source']}")
    
    if result['ml_forecasting']['available']:
        print(f"\n🤖 PHASE 2: ML Forecasting:")
        print(f"  ML Predicted: ₹{result['ml_forecasting']['ml_predicted']}/kg")
        print(f"  ML Adjustment: {result['ml_forecasting']['ml_adjustment']:+.1f}%")
        print(f"  ML Confidence: {result['ml_forecasting']['ml_confidence']}%")
    
    print(f"\nPhase 1 Enhancements:")
    print(f"  Seasonal: {result['seasonal_adjustment']:+.1f}%")
    print(f"  Quality: {result['quality_adjustment']:+.1f}%")
    
    print(f"\nAI Adjustments:")
    print(f"  Weather: {result['weather_adjustment']:+.1f}%")
    print(f"  Demand: {result['demand_adjustment']:+.1f}%")
    
    print(f"\n💰 Final Price: ₹{result['predicted_price']}/kg")
    print(f"🎯 Confidence: {result['confidence']}%")
    
    if 'price_trend' in result:
        print(f"\n📈 Price Trend:")
        print(f"  Direction: {result['price_trend']['trend']}")
        print(f"  💡 {result['price_trend']['recommendation']}")
    
    print("\n" + "="*70 + "\n")
