import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import config from '../config';

const FarmerDashboard = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState({
    totalProducts: 0,
    activeOrders: 0,
    monthlyRevenue: 0,
    qualityScore: 100,
    potentialLoss: 0
  });
  const [recentOrders, setRecentOrders] = useState([]);
  const [weatherData] = useState({
    temperature: 28,
    condition: 'Partly Cloudy',
    humidity: 65,
    forecast: 'Good for farming activities'
  });
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [freshnessAlerts, setFreshnessAlerts] = useState([]);
  const [myProducts, setMyProducts] = useState([]);

  useEffect(() => {
    // Get user data from localStorage
    const userData = localStorage.getItem('user');
    if (userData) {
      const parsedUser = JSON.parse(userData);
      setUser(parsedUser);

      // Fetch farmer details from backend if user is a farmer
      if (parsedUser.userType === 'farmer' && parsedUser.email) {
        fetchFarmerDetails(parsedUser.email);
        fetchNotifications(parsedUser.email);
        fetchUnreadCount(parsedUser.email);
        fetchFreshnessAlerts(parsedUser.email);
        fetchFarmerStats(parsedUser.email);
        fetchRecentOrders(parsedUser.email);
        fetchMyProducts(parsedUser.email);
      }
    }
  }, []);

  const fetchFarmerDetails = async (farmerEmail) => {
    try {
      const response = await fetch(`${config.endpoints.farmers}/${farmerEmail}`);
      if (response.ok) {
        const farmerData = await response.json();
        setUser(prevUser => ({
          ...prevUser,
          ...farmerData
        }));
      }
    } catch (error) {
      console.error('Failed to fetch farmer details:', error);
    }
  };

  const fetchFarmerStats = async (farmerEmail) => {
    try {
      const response = await fetch(`${config.endpoints.farmers}/${farmerEmail}/stats`);
      if (response.ok) {
        const data = await response.json();
        const baseLoss = data.monthlyRevenue ? Math.round(data.monthlyRevenue * ((100 - data.qualityScore) / 100) * 0.2) : 0;
        setStats(prev => ({
          ...prev,
          ...data,
          potentialLoss: prev.potentialLoss > 0 ? prev.potentialLoss + baseLoss : baseLoss
        }));
      }
    } catch (error) {
      console.error('Failed to fetch farmer stats:', error);
    }
  };

  const fetchRecentOrders = async (farmerEmail) => {
    try {
      const response = await fetch(`${config.endpoints.orders}/farmer/${farmerEmail}`);
      if (response.ok) {
        const data = await response.json();
        setRecentOrders(data.slice(0, 5)); // Show top 5
      }
    } catch (error) {
      console.error('Failed to fetch recent orders:', error);
    }
  };

  const fetchNotifications = async (farmerEmail) => {
    try {
      const response = await fetch(`${config.endpoints.notifications}/${farmerEmail}`);
      if (response.ok) {
        const data = await response.json();
        setNotifications(data);
      }
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
    }
  };

  const fetchMyProducts = async (farmerEmail) => {
    try {
      const response = await fetch(config.endpoints.products);
      if (response.ok) {
        const allProducts = await response.json();
        const myList = allProducts.filter(p => p.farmerEmail === farmerEmail);
        setMyProducts(myList);
        setStats(prev => ({ ...prev, totalProducts: myList.length }));
      }
    } catch (error) {
      console.error('Failed to fetch my products:', error);
    }
  };

  const fetchUnreadCount = async (farmerEmail) => {
    try {
      const response = await fetch(`${config.endpoints.notifications}/${farmerEmail}/unread-count`);
      if (response.ok) {
        const data = await response.json();
        setUnreadCount(data.count || 0);
      }
    } catch (error) {
      console.error('Failed to fetch unread count:', error);
    }
  };

  const markAsRead = async (notificationId) => {
    try {
      const response = await fetch(`${config.endpoints.notifications}/${notificationId}/read`, {
        method: 'PUT'
      });
      if (response.ok && user) {
        fetchNotifications(user.email);
        fetchUnreadCount(user.email);
      }
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
    }
  };

  const fetchFreshnessAlerts = async (farmerEmail) => {
    try {
      const response = await fetch(`${config.endpoints.farmers}/${farmerEmail}/freshness-alerts`);
      if (response.ok) {
        const data = await response.json();
        const alertsList = data.alerts || [];
        setFreshnessAlerts(alertsList);

        let calculatedLoss = 0;
        alertsList.forEach(alert => {
          if (alert.alert_level === 'red') {
            calculatedLoss += (alert.quantity || 10) * 85;
          } else if (alert.alert_level === 'yellow') {
            calculatedLoss += (alert.quantity || 10) * 45;
          }
        });

        setStats(prev => ({
          ...prev,
          potentialLoss: prev.potentialLoss > 0 ? prev.potentialLoss + calculatedLoss : calculatedLoss
        }));
      }
    } catch (error) {
      console.error('Failed to fetch freshness alerts:', error);
    }
  };

  const getAlertColor = (alertLevel) => {
    switch (alertLevel) {
      case 'green': return { bg: '#d4edda', border: '#28a745', text: '#155724' };
      case 'yellow': return { bg: '#fff3cd', border: '#ffc107', text: '#856404' };
      case 'red': return { bg: '#f8d7da', border: '#dc3545', text: '#721c24' };
      default: return { bg: '#f8f9fa', border: '#6c757d', text: '#495057' };
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Pending': return '#ffc107';
      case 'Confirmed': return '#17a2b8';
      case 'Shipped': return '#28a745';
      case 'Delivered': return '#6c757d';
      default: return '#6c757d';
    }
  };

  if (!user) {
    return (
      <div style={{ padding: '4rem 0', textAlign: 'center' }}>
        <div className="spinner"></div>
        <p>{t('messages.loading')}</p>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <div className="container">
        {/* Dashboard Header */}
        <div className="dashboard-header">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h1 className="dashboard-title">{t('dashboard.welcome')}, {user.firstName}! 👨‍🌾</h1>
              <p>{t('dashboard.manage_farm')}</p>
            </div>
            <div style={{ position: 'relative', cursor: 'pointer', fontSize: '1.5rem' }} title="Notifications">
              🔔
              {unreadCount > 0 && (
                <div style={{
                  position: 'absolute',
                  top: '-5px',
                  right: '-5px',
                  backgroundColor: '#dc3545',
                  color: 'white',
                  borderRadius: '50%',
                  width: '20px',
                  height: '20px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '0.75rem',
                  fontWeight: 'bold',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                }}>
                  {unreadCount}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Notifications Section */}
        {notifications.length > 0 && (
          <div className="card" style={{ marginBottom: '2rem', backgroundColor: '#fff3cd' }}>
            <div className="card-header">
              <h3 className="card-title">🔔 {t('dashboard.sales_notifications')}</h3>
            </div>
            <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
              {notifications.slice(0, 5).map((notif) => (
                <div
                  key={notif._id}
                  onClick={() => markAsRead(notif._id)}
                  style={{
                    padding: '1rem',
                    border: '1px solid #e9ecef',
                    borderRadius: '8px',
                    marginBottom: '0.5rem',
                    backgroundColor: notif.read ? '#f8f9fa' : '#fff',
                    cursor: 'pointer',
                    borderLeft: notif.read ? '3px solid #6c757d' : '3px solid #28a745'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: notif.read ? 'normal' : 'bold', marginBottom: '0.25rem' }}>
                        {notif.message}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: '#6c757d' }}>
                        Amount: ₹{notif.amount?.toFixed(2) || '0.00'} • {new Date(notif.createdAt).toLocaleString()}
                      </div>
                    </div>
                    {!notif.read && (
                      <span style={{
                        backgroundColor: '#28a745',
                        color: 'white',
                        borderRadius: '50%',
                        width: '10px',
                        height: '10px',
                        display: 'inline-block'
                      }}></span>
                    )}
                  </div>
                </div>
              ))}
            </div>
            {notifications.length > 5 && (
              <div style={{ textAlign: 'center', paddingTop: '1rem' }}>
                <Link to="/orders" className="btn btn-primary" style={{ fontSize: '0.9rem' }}>
                  {t('dashboard.view_all')}
                </Link>
              </div>
            )}
          </div>
        )}

        {/* Freshness Alerts Section */}
        {freshnessAlerts.length > 0 && (
          <div className="card" style={{ marginBottom: '2rem' }}>
            <div className="card-header">
              <h3 className="card-title">⚠️ {t('dashboard.freshness_alerts')}</h3>
              <span style={{ fontSize: '0.9rem', color: '#6c757d' }}>
                {freshnessAlerts.length} {t('messages.products_need_attention', 'product(s) need attention')}
              </span>
            </div>
            <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
              {freshnessAlerts.map((alert, index) => {
                const colors = getAlertColor(alert.alert_level);
                return (
                  <div
                    key={index}
                    style={{
                      padding: '1rem',
                      border: `2px solid ${colors.border}`,
                      borderRadius: '8px',
                      marginBottom: '0.5rem',
                      backgroundColor: colors.bg
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 'bold', color: colors.text, marginBottom: '0.5rem', fontSize: '1.1rem' }}>
                          {alert.product_name}
                        </div>
                        <div style={{ color: colors.text, marginBottom: '0.5rem' }}>
                          {alert.message}
                        </div>
                        <div style={{ fontSize: '0.85rem', color: colors.text, opacity: 0.8 }}>
                          {t('alerts.shelf_life')}: {alert.shelf_life_days} {t('alerts.days')} |
                          {t('alerts.days_since_harvest')}: {alert.days_since_harvest} |
                          {t('product.quantity')}: {alert.quantity} {alert.unit}
                        </div>
                      </div>
                      <div style={{
                        padding: '0.5rem 1rem',
                        borderRadius: '20px',
                        backgroundColor: colors.border,
                        color: 'white',
                        fontWeight: 'bold',
                        fontSize: '0.9rem',
                        whiteSpace: 'nowrap'
                      }}>
                        {alert.days_remaining >= 0
                          ? t('alerts.days_left', { count: alert.days_remaining })
                          : t('alerts.expired_days_ago', { count: Math.abs(alert.days_remaining) })
                        }
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Stats Grid */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-number">{stats.totalProducts}</div>
            <div className="stat-label">{t('dashboard.total_products')}</div>
          </div>
          <div className="stat-card">
            <div className="stat-number">{stats.activeOrders}</div>
            <div className="stat-label">{t('dashboard.active_orders')}</div>
          </div>
          <div className="stat-card">
            <div className="stat-number">₹{stats.monthlyRevenue.toLocaleString()}</div>
            <div className="stat-label">{t('dashboard.monthly_revenue')}</div>
          </div>
          <div className="stat-card">
            <div className="stat-number">{stats.qualityScore}%</div>
            <div className="stat-label">{t('dashboard.quality_score')}</div>
          </div>
          <div className="stat-card" style={{ border: '2px solid #ff4757', backgroundColor: '#fff5f5' }}>
            <div className="stat-number" style={{ color: '#ff4757' }}>₹{stats.potentialLoss.toLocaleString()}</div>
            <div className="stat-label" style={{ color: '#ff4757', fontWeight: 'bold' }}>📉 {t('dashboard.potential_loss', 'Revenue Risk')}</div>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-2">
          {/* My Harvests - Active Listings (NEW SECTION) */}
          <div className="card" style={{ gridColumn: 'span 2' }}>
            <div className="card-header">
              <h3 className="card-title">🌾 {t('dashboard.my_harvests', 'My Active Harvests')}</h3>
              <Link to="/upload-product" className="btn btn-sm btn-primary">
                + {t('dashboard.add_new', 'Add New')}
              </Link>
            </div>
            {myProducts.length > 0 ? (
              <div className="table-responsive">
                <table className="table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid #e9ecef', textAlign: 'left' }}>
                      <th style={{ padding: '12px' }}>{t('product.name', 'Product')}</th>
                      <th style={{ padding: '12px' }}>{t('product.category', 'Category')}</th>
                      <th style={{ padding: '12px' }}>{t('product.stock', 'Stock')}</th>
                      <th style={{ padding: '12px' }}>{t('product.price', 'Price')}</th>
                      <th style={{ padding: '12px' }}>{t('product.status', 'Status')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {myProducts.map(product => (
                      <tr key={product._id || product.id} style={{ borderBottom: '1px solid #f8f9fa' }}>
                        <td style={{ padding: '12px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <span style={{ fontSize: '1.2rem' }}>{product.image || '📦'}</span>
                          <div>
                            <div style={{ fontWeight: 'bold' }}>{product.name}</div>
                            <div style={{ fontSize: '0.8rem', color: '#6c757d' }}>{product.crop}</div>
                          </div>
                        </td>
                        <td style={{ padding: '12px' }}>{product.category}</td>
                        <td style={{ padding: '12px' }}>{product.stock} {product.unit}</td>
                        <td style={{ padding: '12px', fontWeight: 'bold', color: '#28a745' }}>₹{product.price}</td>
                        <td style={{ padding: '12px' }}>
                          <span style={{
                            padding: '4px 8px',
                            borderRadius: '4px',
                            fontSize: '0.8rem',
                            backgroundColor: product.stock > 0 ? '#d4edda' : '#f8d7da',
                            color: product.stock > 0 ? '#155724' : '#721c24'
                          }}>
                            {product.stock > 0 ? 'Active' : 'Out of Stock'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div style={{ padding: '2rem', textAlign: 'center', color: '#6c757d' }}>
                <p>No active harvests found.</p>
                <Link to="/upload-product" className="btn btn-primary">
                  Start Selling Now
                </Link>
              </div>
            )}
          </div>

          {/* Recent Orders */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">{t('dashboard.recent_orders')}</h3>
              <Link to="/orders" className="btn btn-primary" style={{ fontSize: '0.9rem', padding: '8px 16px' }}>
                {t('dashboard.view_all')}
              </Link>
            </div>

            <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
              {recentOrders.map(order => (
                <div key={order.id} style={{
                  padding: '1rem',
                  border: '1px solid #e9ecef',
                  borderRadius: '8px',
                  marginBottom: '1rem',
                  backgroundColor: '#f8f9fa'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                    <strong>{order.customer}</strong>
                    <span style={{
                      padding: '4px 8px',
                      borderRadius: '4px',
                      fontSize: '0.8rem',
                      backgroundColor: getStatusColor(order.status),
                      color: 'white'
                    }}>
                      {t(`status.${order.status}`, order.status)}
                    </span>
                  </div>
                  <div style={{ color: '#6c757d', fontSize: '0.9rem' }}>
                    {order.product} - {order.quantity}
                  </div>
                  <div style={{ color: '#28a745', fontWeight: 'bold', marginTop: '0.5rem' }}>
                    ₹{order.amount}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Weather Widget */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">{t('dashboard.weather_insights')}</h3>
              <Link to="/weather-insights" className="btn btn-primary" style={{ fontSize: '0.9rem', padding: '8px 16px' }}>
                {t('buttons.details')}
              </Link>
            </div>

            <div className="weather-widget">
              <div className="weather-temp">{weatherData.temperature}°C</div>
              <div className="weather-desc">{weatherData.condition}</div>
              <div style={{ marginBottom: '1rem' }}>
                <strong>Humidity:</strong> {weatherData.humidity}%
              </div>
              <div style={{ fontSize: '0.9rem', opacity: 0.9 }}>
                {/* Weather data is static mock, but labeling can be translated */}
                {weatherData.forecast}
              </div>
            </div>

            <div style={{ marginTop: '1rem' }}>
              <h4 style={{ marginBottom: '0.5rem', color: stats.potentialLoss > 500 ? '#ff4757' : '#28a745' }}>
                {stats.potentialLoss > 500 ? `🛑 ${t('dashboard.action_required', 'Value Recovery Steps')}:` : `💡 ${t('dashboard.farming_recommendations', 'Farming Recommendations')}:`}
              </h4>
              <ul style={{ fontSize: '0.9rem', color: '#6c757d' }}>
                {stats.potentialLoss > 500 ? (
                  <>
                    <li style={{ color: '#ff4757', fontWeight: 'bold' }}>⚠️ {t('tips.sell_immediately', 'Sell flagged items immediately at 20% discount to avoid total loss.')}</li>
                    <li>❄️ {t('tips.cold_storage', 'Move items in "Yellow" alert to cold storage immediately.')}</li>
                    <li>🚛 {t('tips.priority_delivery', 'Schedule priority delivery for active orders to maintain Quality Score.')}</li>
                  </>
                ) : (
                  <>
                    <li>{t('farming_tips.irrigation', 'Good time for irrigation')}</li>
                    <li>{t('farming_tips.pest', 'Monitor for pest activity')}</li>
                    <li>{t('farming_tips.harvest', 'Harvest early morning for freshness')}</li>
                  </>
                )}
              </ul>
            </div>
          </div>
        </div>

        {/* AI Smart Actions Section */}
        <div className="card" style={{ marginTop: '2rem', border: '1px solid #28a745', backgroundColor: '#f0fff4' }}>
          <div className="card-header">
            <h3 className="card-title" style={{ color: '#155724' }}>💡 {t('dashboard.ai_recommendations', 'AI Smart Actions')}</h3>
          </div>
          <div style={{ padding: '1.5rem' }}>
            {stats.potentialLoss > 0 ? (
              <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center', backgroundColor: 'white', padding: '1.2rem', borderRadius: '12px', borderLeft: '6px solid #ff4757', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
                <div style={{ fontSize: '2.5rem' }}>📉</div>
                <div>
                  <h4 style={{ margin: '0 0 0.5rem 0', color: '#ff4757' }}>{t('alerts.revenue_at_risk', 'Revenue at Risk Detected')}</h4>
                  <p style={{ margin: 0, fontSize: '0.95rem', color: '#4a5568', lineHeight: '1.5' }}>
                    Some of your products are approaching their "Best By" window.
                    <strong> Suggestion:</strong> List them in the "Quick Sale" category with a 15-20% discount to recover approximately <strong>₹{stats.potentialLoss}</strong> before quality degrades.
                  </p>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center', backgroundColor: 'white', padding: '1.2rem', borderRadius: '12px', borderLeft: '6px solid #28a745', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
                <div style={{ fontSize: '2.5rem' }}>✅</div>
                <div>
                  <h4 style={{ margin: '0 0 0.5rem 0', color: '#28a745' }}>{t('messages.inventory_perfect', 'Inventory Optimized')}</h4>
                  <p style={{ margin: 0, fontSize: '0.95rem', color: '#4a5568', lineHeight: '1.5' }}>
                    All your listed products are at peak freshness. Your farm rating is improving. Keep it up!
                  </p>
                </div>
              </div>
            )}

            <div style={{ marginTop: '1.5rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
              <button
                onClick={() => navigate('/market-prices')}
                className="btn btn-secondary"
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', padding: '12px' }}
              >
                📊 {t('market.analyze_trends', 'Market Price Explorer')}
              </button>
              <button
                onClick={() => navigate('/crop-recommendation')}
                className="btn btn-secondary"
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', padding: '12px' }}
              >
                🌾 {t('features.next_crop', 'Crop Planning Advice')}
              </button>
              <button
                onClick={() => navigate('/upload-product')}
                className="btn btn-primary"
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', padding: '12px' }}
              >
                ➕ {t('dashboard.list_new_product', 'List New Harvest')}
              </button>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div style={{ marginTop: '2rem' }}>
          <div className="card-header">
            <h3 className="card-title">{t('dashboard.quick_actions')}</h3>
          </div>

          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            <Link to="/upload-product" className="card" style={{ flex: '1 1 calc(25% - 1rem)', minWidth: '200px', textAlign: 'center', textDecoration: 'none', color: 'inherit' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>📤</div>
              <h4 style={{ color: '#28a745' }}>{t('actions.upload_product')}</h4>
              <p style={{ fontSize: '0.9rem', color: '#6c757d' }}>{t('actions.desc_upload')}</p>
            </Link>

            <Link to="/crop-recommendation" className="card" style={{ flex: '1 1 calc(25% - 1rem)', minWidth: '200px', textAlign: 'center', textDecoration: 'none', color: 'inherit' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>🌾</div>
              <h4 style={{ color: '#28a745' }}>{t('actions.crop_advice')}</h4>
              <p style={{ fontSize: '0.9rem', color: '#6c757d' }}>{t('actions.desc_crop')}</p>
            </Link>

            <Link to="/market-prices" className="card" style={{ flex: '1 1 calc(25% - 1rem)', minWidth: '200px', textAlign: 'center', textDecoration: 'none', color: 'inherit' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>📊</div>
              <h4 style={{ color: '#28a745' }}>{t('actions.market_prices')}</h4>
              <p style={{ fontSize: '0.9rem', color: '#6c757d' }}>{t('actions.desc_prices')}</p>
            </Link>

            <Link to="/orders" className="card" style={{ flex: '1 1 calc(25% - 1rem)', minWidth: '200px', textAlign: 'center', textDecoration: 'none', color: 'inherit' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>📋</div>
              <h4 style={{ color: '#28a745' }}>{t('actions.manage_orders')}</h4>
              <p style={{ fontSize: '0.9rem', color: '#6c757d' }}>{t('actions.desc_orders')}</p>
            </Link>
          </div>
        </div>

        {/* Farm Information */}
        <div className="card" style={{ marginTop: '2rem' }}>
          <div className="card-header">
            <h3 className="card-title">{t('dashboard.farm_info')}</h3>
          </div>

          <div className="grid grid-3">
            <div>
              <strong>{t('profile.farm_name')}:</strong> {user.farmName || t('messages.not_specified')}
            </div>
            <div>
              <strong>{t('profile.farm_size')}:</strong> {user.farmSize || t('messages.not_specified')} {t('units.acres')}
            </div>
            <div>
              <strong>{t('profile.soil_type')}:</strong> {user.soilType || t('messages.not_specified')}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FarmerDashboard;
