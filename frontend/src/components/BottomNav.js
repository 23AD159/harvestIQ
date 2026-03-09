import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './BottomNav.css';

const BottomNav = () => {
    const { isCustomer, isFarmer } = useAuth();

    return (
        <nav className="bottom-nav">
            <NavLink to="/" className={({ isActive }) => (isActive ? 'nav-item active' : 'nav-item')}>
                <span className="icon">🏠</span>
                <span className="label">Home</span>
            </NavLink>

            <NavLink to="/market-prices" className={({ isActive }) => (isActive ? 'nav-item active' : 'nav-item')}>
                <span className="icon">📊</span>
                <span className="label">Market</span>
            </NavLink>

            {isCustomer() && (
                <NavLink to="/cart" className={({ isActive }) => (isActive ? 'nav-item active' : 'nav-item')}>
                    <span className="icon">🛒</span>
                    <span className="label">Cart</span>
                </NavLink>
            )}

            {isFarmer() && (
                <NavLink to="/farmer-dashboard" className={({ isActive }) => (isActive ? 'nav-item active' : 'nav-item')}>
                    <span className="icon">🌾</span>
                    <span className="label">Dashboard</span>
                </NavLink>
            )}

            <NavLink to="/profile" className={({ isActive }) => (isActive ? 'nav-item active' : 'nav-item')}>
                <span className="icon">👤</span>
                <span className="label">Account</span>
            </NavLink>
        </nav>
    );
};

export default BottomNav;
