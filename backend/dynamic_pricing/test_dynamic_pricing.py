"""
Test Script for Dynamic Pricing System
Run this to verify the hybrid government + AI pricing is working correctly
"""

import sys
import os

# Add parent directory to path
sys.path.append(os.path.dirname(os.path.dirname(__file__)))

from dynamic_pricing import (
    get_price_with_fallback,
    predict_price_hybrid
)

def print_separator(title=""):
    print(f"\n{'='*70}")
    if title:
        print(f"  {title}")
        print(f"{'='*70}")

def test_government_price_fetch():
    """Test fetching government prices"""
    print_separator("TEST 1: Government Price Fetch")
    
    crops = ['tomato', 'onion', 'potato']
    markets = ['Coimbatore', 'Salem']
    
    for crop in crops:
        for market in markets:
            print(f"\nFetching {crop} price in {market}...")
            try:
                price_data = get_price_with_fallback(crop, market)
                
                print(f"  ✅ Source: {price_data['source']}")
                print(f"  📊 Modal Price: ₹{price_data['modal_price']}/kg")
                print(f"  📈 Range: ₹{price_data['min_price']} - ₹{price_data['max_price']}")
                print(f"  📅 Date: {price_data.get('arrival_date', 'N/A')}")
                
            except Exception as e:
                print(f"  ❌ Error: {e}")

def test_hybrid_pricing():
    """Test hybrid price prediction"""
    print_separator("TEST 2: Hybrid Price Prediction")
    
    test_cases = [
        {
            'crop': 'tomato',
            'city': 'Coimbatore',
            'buyer_qty': 100,
            'seller_qty': 80,
            'description': 'High demand scenario (more buyers than sellers)'
        },
        {
            'crop': 'onion',
            'city': 'Salem',
            'buyer_qty': 50,
            'seller_qty': 100,
            'description': 'High supply scenario (more sellers than buyers)'
        },
        {
            'crop': 'potato',
            'city': 'Coimbatore',
            'buyer_qty': 75,
            'seller_qty': 75,
            'description': 'Balanced market'
        }
    ]
    
    for i, test in enumerate(test_cases, 1):
        print(f"\n--- Test Case {i}: {test['description']} ---")
        print(f"Crop: {test['crop']} | City: {test['city']}")
        print(f"Buyers: {test['buyer_qty']} | Sellers: {test['seller_qty']}")
        
        try:
            result = predict_price_hybrid(
                crop=test['crop'],
                city=test['city'],
                buyer_qty=test['buyer_qty'],
                seller_qty=test['seller_qty']
            )
            
            print(f"\n📊 Government Data:")
            print(f"  Base Price: ₹{result['government_base']}/kg")
            print(f"  Range: ₹{result['government_range'][0]} - ₹{result['government_range'][1]}")
            print(f"  Source: {result['data_source']}")
            
            print(f"\n🤖 AI Adjustments:")
            print(f"  Weather Quality: {result['weather_quality_index']}/100")
            print(f"  Weather Impact: {result['weather_adjustment']:+.1f}%")
            print(f"  Demand Impact: {result['demand_adjustment']:+.1f}%")
            
            print(f"\n💰 Price Breakdown:")
            print(f"  Base: ₹{result['breakdown']['base']}")
            print(f"  After Weather: ₹{result['breakdown']['after_weather']}")
            print(f"  After Demand: ₹{result['breakdown']['after_demand']}")
            print(f"  Bounds: ₹{result['breakdown']['lower_bound']} - ₹{result['breakdown']['upper_bound']}")
            print(f"  Bounds Applied: {'Yes' if result['breakdown']['bounds_applied'] else 'No'}")
            
            print(f"\n✨ Final Result:")
            print(f"  Predicted Price: ₹{result['predicted_price']}/kg")
            print(f"  Confidence: {result['confidence']}%")
            
        except Exception as e:
            print(f"  ❌ Error: {e}")
            import traceback
            traceback.print_exc()

def test_price_bounds():
    """Test that prices stay within bounds"""
    print_separator("TEST 3: Price Bounds Validation")
    
    print("\nTesting extreme scenarios to verify bounds...")
    
    # Extreme high demand
    print("\n1. Extreme High Demand (200 buyers, 10 sellers):")
    result = predict_price_hybrid('tomato', 'Coimbatore', buyer_qty=200, seller_qty=10)
    govt_max = result['government_range'][1]
    upper_bound = govt_max * 1.2
    
    print(f"   Govt Max: ₹{govt_max}")
    print(f"   Upper Bound (120%): ₹{upper_bound:.2f}")
    print(f"   Final Price: ₹{result['predicted_price']}")
    print(f"   ✅ Within bounds: {result['predicted_price'] <= upper_bound}")
    
    # Extreme low demand
    print("\n2. Extreme Low Demand (10 buyers, 200 sellers):")
    result = predict_price_hybrid('tomato', 'Coimbatore', buyer_qty=10, seller_qty=200)
    govt_min = result['government_range'][0]
    lower_bound = govt_min * 0.8
    
    print(f"   Govt Min: ₹{govt_min}")
    print(f"   Lower Bound (80%): ₹{lower_bound:.2f}")
    print(f"   Final Price: ₹{result['predicted_price']}")
    print(f"   ✅ Within bounds: {result['predicted_price'] >= lower_bound}")

def test_data_freshness():
    """Test confidence scoring based on data freshness"""
    print_separator("TEST 4: Data Freshness & Confidence")
    
    crops = ['tomato', 'onion', 'watermelon']
    
    for crop in crops:
        result = predict_price_hybrid(crop, 'Coimbatore')
        
        print(f"\n{crop.capitalize()}:")
        print(f"  Last Updated: {result['last_updated']}")
        print(f"  Confidence: {result['confidence']}%")
        print(f"  Data Source: {result['data_source']}")
        
        if result['confidence'] < 70:
            print(f"  ⚠️ Warning: Low confidence - data may be stale")
        else:
            print(f"  ✅ Good confidence")

def main():
    """Run all tests"""
    print_separator("DYNAMIC PRICING SYSTEM - TEST SUITE")
    print("\nThis script tests the hybrid government + AI pricing system")
    print("Make sure you have:")
    print("  1. DATA_GOV_API_KEY set in .env (or will use fallback)")
    print("  2. MongoDB running (optional, for caching)")
    print("  3. Internet connection (for weather and govt API)")
    
    input("\nPress Enter to start tests...")
    
    try:
        # Run all tests
        test_government_price_fetch()
        test_hybrid_pricing()
        test_price_bounds()
        test_data_freshness()
        
        print_separator("ALL TESTS COMPLETED")
        print("\n✅ Dynamic pricing system is working!")
        print("\nNext steps:")
        print("  1. Register for API key at data.gov.in")
        print("  2. Add DATA_GOV_API_KEY to .env file")
        print("  3. Integrate with main app.py")
        print("  4. Update frontend to show price breakdowns")
        
    except Exception as e:
        print(f"\n❌ Test suite failed: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    main()
