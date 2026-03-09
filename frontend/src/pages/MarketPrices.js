import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { useTranslation } from 'react-i18next';
import config from "../config";
import "./MarketPrices.css";
import "./MarketPricesDynamic.css";
import { getCityList } from "../config/citiesConfig";

const REFRESH_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes for weather-based updates
const CITY_LIST = getCityList();

const TrendBadge = ({ trend, delta }) => {
  const { i18n } = useTranslation();
  if (!trend) return null;
  const arrow = trend === "rising" ? "📈" : trend === "falling" ? "📉" : "⏸️";

  // Use i18n.language to check current language
  const displayLabel = i18n.language === 'ta' ?
    (trend === "rising" ? "உயர்வு" : trend === "falling" ? "குறைவு" : "சீரானது") :
    (trend.charAt(0).toUpperCase() + trend.slice(1));

  return (
    <span className={`trend-badge trend-badge--${trend}`}>
      {arrow} {displayLabel}
      {typeof delta === "number" ? ` (${delta > 0 ? "+" : ""}${delta.toFixed(2)})` : ""}
    </span>
  );
};

const SurplusBadge = ({ isSurplus }) => {
  if (!isSurplus) return null;
  return (
    <span className="badge badge-warning ml-2" style={{ fontSize: '0.7rem', backgroundColor: '#fff3cd', color: '#856404', padding: '2px 6px', borderRadius: '4px', border: '1px solid #ffeeba', marginTop: '4px', display: 'inline-block' }} title="High supply detected! Buying supports farmers.">
      🚜 Bumper Harvest
    </span>
  );
};

// PHASE 3: FARMER PROTECTION UI
const FairPriceBadge = ({ isFair, isMspTriggered }) => {
  if (!isFair && !isMspTriggered) return null;
  return (
    <span className="badge badge-success ml-2" style={{ fontSize: '0.7rem', backgroundColor: '#d4edda', color: '#155724', padding: '2px 6px', borderRadius: '4px', border: '1px solid #c3e6cb' }} title="This price ensures fair wages for farmers">
      ✅ Fair Trade
    </span>
  );
};

const SmartForecast = ({ trend }) => {
  if (!trend) return null;
  const isRising = trend === "rising" || trend === "strongly_rising";
  const text = isRising ? "Buy Now to Save" : "Pre-book Fresh";
  const icon = isRising ? "⚡" : "📅";
  const color = isRising ? "#e67e22" : "#3498db";

  return (
    <div style={{ fontSize: '0.75rem', fontWeight: 'bold', color: color, marginTop: '2px' }}>
      {icon} {text}
    </div>
  );
};

const MarketPrices = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [location, setLocation] = useState(CITY_LIST[0]);
  const [availableLocations, setAvailableLocations] = useState(CITY_LIST);
  const [buyerQty, setBuyerQty] = useState(1);
  const [sellerQty, setSellerQty] = useState(7);
  const [categoryFilter, setCategoryFilter] = useState("All Categories");
  const [cropFilter, setCropFilter] = useState("All Crops");
  const [sortBy, setSortBy] = useState("default"); // New Sort State
  const [searchQuery, setSearchQuery] = useState("");
  const [marketData, setMarketData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [datasetMeta, setDatasetMeta] = useState(null);
  const [weatherSnapshot, setWeatherSnapshot] = useState({});
  const [lastUpdated, setLastUpdated] = useState(null);
  const [isLoadingSnapshot, setIsLoadingSnapshot] = useState(false);
  const [snapshotError, setSnapshotError] = useState(null);
  const [useDynamicPricing] = useState(true);



  const fetchMarketSnapshot = useCallback(async () => {
    setIsLoading(true);
    setError("");

    try {
      // Fetch market prices from actual database products
      const response = await axios.get(config.endpoints.marketPrices, {
        params: {
          region: location,
          buyer_qty: buyerQty,
          seller_qty: sellerQty
        },
        timeout: 10000
      });

      if (response.data.success) {
        let cropsData = response.data.crops || [];

        // Fetch dynamic pricing for each crop if enabled
        if (useDynamicPricing && config.endpoints.predictPriceDynamic) {
          await Promise.all(cropsData.map(async (crop) => {
            try {
              const dynamicResponse = await axios.post(config.endpoints.predictPriceDynamic, {
                crop: crop.crop,
                location: location,
                buyer_qty: buyerQty,
                seller_qty: sellerQty,
                use_ml: true,
                quality_grade: "premium"
              }, { timeout: 8000 });

              if (dynamicResponse.data?.success) {
                Object.assign(crop, dynamicResponse.data);
                if (dynamicResponse.data.ml_forecasting?.trend) {
                  crop.price_trend = dynamicResponse.data.ml_forecasting.trend;
                }
              }
            } catch (err) {
              console.warn(`Dynamic pricing failed for ${crop.crop}`);
            }
          }));
        }

        // Calculate summary stats
        const summary = {
          crops_tracked: cropsData.length,
          prices_rising: cropsData.filter(c => c.trend === "rising").length,
          prices_falling: cropsData.filter(c => c.trend === "falling").length,
          prices_stable: cropsData.filter(c => c.trend === "stable").length
        };

        setMarketData({
          crops: cropsData,
          summary,
          last_updated: new Date().toISOString(),
          weather_snapshot: weatherSnapshot
        });

        setDatasetMeta({
          total_products: response.data.total_products,
          unique_crops: response.data.unique_crops,
          region: response.data.region
        });
        setError("");
      } else {
        setError(response.data.message || `No products available in ${location}`);
        setMarketData({
          crops: [],
          summary: { crops_tracked: 0, prices_rising: 0, prices_falling: 0, prices_stable: 0 }
        });
      }
    } catch (err) {
      console.error("Market price fetch failed:", err);
      setError("Unable to refresh live prices right now. Please try again in a minute.");
      setMarketData({
        crops: [],
        summary: { crops_tracked: 0, prices_rising: 0, prices_falling: 0, prices_stable: 0 }
      });
    } finally {
      setIsLoading(false);
    }
  }, [location, buyerQty, sellerQty, weatherSnapshot, useDynamicPricing]);



  useEffect(() => {
    fetchMarketSnapshot();
    const interval = setInterval(fetchMarketSnapshot, REFRESH_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [fetchMarketSnapshot]);

  const categories = useMemo(() => {
    const base = ["All Categories"];
    if (!marketData?.crops) return base;
    const unique = Array.from(new Set(marketData.crops.map((item) => item.category)));
    return base.concat(unique);
  }, [marketData]);

  const availableCrops = useMemo(() => {
    const base = ["All Crops"];
    if (!marketData?.crops) return base;
    const unique = Array.from(new Set(marketData.crops.map((item) => item.crop)));
    return base.concat(unique.sort());
  }, [marketData]);

  const filteredCrops = useMemo(() => {
    if (!marketData?.crops) return [];
    const result = marketData.crops.filter((item) => {
      const matchesCategory = categoryFilter === "All Categories" || item.category === categoryFilter;
      const matchesCrop = cropFilter === "All Crops" || item.crop === cropFilter;
      const matchesSearch = searchQuery === "" ||
        item.crop.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.farmer_name || item.market || "").toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesCrop && matchesSearch;
    });

    // Agile Sprint 2: Sorting Logic
    if (sortBy === "price_asc") {
      result.sort((a, b) => a.predicted_price - b.predicted_price);
    } else if (sortBy === "price_desc") {
      result.sort((a, b) => b.predicted_price - a.predicted_price);
    } else if (sortBy === "freshness") {
      // Sort by Quality (Premium first)
      result.sort((a, b) => {
        const gradeA = a.quality_grade === "premium" ? 2 : (a.quality_grade === "economy" ? 0 : 1);
        const gradeB = b.quality_grade === "premium" ? 2 : (b.quality_grade === "economy" ? 0 : 1);
        return gradeB - gradeA;
      });
    }

    return result;
  }, [marketData, categoryFilter, cropFilter, searchQuery, sortBy]);

  useEffect(() => {
    let mounted = true;
    const fetchSnapshot = async () => {
      setIsLoadingSnapshot(true);
      setSnapshotError(null);
      try {
        const res = await fetch(config.endpoints.weatherSnapshot);
        if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
        const json = await res.json();
        console.log("weather_snapshot response:", json); // debug log
        // normalize available locations
        if (Array.isArray(json.available_locations) && json.available_locations.length > 0) {
          if (mounted) {
            setAvailableLocations(json.available_locations);
            // only set default once if location is empty
            if (!location) setLocation(prev => prev || json.available_locations[0]);
          }
        }
        // build map city -> weather
        const map = {};
        if (Array.isArray(json.locations)) {
          json.locations.forEach(l => {
            const cityName = l?.city;
            const weather = l?.weather ?? null;
            if (cityName) map[cityName] = weather;
          });
        }
        if (mounted) {
          setWeatherSnapshot(map);
          setLastUpdated(json.dataset_meta?.last_refreshed ?? json.generated_at ?? new Date().toISOString());
        }
      } catch (err) {
        console.error("Failed to load weather snapshot:", err);
        if (mounted) setSnapshotError(err.message || "Network error");
      } finally {
        if (mounted) setIsLoadingSnapshot(false);
      }
    };

    fetchSnapshot();
    const t = setInterval(fetchSnapshot, 60 * 1000); // refresh during dev
    return () => { mounted = false; clearInterval(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const currentWeather = location ? (weatherSnapshot[location] || null) : null;

  const lastUpdatedDate = marketData?.last_updated ? new Date(marketData.last_updated) : null;
  const primaryWeather = marketData?.weather_snapshot?.[location] || {};
  const qualityIndex = primaryWeather?.weather_quality_index;

  return (
    <div className="market-page">
      <section className="market-hero">
        <div>
          <p className="hero-kicker">{t('market.subtitle')}</p>
          <h1>{t('market.title')}</h1>
          <p className="hero-subtitle">
            {t('market.subtitle_desc')}
          </p>
        </div>
        <div className="hero-weather">
          <p className="hero-weather__title">{location}</p>
          <h3>{primaryWeather?.temperature_c != null ? `${primaryWeather.temperature_c.toFixed(1)}°C` : "—"}</h3>
          <span>Rain chance {primaryWeather?.rain_chance_pct != null ? `${primaryWeather.rain_chance_pct.toFixed(0)}%` : "—"}</span>
          <span>Weather quality {qualityIndex != null ? `${qualityIndex.toFixed(0)}/100` : "—"}</span>
          <div style={{ fontSize: '0.65rem', opacity: 0.8, marginTop: '8px', borderTop: '1px solid rgba(255,255,255,0.2)', paddingTop: '4px' }}>
            🛰️ Source: Open-Meteo AgriGrid
          </div>
        </div>
      </section>

      <section className="market-stats">
        <div className="stat-card">
          <p className="stat-label">{t('market.crops_tracked')}</p>
          <h2>{marketData?.summary?.crops_tracked ?? "—"}</h2>
        </div>
        <div className="stat-card">
          <p className="stat-label">{t('market.prices_rising')}</p>
          <h2>{marketData?.summary?.prices_rising ?? "—"}</h2>
        </div>
        <div className="stat-card">
          <p className="stat-label">{t('market.prices_falling')}</p>
          <h2>{marketData?.summary?.prices_falling ?? "—"}</h2>
        </div>
        <div className="stat-card">
          <p className="stat-label">{t('market.prices_stable')}</p>
          <h2>{marketData?.summary?.prices_stable ?? "—"}</h2>
        </div>
      </section>

      <section className="market-toolbar">
        <div className="toolbar-inputs">
          <label>
            {t('market.market_location')}
            <select value={location} onChange={(e) => setLocation(e.target.value)}>
              {(availableLocations.length ? availableLocations : CITY_LIST).map((loc) => (
                <option key={loc} value={loc}>{loc}</option>
              ))}
            </select>
          </label>
          <label>
            {t('market.buyer_qty')}
            <input type="number" min="1" value={buyerQty} onChange={(e) => setBuyerQty(Math.max(1, Number(e.target.value) || 1))} />
          </label>
          <label>
            {t('market.seller_qty')}
            <input type="number" min="1" value={sellerQty} onChange={(e) => setSellerQty(Math.max(1, Number(e.target.value) || 1))} />
          </label>
          <label>
            {t('market.category_filter')}
            <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
              {categories.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </label>
          <label>
            {t('market.crop_filter')}
            <select value={cropFilter} onChange={(e) => setCropFilter(e.target.value)}>
              {availableCrops.map((crop) => (
                <option key={crop} value={crop}>{crop}</option>
              ))}
            </select>
          </label>
          <label>
            Sort By
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} style={{ fontWeight: 'bold', color: '#2c3e50' }}>
              <option value="default">Default</option>
              <option value="freshness">🌿 Freshness (Premium First)</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </label>
          <label>
            {t('market.search_crops')}
            <input type="search" placeholder={t('market.search_placeholder')} value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
          </label>
        </div>
        <div className="toolbar-actions">
          <button className="refresh-btn" onClick={fetchMarketSnapshot} disabled={isLoading}>
            {isLoading ? t('market.refreshing') : t('market.refresh')}
          </button>
          <p className="last-updated">
            {t('market.last_updated')}: {lastUpdatedDate ? lastUpdatedDate.toLocaleString() : "—"}
          </p>
          {datasetMeta?.last_refreshed && (
            <p className="last-updated dataset-meta">
              Dataset sync: {new Date(datasetMeta.last_refreshed).toLocaleString()}
            </p>
          )}
        </div>
      </section>

      {error && <div className="market-alert">{error}</div>}

      <section className="market-table-card">
        <header>
          <div>
            <h3>{t('market.current_prices')}</h3>
            <p>{t('market.source')}</p>
          </div>
        </header>

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>{t('market.crop')}</th>
                <th>{t('market.category')}</th>
                <th>{t('market.predicted_price')} (₹/kg)</th>
                <th>{t('market.trend')}</th>
                <th>{t('market.market')}</th>
                <th title="Total cost for buyer quantity (e.g., 1 kg × price)">{t('market.buyer_total')} 🛒</th>
                <th title="Total cost for seller quantity (e.g., 7 kg × price)">{t('market.seller_total')} 📦</th>
                <th>{t('market.actions', 'Actions')}</th>
              </tr>
            </thead>
            <tbody>
              {filteredCrops.map((item) => (
                <tr key={item.crop}>
                  <td className="crop-cell">
                    <span>{t(`crops.${item.crop?.toLowerCase().replace(/\s+/g, '')}`, item.crop)}</span>
                    <small>
                      Weather: {item.weather?.temperature_c != null ? `${item.weather.temperature_c.toFixed(1)}°C` : "—"} · Rain {item.weather?.rain_chance_pct != null ? `${item.weather.rain_chance_pct.toFixed(0)}%` : "—"} · Quality{" "}
                      {item.weather_quality_index != null ? `${item.weather_quality_index.toFixed(0)}/100` : "—"}
                    </small>
                  </td>
                  <td>{t(`categories_list.${item.category}`, item.category)}</td>
                  <td>
                    <div>
                      <span style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>₹{item.predicted_price.toFixed(2)}</span>
                      <FairPriceBadge
                        isFair={item.trust_indicators?.fair_price}
                        isMspTriggered={item.trust_indicators?.msp_protected}
                      />
                      <SurplusBadge isSurplus={item.trust_indicators?.surplus_alert} />
                    </div>
                    {item.trust_indicators?.msp_protected && (
                      <div style={{ fontSize: '0.7rem', color: '#dc3545', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <span style={{ display: 'inline-block', width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#dc3545' }}></span>
                        🛡️ Price Floor Active (MSP)
                      </div>
                    )}
                  </td>
                  <td>
                    <TrendBadge trend={item.trend} delta={item.trend_delta} />
                    {item.price_trend && (
                      <SmartForecast trend={item.price_trend.trend} />
                    )}
                  </td>
                  <td
                    style={{ cursor: 'pointer', color: '#007bff', textDecoration: 'underline' }}
                    onClick={() => navigate(`/farmer-profile/${item.farmerEmail || '1'}`)}
                    title={t('market.view_farmer_profile', 'View Farmer Profile')}
                  >
                    {item.market || item.farmer_name || t('market.unknown_farmer', 'View Farmer')}
                  </td>

                  <td style={{ fontWeight: 'bold', color: '#28a745' }}>
                    ₹{(item.predicted_price * buyerQty).toFixed(2)}
                  </td>
                  <td style={{ fontWeight: 'bold', color: '#007bff' }}>
                    ₹{(item.predicted_price * sellerQty).toFixed(2)}
                  </td>
                  <td>
                    <button
                      className="btn btn-primary"
                      style={{ padding: '5px 10px', fontSize: '0.8rem' }}
                      onClick={() => navigate('/products', { state: { searchTerm: item.crop, filterLocation: location } })}
                    >
                      🛒 {t('buttons.shop_now', 'Shop Now')}
                    </button>
                    <button
                      className="btn btn-secondary"
                      style={{ padding: '5px 10px', fontSize: '0.8rem', marginLeft: '5px' }}
                      title="Get Notified on Price Drop"
                      onClick={() => alert(`🔔 You will be notified when ${item.crop} price drops!`)}
                    >
                      🔔
                    </button>
                  </td>
                </tr>
              ))}
              {!filteredCrops.length && (
                <tr>
                  <td colSpan={7} className="empty-state">
                    No crops match the current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="nearby-markets-card">
        <h4>{t('market.nearby_markets')} (10 km radius)</h4>
        <div className="market-chip-list">
          {(marketData?.nearby_markets || []).map((market) => (
            <span key={market} className="market-chip">{market}</span>
          ))}
        </div>
      </section>

      <div>
        {/* location selector (use your existing style) */}
        <select value={location} onChange={(e) => setLocation(e.target.value)}>
          {availableLocations.map(city => <option key={city} value={city}>{city}</option>)}
        </select>

        <div>
          {isLoadingSnapshot && <div>Loading weather snapshot...</div>}
          {snapshotError && <div style={{ color: "red" }}>Unable to fetch snapshot: {snapshotError}</div>}
          {!isLoadingSnapshot && !snapshotError && currentWeather && (
            <div>
              <h3>
                {t('weather.current_weather', 'Current Weather')} - {t(`locations.${location.toLowerCase()}`, location)}
                <div style={{ fontSize: '0.8rem', color: '#6c757d', fontWeight: 'normal', marginTop: '5px' }}>
                  🛰️ {t('weather.source_note', 'Data provided by Open-Meteo High-Resolution Agricultural Models')}
                </div>
              </h3>
              <p>Temp: {currentWeather.temperature_c ?? "—"} °C</p>
              <p>Humidity: {currentWeather.humidity_pct ?? "—"} %</p>
              <p>Rain chance: {currentWeather.rain_chance_pct ?? "—"} %</p>
              <p>Wind speed: {currentWeather.wind_speed_kph ?? "—"} kph</p>
              <p>Weather quality: {currentWeather.weather_quality_index ?? "—"}</p>
              <p className="small text-muted">Last updated: {new Date(lastUpdated).toLocaleString()}</p>
            </div>
          )}
        </div>
      </div>

      {/* debug: show raw snapshot map (remove after fix) */}
      <div className="mt-3">
        <details>
          <summary className="small">Debug: raw snapshot (click to expand)</summary>
          <pre style={{ maxHeight: 300, overflow: "auto" }}>{JSON.stringify(weatherSnapshot, null, 2)}</pre>
        </details>
      </div>
      <section className="ecosystem-explanation-card" style={{
        marginTop: '3rem',
        padding: '2rem',
        backgroundColor: '#fff',
        borderRadius: '12px',
        boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
        borderTop: '5px solid #28a745'
      }}>
        <h3 style={{ textAlign: 'center', color: '#28a745', marginBottom: '1.5rem' }}>
          💡 {t('market.how_it_works', 'How our Smart Market works')}
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '2rem' }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>🌡️</div>
            <h5 style={{ color: '#333', marginBottom: '0.5rem' }}>{t('home.feature3_title')}</h5>
            <p style={{ fontSize: '0.9rem', color: '#666' }}>
              {t('messages.weather_explanation', 'We track hyper-local weather. High quality weather increases crop value, while supply shocks (storms/heat) adjust prices to reflect scarcity.')}
            </p>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>🧠</div>
            <h5 style={{ color: '#333', marginBottom: '0.5rem' }}>{t('home.feature2_title')}</h5>
            <p style={{ fontSize: '0.9rem', color: '#666' }}>
              {t('messages.ai_explanation', 'Our AI model blends historical trends with real-time supply/demand (buyer/seller counts) to calculate the most stable price for the hour.')}
            </p>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>🤝</div>
            <h5 style={{ color: '#333', marginBottom: '0.5rem' }}>{t('home.feature4_title')}</h5>
            <p style={{ fontSize: '0.9rem', color: '#666' }}>
              {t('messages.sync_explanation', 'The marketplace uses these AI prices to ensure farmers get paid fairly and consumers shop at verified market values.')}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default MarketPrices;
