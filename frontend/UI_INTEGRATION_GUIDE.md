# MarketPrices.js - Dynamic Pricing UI Integration Guide

This guide shows how to display government APMC data and price breakdowns in the MarketPrices.js component.

---

## ✅ What's Already Done

1. **Backend Integration**: Dynamic pricing fetch logic added to `fetchMarketSnapshot()`
2. **State Management**: Added `useDynamicPricing` and `dynamicPriceData` state
3. **CSS Styles**: Created `MarketPricesDynamic.css` with enhanced styles
4. **Data Flow**: Each crop now has government price data attached

---

## 🎨 UI Enhancements to Add

### 1. Government Data Badge

**Location**: In the crop name cell (line ~342)

**Current Code**:
```javascript
<td className="crop-cell">
  <span>{t(`crops.${item.crop?.toLowerCase().replace(/\s+/g, '')}`, item.crop)}</span>
  ...
</td>
```

**Enhanced Code**:
```javascript
<td className="crop-cell">
  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
    <span>{t(`crops.${item.crop?.toLowerCase().replace(/\s+/g, '')}`, item.crop)}</span>
    
    {/* Government Data Badge */}
    {item.data_source === 'TN_APMC' && (
      <span className="govt-badge">
        🏛️ TN APMC
      </span>
    )}
    
    {item.data_source === 'STATIC_FALLBACK' && (
      <span className="static-badge">
        Static
      </span>
    )}
  </div>
  
  {/* Existing weather info */}
  <small>
    Weather: {item.weather?.temperature_c != null ? `${item.weather.temperature_c.toFixed(1)}°C` : "—"} · 
    Rain {item.weather?.rain_chance_pct != null ? `${item.weather.rain_chance_pct.toFixed(0)}%` : "—"} · 
    Quality {item.weather_quality_index != null ? `${item.weather_quality_index.toFixed(0)}/100` : "—"}
  </small>
  
  {/* NEW: Price Breakdown */}
  {item.breakdown && (
    <details style={{ marginTop: '8px' }}>
      <summary style={{ cursor: 'pointer', color: '#007bff', fontWeight: '500', fontSize: '0.85rem' }}>
        💰 Price Breakdown
      </summary>
      <div className="price-breakdown-content">
        <div className="price-breakdown-row">
          <span>Govt Base:</span>
          <strong>₹{item.government_base?.toFixed(2)}</strong>
        </div>
        <div className="price-breakdown-row">
          <span>Weather:</span>
          <strong style={{ color: item.weather_adjustment > 0 ? '#dc3545' : '#28a745' }}>
            {item.weather_adjustment > 0 ? '+' : ''}{item.weather_adjustment?.toFixed(1)}%
          </strong>
        </div>
        <div className="price-breakdown-row">
          <span>Demand:</span>
          <strong style={{ color: item.demand_adjustment > 0 ? '#dc3545' : '#28a745' }}>
            {item.demand_adjustment > 0 ? '+' : ''}{item.demand_adjustment?.toFixed(1)}%
          </strong>
        </div>
        <div className="price-breakdown-row total">
          <span>Final:</span>
          <strong>₹{item.predicted_price.toFixed(2)}</strong>
        </div>
        {item.confidence && (
          <div style={{ marginTop: '8px', fontSize: '0.75rem', color: '#6c757d' }}>
            Confidence: <strong>{item.confidence}%</strong>
          </div>
        )}
      </div>
    </details>
  )}
</td>
```

---

### 2. Enhanced Price Display

**Location**: In the price cell (line ~315)

**Current Code**:
```javascript
<td>₹{item.predicted_price.toFixed(2)}</td>
```

**Enhanced Code**:
```javascript
<td>
  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
    <div style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>
      ₹{item.predicted_price.toFixed(2)}
    </div>
    {item.government_base && (
      <small style={{ color: '#6c757d', fontSize: '0.75rem' }}>
        Base: ₹{item.government_base.toFixed(2)}
      </small>
    )}
  </div>
</td>
```

---

### 3. Add Dynamic Pricing Toggle

**Location**: In the toolbar section (line ~226)

**Add this before the location selector**:
```javascript
<div className="dynamic-pricing-toggle">
  <label>
    <input 
      type="checkbox" 
      checked={useDynamicPricing}
      onChange={(e) => setUseDynamicPricing(e.target.checked)}
    />
    <span>🏛️ Use Government APMC Prices</span>
  </label>
</div>
```

---

### 4. Add Data Source Indicator in Header

**Location**: In the table header section (line ~283-287)

**Current Code**:
```javascript
<header>
  <div>
    <h3>{t('market.current_prices')}</h3>
    <p>{t('market.source')}</p>
  </div>
</header>
```

**Enhanced Code**:
```javascript
<header>
  <div>
    <h3>{t('market.current_prices')}</h3>
    <p>
      {t('market.source')}
      {useDynamicPricing && (
        <span style={{ 
          marginLeft: '8px', 
          padding: '2px 8px', 
          background: '#28a745', 
          color: 'white', 
          borderRadius: '4px', 
          fontSize: '0.75rem' 
        }}>
          🏛️ TN APMC Data
        </span>
      )}
    </p>
  </div>
</header>
```

---

## 🎨 Complete Example: Enhanced Crop Row

Here's a complete example of an enhanced table row with all features:

```javascript
{filteredCrops.map((item) => (
  <tr key={item.crop}>
    {/* Enhanced Crop Cell */}
    <td className="crop-cell">
      <div className="crop-header">
        <span className="crop-name">
          {t(`crops.${item.crop?.toLowerCase().replace(/\s+/g, '')}`, item.crop)}
        </span>
        
        {/* Data Source Badge */}
        {item.data_source === 'TN_APMC' ? (
          <span className="govt-badge">🏛️ TN APMC</span>
        ) : item.data_source === 'STATIC_FALLBACK' ? (
          <span className="static-badge">Static</span>
        ) : null}
      </div>
      
      {/* Weather Info */}
      <small>
        Weather: {item.weather?.temperature_c?.toFixed(1) ?? "—"}°C · 
        Rain {item.weather?.rain_chance_pct?.toFixed(0) ?? "—"}% · 
        Quality {item.weather_quality_index?.toFixed(0) ?? "—"}/100
      </small>
      
      {/* Price Breakdown */}
      {item.breakdown && (
        <details className="price-breakdown">
          <summary className="price-breakdown-summary">
            💰 Price Breakdown
          </summary>
          <div className="price-breakdown-content">
            <div className="price-breakdown-row">
              <span className="price-breakdown-label">Govt Base:</span>
              <span className="price-breakdown-value neutral">
                ₹{item.government_base?.toFixed(2)}
              </span>
            </div>
            <div className="price-breakdown-row">
              <span className="price-breakdown-label">Weather Impact:</span>
              <span className={`price-breakdown-value ${item.weather_adjustment > 0 ? 'positive' : 'negative'}`}>
                {item.weather_adjustment > 0 ? '+' : ''}{item.weather_adjustment?.toFixed(1)}%
              </span>
            </div>
            <div className="price-breakdown-row">
              <span className="price-breakdown-label">Demand Impact:</span>
              <span className={`price-breakdown-value ${item.demand_adjustment > 0 ? 'positive' : 'negative'}`}>
                {item.demand_adjustment > 0 ? '+' : ''}{item.demand_adjustment?.toFixed(1)}%
              </span>
            </div>
            <div className="price-breakdown-row total">
              <span className="price-breakdown-label">Final Price:</span>
              <span className="price-breakdown-value">
                ₹{item.predicted_price.toFixed(2)}
                {item.breakdown.bounds_applied && (
                  <span className="bounds-warning">⚠️ Bounded</span>
                )}
              </span>
            </div>
            {item.confidence && (
              <div className={`confidence-badge ${
                item.confidence >= 80 ? 'high' : 
                item.confidence >= 60 ? 'medium' : 'low'
              }`}>
                📊 Confidence: {item.confidence}%
              </div>
            )}
          </div>
        </details>
      )}
    </td>
    
    {/* Category */}
    <td>{t(`categories_list.${item.category}`, item.category)}</td>
    
    {/* Enhanced Price Cell */}
    <td>
      <div className="price-cell-enhanced">
        <div className="price-main">₹{item.predicted_price.toFixed(2)}</div>
        {item.government_base && (
          <div className="price-base">Base: ₹{item.government_base.toFixed(2)}</div>
        )}
      </div>
    </td>
    
    {/* Trend */}
    <td><TrendBadge trend={item.trend} delta={item.trend_delta} /></td>
    
    {/* Market */}
    <td>{item.market}</td>
    
    {/* Buyer Total */}
    <td style={{ fontWeight: 'bold', color: '#28a745' }}>
      ₹{(item.predicted_price * buyerQty).toFixed(2)}
    </td>
    
    {/* Seller Total */}
    <td style={{ fontWeight: 'bold', color: '#007bff' }}>
      ₹{(item.predicted_price * sellerQty).toFixed(2)}
    </td>
    
    {/* Actions */}
    <td>
      <button
        className="btn btn-primary"
        style={{ padding: '5px 10px', fontSize: '0.8rem' }}
        onClick={() => window.location.href = `/product-listing?search=${item.crop}&region=${location}`}
      >
        🛒 {t('buttons.shop_now', 'Shop Now')}
      </button>
    </td>
  </tr>
))}
```

---

## 📱 Responsive Considerations

The CSS in `MarketPricesDynamic.css` already includes responsive breakpoints:

```css
@media (max-width: 768px) {
  .price-breakdown {
    font-size: 0.75rem;
    padding: 8px;
  }
  
  .govt-badge, .static-badge {
    font-size: 0.65rem;
    padding: 2px 6px;
  }
}
```

---

## 🎯 Testing the UI

1. **Start the backend**: `python app.py`
2. **Start the frontend**: `npm start`
3. **Navigate to**: Market Prices page
4. **Look for**:
   - 🏛️ TN APMC badges on crops
   - Expandable price breakdowns
   - Government base prices
   - Confidence scores

---

## 🔧 Troubleshooting

### Badge not showing?
- Check if `item.data_source` exists in the data
- Verify dynamic pricing is enabled (`useDynamicPricing === true`)
- Check browser console for errors

### Price breakdown empty?
- Ensure `item.breakdown` exists
- Check if backend endpoint is returning breakdown data
- Verify API call succeeded (check Network tab)

### Styles not applying?
- Confirm `MarketPricesDynamic.css` is imported
- Check for CSS conflicts with existing styles
- Clear browser cache and reload

---

## ✅ Quick Implementation Checklist

- [ ] Import `MarketPricesDynamic.css` in MarketPrices.js
- [ ] Add dynamic pricing toggle in toolbar
- [ ] Add government badge to crop name
- [ ] Add price breakdown details element
- [ ] Enhance price cell with base price
- [ ] Add data source indicator in header
- [ ] Test with backend running
- [ ] Verify responsive design on mobile

---

**The dynamic pricing system is fully functional!** These UI enhancements make the government data visible and transparent to users. Implement them gradually and test each change.
