import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

import { useTranslation } from 'react-i18next';
import config from '../config';

const Track = () => {
    const { t } = useTranslation();
    const { user } = useAuth();
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchOrders = async () => {
            try {
                if (!user?.email) {
                    setLoading(false);
                    return;
                }

                // Fetch orders for the customer
                const response = await fetch(`${config.endpoints.orders}/customer/${user.email}`);
                if (response.ok) {
                    const data = await response.json();

                    // Auto-update status for each order
                    const updatedOrders = await Promise.all(data.map(async (order) => {
                        try {
                            const statusResponse = await fetch(`${config.endpoints.orders}/${order._id}/auto-update-status`);
                            if (statusResponse.ok) {
                                const statusData = await statusResponse.json();
                                return { ...order, status: statusData.status };
                            }
                        } catch (error) {
                            console.error('Error auto-updating status:', error);
                        }
                        return order;
                    }));

                    setOrders(updatedOrders);
                } else {
                    console.error('Failed to fetch orders');
                    setOrders([]);
                }
            } catch (error) {
                console.error('Error fetching orders:', error);
                setOrders([]);
            } finally {
                setLoading(false);
            }
        };

        fetchOrders();

        // Poll every 30 seconds to update order status
        const interval = setInterval(fetchOrders, 30000);
        return () => clearInterval(interval);
    }, [user]);

    const getStatusColor = (status) => {
        switch (status?.toLowerCase()) {
            case 'pending': return '#ffc107';
            case 'processing': return '#17a2b8';
            case 'shipped': return '#007bff';
            case 'delivered': return '#28a745';
            case 'cancelled': return '#dc3545';
            default: return '#6c757d';
        }
    };

    const getStatusSteps = (status) => {
        const steps = ['pending', 'processing', 'shipped', 'delivered'];
        const currentIndex = steps.indexOf(status);
        return steps.map((step, index) => ({
            name: step.charAt(0).toUpperCase() + step.slice(1),
            completed: index <= currentIndex,
            active: index === currentIndex
        }));
    };

    if (loading) {
        return (
            <div className="container" style={{ padding: '4rem 0', textAlign: 'center' }}>
                <p>{t('messages.loading')}</p>
            </div>
        );
    }

    return (
        <div style={{ padding: '4rem 0', minHeight: '80vh', backgroundColor: '#f8f9fa' }}>
            <div className="container">
                <div className="dashboard-header">
                    <h1 className="dashboard-title">📦 {t('track.title')}</h1>
                    <p>{t('track.subtitle', 'Monitor the status and delivery progress of your orders')}</p>
                </div>

                {orders.length === 0 ? (
                    <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
                        <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>📭</div>
                        <h3>{t('track.no_orders', 'No Orders Yet')}</h3>
                        <p style={{ color: '#6c757d', marginBottom: '2rem' }}>
                            {t('track.no_orders_desc', "You haven't placed any orders yet. Start shopping for fresh produce!")}
                        </p>
                        <a href="/products" className="btn btn-primary">{t('dashboard.browse_all')}</a>
                    </div>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                        {orders.map((order) => (
                            <div key={order._id} className="card">
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '2rem' }}>
                                    <div>
                                        <h3 style={{ marginBottom: '0.5rem' }}>{t('track.order_id')} #{order.orderId}</h3>
                                        <p style={{ color: '#6c757d', fontSize: '0.9rem' }}>
                                            {t('track.ordered')} {new Date(order.createdAt).toLocaleDateString()}
                                        </p>
                                    </div>
                                    <div style={{
                                        padding: '0.5rem 1rem',
                                        borderRadius: '20px',
                                        backgroundColor: getStatusColor(order.status) + '20',
                                        color: getStatusColor(order.status),
                                        fontWeight: '600'
                                    }}>
                                        {t(`track.${order.status?.toLowerCase()}`, order.status?.toUpperCase())}
                                    </div>
                                </div>

                                {/* Order Timeline */}
                                <div style={{ marginBottom: '2rem' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', position: 'relative' }}>
                                        {getStatusSteps(order.status).map((step, index) => (
                                            <div key={index} style={{ flex: 1, textAlign: 'center', position: 'relative' }}>
                                                <div style={{
                                                    width: '40px',
                                                    height: '40px',
                                                    borderRadius: '50%',
                                                    backgroundColor: step.completed ? '#28a745' : '#e9ecef',
                                                    color: step.completed ? 'white' : '#6c757d',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    margin: '0 auto 0.5rem',
                                                    fontWeight: '600',
                                                    border: step.active ? '3px solid #28a745' : 'none'
                                                }}>
                                                    {step.completed ? '✓' : index + 1}
                                                </div>
                                                <p style={{ fontSize: '0.85rem', color: step.completed ? '#28a745' : '#6c757d' }}>
                                                    {t(`track.${step.name.toLowerCase()}`, step.name)}
                                                </p>
                                                {index < 3 && (
                                                    <div style={{
                                                        position: 'absolute',
                                                        top: '20px',
                                                        left: '50%',
                                                        width: '100%',
                                                        height: '2px',
                                                        backgroundColor: step.completed ? '#28a745' : '#e9ecef',
                                                        zIndex: -1
                                                    }} />
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Order Items */}
                                <div>
                                    <h4 style={{ marginBottom: '1rem' }}>{t('track.order_items', 'Order Items')}:</h4>
                                    {order.items?.map((item, index) => (
                                        <div key={index} style={{
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            padding: '0.75rem',
                                            backgroundColor: '#f8f9fa',
                                            borderRadius: '8px',
                                            marginBottom: '0.5rem'
                                        }}>
                                            <span>{item.name} x {item.quantity}</span>
                                            <span style={{ fontWeight: '600' }}>₹{(item.price * item.quantity).toFixed(2)}</span>
                                        </div>
                                    ))}
                                    <div style={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        marginTop: '1rem',
                                        paddingTop: '1rem',
                                        borderTop: '2px solid #e9ecef',
                                        fontSize: '1.2rem',
                                        fontWeight: '700'
                                    }}>
                                        <span>{t('cart.total')}:</span>
                                        <span style={{ color: '#28a745' }}>₹{order.totalAmount?.toFixed(2)}</span>
                                    </div>
                                </div>

                                {/* Shipping Info */}
                                {order.shippingInfo && (
                                    <div style={{ marginTop: '2rem', padding: '1rem', backgroundColor: '#f8f9fa', borderRadius: '8px' }}>
                                        <h4 style={{ marginBottom: '0.5rem' }}>{t('checkout.delivery')}:</h4>
                                        <p style={{ margin: 0 }}>{order.shippingInfo.name}</p>
                                        <p style={{ margin: 0, color: '#6c757d' }}>{order.shippingInfo.address}</p>
                                        <p style={{ margin: 0, color: '#6c757d' }}>{order.shippingInfo.phone}</p>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default Track;
