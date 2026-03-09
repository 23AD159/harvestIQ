# Dynamic Pricing System

This folder contains the **hybrid government + AI pricing system** that integrates Tamil Nadu APMC market data with weather-based adjustments.

## 📁 Folder Structure

```
dynamic_pricing/
├── __init__.py                      # Package initialization
├── government_price_service.py      # APMC API integration & caching
├── hybrid_price_predictor.py        # Hybrid pricing algorithm
└── README.md                        # This file
```

---

## 🎯 Purpose

Replace static base prices with **real-time Tamil Nadu government APMC market data** while maintaining AI-based weather and demand adjustments.

### Why Dynamic Pricing?

| Issue | Static System | Dynamic System |
|-------|--------------|----------------|
| **Accuracy** | ❌ Hardcoded prices drift from reality | ✅ Daily updates from govt. data |
| **Trust** | ❌ Users doubt AI prices | ✅ Govt. data builds credibility |
| **Market Alignment** | ❌ No connection to actual markets | ✅ Synced with TN APMC prices |
| **Volatility** | ⚠️ AI can overcompensate | ✅ Bounded to ±20% of govt. range |

---

## 🔧 How It Works

### 3-Tier Pricing Architecture

```
┌─────────────────────────────────────────────────┐
│  TIER 1: Tamil Nadu Government APMC Data       │
│  (Ground Truth - Daily Updates)                │
│  Source: data.gov.in API                       │
└─────────────────┬───────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────┐
│  TIER 2: AI Adjustment Layer                   │
│  - Weather Quality: ±15% max                   │
│  - Demand/Supply: ±10% max                     │
└─────────────────┬───────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────┐
│  TIER 3: Final Price with Confidence Bounds    │
│  (Government Price ± AI Adjustment)            │
│  Constrained to: Govt Range ±20%               │
└─────────────────────────────────────────────────┘
```

### Example Calculation

**Scenario**: Tomato in Coimbatore during monsoon

```
Step 1: Government Base Price
  - APMC Modal Price: ₹65/kg
  - APMC Range: ₹55-75/kg
  - Source: TN APMC (Updated: 2024-01-29)

Step 2: AI Adjustments
  - Weather Quality: 40/100 (heavy rain)
  - Weather Factor: 1.0 + ((100-40)/200)*0.3 = 1.09 (+9%)
  - After Weather: ₹65 × 1.09 = ₹70.85
  
  - Demand Ratio: 120 buyers / 80 sellers = 1.5
  - Demand Factor: 1.0 + min(max((1.5-1.0)*0.1, -0.1), 0.1) = 1.05 (+5%)
  - After Demand: ₹70.85 × 1.05 = ₹74.39

Step 3: Apply Bounds
  - Lower Bound: ₹55 × 0.8 = ₹44
  - Upper Bound: ₹75 × 1.2 = ₹90
  - ₹74.39 is within bounds ✓
  
Final Price: ₹74.39/kg
Confidence: 95% (data is fresh)
```

---

## 📦 Modules

### 1. `government_price_service.py`

**Purpose**: Fetch and cache Tamil Nadu APMC market prices

**Key Functions**:
- `fetch_apmc_prices(crop, market)` - Fetches from data.gov.in API
- `get_cached_government_price(crop, market)` - Returns cached price with TTL check
- `get_price_with_fallback(crop, market)` - Auto-fallback to static if API fails
- `refresh_all_government_prices()` - Batch refresh for cron jobs

**Features**:
- ✅ 24-hour cache TTL (govt prices update daily)
- ✅ MongoDB storage for price history
- ✅ Automatic fallback to static prices
- ✅ Rate limiting to respect API quotas

**Supported Markets**:
- Coimbatore, Pollachi, Tiruppur, Erode, Salem, Madurai, Karur, Dindigul

**Supported Crops**:
- Tomato, Onion, Potato, Carrot, Capsicum, Banana, Apple, Rice, Wheat, Cucumber, Watermelon, Papaya, Mango, Cauliflower, Spinach, Eggplant (Brinjal), Ginger

---

### 2. `hybrid_price_predictor.py`

**Purpose**: Combine government data with AI adjustments

**Key Function**:
```python
predict_price_hybrid(crop, city, buyer_qty, seller_qty, weather=None)
```

**Returns**:
```json
{
  "predicted_price": 74.39,
  "government_base": 65.00,
  "government_range": [55, 75],
  "data_source": "TN_APMC",
  "last_updated": "2024-01-29",
  "weather_adjustment": 9.0,
  "demand_adjustment": 5.0,
  "weather_quality_index": 40,
  "breakdown": {
    "base": 65.00,
    "after_weather": 70.85,
    "after_demand": 74.39,
    "final": 74.39,
    "bounds_applied": false,
    "lower_bound": 44.00,
    "upper_bound": 90.00
  },
  "confidence": 95
}
```

**Adjustment Logic**:
- **Weather**: `1.0 + ((100 - quality) / 200) * 0.3` (max ±15%)
- **Demand**: `1.0 + min(max((ratio - 1.0) * 0.1, -0.1), 0.1)` (max ±10%)
- **Bounds**: Final price constrained to `[govt_min * 0.8, govt_max * 1.2]`

---

## 🚀 Setup Instructions

### 1. Register for API Key

1. Visit [data.gov.in](https://data.gov.in/)
2. Click "Register" (free, takes 5 minutes)
3. Navigate to "API" section
4. Copy your API key

### 2. Configure Environment

Add to your `.env` file:
```bash
DATA_GOV_API_KEY=your_api_key_here
MONGO_URI=mongodb://localhost:27017/
```

### 3. Install Dependencies

```bash
pip install requests pymongo
```

### 4. Test the System

```bash
cd backend/dynamic_pricing
python hybrid_price_predictor.py
```

Expected output:
```
Testing Hybrid Price Predictor...
============================================================
Crop: tomato | City: Coimbatore
============================================================
Government Base Price: ₹65.00/kg
Government Range: ₹55.0 - ₹75.0
Data Source: TN_APMC
...
Final Predicted Price: ₹74.39/kg
Confidence: 95%
```

---

## 🔄 Integration with Existing System

### Option 1: Replace Existing `predict_price()`

Update `price_service.py`:
```python
from dynamic_pricing import predict_price_hybrid

def predict_price(crop, city, buyer_qty=10, seller_qty=10):
    return predict_price_hybrid(crop, city, buyer_qty, seller_qty)
```

### Option 2: Add New Endpoint (Recommended)

Keep existing static pricing and add new dynamic endpoint:
```python
@app.route('/predict_price_dynamic', methods=['POST'])
def predict_price_dynamic_endpoint():
    data = request.json
    result = predict_price_hybrid(
        crop=data.get('crop'),
        city=data.get('location'),
        buyer_qty=data.get('buyer_qty', 10),
        seller_qty=data.get('seller_qty', 10)
    )
    return jsonify(result)
```

---

## 📊 Database Schema

### Collection: `government_prices`

```json
{
  "_id": ObjectId,
  "crop": "tomato",
  "market": "Coimbatore",
  "min_price": 55.00,
  "max_price": 75.00,
  "modal_price": 65.00,
  "arrival_date": "2024-01-29",
  "source": "TN_APMC",
  "fetched_at": ISODate("2024-01-29T08:30:00Z"),
  "ttl": ISODate("2024-01-30T08:30:00Z")
}
```

**Indexes**:
- `{crop: 1, market: 1}` - Unique compound index
- `{ttl: 1}` - TTL index for automatic expiry

---

## 🔧 Maintenance

### Daily Cron Job (Recommended)

Refresh all government prices daily at 6 AM:

```bash
# crontab -e
0 6 * * * cd /path/to/backend && python -c "from dynamic_pricing import refresh_all_government_prices; refresh_all_government_prices()"
```

### Manual Refresh

```python
from dynamic_pricing import refresh_all_government_prices

stats = refresh_all_government_prices(['Coimbatore', 'Salem'])
print(f"Success: {stats['success']}, Failed: {stats['failed']}")
```

---

## 🐛 Troubleshooting

### Issue: "Government price service not available"

**Cause**: `DATA_GOV_API_KEY` not set or import failed

**Solution**:
1. Check `.env` file has `DATA_GOV_API_KEY=...`
2. Verify `government_price_service.py` exists in `dynamic_pricing/` folder
3. Check MongoDB is running

### Issue: Prices always show "STATIC_FALLBACK"

**Cause**: API key invalid or API rate limit exceeded

**Solution**:
1. Verify API key at [data.gov.in](https://data.gov.in/)
2. Check API quota (free tier: 1000 calls/day)
3. Review logs for API error messages

### Issue: Prices seem too high/low

**Cause**: Adjustment bounds may need tuning

**Solution**:
Adjust multipliers in `hybrid_price_predictor.py`:
```python
# Current: ±15% weather, ±10% demand
weather_factor = 1.0 + ((100.0 - quality) / 200.0) * 0.3  # Change 0.3 to 0.2 for ±10%
demand_factor = 1.0 + min(max((demand_ratio - 1.0) * 0.1, -0.1), 0.1)  # Change 0.1 to 0.05 for ±5%
```

---

## 📈 Future Enhancements

1. **Machine Learning Model**: Train on historical govt + weather data
2. **Multi-Market Aggregation**: Average prices across multiple APMC markets
3. **Price Forecasting**: Predict next week's prices using time series
4. **Anomaly Detection**: Flag unusual price spikes/drops
5. **Blockchain Integration**: Immutable price history on-chain

---

## 📝 License

Part of the FarmFresh project. See main project LICENSE.

---

## 👥 Contributors

- **Yamuna Shri.T** - Initial implementation
- **Antigravity AI** - Architecture and integration

---

**Last Updated**: 2024-01-29
