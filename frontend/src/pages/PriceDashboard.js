import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { getCityList } from '../config/citiesConfig';
import config from '../config';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';

const REFRESH_INTERVAL_MS = 24 * 60 * 60 * 1000; // 24 hours
const CITY_LIST = getCityList();

const COLORS = {
  rising: '#28a745',
  falling: '#dc3545',
  stable: '#ffc107'
};

const CROPS = ["Tomato", "Carrot", "Potato", "Onion", "Capsicum", "Banana", "Apple", "Rice", "Wheat", "Cucumber"];

const CROP_CATEGORY_MAP = {
  "Tomato": "Vegetables",
  "Carrot": "Vegetables",
  "Potato": "Vegetables",
  "Onion": "Vegetables",
  "Capsicum": "Vegetables",
  "Cucumber": "Vegetables",
  "Banana": "Fruits",
  "Apple": "Fruits",
  "Rice": "Grains",
  "Wheat": "Grains"
};

const PriceDashboard = () => {
  const [location, setLocation] = useState(CITY_LIST[0]);
  const [marketData, setMarketData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchMarketData = useCallback(async () => {
    setIsLoading(true);
    try {
      const pricePromises = CROPS.map(crop =>
        axios.post(config.endpoints.predictPrice, {
          crop,
          city: location,
          buyer_qty: 1,
          seller_qty: 5
        }, { timeout: 10000 })
      );

      const responses = await Promise.all(pricePromises);
      const cropsData = responses.map((res, index) => {
        const diff = res.data.predicted_price - res.data.base_price;
        return {
          crop: CROPS[index],
          category: CROP_CATEGORY_MAP[CROPS[index]] || "Vegetables",
          price: res.data.predicted_price,
          base_price: res.data.base_price,
          trend: res.data.multiplier > 1 ? "rising" : res.data.multiplier < 1 ? "falling" : "stable",
          delta: diff,
          weather_quality_index: res.data.weather_quality_index
        };
      });

      const summary = {
        crops_tracked: cropsData.length,
        prices_rising: cropsData.filter(c => c.trend === "rising").length,
        prices_falling: cropsData.filter(c => c.trend === "falling").length,
        prices_stable: cropsData.filter(c => c.trend === "stable").length
      };

      setMarketData({
        crops: cropsData,
        summary
      });
      setLastUpdated(new Date().toISOString());
      setError('');
    } catch (err) {
      console.error("Dashboard data fetch failed:", err);
      setError("Unable to load dashboard data. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }, [location]);

  useEffect(() => {
    fetchMarketData();
    const interval = setInterval(fetchMarketData, REFRESH_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [fetchMarketData]);

  if (isLoading && !marketData) {
    return (
      <div style={{ padding: '4rem 0', textAlign: 'center' }}>
        <div className="spinner"></div>
        <p>Loading dashboard data...</p>
      </div>
    );
  }

  if (error && !marketData) {
    return (
      <div style={{ padding: '4rem 0', textAlign: 'center' }}>
        <div className="alert alert-error">{error}</div>
      </div>
    );
  }

  const trendData = marketData?.crops.map(crop => ({
    name: crop.crop,
    price: crop.price,
    trend: crop.trend,
    delta: crop.delta
  })) || [];

  const trendSummaryData = [
    { name: 'Rising', value: marketData?.summary.prices_rising || 0, color: COLORS.rising },
    { name: 'Falling', value: marketData?.summary.prices_falling || 0, color: COLORS.falling },
    { name: 'Stable', value: marketData?.summary.prices_stable || 0, color: COLORS.stable }
  ];

  const risingCrops = marketData?.crops.filter(c => c.trend === "rising") || [];
  const fallingCrops = marketData?.crops.filter(c => c.trend === "falling") || [];
  const stableCrops = marketData?.crops.filter(c => c.trend === "stable") || [];

  return (
    <div style={{ padding: '4rem 0', minHeight: '80vh' }}>
      <div className="container">
        <div className="dashboard-header">
          <h1 className="dashboard-title">📊 Price Trend Dashboard</h1>
          <p>Interactive visualization of crop price trends and market analysis</p>
        </div>

        <div className="card" style={{ marginBottom: '2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600', color: '#495057' }}>
                Select Region:
              </label>
              <select
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="form-input"
                style={{ minWidth: '200px' }}
              >
                {CITY_LIST.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <button className="btn btn-primary" onClick={fetchMarketData} disabled={isLoading}>
                {isLoading ? 'Refreshing...' : 'Refresh Data'}
              </button>
            </div>
            {lastUpdated && (
              <div style={{ fontSize: '0.9rem', color: '#6c757d' }}>
                Last updated: {new Date(lastUpdated).toLocaleString()}
              </div>
            )}
          </div>
        </div>

        {error && (
          <div className="alert alert-error" style={{ marginBottom: '2rem' }}>{error}</div>
        )}

        {/* Summary Cards */}
        <div className="grid grid-4" style={{ marginBottom: '2rem' }}>
          <div className="stat-card">
            <div className="stat-number">{marketData?.summary.crops_tracked || 0}</div>
            <div className="stat-label">Crops Tracked</div>
          </div>
          <div className="stat-card" style={{ borderLeft: `4px solid ${COLORS.rising}` }}>
            <div className="stat-number" style={{ color: COLORS.rising }}>
              {marketData?.summary.prices_rising || 0}
            </div>
            <div className="stat-label">Prices Rising</div>
          </div>
          <div className="stat-card" style={{ borderLeft: `4px solid ${COLORS.falling}` }}>
            <div className="stat-number" style={{ color: COLORS.falling }}>
              {marketData?.summary.prices_falling || 0}
            </div>
            <div className="stat-label">Prices Falling</div>
          </div>
          <div className="stat-card" style={{ borderLeft: `4px solid ${COLORS.stable}` }}>
            <div className="stat-number" style={{ color: COLORS.stable }}>
              {marketData?.summary.prices_stable || 0}
            </div>
            <div className="stat-label">Prices Stable</div>
          </div>
        </div>

        {/* Charts Grid */}
        <div className="grid grid-2" style={{ marginBottom: '2rem' }}>
          {/* Price Trend Line Chart */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Price Trends by Crop</h3>
            </div>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="price" stroke="#8884d8" strokeWidth={2} name="Price (₹/kg)" />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Trend Distribution Pie Chart */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Trend Distribution</h3>
            </div>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={trendSummaryData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value, percent }) => `${name}: ${value} (${(percent * 100).toFixed(0)}%)`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {trendSummaryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Bar Charts for Rising/Falling/Stable */}
        <div className="grid grid-3" style={{ marginBottom: '2rem' }}>
          <div className="card">
            <div className="card-header">
              <h3 className="card-title" style={{ color: COLORS.rising }}>📈 Prices Rising</h3>
            </div>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={risingCrops}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="crop" angle={-45} textAnchor="end" height={80} />
                <YAxis />
                <Tooltip />
                <Bar dataKey="price" fill={COLORS.rising} name="Price (₹/kg)" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title" style={{ color: COLORS.falling }}>📉 Prices Falling</h3>
            </div>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={fallingCrops}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="crop" angle={-45} textAnchor="end" height={80} />
                <YAxis />
                <Tooltip />
                <Bar dataKey="price" fill={COLORS.falling} name="Price (₹/kg)" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title" style={{ color: COLORS.stable }}>⏸️ Prices Stable</h3>
            </div>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={stableCrops}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="crop" angle={-45} textAnchor="end" height={80} />
                <YAxis />
                <Tooltip />
                <Bar dataKey="price" fill={COLORS.stable} name="Price (₹/kg)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Detailed Table */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Detailed Crop Analysis</h3>
          </div>
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Crop</th>
                  <th>Category</th>
                  <th>Current Price</th>
                  <th>Base Price</th>
                  <th>Trend</th>
                  <th>Change</th>
                  <th>Weather Quality</th>
                </tr>
              </thead>
              <tbody>
                {marketData?.crops.map((crop) => (
                  <tr key={crop.crop}>
                    <td><strong>{crop.crop}</strong></td>
                    <td>{crop.category}</td>
                    <td>₹{crop.price.toFixed(2)}</td>
                    <td>₹{crop.base_price.toFixed(2)}</td>
                    <td>
                      <span
                        style={{
                          padding: '4px 8px',
                          borderRadius: '4px',
                          fontSize: '0.8rem',
                          backgroundColor:
                            crop.trend === 'rising'
                              ? '#d4edda'
                              : crop.trend === 'falling'
                                ? '#f8d7da'
                                : '#fff3cd',
                          color:
                            crop.trend === 'rising'
                              ? '#155724'
                              : crop.trend === 'falling'
                                ? '#721c24'
                                : '#856404'
                        }}
                      >
                        {crop.trend === 'rising' ? '📈 Rising' : crop.trend === 'falling' ? '📉 Falling' : '⏸️ Stable'}
                      </span>
                    </td>
                    <td style={{ color: crop.delta >= 0 ? '#28a745' : '#dc3545' }}>
                      {crop.delta >= 0 ? '+' : ''}
                      {crop.delta.toFixed(2)}
                    </td>
                    <td>{crop.weather_quality_index.toFixed(0)}/100</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PriceDashboard;

