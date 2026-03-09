import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

const Contact = () => {
    const { t } = useTranslation();

    const [formData, setFormData] = useState({
        name: '',
        email: '',
        subject: '',
        message: ''
    });
    const [submitted, setSubmitted] = useState(false);

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        // Simulate form submission
        console.log('Contact form submitted:', formData);
        setSubmitted(true);
        setTimeout(() => {
            setSubmitted(false);
            setFormData({ name: '', email: '', subject: '', message: '' });
        }, 3000);
    };

    return (
        <div style={{ padding: '4rem 0', minHeight: '80vh', backgroundColor: '#f8f9fa' }}>
            <div className="container">
                <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
                    <h1 style={{ fontSize: '3rem', marginBottom: '1rem', color: '#28a745' }}>
                        {t('contact.title')}
                    </h1>
                    <p style={{ fontSize: '1.2rem', color: '#6c757d' }}>
                        {t('contact.subtitle')}
                    </p>
                </div>

                <div className="grid grid-2" style={{ gap: '3rem' }}>
                    {/* Contact Form */}
                    <div className="card">
                        <h2 style={{ marginBottom: '1.5rem', color: '#28a745' }}>{t('contact.send_message')}</h2>

                        {submitted && (
                            <div className="alert alert-success">
                                {t('contact.thank_you')}
                            </div>
                        )}

                        <form onSubmit={handleSubmit}>
                            <div className="form-group">
                                <label className="form-label">{t('contact.name')} *</label>
                                <input
                                    type="text"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    className="form-input"
                                    placeholder={t('contact.name')}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label className="form-label">{t('contact.email')} *</label>
                                <input
                                    type="email"
                                    name="email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    className="form-input"
                                    placeholder={t('contact.email')}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label className="form-label">{t('contact.subject')} *</label>
                                <input
                                    type="text"
                                    name="subject"
                                    value={formData.subject}
                                    onChange={handleChange}
                                    className="form-input"
                                    placeholder={t('contact.subject')}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label className="form-label">{t('contact.message')} *</label>
                                <textarea
                                    name="message"
                                    value={formData.message}
                                    onChange={handleChange}
                                    className="form-input form-textarea"
                                    placeholder={t('contact.message')}
                                    rows="5"
                                    required
                                />
                            </div>

                            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                                {t('contact.send_btn')}
                            </button>
                        </form>
                    </div>

                    {/* Contact Information */}
                    <div>
                        <div className="card" style={{ marginBottom: '2rem' }}>
                            <h2 style={{ marginBottom: '1.5rem', color: '#28a745' }}>{t('contact.get_in_touch')}</h2>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                                <div style={{ display: 'flex', gap: '1rem', alignItems: 'start' }}>
                                    <div style={{ fontSize: '2rem' }}>📧</div>
                                    <div>
                                        <h4 style={{ marginBottom: '0.5rem' }}>{t('contact.email')}</h4>
                                        <p style={{ color: '#6c757d', margin: 0 }}>support@farmfresh.com</p>
                                        <p style={{ color: '#6c757d', margin: 0 }}>sales@farmfresh.com</p>
                                    </div>
                                </div>

                                <div style={{ display: 'flex', gap: '1rem', alignItems: 'start' }}>
                                    <div style={{ fontSize: '2rem' }}>📞</div>
                                    <div>
                                        <h4 style={{ marginBottom: '0.5rem' }}>{t('contact.phone')}</h4>
                                        <p style={{ color: '#6c757d', margin: 0 }}>+91 1800-123-4567 (Toll Free)</p>
                                        <p style={{ color: '#6c757d', margin: 0 }}>+91 98765-43210</p>
                                    </div>
                                </div>

                                <div style={{ display: 'flex', gap: '1rem', alignItems: 'start' }}>
                                    <div style={{ fontSize: '2rem' }}>📍</div>
                                    <div>
                                        <h4 style={{ marginBottom: '0.5rem' }}>{t('contact.address')}</h4>
                                        <p style={{ color: '#6c757d', margin: 0 }}>
                                            FarmFresh Headquarters<br />
                                            123 Agriculture Avenue<br />
                                            Coimbatore, Tamil Nadu 641001<br />
                                            📍 Coimbatore, Tamil Nadu, India
                                        </p>
                                    </div>
                                </div>

                                <div style={{ display: 'flex', gap: '1rem', alignItems: 'start' }}>
                                    <div style={{ fontSize: '2rem' }}>🕒</div>
                                    <div>
                                        <h4 style={{ marginBottom: '0.5rem' }}>{t('contact.business_hours')}</h4>
                                        <p style={{ color: '#6c757d', margin: 0 }}>
                                            Monday - Friday: 9:00 AM - 6:00 PM<br />
                                            Saturday: 9:00 AM - 2:00 PM<br />
                                            Sunday: Closed
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="card" style={{ backgroundColor: '#28a745', color: 'white' }}>
                            <h3 style={{ marginBottom: '1rem' }}>{t('contact.need_help')}</h3>
                            <p style={{ marginBottom: '1rem', opacity: 0.9 }}>
                                {t('contact.help_text')}
                            </p>
                            <button
                                className="btn"
                                style={{
                                    backgroundColor: 'white',
                                    color: '#28a745',
                                    width: '100%'
                                }}
                            >
                                {t('contact.chat_support')}
                            </button>
                        </div>
                    </div>
                </div>

                {/* FAQ Section */}
                <div style={{ marginTop: '4rem' }}>
                    <h2 style={{ textAlign: 'center', marginBottom: '2rem', fontSize: '2rem' }}>
                        {t('contact.faq_title')}
                    </h2>
                    <div className="grid grid-2">
                        <div className="card">
                            <h4 style={{ color: '#28a745', marginBottom: '0.5rem' }}>
                                How do I register as a farmer?
                            </h4>
                            <p style={{ color: '#6c757d' }}>
                                Click on the Register button and select "Farmer" as your user type. Fill in your farm details and submit the form.
                            </p>
                        </div>

                        <div className="card">
                            <h4 style={{ color: '#28a745', marginBottom: '0.5rem' }}>
                                What are the delivery charges?
                            </h4>
                            <p style={{ color: '#6c757d' }}>
                                Delivery charges vary based on your location and order value. Orders above ₹500 get free delivery.
                            </p>
                        </div>

                        <div className="card">
                            <h4 style={{ color: '#28a745', marginBottom: '0.5rem' }}>
                                How does the AI quality check work?
                            </h4>
                            <p style={{ color: '#6c757d' }}>
                                Our AI model analyzes product images to detect freshness and quality. Only products passing the quality check are listed.
                            </p>
                        </div>

                        <div className="card">
                            <h4 style={{ color: '#28a745', marginBottom: '0.5rem' }}>
                                What payment methods do you accept?
                            </h4>
                            <p style={{ color: '#6c757d' }}>
                                We accept all major credit/debit cards, UPI, net banking, and digital wallets through our secure payment gateway.
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Contact;
