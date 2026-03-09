import React from 'react';
import { Link } from 'react-router-dom';

import { useTranslation } from 'react-i18next';

const Footer = () => {
    const { t } = useTranslation();
    return (
        <footer className="footer">
            <div className="container">
                <div className="footer-content">
                    <div className="footer-section">
                        <h3>🌾 FarmFresh</h3>
                        <p>{t('footer.description')}</p>
                    </div>

                    <div className="footer-section">
                        <h3>{t('footer.quick_links')}</h3>
                        <ul>
                            <li><Link to="/">{t('nav.home')}</Link></li>
                            <li><Link to="/products">{t('nav.products')}</Link></li>
                            <li><Link to="/market-prices">{t('nav.market_prices')}</Link></li>
                            <li><Link to="/weather-insights">{t('nav.weather')}</Link></li>
                        </ul>
                    </div>

                    <div className="footer-section">
                        <h3>{t('footer.for_farmers')}</h3>
                        <ul>
                            <li><Link to="/farmer-dashboard">{t('nav.dashboard')}</Link></li>
                            <li><Link to="/upload-product">{t('footer.upload_products')}</Link></li>
                            <li><Link to="/crop-recommendation">{t('nav.crop_advice')}</Link></li>
                            <li><Link to="/orders">{t('dashboard.total_orders')}</Link></li>
                        </ul>
                    </div>

                    <div className="footer-section">
                        <h3>{t('footer.for_customers')}</h3>
                        <ul>
                            <li><Link to="/customer-dashboard">{t('nav.dashboard')}</Link></li>
                            <li><Link to="/products">{t('footer.browse_products')}</Link></li>
                            <li><Link to="/orders">{t('nav.track')}</Link></li>
                            <li><Link to="/market-prices">{t('footer.price_comparison')}</Link></li>
                        </ul>
                    </div>

                    <div className="footer-section">
                        <h3>{t('footer.contact')}</h3>
                        <ul>
                            <li>📧 support@farmfresh.com</li>
                            <li>📞 +91 98765 43210</li>
                            <li>📍 {t('contact.address', 'Tamil Nadu, India')}</li>
                        </ul>
                    </div>
                </div>

                <div className="footer-bottom">
                    <p>&copy; 2024 FarmFresh. {t('footer.rights')}</p>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
