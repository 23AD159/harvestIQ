import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const navigate = useNavigate();
  const { user, logout, isAuthenticated, isFarmer, isCustomer } = useAuth();
  const { t, i18n } = useTranslation();

  const handleLogout = () => {
    logout();
    setIsMenuOpen(false);
    navigate('/');
  };

  return (
    <header className="header">
      <div className="container">
        <div className="header-content">
          <Link to="/" className="logo">
            🌾 FarmFresh
          </Link>

          <nav className={`nav-menu ${isMenuOpen ? 'active' : ''}`}>
            {/* Public Pages - Always Visible */}
            <Link to="/" onClick={() => setIsMenuOpen(false)}>{t('nav.home')}</Link>

            {!isAuthenticated() ? (
              <>
                {/* Public Navigation for Unauthenticated Users */}
                <Link to="/features" onClick={() => setIsMenuOpen(false)}>{t('nav.features')}</Link>
                <Link to="/market-prices" onClick={() => setIsMenuOpen(false)}>{t('nav.market_prices')}</Link>
                <Link to="/weather-insights" onClick={() => setIsMenuOpen(false)}>{t('nav.weather')}</Link>
                <Link to="/about" onClick={() => setIsMenuOpen(false)}>{t('nav.about')}</Link>
                <Link to="/contact" onClick={() => setIsMenuOpen(false)}>{t('nav.contact')}</Link>
                <Link to="/register" className="btn btn-primary" style={{ marginLeft: '1rem' }} onClick={() => setIsMenuOpen(false)}>
                  {t('nav.register')}
                </Link>
                <Link to="/login" className="btn btn-secondary" onClick={() => setIsMenuOpen(false)}>
                  {t('nav.login')}
                </Link>
              </>
            ) : (
              <>
                {/* Authenticated Navigation */}
                {isFarmer() && (
                  <>
                    {/* Farmer-Specific Pages */}
                    <Link to="/farmer-dashboard" onClick={() => setIsMenuOpen(false)}>{t('nav.dashboard')}</Link>
                    <Link to="/products" onClick={() => setIsMenuOpen(false)}>{t('nav.products')}</Link>
                    <Link to="/upload-product" onClick={() => setIsMenuOpen(false)}>{t('nav.upload_product')}</Link>
                    <Link to="/crop-recommendation" onClick={() => setIsMenuOpen(false)}>{t('nav.crop_advice')}</Link>
                    <Link to="/market-prices" onClick={() => setIsMenuOpen(false)}>{t('nav.market_prices')}</Link>
                    <Link to="/weather-insights" onClick={() => setIsMenuOpen(false)}>{t('nav.weather')}</Link>
                    <Link to="/orders" onClick={() => setIsMenuOpen(false)}>{t('dashboard.total_orders')}</Link>
                  </>
                )}

                {isCustomer() && (
                  <>
                    {/* Customer-Specific Pages */}
                    <Link to="/customer-dashboard" onClick={() => setIsMenuOpen(false)}>{t('nav.dashboard')}</Link>
                    <Link to="/products" onClick={() => setIsMenuOpen(false)}>{t('nav.products')}</Link>
                    <Link to="/cart" onClick={() => setIsMenuOpen(false)}>🛒 {t('nav.cart')}</Link>
                    <Link to="/orders" onClick={() => setIsMenuOpen(false)}>{t('dashboard.my_orders')}</Link>
                    <Link to="/track" onClick={() => setIsMenuOpen(false)}>{t('nav.track')}</Link>
                    <Link to="/market-prices" onClick={() => setIsMenuOpen(false)}>{t('nav.market_prices')}</Link>
                    <Link to="/weather-insights" onClick={() => setIsMenuOpen(false)}>{t('nav.weather')}</Link>
                  </>
                )}

                {/* Common Authenticated Links */}
                <div style={{ marginLeft: 'auto', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <Link to="/profile" onClick={() => setIsMenuOpen(false)} style={{ color: '#28a745', fontWeight: '500', textDecoration: 'none' }}>
                    👤 {user?.firstName || user?.email}
                  </Link>
                  <button onClick={handleLogout} className="btn btn-secondary">
                    {t('nav.logout')}
                  </button>
                </div>
              </>
            )}
          </nav>

          {/* Language Switcher */}
          <div style={{ display: 'flex', gap: '8px', marginLeft: '15px' }}>
            <button
              onClick={() => i18n.changeLanguage('en')}
              style={{
                padding: '6px 12px',
                backgroundColor: i18n.language === 'en' ? '#28a745' : 'white',
                color: i18n.language === 'en' ? 'white' : '#28a745',
                border: '2px solid #28a745',
                borderRadius: '5px',
                cursor: 'pointer',
                fontSize: '13px',
                fontWeight: '500'
              }}
            >
              EN
            </button>
            <button
              onClick={() => i18n.changeLanguage('ta')}
              style={{
                padding: '6px 12px',
                backgroundColor: i18n.language === 'ta' ? '#28a745' : 'white',
                color: i18n.language === 'ta' ? 'white' : '#28a745',
                border: '2px solid #28a745',
                borderRadius: '5px',
                cursor: 'pointer',
                fontSize: '13px',
                fontWeight: '500'
              }}
            >
              தமிழ்
            </button>
          </div>

          <button
            className="mobile-menu-btn"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            ☰
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;
