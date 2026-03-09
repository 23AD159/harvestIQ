import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

const Home = () => {
  const { t } = useTranslation();

  const features = [
    {
      icon: '🤖',
      title: t('features.ai_quality'),
      description: t('features.ai_quality_desc')
    },
    {
      icon: '🌾',
      title: t('features.crop_rec'),
      description: t('features.crop_rec_desc')
    },
    {
      icon: '📊',
      title: t('features.market_prices'),
      description: t('features.market_prices_desc')
    },
    {
      icon: '🌤️',
      title: t('features.weather'),
      description: t('features.weather_desc')
    },
    {
      icon: '🚚',
      title: t('features.logistics'),
      description: t('features.logistics_desc')
    },
    {
      icon: '💳',
      title: t('features.payments'),
      description: t('features.payments_desc')
    }
  ];

  const stats = [
    { number: '500+', label: t('stats.active_farmers') },
    { number: '2000+', label: t('stats.happy_customers') },
    { number: '50+', label: t('stats.product_categories') },
    { number: '95%', label: t('stats.quality_score') }
  ];

  return (
    <div>
      {/* Hero Section */}
      <section className="hero">
        <div className="container">
          <h1>{t('home.hero_title')}</h1>
          <p>{t('home.hero_subtitle')}</p>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/register" className="btn btn-primary">{t('home.join_farmer')}</Link>
            <Link to="/register" className="btn btn-secondary">{t('home.shop_produce')}</Link>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section style={{ padding: '4rem 0', backgroundColor: 'white' }}>
        <div className="container">
          <div className="dashboard-header">
            <h2 className="dashboard-title">{t('home.why_choose')}</h2>
            <p>{t('home.why_subtitle')}</p>
          </div>

          <div className="grid grid-3">
            {features.map((feature, index) => (
              <div key={index} className="card" style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>{feature.icon}</div>
                <h3 style={{ marginBottom: '1rem', color: '#28a745' }}>{feature.title}</h3>
                <p>{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section style={{ padding: '4rem 0', backgroundColor: '#f8f9fa' }}>
        <div className="container">
          <div className="stats-grid">
            {stats.map((stat, index) => (
              <div key={index} className="stat-card">
                <div className="stat-number">{stat.number}</div>
                <div className="stat-label">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section style={{ padding: '4rem 0', backgroundColor: 'white' }}>
        <div className="container">
          <div className="dashboard-header">
            <h2 className="dashboard-title">{t('home.how_it_works')}</h2>
            <p>{t('home.how_subtitle')}</p>
          </div>

          <div className="grid grid-4">
            <div className="card" style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>👨‍🌾</div>
              <h3 style={{ marginBottom: '1rem', color: '#28a745' }}>1. {t('steps.farmer_uploads')}</h3>
              <p>{t('steps.farmer_uploads_desc')}</p>
            </div>

            <div className="card" style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>🤖</div>
              <h3 style={{ marginBottom: '1rem', color: '#28a745' }}>2. {t('steps.ai_check')}</h3>
              <p>{t('steps.ai_check_desc')}</p>
            </div>

            <div className="card" style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>🛒</div>
              <h3 style={{ marginBottom: '1rem', color: '#28a745' }}>3. {t('steps.customer_orders')}</h3>
              <p>{t('steps.customer_orders_desc')}</p>
            </div>

            <div className="card" style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>🚚</div>
              <h3 style={{ marginBottom: '1rem', color: '#28a745' }}>4. {t('steps.fast_delivery')}</h3>
              <p>{t('steps.fast_delivery_desc')}</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section style={{ padding: '4rem 0', backgroundColor: '#28a745', color: 'white', textAlign: 'center' }}>
        <div className="container">
          <h2 style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>{t('home.ready_title')}</h2>
          <p style={{ fontSize: '1.2rem', marginBottom: '2rem', opacity: 0.9 }}>
            {t('home.ready_subtitle')}
          </p>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/register" className="btn" style={{ backgroundColor: 'white', color: '#28a745' }}>
              {t('home.start_selling')}
            </Link>
            <Link to="/register" className="btn" style={{ backgroundColor: 'transparent', color: 'white', border: '2px solid white' }}>
              {t('home.start_shopping')}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
