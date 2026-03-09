import os
import sys
from dotenv import load_dotenv

def check_environment():
    print("🚀 FarmFresh Pre-Flight Check\n")
    
    # 1. Load Environment
    load_dotenv()
    print("✅ Environment Variables Loaded")

    # 2. Check Critical Keys
    required_keys = ['MONGO_URI', 'OPENWEATHERMAP_API_KEY', 'DATA_GOV_API_KEY']
    missing = []
    for key in required_keys:
        if not os.getenv(key):
            missing.append(key)
    
    if missing:
        print(f"❌ CRITICAL ERROR: Missing keys: {', '.join(missing)}")
        print("   -> Add them to your .env file")
        return False
    else:
        print("✅ Critical API Keys Present")

    # 3. Check MongoDB Connection
    try:
        from pymongo import MongoClient
        uri = os.getenv('MONGO_URI')
        client = MongoClient(uri, serverSelectionTimeoutMS=2000)
        client.admin.command('ping')
        print("✅ MongoDB Connection Successful")
    except ImportError:
         print("❌ Error: pymongo not installed")
    except Exception as e:
        print(f"❌ MongoDB Failed: {e}")
        return False

    # 4. Check ML Models
    if os.path.exists("ml_models"):
        print("✅ 'ml_models' directory found")
    else:
        print("⚠️ Warning: 'ml_models' directory missing")

    print("\n🎉 SYSTEM READY FOR LAUNCH!")
    return True

if __name__ == "__main__":
    if not check_environment():
        sys.exit(1)
