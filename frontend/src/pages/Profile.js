import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';
import config from '../config';

const Profile = () => {
    const { t } = useTranslation();
    const { user, updateUser } = useAuth();
    const [isEditing, setIsEditing] = useState(false);
    const [formData, setFormData] = useState({
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        address: '',
        farmName: '',
        farmSize: '',
        soilType: ''
    });
    const [message, setMessage] = useState('');

    useEffect(() => {
        if (user) {
            setFormData({
                firstName: user.firstName || '',
                lastName: user.lastName || '',
                email: user.email || '',
                phone: user.phone || '',
                address: user.address || '',
                farmName: user.farmName || '',
                farmSize: user.farmSize || '',
                soilType: user.soilType || ''
            });
        }
    }, [user]);

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setMessage('');

        try {
            // Update user profile
            const response = await fetch(`${config.endpoints.users}/${user.email}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData),
            });

            if (response.ok) {
                updateUser({ ...user, ...formData });
                setMessage(t('messages.profile_updated'));
                setIsEditing(false);
            } else {
                setMessage(t('messages.profile_update_failed'));
            }
        } catch (error) {
            setMessage(t('messages.error'));
            console.error('Error:', error);
        }
    };

    return (
        <div style={{ padding: '4rem 0', minHeight: '80vh', backgroundColor: '#f8f9fa' }}>
            <div className="container">
                <div style={{ maxWidth: '800px', margin: '0 auto' }}>
                    <div className="card">
                        <div className="card-header">
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <h2 className="card-title">👤 {t('profile.title')}</h2>
                                {!isEditing && (
                                    <button
                                        onClick={() => setIsEditing(true)}
                                        className="btn btn-primary"
                                    >
                                        {t('profile.edit_profile')}
                                    </button>
                                )}
                            </div>
                        </div>

                        {message && (
                            <div className={`alert ${message.includes('success') ? 'alert-success' : 'alert-error'}`}>
                                {message}
                            </div>
                        )}

                        <form onSubmit={handleSubmit}>
                            <div className="grid grid-2">
                                <div className="form-group">
                                    <label className="form-label">{t('profile.first_name')}</label>
                                    <input
                                        type="text"
                                        name="firstName"
                                        value={formData.firstName}
                                        onChange={handleChange}
                                        className="form-input"
                                        disabled={!isEditing}
                                        required
                                    />
                                </div>

                                <div className="form-group">
                                    <label className="form-label">{t('profile.last_name')}</label>
                                    <input
                                        type="text"
                                        name="lastName"
                                        value={formData.lastName}
                                        onChange={handleChange}
                                        className="form-input"
                                        disabled={!isEditing}
                                        required
                                    />
                                </div>
                            </div>

                            <div className="form-group">
                                <label className="form-label">{t('profile.email')}</label>
                                <input
                                    type="email"
                                    name="email"
                                    value={formData.email}
                                    className="form-input"
                                    disabled
                                    style={{ backgroundColor: '#e9ecef', cursor: 'not-allowed' }}
                                />
                                <small style={{ color: '#6c757d' }}>{t('messages.email_immutable', 'Email cannot be changed')}</small>
                            </div>

                            <div className="form-group">
                                <label className="form-label">{t('profile.phone_number')}</label>
                                <input
                                    type="tel"
                                    name="phone"
                                    value={formData.phone}
                                    onChange={handleChange}
                                    className="form-input"
                                    disabled={!isEditing}
                                />
                            </div>

                            <div className="form-group">
                                <label className="form-label">{t('profile.address')}</label>
                                <textarea
                                    name="address"
                                    value={formData.address}
                                    onChange={handleChange}
                                    className="form-input form-textarea"
                                    disabled={!isEditing}
                                    rows="3"
                                />
                            </div>

                            {user?.userType === 'farmer' && (
                                <>
                                    <div style={{
                                        marginTop: '2rem',
                                        paddingTop: '2rem',
                                        borderTop: '2px solid #e9ecef'
                                    }}>
                                        <h3 style={{ marginBottom: '1.5rem', color: '#28a745' }}>🌾 {t('profile.farm_details', 'Farm Details')}</h3>
                                    </div>

                                    <div className="form-group">
                                        <label className="form-label">{t('profile.farm_name')}</label>
                                        <input
                                            type="text"
                                            name="farmName"
                                            value={formData.farmName}
                                            onChange={handleChange}
                                            className="form-input"
                                            disabled={!isEditing}
                                        />
                                    </div>

                                    <div className="grid grid-2">
                                        <div className="form-group">
                                            <label className="form-label">{t('profile.farm_size')} ({t('units.acres', 'Acres')})</label>
                                            <input
                                                type="number"
                                                name="farmSize"
                                                value={formData.farmSize}
                                                onChange={handleChange}
                                                className="form-input"
                                                disabled={!isEditing}
                                            />
                                        </div>

                                        <div className="form-group">
                                            <label className="form-label">{t('profile.soil_type')}</label>
                                            <select
                                                name="soilType"
                                                value={formData.soilType}
                                                onChange={handleChange}
                                                className="form-input"
                                                disabled={!isEditing}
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

                            {isEditing && (
                                <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
                                    <button type="submit" className="btn btn-primary">
                                        {t('profile.save_changes')}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setIsEditing(false);
                                            setMessage('');
                                            // Reset form data
                                            if (user) {
                                                setFormData({
                                                    firstName: user.firstName || '',
                                                    lastName: user.lastName || '',
                                                    email: user.email || '',
                                                    phone: user.phone || '',
                                                    address: user.address || '',
                                                    farmName: user.farmName || '',
                                                    farmSize: user.farmSize || '',
                                                    soilType: user.soilType || ''
                                                });
                                            }
                                        }}
                                        className="btn btn-secondary"
                                    >
                                        {t('profile.cancel')}
                                    </button>
                                </div>
                            )}
                        </form>

                        <div style={{
                            marginTop: '2rem',
                            padding: '1rem',
                            backgroundColor: '#f8f9fa',
                            borderRadius: '8px'
                        }}>
                            <h4 style={{ marginBottom: '0.5rem' }}>{t('labels.account_type', 'Account Type')}</h4>
                            <p style={{ margin: 0, color: '#28a745', fontWeight: '600', textTransform: 'capitalize' }}>
                                {user?.userType ? t(`auth.${user.userType}`, user.userType) : 'N/A'}
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Profile;
