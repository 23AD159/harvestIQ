"""
Simple API Key Verification
"""
import os
from dotenv import load_dotenv

# Load .env file
env_path = os.path.join(os.path.dirname(__file__), '.env')
load_dotenv(env_path)

api_key = os.getenv('DATA_GOV_API_KEY')

print("="*60)
print("DATA.GOV.IN API KEY VERIFICATION")
print("="*60)

if api_key:
    print(f"\n✅ API Key Found!")
    print(f"   Key: {api_key[:20]}...{api_key[-10:]}")
    print(f"   Length: {len(api_key)} characters")
    print("\n✅ Configuration successful!")
    print("\nThe dynamic pricing system is now ready to fetch")
    print("real Tamil Nadu APMC government market prices.")
else:
    print("\n❌ API Key NOT found")
    print("   Please check backend/.env file")

print("="*60)
