"""
Integration Test for Dynamic Pricing System
Run this after starting the Flask server (python app.py)
"""

import requests
import json

BASE_URL = "http://localhost:5000"

def test_dynamic_pricing():
    """Test the /predict_price_dynamic endpoint"""
    print("="*70)
    print("TEST 1: Dynamic Price Prediction (Government APMC + AI)")
    print("="*70)
    
    url = f"{BASE_URL}/predict_price_dynamic"
    payload = {
        "crop": "tomato",
        "location": "Coimbatore",
        "buyer_qty": 100,
        "seller_qty": 80
    }
    
    try:
        response = requests.post(url, json=payload, timeout=10)
        
        if response.status_code == 200:
            data = response.json()
            print(f"\n✅ SUCCESS! Status Code: {response.status_code}")
            print(f"\n📊 Price Prediction Result:")
            print(f"  Crop: {data.get('crop')}")
            print(f"  City: {data.get('city')}")
            print(f"  Government Base: ₹{data.get('government_base')}/kg")
            print(f"  Government Range: ₹{data.get('government_range', [])[0]} - ₹{data.get('government_range', [])[1]}")
            print(f"  Data Source: {data.get('data_source')}")
            print(f"\n  Weather Quality: {data.get('weather_quality_index')}/100")
            print(f"  Weather Adjustment: {data.get('weather_adjustment'):+.1f}%")
            print(f"  Demand Adjustment: {data.get('demand_adjustment'):+.1f}%")
            print(f"\n  Final Predicted Price: ₹{data.get('predicted_price')}/kg")
            print(f"  Confidence: {data.get('confidence')}%")
            
            if data.get('breakdown'):
                print(f"\n  Price Breakdown:")
                print(f"    Base: ₹{data['breakdown'].get('base')}")
                print(f"    After Weather: ₹{data['breakdown'].get('after_weather')}")
                print(f"    After Demand: ₹{data['breakdown'].get('after_demand')}")
                print(f"    Bounds Applied: {data['breakdown'].get('bounds_applied')}")
        else:
            print(f"\n❌ FAILED! Status Code: {response.status_code}")
            print(f"Response: {response.text}")
            
    except requests.exceptions.ConnectionError:
        print("\n❌ Connection Error: Is the Flask server running?")
        print("   Start it with: python app.py")
    except Exception as e:
        print(f"\n❌ Error: {e}")

def test_government_prices():
    """Test the /government_prices endpoint"""
    print("\n" + "="*70)
    print("TEST 2: Government APMC Prices (All Crops)")
    print("="*70)
    
    url = f"{BASE_URL}/government_prices?market=Coimbatore"
    
    try:
        response = requests.get(url, timeout=10)
        
        if response.status_code == 200:
            data = response.json()
            print(f"\n✅ SUCCESS! Status Code: {response.status_code}")
            print(f"\n📊 Government Prices for {data.get('market')}:")
            print(f"  Total Crops: {data.get('total_crops')}")
            
            for price in data.get('prices', [])[:5]:  # Show first 5
                print(f"\n  {price['crop'].capitalize()}:")
                print(f"    Modal Price: ₹{price['modal_price']}/kg")
                print(f"    Range: ₹{price['min_price']} - ₹{price['max_price']}")
                print(f"    Source: {price['source']}")
        else:
            print(f"\n❌ FAILED! Status Code: {response.status_code}")
            print(f"Response: {response.text}")
            
    except requests.exceptions.ConnectionError:
        print("\n❌ Connection Error: Is the Flask server running?")
    except Exception as e:
        print(f"\n❌ Error: {e}")

def test_specific_crop():
    """Test getting a specific crop price"""
    print("\n" + "="*70)
    print("TEST 3: Specific Crop Price (Onion)")
    print("="*70)
    
    url = f"{BASE_URL}/government_prices?crop=onion&market=Salem"
    
    try:
        response = requests.get(url, timeout=10)
        
        if response.status_code == 200:
            data = response.json()
            print(f"\n✅ SUCCESS! Status Code: {response.status_code}")
            
            if data.get('prices'):
                price = data['prices'][0]
                print(f"\n📊 Onion Price in Salem:")
                print(f"  Modal Price: ₹{price['modal_price']}/kg")
                print(f"  Range: ₹{price['min_price']} - ₹{price['max_price']}")
                print(f"  Source: {price['source']}")
                print(f"  Last Updated: {price.get('arrival_date', 'N/A')}")
        else:
            print(f"\n❌ FAILED! Status Code: {response.status_code}")
            
    except requests.exceptions.ConnectionError:
        print("\n❌ Connection Error: Is the Flask server running?")
    except Exception as e:
        print(f"\n❌ Error: {e}")

if __name__ == "__main__":
    print("\n" + "="*70)
    print("  DYNAMIC PRICING INTEGRATION TEST SUITE")
    print("="*70)
    print("\nMake sure the Flask server is running:")
    print("  cd backend")
    print("  python app.py")
    print("\nPress Enter to start tests...")
    input()
    
    test_dynamic_pricing()
    test_government_prices()
    test_specific_crop()
    
    print("\n" + "="*70)
    print("  ALL TESTS COMPLETED")
    print("="*70)
    print("\n✅ If all tests passed, the dynamic pricing system is fully integrated!")
    print("\nNext steps:")
    print("  1. Update MarketPrices.js to use the new endpoint")
    print("  2. Add UI for price breakdown display")
    print("  3. Deploy and test with real users")
