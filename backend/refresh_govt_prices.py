#!/usr/bin/env python3
"""
Daily Government Price Refresh Cron Job
Run this script daily to refresh Tamil Nadu APMC government prices

Setup:
1. Make this file executable: chmod +x refresh_govt_prices.py
2. Add to crontab: crontab -e
3. Add line: 0 6 * * * /path/to/backend/refresh_govt_prices.py >> /path/to/logs/price_refresh.log 2>&1

This will run every day at 6:00 AM and log output
"""

import sys
import os
from datetime import datetime

# Add parent directory to path
sys.path.append(os.path.dirname(__file__))

# Load environment variables
from dotenv import load_dotenv
load_dotenv()

print(f"\n{'='*70}")
print(f"  GOVERNMENT PRICE REFRESH - {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
print(f"{'='*70}\n")

try:
    from dynamic_pricing import refresh_all_government_prices
    
    # List of markets to refresh
    markets = ['Coimbatore', 'Salem', 'Madurai', 'Erode', 'Tiruppur']
    
    print(f"Refreshing prices for {len(markets)} markets...")
    
    stats = refresh_all_government_prices(markets)
    
    print(f"\n📊 Refresh Statistics:")
    print(f"  ✅ Successful: {stats.get('success', 0)}")
    print(f"  ❌ Failed: {stats.get('failed', 0)}")
    print(f"  ⏭️  Skipped: {stats.get('skipped', 0)}")
    print(f"  📦 Total: {stats.get('total', 0)}")
    
    if stats.get('errors'):
        print(f"\n⚠️  Errors encountered:")
        for error in stats['errors']:
            print(f"  - {error}")
    
    print(f"\n✅ Price refresh completed successfully!")
    print(f"{'='*70}\n")
    
    sys.exit(0)
    
except ImportError as e:
    print(f"❌ Error: Dynamic pricing module not found")
    print(f"   {e}")
    print(f"\n   Make sure you're running this from the backend directory")
    sys.exit(1)
    
except Exception as e:
    print(f"❌ Error during price refresh: {e}")
    import traceback
    traceback.print_exc()
    sys.exit(1)
