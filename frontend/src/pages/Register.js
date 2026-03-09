import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';
import config from '../config';

const Register = () => {
  const { t } = useTranslation();
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    userType: 'customer',
    phone: '',
    address: '',
    farmName: '', // Only for farmers
    farmSize: '', // Only for farmers
    soilType: ''  // Only for farmers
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

    // Basic validation
    if (formData.password !== formData.confirmPassword) {
      setError(t('validation.passwords_not_match'));
      setIsLoading(false);
      return;
    }

    if (formData.password.length < 6) {
      setError(t('validation.password_length'));
      setIsLoading(false);
      return;
    }

    try {
      const response = await fetch(config.endpoints.register, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          firstName: formData.firstName,
          lastName: formData.lastName,
          email: formData.email,
          password: formData.password,
          userType: formData.userType,
          phone: formData.phone,
          address: formData.address,
          farmName: formData.farmName,
          farmSize: formData.farmSize,
          soilType: formData.soilType,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        // Auto-login user after successful registration
        const userData = {
          email: formData.email,
          userType: formData.userType,
          firstName: formData.firstName,
          lastName: formData.lastName
        };
        login(userData);

        // Redirect based on user type
        if (formData.userType === "farmer") {
          navigate("/farmer-dashboard");
        } else {
          navigate("/customer-dashboard");
        }
      } else {
        setError(data.error || t('validation.registration_failed'));
      }
    } catch (err) {
      setError(t('validation.server_error'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{ padding: '4rem 0', minHeight: '80vh' }}>
      <div className="container">
        <div style={{ maxWidth: '600px', margin: '0 auto' }}>
          <div className="card">
            <div className="card-header">
              <h2 className="card-title" style={{ textAlign: 'center' }}>{t('auth.register_title')}</h2>
              <p style={{ textAlign: 'center', color: '#6c757d' }}>
                {t('auth.register_subtitle')}
              </p>
            </div>

            {error && (
              <div className="alert alert-error">{error}</div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">{t('auth.user_type')} *</label>
                <select
                  name="userType"
                  value={formData.userType}
                  onChange={handleChange}
                  className="form-input"
                  required
                >
                  <option value="customer">{t('auth.customer')}</option>
                  <option value="farmer">{t('auth.farmer')}</option>
                </select>
              </div>

              <div className="grid grid-2">
                <div className="form-group">
                  <label className="form-label">{t('profile.first_name')} *</label>
                  <input
                    type="text"
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleChange}
                    className="form-input"
                    placeholder={t('profile.first_name')}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">{t('profile.last_name')} *</label>
                  <input
                    type="text"
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleChange}
                    className="form-input"
                    placeholder={t('profile.last_name')}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">{t('auth.email_label')} *</label>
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
                <label className="form-label">{t('profile.phone_number')} *</label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  className="form-input"
                  placeholder={t('profile.phone_number')}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">{t('profile.address')} *</label>
                <textarea
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  className="form-input form-textarea"
                  placeholder={t('profile.address')}
                  required
                />
              </div>

              {/* Farmer-specific fields */}
              {formData.userType === 'farmer' && (
                <>
                  <div className="form-group">
                    <label className="form-label">{t('profile.farm_name')}</label>
                    <input
                      type="text"
                      name="farmName"
                      value={formData.farmName}
                      onChange={handleChange}
                      className="form-input"
                      placeholder={t('profile.farm_name')}
                    />
                  </div>

                  <div className="grid grid-2">
                    <div className="form-group">
                      <label className="form-label">{t('profile.farm_size')}</label>
                      <input
                        type="number"
                        name="farmSize"
                        value={formData.farmSize}
                        onChange={handleChange}
                        className="form-input"
                        placeholder={t('profile.farm_size')}
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label">{t('profile.soil_type')}</label>
                      <select
                        name="soilType"
                        value={formData.soilType}
                        onChange={handleChange}
                        className="form-input"
                      >
                        <option value="">{t('crop_rec.select_soil')}</option>
                        <option value="clay">{t('soil_types.clay')}</option>
                        <option value="loam">{t('soil_types.loam')}</option>
                        <option value="sandy">{t('soil_types.sandy')}</option>
                        <option value="silt">{t('soil_types.silt')}</option>
                        <option value="black">{t('soil_types.black')}</option>
                        <option value="red">{t('soil_types.red')}</option>
                      </select>
                    </div>
                  </div>
                </>
              )}

              <div className="grid grid-2">
                <div className="form-group">
                  <label className="form-label">{t('auth.password_label')} *</label>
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

                <div className="form-group">
                  <label className="form-label">{t('auth.confirm_password_label')} *</label>
                  <input
                    type="password"
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    className="form-input"
                    placeholder={t('auth.confirm_password_placeholder')}
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: '100%' }}
                disabled={isLoading}
              >
                {isLoading ? t('messages.please_wait') : t('auth.register_btn')}
              </button>
            </form>

            <div style={{ textAlign: 'center', marginTop: '2rem' }}>
              <p style={{ color: '#6c757d' }}>
                {t('auth.already_account')}{' '}
                <Link to="/login" style={{ color: '#28a745', textDecoration: 'none' }}>
                  {t('nav.login')}
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
