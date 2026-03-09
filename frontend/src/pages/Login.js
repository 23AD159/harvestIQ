import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';
import config from '../config';

const Login = () => {
  const { t } = useTranslation();
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { login } = useAuth();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const response = await fetch(config.endpoints.login, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: formData.email,
          password: formData.password,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        // Store user info using AuthContext
        login(data.user);

        // Redirect based on user type
        if (data.user.userType === 'farmer') {
          navigate('/farmer-dashboard');
        } else {
          navigate('/customer-dashboard');
        }
      } else {
        setError(data.error || t('messages.error'));
      }
    } catch (err) {
      setError(t('messages.error'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{ padding: '4rem 0', minHeight: '80vh', display: 'flex', alignItems: 'center' }}>
      <div className="container">
        <div style={{ maxWidth: '500px', margin: '0 auto' }}>
          <div className="card">
            <div className="card-header">
              <h2 className="card-title" style={{ textAlign: 'center' }}>{t('messages.welcome')}</h2>
              <p style={{ textAlign: 'center', color: '#6c757d' }}>
                {t('auth.login_title')}
              </p>
            </div>

            {error && (
              <div className="alert alert-error">{error}</div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">{t('auth.email_label')}</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className="form-input"
                  placeholder={t('auth.email_label')}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">{t('auth.password_label')}</label>
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  className="form-input"
                  placeholder={t('auth.password_label')}
                  required
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: '100%' }}
                disabled={isLoading}
              >
                {isLoading ? t('messages.please_wait') : t('auth.login_btn')}
              </button>
            </form>

            <div style={{ textAlign: 'center', marginTop: '2rem' }}>
              <p style={{ color: '#6c757d' }}>
                {t('auth.no_account')}{' '}
                <Link to="/register" style={{ color: '#28a745', textDecoration: 'none' }}>
                  {t('nav.register')}
                </Link>
              </p>
            </div>

            <div style={{ marginTop: '2rem', padding: '1rem', backgroundColor: '#f8f9fa', borderRadius: '8px' }}>
              <h4 style={{ marginBottom: '1rem', color: '#28a745' }}>{t('demo.credentials')}:</h4>
              <p style={{ fontSize: '0.9rem', color: '#6c757d' }}>
                <strong>{t('auth.email_label')}:</strong> demo@farmfresh.com<br />
                <strong>{t('auth.password_label')}:</strong> demo123<br />
                <strong>{t('demo.note')}:</strong> {t('demo.note_text')}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
