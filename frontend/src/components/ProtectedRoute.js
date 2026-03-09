import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ children, requireFarmer, requireCustomer }) => {
    const { user, loading } = useAuth();

    if (loading) {
        return (
            <div style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                minHeight: '80vh'
            }}>
                <div style={{ textAlign: 'center' }}>
                    <div style={{
                        fontSize: '3rem',
                        marginBottom: '1rem',
                        animation: 'spin 1s linear infinite'
                    }}>🌾</div>
                    <p>Loading...</p>
                </div>
            </div>
        );
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    if (requireFarmer && user.userType !== 'farmer') {
        return <Navigate to="/customer-dashboard" replace />;
    }

    if (requireCustomer && user.userType !== 'customer') {
        return <Navigate to="/farmer-dashboard" replace />;
    }

    return children;
};

export default ProtectedRoute;
