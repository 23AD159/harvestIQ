import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

const About = () => {
    const { t } = useTranslation();

    const team = [
        {
            name: 'Agricultural Experts',
            role: 'Quality Assurance',
            description: 'Ensuring the highest standards of produce quality',
            icon: '👨‍🌾'
        },
        {
            name: 'AI Engineers',
            role: 'Technology Development',
            description: 'Building cutting-edge AI models for quality detection',
            icon: '🤖'
        },
        {
            name: 'Logistics Team',
            role: 'Delivery Management',
            description: 'Ensuring fast and reliable delivery services',
            icon: '🚚'
        },
        {
            name: 'Customer Support',
            role: 'User Experience',
            description: '24/7 support for farmers and customers',
            icon: '💬'
        }
    ];

    const achievements = [
        { number: '500+', label: t('stats.active_farmers'), icon: '🌾' },
        { number: '2000+', label: t('stats.happy_customers'), icon: '😊' },
        { number: '50+', label: t('stats.product_categories'), icon: '🥬' },
        { number: '95%', label: t('stats.quality_score'), icon: '⭐' }
    ];

    return (
        <div style={{ padding: '4rem 0', backgroundColor: '#f8f9fa' }}>
            <div className="container">
                {/* Hero Section */}
                <div style={{ textAlign: 'center', marginBottom: '4rem' }}>
                    <h1 style={{ fontSize: '3rem', marginBottom: '1rem', color: '#28a745' }}>
                        {t('about.title')}
                    </h1>
                    <p style={{ fontSize: '1.2rem', color: '#6c757d', maxWidth: '800px', margin: '0 auto' }}>
                        {t('about.subtitle')}
                    </p>
                </div>

                {/* Mission & Vision */}
                <div className="grid grid-2" style={{ marginBottom: '4rem' }}>
                    <div className="card">
                        <h2 style={{ color: '#28a745', marginBottom: '1rem' }}>🎯 {t('about.mission_title')}</h2>
                        <p style={{ lineHeight: '1.8' }}>
                            {t('about.mission_text')}
                        </p>
                    </div>

                    <div className="card">
                        <h2 style={{ color: '#28a745', marginBottom: '1rem' }}>🔭 {t('about.vision_title')}</h2>
                        <p style={{ lineHeight: '1.8' }}>
                            {t('about.vision_text')}
                        </p>
                    </div>
                </div>

                {/* Achievements */}
                <div style={{ marginBottom: '4rem' }}>
                    <h2 style={{ textAlign: 'center', marginBottom: '2rem', fontSize: '2rem' }}>
                        {t('about.achievements')}
                    </h2>
                    <div className="grid grid-4">
                        {achievements.map((achievement, index) => (
                            <div key={index} className="card" style={{ textAlign: 'center' }}>
                                <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>{achievement.icon}</div>
                                <div style={{ fontSize: '2.5rem', fontWeight: '700', color: '#28a745', marginBottom: '0.5rem' }}>
                                    {achievement.number}
                                </div>
                                <div style={{ color: '#6c757d', fontWeight: '500' }}>{achievement.label}</div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Our Team */}
                <div style={{ marginBottom: '4rem' }}>
                    <h2 style={{ textAlign: 'center', marginBottom: '2rem', fontSize: '2rem' }}>
                        {t('about.our_team')}
                    </h2>
                    <div className="grid grid-4">
                        {team.map((member, index) => (
                            <div key={index} className="card" style={{ textAlign: 'center' }}>
                                <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>{member.icon}</div>
                                <h3 style={{ marginBottom: '0.5rem', color: '#28a745' }}>{member.name}</h3>
                                <p style={{ fontWeight: '600', color: '#6c757d', marginBottom: '0.5rem' }}>
                                    {member.role}
                                </p>
                                <p style={{ fontSize: '0.9rem', color: '#6c757d' }}>{member.description}</p>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Technology Stack */}
                <div className="card" style={{ marginBottom: '4rem' }}>
                    <h2 style={{ color: '#28a745', marginBottom: '1.5rem', textAlign: 'center' }}>
                        🔬 Our Technology
                    </h2>
                    <div className="grid grid-3">
                        <div style={{ textAlign: 'center', padding: '1rem' }}>
                            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🤖</div>
                            <h4 style={{ marginBottom: '0.5rem' }}>AI Quality Check</h4>
                            <p style={{ color: '#6c757d', fontSize: '0.9rem' }}>
                                Deep learning models analyze produce images to ensure only fresh, high-quality items are listed
                            </p>
                        </div>
                        <div style={{ textAlign: 'center', padding: '1rem' }}>
                            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📊</div>
                            <h4 style={{ marginBottom: '0.5rem' }}>Real-time Pricing</h4>
                            <p style={{ color: '#6c757d', fontSize: '0.9rem' }}>
                                Live market price updates help farmers set competitive prices and customers get fair deals
                            </p>
                        </div>
                        <div style={{ textAlign: 'center', padding: '1rem' }}>
                            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🌤️</div>
                            <h4 style={{ marginBottom: '0.5rem' }}>Weather Insights</h4>
                            <p style={{ color: '#6c757d', fontSize: '0.9rem' }}>
                                AI-powered weather forecasting helps farmers make informed decisions about planting and harvesting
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
                    <h2 style={{ marginBottom: '1rem', fontSize: '2rem' }}>{t('about.join_community')}</h2>
                    <p style={{ marginBottom: '2rem', opacity: 0.9, fontSize: '1.1rem' }}>
                        {t('about.join_subtitle')}
                    </p>
                    <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                        <Link to="/register" className="btn" style={{ backgroundColor: 'white', color: '#28a745' }}>
                            {t('about.get_started')}
                        </Link>
                        <Link to="/products" className="btn" style={{ backgroundColor: 'transparent', color: 'white', border: '2px solid white' }}>
                            {t('about.browse_products')}
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default About;
