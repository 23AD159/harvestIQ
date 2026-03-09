"""
ML Price Forecasting using Facebook Prophet
Predicts future prices based on historical trends
"""

import pandas as pd
import numpy as np
from datetime import datetime, timedelta
import warnings
warnings.filterwarnings('ignore')

# Try to import Prophet
try:
    from prophet import Prophet
    PROPHET_AVAILABLE = True
except ImportError:
    PROPHET_AVAILABLE = False
    print("⚠️ Prophet not installed. Run: pip install prophet")

from .historical_data_service import get_price_history, calculate_price_statistics


def train_price_model(crop, market, days=30):
    """
    Train a Prophet model on historical price data.
    
    Args:
        crop: Crop name
        market: Market name
        days: Number of days of historical data to use
    
    Returns:
        Trained Prophet model or None if insufficient data
    """
    if not PROPHET_AVAILABLE:
        return None
    
    # Get historical data
    history = get_price_history(crop, market, days)
    
    if len(history) < 7:  # Need at least 7 days
        print(f"⚠️ Insufficient data for {crop} in {market}: {len(history)} days")
        return None
    
    # Prepare data for Prophet (requires 'ds' and 'y' columns)
    df = pd.DataFrame([
        {
            'ds': record['date'],
            'y': record['modal_price']
        }
        for record in history
        if record.get('modal_price')
    ])
    
    if len(df) < 7:
        return None
    
    # Train Prophet model
    model = Prophet(
        daily_seasonality=False,
        weekly_seasonality=True,
        yearly_seasonality=False,  # Not enough data for yearly
        changepoint_prior_scale=0.05,  # Less sensitive to changes
        interval_width=0.95
    )
    
    model.fit(df)
    
    return model


def predict_next_day_price(crop, market, days_history=30):
    """
    Predict tomorrow's price using ML forecasting.
    
    Args:
        crop: Crop name
        market: Market name
        days_history: Days of history to use for training
    
    Returns:
        Dict with predicted price, confidence interval, and metadata
    """
    if not PROPHET_AVAILABLE:
        return {
            'success': False,
            'error': 'Prophet not available',
            'predicted_price': None
        }
    
    try:
        # Train model
        model = train_price_model(crop, market, days_history)
        
        if model is None:
            return {
                'success': False,
                'error': 'Insufficient historical data',
                'predicted_price': None
            }
        
        # Make prediction for tomorrow
        future = model.make_future_dataframe(periods=1)
        forecast = model.predict(future)
        
        # Get tomorrow's prediction
        tomorrow_forecast = forecast.iloc[-1]
        
        predicted_price = tomorrow_forecast['yhat']
        lower_bound = tomorrow_forecast['yhat_lower']
        upper_bound = tomorrow_forecast['yhat_upper']
        
        # Calculate confidence based on prediction interval width
        interval_width = upper_bound - lower_bound
        relative_width = interval_width / predicted_price
        
        # Narrower interval = higher confidence
        if relative_width < 0.1:
            confidence = 95
        elif relative_width < 0.2:
            confidence = 85
        elif relative_width < 0.3:
            confidence = 75
        else:
            confidence = 65
        
        return {
            'success': True,
            'predicted_price': round(predicted_price, 2),
            'lower_bound': round(lower_bound, 2),
            'upper_bound': round(upper_bound, 2),
            'confidence': confidence,
            'interval_width': round(interval_width, 2),
            'model_type': 'Prophet',
            'training_days': days_history
        }
        
    except Exception as e:
        return {
            'success': False,
            'error': str(e),
            'predicted_price': None
        }


def get_ml_enhanced_price(crop, market, current_govt_price, days_history=30):
    """
    Get ML-enhanced price prediction blended with current government price.
    
    This provides the best of both worlds:
    - Current government data (real-time)
    - ML trend prediction (forward-looking)
    
    Args:
        crop: Crop name
        market: Market name
        current_govt_price: Current government APMC price
        days_history: Days of history for ML training
    
    Returns:
        Dict with blended price and breakdown
    """
    # Get ML prediction
    ml_result = predict_next_day_price(crop, market, days_history)
    
    if not ml_result['success'] or ml_result['predicted_price'] is None:
        # ML not available, use government price only
        return {
            'final_price': current_govt_price,
            'ml_available': False,
            'ml_contribution': 0.0,
            'govt_contribution': 100.0,
            'confidence': 70,
            'method': 'government_only'
        }
    
    ml_price = ml_result['predicted_price']
    ml_confidence = ml_result['confidence']
    
    # Blend ML prediction with government price
    # Higher ML confidence = more weight to ML
    ml_weight = ml_confidence / 100.0 * 0.4  # Max 40% weight to ML
    govt_weight = 1.0 - ml_weight
    
    blended_price = (ml_price * ml_weight) + (current_govt_price * govt_weight)
    
    # Calculate adjustment percentage
    ml_adjustment_pct = ((ml_price - current_govt_price) / current_govt_price) * 100
    
    return {
        'final_price': round(blended_price, 2),
        'ml_available': True,
        'ml_predicted': round(ml_price, 2),
        'ml_confidence': ml_confidence,
        'ml_weight': round(ml_weight * 100, 1),
        'govt_weight': round(govt_weight * 100, 1),
        'ml_adjustment': round(ml_adjustment_pct, 1),
        'confidence': min(95, ml_confidence + 5),  # Slight boost for using ML
        'method': 'ml_blended',
        'prediction_interval': [ml_result['lower_bound'], ml_result['upper_bound']]
    }


def get_price_trend_analysis(crop, market, days=7):
    """
    Analyze price trends using historical data.
    
    Args:
        crop: Crop name
        market: Market name
        days: Number of days to analyze
    
    Returns:
        Dict with trend analysis
    """
    stats = calculate_price_statistics(crop, market, days)
    
    if not stats:
        return {
            'trend': 'unknown',
            'trend_strength': 0,
            'recommendation': 'Insufficient data'
        }
    
    # Get more detailed trend
    history = get_price_history(crop, market, days)
    
    if len(history) < 3:
        return {
            'trend': 'unknown',
            'trend_strength': 0,
            'recommendation': 'Insufficient data'
        }
    
    prices = [h['modal_price'] for h in history if h.get('modal_price')]
    
    # Calculate trend strength (linear regression slope)
    x = np.arange(len(prices))
    y = np.array(prices)
    
    # Simple linear regression
    slope = np.polyfit(x, y, 1)[0]
    
    # Normalize slope to percentage change per day
    avg_price = np.mean(prices)
    trend_pct_per_day = (slope / avg_price) * 100
    
    # Classify trend
    if trend_pct_per_day > 1.0:
        trend = "strongly_rising"
        recommendation = "Prices rising fast - buy soon if needed"
    elif trend_pct_per_day > 0.3:
        trend = "rising"
        recommendation = "Prices trending up - consider buying"
    elif trend_pct_per_day < -1.0:
        trend = "strongly_falling"
        recommendation = "Prices falling fast - wait for better deals"
    elif trend_pct_per_day < -0.3:
        trend = "falling"
        recommendation = "Prices trending down - good time to wait"
    else:
        trend = "stable"
        recommendation = "Prices stable - buy anytime"
    
    return {
        'trend': trend,
        'trend_strength': round(abs(trend_pct_per_day), 2),
        'trend_direction': 'up' if trend_pct_per_day > 0 else 'down' if trend_pct_per_day < 0 else 'flat',
        'daily_change_pct': round(trend_pct_per_day, 2),
        'recommendation': recommendation,
        'data_points': len(prices)
    }


# Example usage
if __name__ == "__main__":
    print("\n" + "="*70)
    print("  ML PRICE FORECASTING - PHASE 2")
    print("="*70)
    
    if not PROPHET_AVAILABLE:
        print("\n❌ Prophet not installed!")
        print("   Install with: pip install prophet")
        print("\n" + "="*70)
        exit(1)
    
    # Test with tomato in Coimbatore
    crop = 'tomato'
    market = 'Coimbatore'
    current_price = 65.00
    
    print(f"\n📊 Testing ML forecasting for {crop} in {market}")
    print(f"   Current govt price: ₹{current_price}/kg")
    
    # Get ML prediction
    print("\n1. ML Price Prediction:")
    ml_result = predict_next_day_price(crop, market)
    
    if ml_result['success']:
        print(f"   ✅ ML Predicted: ₹{ml_result['predicted_price']}/kg")
        print(f"   Confidence: {ml_result['confidence']}%")
        print(f"   Range: ₹{ml_result['lower_bound']} - ₹{ml_result['upper_bound']}")
    else:
        print(f"   ❌ {ml_result['error']}")
    
    # Get blended price
    print("\n2. ML-Enhanced Blended Price:")
    blended = get_ml_enhanced_price(crop, market, current_price)
    
    if blended['ml_available']:
        print(f"   ✅ Final Price: ₹{blended['final_price']}/kg")
        print(f"   ML Weight: {blended['ml_weight']}%")
        print(f"   Govt Weight: {blended['govt_weight']}%")
        print(f"   ML Adjustment: {blended['ml_adjustment']:+.1f}%")
        print(f"   Confidence: {blended['confidence']}%")
    else:
        print(f"   ⚠️ Using government price only")
    
    # Get trend analysis
    print("\n3. Price Trend Analysis (7 days):")
    trend = get_price_trend_analysis(crop, market, days=7)
    
    print(f"   Trend: {trend['trend']}")
    print(f"   Daily Change: {trend['daily_change_pct']:+.2f}%")
    print(f"   💡 {trend['recommendation']}")
    
    print("\n" + "="*70)
    print("  ✅ ML FORECASTING READY - PHASE 2 COMPLETE")
    print("="*70 + "\n")
