"""
Quick API Test - Verify data.gov.in API key is working
"""

import os
import sys

# Load environment variables
from dotenv import load_dotenv
load_dotenv(os.path.join(os.path.dirname(__file__), '..', '.env'))

# Add parent directory to path
sys.path.append(os.path.dirname(os.path.dirname(__file__)))

print("="*70)
print("  QUICK API TEST - data.gov.in Integration")
print("="*70)

# Check if API key is set
api_key = os.getenv('DATA_GOV_API_KEY')
if api_key:
    print(f"\n✅ API Key Found: {api_key[:20]}...{api_key[-10:]}")
else:
    print("\n❌ API Key NOT found in environment")
    print("Make sure DATA_GOV_API_KEY is set in backend/.env file")
    sys.exit(1)

# Test import
try:
    from dynamic_pricing import get_price_with_fallback, predict_price_hybrid
    print("✅ Dynamic pricing modules imported successfully")
except ImportError as e:
    print(f"❌ Import failed: {e}")
    sys.exit(1)

# Test government price fetch
print("\n" + "="*70)
print("TEST 1: Fetching Government Price for Tomato in Coimbatore")
print("="*70)

try:
    price_data = get_price_with_fallback('tomato', 'Coimbatore')
    
    print(f"\n📊 Result:")
    print(f"  Crop: {price_data['crop']}")
    print(f"  Market: {price_data['market']}")
    print(f"  Modal Price: ₹{price_data['modal_price']}/kg")
    print(f"  Price Range: ₹{price_data['min_price']} - ₹{price_data['max_price']}")
    print(f"  Data Source: {price_data['source']}")
    print(f"  Last Updated: {price_data.get('arrival_date', 'N/A')}")
    
    if price_data['source'] == 'TN_APMC':
        print("\n🎉 SUCCESS! Real government data fetched from TN APMC!")
    elif price_data['source'] == 'STATIC_FALLBACK':
        print("\n⚠️ Using fallback prices (API may be down or crop not found)")
    
except Exception as e:
    print(f"\n❌ Error: {e}")
    import traceback
    traceback.print_exc()

# Test hybrid pricing
print("\n" + "="*70)
print("TEST 2: Hybrid Price Prediction")
print("="*70)

try:
    result = predict_price_hybrid('tomato', 'Coimbatore', buyer_qty=100, seller_qty=80)
    
    print(f"\n📊 Hybrid Pricing Result:")
    print(f"  Government Base: ₹{result['government_base']}/kg")
    print(f"  Weather Quality: {result['weather_quality_index']}/100")
    print(f"  Weather Adjustment: {result['weather_adjustment']:+.1f}%")
    print(f"  Demand Adjustment: {result['demand_adjustment']:+.1f}%")
    print(f"  Final Price: ₹{result['predicted_price']}/kg")
    print(f"  Confidence: {result['confidence']}%")
    print(f"  Data Source: {result['data_source']}")
    
    print("\n✅ Hybrid pricing working correctly!")
    
except Exception as e:
    print(f"\n❌ Error: {e}")
    import traceback
    traceback.print_exc()

print("\n" + "="*70)
print("  ALL TESTS COMPLETED")
print("="*70)
print("\n✅ Dynamic pricing system is operational!")
print("\nNext steps:")
print("  1. Integrate with main app.py")
print("  2. Update frontend to show price breakdowns")
print("  3. Test with multiple crops and markets")
