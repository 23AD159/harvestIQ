import React, { useState, useEffect } from 'react';

import { useTranslation } from 'react-i18next';
import config from '../config';

const Orders = () => {
  const { t } = useTranslation();
  const [user, setUser] = useState(null);
  const [orders, setOrders] = useState([]);
  const [filteredOrders, setFilteredOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const statuses = ['all', 'Pending', 'Confirmed', 'Processing', 'Shipped', 'In Transit', 'Delivered', 'Cancelled'];

  useEffect(() => {
    // Get user data from localStorage
    const userData = localStorage.getItem('user');
    if (userData) {
      const parsedUser = JSON.parse(userData);
      setUser(parsedUser);

      // Fetch orders based on user type
      if (parsedUser.email) {
        fetchOrders(parsedUser);
      }
    }
    setIsLoading(false);
  }, []);

  const fetchOrders = async (userData) => {
    try {
      let endpoint = '';
      if (userData.userType === 'farmer') {
        endpoint = `${config.endpoints.orders}/farmer/${userData.email}`;
      } else {
        endpoint = `${config.endpoints.orders}/customer/${userData.email}`;
      }

      const response = await fetch(endpoint);
      if (response.ok) {
        const data = await response.json();
        setOrders(data);
      } else {
        console.error('Failed to fetch orders');
        setOrders([]);
      }
    } catch (error) {
      console.error('Error fetching orders:', error);
      setOrders([]);
    }
  };

  useEffect(() => {
    // Filter orders based on status and search
    let filtered = orders.filter(order => {
      const matchesStatus = selectedStatus === 'all' || order.status === selectedStatus;
      const productName = order.items && order.items.length > 0 ? order.items[0].name : '';
      const matchesSearch = productName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (user?.userType === 'farmer' ?
          (order.customerName || order.customerEmail || '').toLowerCase().includes(searchTerm.toLowerCase()) :
          (order.farmerName || 'FarmFresh').toLowerCase().includes(searchTerm.toLowerCase()));
      return matchesStatus && matchesSearch;
    });

    setFilteredOrders(filtered);
  }, [orders, selectedStatus, searchTerm, user]);

  const getStatusColor = (status) => {
    switch (status) {
      case 'Pending': return '#ffc107';
      case 'Confirmed': return '#17a2b8';
      case 'Processing': return '#6f42c1';
      case 'Shipped': return '#28a745';
      case 'In Transit': return '#fd7e14';
      case 'Delivered': return '#6c757d';
      case 'Cancelled': return '#dc3545';
      default: return '#6c757d';
    }
  };

  const getPaymentStatusColor = (status) => {
    switch (status) {
      case 'Paid': return '#28a745';
      case 'Pending': return '#ffc107';
      case 'Failed': return '#dc3545';
      default: return '#6c757d';
    }
  };

  const updateOrderStatus = async (orderId, newStatus) => {
    try {
      const response = await fetch(`${config.endpoints.orders}/${orderId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: newStatus }),
      });

      if (response.ok) {
        // Refresh orders after successful update
        if (user) {
          fetchOrders(user);
        }
      } else {
        console.error('Failed to update order status');
        alert('Failed to update order status');
      }
    } catch (error) {
      console.error('Error updating order status:', error);
      alert('Error updating order status');
    }
  };

  const getOrderStats = () => {
    const total = orders.length;
    const pending = orders.filter(order => order.status === 'Pending' || order.status === 'pending').length;
    const confirmed = orders.filter(order => order.status === 'Confirmed').length;
    const delivered = orders.filter(order => order.status === 'Delivered').length;
    const totalAmount = orders.reduce((sum, order) => sum + (order.totalAmount || 0), 0);

    return { total, pending, confirmed, delivered, totalAmount };
  };

  if (isLoading) {
    return (
      <div style={{ padding: '4rem 0', textAlign: 'center' }}>
        <div className="spinner"></div>
        <p>Loading orders...</p>
      </div>
    );
  }

  const stats = getOrderStats();

  return (
    <div style={{ padding: '4rem 0', minHeight: '80vh' }}>
      <div className="container">
        {/* Header */}
        <div className="dashboard-header">
          <h1 className="dashboard-title">
            {user?.userType === 'farmer' ? `📋 ${t('orders_page.management_title', 'Order Management')}` : `📋 ${t('orders_page.my_orders_title', 'My Orders')}`}
          </h1>
          <p>
            {user?.userType === 'farmer'
              ? t('orders_page.management_subtitle', 'Manage incoming orders and track their progress')
              : t('orders_page.my_orders_subtitle', 'Track your orders and delivery status')
            }
          </p>
        </div>

        {/* Stats Grid */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-number">{stats.total}</div>
            <div className="stat-label">{t('orders_page.total_orders', 'Total Orders')}</div>
          </div>
          <div className="stat-card">
            <div className="stat-number">{stats.pending}</div>
            <div className="stat-label">{t('orders_page.pending', 'Pending')}</div>
          </div>
          <div className="stat-card">
            <div className="stat-number">{stats.confirmed}</div>
            <div className="stat-label">{t('orders_page.confirmed', 'Confirmed')}</div>
          </div>
          <div className="stat-card">
            <div className="stat-number">₹{stats.totalAmount.toLocaleString()}</div>
            <div className="stat-label">{t('orders_page.total_value', 'Total Value')}</div>
          </div>
        </div>

        {/* Filters and Search */}
        <div className="card" style={{ marginBottom: '2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600', color: '#495057' }}>
                  {t('orders_page.status_filter', 'Status Filter')}:
                </label>
                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="form-input"
                  style={{ minWidth: '150px' }}
                >
                  {statuses.map(status => (
                    <option key={status} value={status}>
                      {status === 'all' ? t('orders_page.all_statuses', 'All Statuses') : status}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600', color: '#495057' }}>
                  {t('orders_page.search', 'Search')}:
                </label>
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="form-input"
                  placeholder={t('orders_page.search_placeholder', 'Search by product or name...')}
                  style={{ minWidth: '200px' }}
                />
              </div>
            </div>

            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '0.9rem', color: '#6c757d' }}>
                {filteredOrders.length} {t('orders_page.orders_found', 'orders found')}
              </div>
            </div>
          </div>
        </div>

        {/* Orders Table */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">{t('orders_page.order_details', 'Order Details')}</h3>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: '#f8f9fa', borderBottom: '2px solid #e9ecef' }}>
                  <th style={{ padding: '1rem', textAlign: 'left', fontWeight: '600' }}>{t('track.order_id', 'Order ID')}</th>
                  <th style={{ padding: '1rem', textAlign: 'left', fontWeight: '600' }}>{t('cart_page.product', 'Product')}</th>
                  {user?.userType === 'farmer' ? (
                    <th style={{ padding: '1rem', textAlign: 'left', fontWeight: '600' }}>{t('orders_page.customer', 'Customer')}</th>
                  ) : (
                    <th style={{ padding: '1rem', textAlign: 'left', fontWeight: '600' }}>{t('orders_page.farmer', 'Farmer')}</th>
                  )}
                  <th style={{ padding: '1rem', textAlign: 'center', fontWeight: '600' }}>{t('cart_page.quantity', 'Quantity')}</th>
                  <th style={{ padding: '1rem', textAlign: 'center', fontWeight: '600' }}>{t('track.amount', 'Amount')}</th>
                  <th style={{ padding: '1rem', textAlign: 'center', fontWeight: '600' }}>{t('track.status', 'Status')}</th>
                  <th style={{ padding: '1rem', textAlign: 'center', fontWeight: '600' }}>{t('track.payment', 'Payment')}</th>
                  <th style={{ padding: '1rem', textAlign: 'center', fontWeight: '600' }}>{t('track.date', 'Date')}</th>
                  {user?.userType === 'farmer' && (
                    <th style={{ padding: '1rem', textAlign: 'center', fontWeight: '600' }}>{t('orders_page.actions', 'Actions')}</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map(order => (
                  <tr key={order._id || order.id} style={{ borderBottom: '1px solid #e9ecef' }}>
                    <td style={{ padding: '1rem', fontWeight: '600', color: '#28a745' }}>
                      #{order.orderId || order._id}
                    </td>
                    <td style={{ padding: '1rem' }}>
                      <div style={{ fontWeight: '600' }}>
                        {order.items && order.items.length > 0
                          ? order.items.map(i => i.name).join(', ')
                          : t('cart_page.product', 'Product')}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: '#6c757d' }}>{order.shippingInfo?.city || ''}</div>
                    </td>
                    <td style={{ padding: '1rem' }}>
                      {user?.userType === 'farmer' ? order.customerName || order.customerEmail : order.farmerName || 'FarmFresh'}
                    </td>
                    <td style={{ padding: '1rem', textAlign: 'center' }}>
                      {order.items && order.items.length > 0
                        ? order.items.reduce((acc, i) => acc + i.quantity, 0)
                        : 0}
                    </td>
                    <td style={{ padding: '1rem', textAlign: 'center', fontWeight: '600', color: '#28a745' }}>
                      ₹{order.totalAmount || order.amount}
                    </td>
                    <td style={{ padding: '1rem', textAlign: 'center' }}>
                      <span style={{
                        padding: '4px 8px',
                        borderRadius: '4px',
                        fontSize: '0.8rem',
                        backgroundColor: getStatusColor(order.status),
                        color: 'white'
                      }}>
                        {t(`orders.status.${order.status.toLowerCase().replace(/\s+/g, '')}`, order.status)}
                      </span>
                    </td>
                    <td style={{ padding: '1rem', textAlign: 'center' }}>
                      <span style={{
                        padding: '4px 8px',
                        borderRadius: '4px',
                        fontSize: '0.8rem',
                        backgroundColor: getPaymentStatusColor(order.paymentStatus),
                        color: 'white'
                      }}>
                        {t(`orders.payment_status.${order.paymentStatus.toLowerCase().replace(/\s+/g, '')}`, order.paymentStatus)}
                      </span>
                    </td>
                    <td style={{ padding: '1rem', textAlign: 'center', fontSize: '0.9rem' }}>
                      {new Date(order.createdAt || order.date || new Date()).toLocaleDateString() === 'Invalid Date' ? 'N/A' : new Date(order.createdAt || order.date || new Date()).toLocaleDateString()}
                    </td>
                    {user?.userType === 'farmer' && (
                      <td style={{ padding: '1rem', textAlign: 'center' }}>
                        {order.status === 'Pending' && (
                          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
                            <button
                              onClick={() => updateOrderStatus(order._id, 'Confirmed')}
                              className="btn btn-primary"
                              style={{ fontSize: '0.8rem', padding: '4px 8px' }}
                            >
                              {t('orders_page.confirm', 'Confirm')}
                            </button>
                            <button
                              onClick={() => updateOrderStatus(order._id, 'Cancelled')}
                              className="btn btn-danger"
                              style={{ fontSize: '0.8rem', padding: '4px 8px' }}
                            >
                              {t('orders_page.cancel', 'Cancel')}
                            </button>
                          </div>
                        )}
                        {order.status === 'Confirmed' && (
                          <button
                            onClick={() => updateOrderStatus(order._id, 'Processing')}
                            className="btn btn-primary"
                            style={{ fontSize: '0.8rem', padding: '4px 8px' }}
                          >
                            {t('orders_page.start_processing', 'Start Processing')}
                          </button>
                        )}
                        {order.status === 'Processing' && (
                          <button
                            onClick={() => updateOrderStatus(order._id, 'Shipped')}
                            className="btn btn-primary"
                            style={{ fontSize: '0.8rem', padding: '4px 8px' }}
                          >
                            {t('orders_page.ship_order', 'Ship Order')}
                          </button>
                        )}
                        {order.status === 'Shipped' && (
                          <button
                            onClick={() => updateOrderStatus(order._id, 'In Transit')}
                            className="btn btn-primary"
                            style={{ fontSize: '0.8rem', padding: '4px 8px' }}
                          >
                            {t('orders_page.mark_transit', 'Mark In Transit')}
                          </button>
                        )}
                        {order.status === 'In Transit' && (
                          <button
                            onClick={() => updateOrderStatus(order._id, 'Delivered')}
                            className="btn btn-primary"
                            style={{ fontSize: '0.8rem', padding: '4px 8px' }}
                          >
                            {t('orders_page.mark_delivered', 'Mark Delivered')}
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredOrders.length === 0 && (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#6c757d' }}>
              <p>{t('orders_page.no_orders_match', 'No orders found matching your criteria.')}</p>
            </div>
          )}
        </div>

        {/* Order Tracking Guide */}
        <div className="card" style={{ marginTop: '2rem' }}>
          <div className="card-header">
            <h3 className="card-title">📋 {t('orders_page.status_guide', 'Order Status Guide')}</h3>
          </div>

          <div className="grid grid-4">
            <div style={{ textAlign: 'center', padding: '1rem' }}>
              <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>⏳</div>
              <h4 style={{ color: '#ffc107', marginBottom: '0.5rem' }}>{t('orders_page.pending', 'Pending')}</h4>
              <p style={{ fontSize: '0.9rem', color: '#6c757d' }}>{t('orders_page.status_pending_desc', 'Order received, awaiting confirmation')}</p>
            </div>

            <div style={{ textAlign: 'center', padding: '1rem' }}>
              <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>✅</div>
              <h4 style={{ color: '#17a2b8', marginBottom: '0.5rem' }}>{t('orders_page.confirmed', 'Confirmed')}</h4>
              <p style={{ fontSize: '0.9rem', color: '#6c757d' }}>{t('orders_page.status_confirmed_desc', 'Order confirmed by farmer')}</p>
            </div>

            <div style={{ textAlign: 'center', padding: '1rem' }}>
              <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>🚚</div>
              <h4 style={{ color: '#28a745', marginBottom: '0.5rem' }}>{t('track.status_in_transit', 'In Transit')}</h4>
              <p style={{ fontSize: '0.9rem', color: '#6c757d' }}>{t('orders_page.status_transit_desc', 'Order is on its way')}</p>
            </div>

            <div style={{ textAlign: 'center', padding: '1rem' }}>
              <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>🎉</div>
              <h4 style={{ color: '#6c757d', marginBottom: '0.5rem' }}>{t('track.status_delivered', 'Delivered')}</h4>
              <p style={{ fontSize: '0.9rem', color: '#6c757d' }}>{t('orders_page.status_delivered_desc', 'Order successfully delivered')}</p>
            </div>
          </div>
        </div>

        {/* Information Section */}
        <div style={{ marginTop: '2rem', padding: '1rem', backgroundColor: '#f8f9fa', borderRadius: '8px' }}>
          <h4 style={{ marginBottom: '1rem', color: '#28a745' }}>{t('orders_page.about_management', 'About Order Management')}:</h4>
          <div className="grid grid-2">
            <div>
              <h5 style={{ color: '#495057', marginBottom: '0.5rem' }}>{t('orders_page.for_farmers', 'For Farmers')}:</h5>
              <ul style={{ fontSize: '0.9rem', color: '#6c757d' }}>
                <li>Confirm orders within 24 hours</li>
                <li>Update status as you process orders</li>
                <li>Ensure quality before shipping</li>
                <li>Provide accurate delivery estimates</li>
              </ul>
            </div>

            <div>
              <h5 style={{ color: '#495057', marginBottom: '0.5rem' }}>{t('orders_page.for_customers', 'For Customers')}:</h5>
              <ul style={{ fontSize: '0.9rem', color: '#6c757d' }}>
                <li>Track your order progress</li>
                <li>Contact farmer for any issues</li>
                <li>Rate your experience after delivery</li>
                <li>Report any quality concerns</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Orders;
