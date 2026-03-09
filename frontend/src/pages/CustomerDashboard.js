import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import axios from 'axios';
import config from '../config';

const CustomerDashboard = () => {
  const { t } = useTranslation();
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState({ total_orders: 0, completed_orders: 0, in_transit_orders: 0, total_spent: 0 });
  const [profile, setProfile] = useState(null);
  const [recentOrders, setRecentOrders] = useState([]);
  const [livePrices, setLivePrices] = useState({});
  const [recommendedProducts] = useState([
    { id: 1, name: 'Fresh Tomatoes', crop: 'tomato', price: 35, unit: 'kg', farmer: 'Rajesh Patel', rating: 4.8, image: '🍅' },
    { id: 2, name: 'Organic Spinach', crop: 'spinach', price: 40, unit: 'kg', farmer: 'Priya Singh', rating: 4.9, image: '🥬' },
    { id: 3, name: 'Sweet Corn', crop: 'corn', price: 25, unit: 'kg', farmer: 'Suresh Reddy', rating: 4.7, image: '🌽' },
    { id: 4, name: 'Fresh Carrots', crop: 'carrot', price: 30, unit: 'kg', farmer: 'Lakshmi Devi', rating: 4.6, image: '🥕' }
  ]);

  useEffect(() => {
    // Get user data from localStorage
    const userData = localStorage.getItem('user');
    if (userData) {
      const parsedUser = JSON.parse(userData);
      setUser(parsedUser);

      // Fetch real stats
      fetch(`${config.endpoints.customers}/${parsedUser.email}/stats`)
        .then(res => res.json())
        .then(data => {
          if (data.success) {
            setStats(data);
          }
        })
        .catch(err => console.error('Error fetching stats:', err));

      // Fetch profile
      fetch(`${config.endpoints.customers}/${parsedUser.email}/profile`)
        .then(res => res.json())
        .then(data => {
          if (data.success) {
            setProfile(data);
          }
        })
        .catch(err => console.error('Error fetching profile:', err));

      // Fetch recent orders
      fetch(`${config.endpoints.orders}/customer/${parsedUser.email}`)
        .then(res => res.json())
        .then(orders => {
          setRecentOrders(orders.slice(0, 3)); // Show only 3 most recent
        })
        .catch(err => console.error('Error fetching orders:', err));
    }
  }, []);

  useEffect(() => {
    // Fetch live prices for recommended crops
    const fetchLivePrices = async () => {
      try {
        const cropsToFetch = [...new Set(recommendedProducts.map(p => p.crop))];
        const pricePromises = cropsToFetch.map(crop =>
          axios.post(config.endpoints.predictPrice, {
            crop,
            city: 'Coimbatore',
            buyer_qty: 1,
            seller_qty: 5
          })
        );

        const responses = await Promise.all(pricePromises);
        const newPrices = {};
        responses.forEach((res, index) => {
          if (res.data && res.data.predicted_price) {
            newPrices[cropsToFetch[index]] = res.data.predicted_price;
          }
        });
        setLivePrices(newPrices);
      } catch (err) {
        console.error('Error fetching live prices:', err);
      }
    };

    fetchLivePrices();
  }, [recommendedProducts]);

  const addToCart = (product) => {
    const finalPrice = product.crop && livePrices[product.crop] != null
      ? livePrices[product.crop]
      : product.price;

    const cartData = localStorage.getItem('cart');
    let cart = cartData ? JSON.parse(cartData) : [];

    const existingItem = cart.find(item => item.id === product.id);
    if (existingItem) {
      cart = cart.map(item =>
        item.id === product.id
          ? { ...item, quantity: item.quantity + 1, price: finalPrice }
          : item
      );
    } else {
      cart.push({ ...product, quantity: 1, price: finalPrice });
    }

    localStorage.setItem('cart', JSON.stringify(cart));
    alert(`${t(`crops.${product.crop}`, product.name)} ${t('messages.added_to_cart')}`);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Processing': return '#ffc107';
      case 'In Transit': return '#17a2b8';
      case 'Delivered': return '#28a745';
      case 'Cancelled': return '#dc3545';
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
          <h1 className="dashboard-title">{t('dashboard.welcome')}, {user.firstName}! 🛒</h1>
          <p>{t('dashboard.discover_products')}</p>
        </div>

        {/* Stats Grid */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-number">{stats.total_orders}</div>
            <div className="stat-label">{t('dashboard.total_orders')}</div>
          </div>
          <div className="stat-card">
            <div className="stat-number">{stats.completed_orders}</div>
            <div className="stat-label">{t('dashboard.completed_orders')}</div>
          </div>
          <div className="stat-card">
            <div className="stat-number">{stats.in_transit_orders}</div>
            <div className="stat-label">{t('dashboard.in_transit')}</div>
          </div>
          <div className="stat-card">
            <div className="stat-number">₹{stats.total_spent.toLocaleString()}</div>
            <div className="stat-label">{t('dashboard.total_spent')}</div>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-2">
          {/* Recent Orders */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">{t('dashboard.recent_orders')}</h3>
              <Link to="/orders" className="btn btn-primary" style={{ fontSize: '0.9rem', padding: '8px 16px' }}>
                {t('dashboard.view_all')}
              </Link>
            </div>

            <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
              {recentOrders.length === 0 ? (
                <p style={{ textAlign: 'center', color: '#6c757d', padding: '2rem' }}>{t('dashboard.no_orders')}</p>
              ) : (
                recentOrders.map(order => (
                  <div key={order._id} style={{
                    padding: '1rem',
                    border: '1px solid #e9ecef',
                    borderRadius: '8px',
                    marginBottom: '1rem',
                    backgroundColor: '#f8f9fa'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                      <strong>{order.items?.[0]?.name || 'Order'}</strong>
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
                      Order ID: {order.orderId}
                    </div>
                    <div style={{ color: '#28a745', fontWeight: 'bold', marginTop: '0.5rem' }}>
                      ₹{order.totalAmount} | {new Date(order.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Recommended Products */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">{t('dashboard.recommended')}</h3>
              <Link to="/products" className="btn btn-primary" style={{ fontSize: '0.9rem', padding: '8px 16px' }}>
                {t('dashboard.browse_all')}
              </Link>
            </div>

            <div className="grid grid-2" style={{ gap: '1rem' }}>
              {recommendedProducts.map(product => (
                <div key={product.id} className="product-card" style={{ margin: 0 }}>
                  <div style={{
                    fontSize: '2rem',
                    textAlign: 'center',
                    padding: '1rem',
                    backgroundColor: '#f8f9fa'
                  }}>
                    {product.image}
                  </div>
                  <div className="product-info" style={{ padding: '1rem' }}>
                    <div className="product-title">{t(`crops.${product.crop}`, product.name)}</div>
                    <div className="product-price">
                      ₹{livePrices[product.crop] ? livePrices[product.crop].toFixed(2) : product.price}/{t(`units.${product.unit}`, product.unit)}
                      {livePrices[product.crop] && (
                        <span style={{ fontSize: '0.7rem', display: 'block', color: '#6c757d' }}>
                          ✨ {t('product.smart_price', 'Smart Price')}
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#6c757d', marginBottom: '0.5rem' }}>
                      {t('product.farmer', 'Farmer')}: {product.farmer}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#ffc107' }}>
                      ⭐ {product.rating}/5.0
                    </div>
                    <button
                      onClick={() => addToCart(product)}
                      className="btn btn-primary"
                      style={{ width: '100%', marginTop: '0.5rem', fontSize: '0.8rem' }}
                    >
                      {t('buttons.add_to_cart', 'Add to Cart')}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="card" style={{ marginTop: '2rem' }}>
          <div className="card-header">
            <h3 className="card-title">{t('dashboard.quick_actions')}</h3>
          </div>

          <div className="grid grid-4">
            <Link to="/products" className="card" style={{ textAlign: 'center', textDecoration: 'none', color: 'inherit' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>🛒</div>
              <h4 style={{ color: '#28a745' }}>{t('actions.shop_products')}</h4>
              <p style={{ fontSize: '0.9rem', color: '#6c757d' }}>{t('actions.desc_shop')}</p>
            </Link>

            <Link to="/orders" className="card" style={{ textAlign: 'center', textDecoration: 'none', color: 'inherit' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>📋</div>
              <h4 style={{ color: '#28a745' }}>{t('actions.track_orders')}</h4>
              <p style={{ fontSize: '0.9rem', color: '#6c757d' }}>{t('actions.desc_track')}</p>
            </Link>

            <Link to="/market-prices" className="card" style={{ textAlign: 'center', textDecoration: 'none', color: 'inherit' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>📊</div>
              <h4 style={{ color: '#28a745' }}>{t('actions.market_prices')}</h4>
              <p style={{ fontSize: '0.9rem', color: '#6c757d' }}>{t('actions.desc_prices')}</p>
            </Link>

            <Link to="/weather-insights" className="card" style={{ textAlign: 'center', textDecoration: 'none', color: 'inherit' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>🌤️</div>
              <h4 style={{ color: '#28a745' }}>{t('actions.weather')}</h4>
              <p style={{ fontSize: '0.9rem', color: '#6c757d' }}>{t('actions.desc_weather')}</p>
            </Link>
          </div>
        </div>

        {/* Customer Information */}
        <div className="card" style={{ marginTop: '2rem' }}>
          <div className="card-header">
            <h3 className="card-title">{t('dashboard.customer_info')}</h3>
          </div>

          <div className="grid grid-3">
            <div>
              <strong>{t('profile.name')}:</strong> {profile?.name || `${user.firstName} ${user.lastName}`}
            </div>
            <div>
              <strong>{t('profile.email')}:</strong> {profile?.email || user.email}
            </div>
            <div>
              <strong>{t('profile.phone_number')}:</strong> {profile?.phone || user.phone || t('messages.not_specified')}
            </div>
            <div>
              <strong>{t('profile.address')}:</strong> {profile?.address || user.address || t('messages.not_specified')}
            </div>
            <div>
              <strong>{t('labels.member_since')}:</strong> {profile?.member_since ? new Date(profile.member_since).toLocaleDateString() : t('common.recently', 'Recently')}
            </div>
            <div>
              <strong>{t('dashboard.total_orders')}:</strong> {stats.total_orders}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CustomerDashboard;
