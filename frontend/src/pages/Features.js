import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

const Features = () => {
    const { t } = useTranslation();

    const features = [
        {
            icon: '🤖',
            title: t('features.ai_quality'),
            description: t('features.ai_quality_desc'),
            benefits: t('features_page.ai_benefits', { returnObjects: true }) || []
        },
        {
            icon: '🌾',
            title: t('features.crop_rec'),
            description: t('features.crop_rec_desc'),
            benefits: t('features_page.crop_benefits', { returnObjects: true }) || []
        },
        {
            icon: '📊',
            title: t('features.market_prices'),
            description: t('features.market_prices_desc'),
            benefits: t('features_page.price_benefits', { returnObjects: true }) || []
        },
        {
            icon: '🌤️',
            title: t('features.weather'),
            description: t('features.weather_desc'),
            benefits: t('features_page.weather_benefits', { returnObjects: true }) || []
        },
        {
            icon: '🚚',
            title: t('features.logistics'),
            description: t('features.logistics_desc'),
            benefits: t('features_page.logistics_benefits', { returnObjects: true }) || []
        },
        {
            icon: '💳',
            title: t('features.payments'),
            description: t('features.payments_desc'),
            benefits: t('features_page.payment_benefits', { returnObjects: true }) || []
        }
    ];

    const workflow = [
        {
            step: '1',
            title: t('features_page.workflow.step1_title'),
            description: t('features_page.workflow.step1_desc'),
            icon: '👨‍🌾'
        },
        {
            step: '2',
            title: t('features_page.workflow.step2_title'),
            description: t('features_page.workflow.step2_desc'),
            icon: '📸'
        },
        {
            step: '3',
            title: t('features_page.workflow.step3_title'),
            description: t('features_page.workflow.step3_desc'),
            icon: '🤖'
        },
        {
            step: '4',
            title: t('features_page.workflow.step4_title'),
            description: t('features_page.workflow.step4_desc'),
            icon: '🛒'
        },
        {
            step: '5',
            title: t('features_page.workflow.step5_title'),
            description: t('features_page.workflow.step5_desc'),
            icon: '📦'
        },
        {
            step: '6',
            title: t('features_page.workflow.step6_title'),
            description: t('features_page.workflow.step6_desc'),
            icon: '🚚'
        }
    ];

    return (
        <div style={{ padding: '4rem 0', backgroundColor: '#f8f9fa' }}>
            <div className="container">
                {/* Hero Section */}
                <div style={{ textAlign: 'center', marginBottom: '4rem' }}>
                    <h1 style={{ fontSize: '3rem', marginBottom: '1rem', color: '#28a745' }}>
                        {t('features_page.title')}
                    </h1>
                    <p style={{ fontSize: '1.2rem', color: '#6c757d', maxWidth: '800px', margin: '0 auto' }}>
                        {t('features_page.subtitle')}
                    </p>
                </div>

                {/* Features Grid */}
                <div style={{ marginBottom: '4rem' }}>
                    <h2 style={{ textAlign: 'center', marginBottom: '2rem', fontSize: '2rem' }}>
                        {t('features_page.key_features')}
                    </h2>
                    <div className="grid grid-2" style={{ gap: '2rem' }}>
                        {features.map((feature, index) => (
                            <div key={index} className="card">
                                <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>{feature.icon}</div>
                                <h3 style={{ color: '#28a745', marginBottom: '1rem' }}>{feature.title}</h3>
                                <p style={{ color: '#6c757d', marginBottom: '1.5rem', lineHeight: '1.6' }}>
                                    {feature.description}
                                </p>
                                <div style={{
                                    backgroundColor: '#f8f9fa',
                                    padding: '1rem',
                                    borderRadius: '8px',
                                    borderLeft: '4px solid #28a745'
                                }}>
                                    <h4 style={{ marginBottom: '0.75rem', fontSize: '0.9rem', color: '#28a745' }}>
                                        {t('features_page.benefits')}
                                    </h4>
                                    <ul style={{ margin: 0, paddingLeft: '1.5rem' }}>
                                        {Array.isArray(feature.benefits) && feature.benefits.map((benefit, idx) => (
                                            <li key={idx} style={{ color: '#6c757d', marginBottom: '0.5rem' }}>
                                                {benefit}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* How It Works */}
                <div style={{ marginBottom: '4rem' }}>
                    <h2 style={{ textAlign: 'center', marginBottom: '2rem', fontSize: '2rem' }}>
                        {t('features_page.how_it_works')}
                    </h2>
                    <p style={{ textAlign: 'center', color: '#6c757d', marginBottom: '3rem', fontSize: '1.1rem' }}>
                        {t('features_page.simple_steps')}
                    </p>

                    <div className="grid grid-3" style={{ gap: '2rem' }}>
                        {workflow.map((item, index) => (
                            <div key={index} className="card" style={{ textAlign: 'center', position: 'relative' }}>
                                <div style={{
                                    position: 'absolute',
                                    top: '-15px',
                                    left: '50%',
                                    transform: 'translateX(-50%)',
                                    width: '50px',
                                    height: '50px',
                                    borderRadius: '50%',
                                    backgroundColor: '#28a745',
                                    color: 'white',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: '1.5rem',
                                    fontWeight: '700',
                                    border: '4px solid white'
                                }}>
                                    {item.step}
                                </div>
                                <div style={{ fontSize: '3rem', margin: '2rem 0 1rem' }}>{item.icon}</div>
                                <h3 style={{ color: '#28a745', marginBottom: '0.75rem' }}>{item.title}</h3>
                                <p style={{ color: '#6c757d' }}>{item.description}</p>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Technology Stack */}
                <div className="card" style={{ marginBottom: '4rem', backgroundColor: 'white' }}>
                    <h2 style={{ textAlign: 'center', marginBottom: '2rem', fontSize: '2rem', color: '#28a745' }}>
                        🔬 {t('features_page.tech_stack')}
                    </h2>
                    <div className="grid grid-3">
                        <div style={{ textAlign: 'center', padding: '1.5rem' }}>
                            <h4 style={{ marginBottom: '1rem', color: '#28a745' }}>{t('features_page.frontend')}</h4>
                            <p style={{ color: '#6c757d', lineHeight: '1.8' }}>
                                React.js<br />
                                Modern UI/UX<br />
                                Responsive Design<br />
                                Real-time Updates
                            </p>
                        </div>
                        <div style={{ textAlign: 'center', padding: '1.5rem' }}>
                            <h4 style={{ marginBottom: '1rem', color: '#28a745' }}>{t('features_page.backend')}</h4>
                            <p style={{ color: '#6c757d', lineHeight: '1.8' }}>
                                Flask (Python)<br />
                                MongoDB Database<br />
                                RESTful APIs<br />
                                Secure Authentication
                            </p>
                        </div>
                        <div style={{ textAlign: 'center', padding: '1.5rem' }}>
                            <h4 style={{ marginBottom: '1rem', color: '#28a745' }}>{t('features_page.ai_ml')}</h4>
                            <p style={{ color: '#6c757d', lineHeight: '1.8' }}>
                                Deep Learning (CNN)<br />
                                Image Classification<br />
                                Quality Detection<br />
                                Crop Recommendation
                            </p>
                        </div>
                    </div>
                </div>

                {/* CTA */}
                <div style={{
                    textAlign: 'center',
                    padding: '3rem',
                    backgroundColor: '#28a745',
                    borderRadius: '12px',
                    color: 'white'
                }}>
                    <h2 style={{ marginBottom: '1rem', fontSize: '2rem' }}>{t('features_page.cta_title')}</h2>
                    <p style={{ marginBottom: '2rem', opacity: 0.9, fontSize: '1.1rem' }}>
                        {t('features_page.cta_subtitle')}
                    </p>
                    <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                        <Link to="/register" className="btn" style={{ backgroundColor: 'white', color: '#28a745' }}>
                            {t('features_page.get_started')}
                        </Link>
                        <Link to="/about" className="btn" style={{ backgroundColor: 'transparent', color: 'white', border: '2px solid white' }}>
                            {t('features_page.learn_more')}
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Features;
