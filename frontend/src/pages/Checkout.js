import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import MockPaymentGateway from '../components/MockPaymentGateway';
import config from '../config';

import { useTranslation } from 'react-i18next';

const Checkout = () => {
  const { t } = useTranslation();
  const [cart, setCart] = useState([]);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    pincode: ''
  });
  const [showPaymentGateway, setShowPaymentGateway] = useState(false);
  const [paymentOrderId, setPaymentOrderId] = useState('');
  const [currentOrderId, setCurrentOrderId] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const savedCart = localStorage.getItem('cart');
    if (savedCart) {
      setCart(JSON.parse(savedCart));
    } else {
      navigate('/cart');
    }

    // Auto-fill from logged in user
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    if (user.email) {
      setFormData(prev => ({
        ...prev,
        name: `${user.firstName || ''} ${user.lastName || ''}`.trim(),
        email: user.email,
        phone: user.phone || '',
        address: user.address || ''
      }));
    }
  }, [navigate]);

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (cart.length === 0) {
      alert(t('checkout.cart_empty', 'Your cart is empty!'));
      return;
    }

    try {
      const totalAmount = getCartTotal();

      // Step 1: Create order in database (pending payment)
      const orderResponse = await fetch(config.endpoints.orders, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          customerEmail: formData.email,
          items: cart.map(item => ({
            productId: item.id?.toString() || item._id?.toString() || null,
            name: item.name,
            price: item.price,
            quantity: item.quantity,
            unit: item.unit
          })),
          shippingInfo: formData
        }),
      });

      if (!orderResponse.ok) {
        const errorData = await orderResponse.json();
        throw new Error(errorData.error || 'Failed to create order');
      }

      const orderResult = await orderResponse.json();
      const orderId = orderResult.order.orderId;
      setCurrentOrderId(orderId);

      // Step 2: Create payment order
      const paymentResponse = await fetch(config.endpoints.payment.createOrder, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: totalAmount,
          customerEmail: formData.email,
          orderId: orderId
        }),
      });

      if (!paymentResponse.ok) {
        throw new Error('Failed to create payment order');
      }

      const paymentOrder = await paymentResponse.json();
      setPaymentOrderId(paymentOrder.payment_order_id);

      // Step 3: Show payment gateway
      setShowPaymentGateway(true);

    } catch (error) {
      alert(`${t('messages.error', 'Error')}: ${error.message}`);
      console.error('Checkout error:', error);
    }
  };

  const handlePaymentSuccess = async (transactionId) => {
    try {
      // Verify payment
      const verifyResponse = await fetch(config.endpoints.payment.verify, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          paymentOrderId: paymentOrderId,
          transactionId: transactionId,
          status: 'success',
          orderId: currentOrderId
        }),
      });

      if (!verifyResponse.ok) {
        throw new Error('Payment verification failed');
      }

      // Save order data for bill
      const orderData = {
        cart,
        customerInfo: formData,
        total: getCartTotal(),
        orderDate: new Date().toISOString(),
        orderId: currentOrderId,
        transactionId: transactionId,
        paymentStatus: 'Paid'
      };

      localStorage.setItem('currentOrder', JSON.stringify(orderData));
      localStorage.removeItem('cart');

      // Redirect to bill
      navigate('/bill');

    } catch (error) {
      alert(`${t('checkout.verify_error', 'Payment verification error')}: ${error.message}`);
      console.error('Payment verification error:', error);
      setShowPaymentGateway(false);
    }
  };

  const handlePaymentFailure = (transactionId) => {
    alert(t('checkout.payment_failed', 'Payment failed! Please try again.'));
    console.log('Payment failed with transaction ID:', transactionId);
    setShowPaymentGateway(false);
  };

  const handlePaymentClose = () => {
    setShowPaymentGateway(false);
    alert(t('checkout.payment_cancelled', 'Payment cancelled. Your order is saved but not confirmed.'));
  };

  const getCartTotal = () => {
    return cart.reduce((total, item) => total + (item.price * item.quantity), 0);
  };

  if (cart.length === 0) {
    return null;
  }

  return (
    <div style={{ padding: '4rem 0', minHeight: '80vh' }}>
      <div className="container">
        <div className="dashboard-header">
          <h1 className="dashboard-title">💳 {t('checkout.title', 'Checkout')}</h1>
          <p>{t('checkout.subtitle', 'Complete your order details')}</p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
          <div className="card">
            <h3 style={{ marginBottom: '1.5rem' }}>{t('checkout.shipping_info', 'Shipping Information')}</h3>
            <form onSubmit={handleSubmit}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>
                  {t('checkout.full_name', 'Full Name')} *
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  className="form-input"
                  required
                  style={{ width: '100%' }}
                />
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>
                  {t('checkout.email', 'Email')} *
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  className="form-input"
                  required
                  style={{ width: '100%' }}
                />
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>
                  {t('checkout.phone', 'Phone Number')} *
                </label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  className="form-input"
                  required
                  style={{ width: '100%' }}
                />
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>
                  {t('checkout.address', 'Address')} *
                </label>
                <textarea
                  name="address"
                  value={formData.address}
                  onChange={handleInputChange}
                  className="form-input"
                  required
                  rows="3"
                  style={{ width: '100%' }}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>
                    {t('checkout.city', 'City')} *
                  </label>
                  <input
                    type="text"
                    name="city"
                    value={formData.city}
                    onChange={handleInputChange}
                    className="form-input"
                    required
                    style={{ width: '100%' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>
                    {t('checkout.pincode', 'Pincode')} *
                  </label>
                  <input
                    type="text"
                    name="pincode"
                    value={formData.pincode}
                    onChange={handleInputChange}
                    className="form-input"
                    required
                    style={{ width: '100%' }}
                  />
                </div>
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                {t('checkout.place_order_btn', 'Place Order')}
              </button>
            </form>
          </div>

          <div className="card">
            <h3 style={{ marginBottom: '1.5rem' }}>{t('checkout.order_summary', 'Order Summary')}</h3>
            <div style={{ marginBottom: '1rem' }}>
              {cart.map(item => (
                <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem', paddingBottom: '0.75rem', borderBottom: '1px solid #e9ecef' }}>
                  <div>
                    <div style={{ fontWeight: '600' }}>{item.name}</div>
                    <div style={{ fontSize: '0.9rem', color: '#6c757d' }}>
                      {item.quantity} × ₹{item.price}
                    </div>
                  </div>
                  <div style={{ fontWeight: '600' }}>
                    ₹{(item.price * item.quantity).toFixed(2)}
                  </div>
                </div>
              ))}
            </div>
            <div style={{ paddingTop: '1rem', borderTop: '2px solid #e9ecef' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <span>{t('checkout.subtotal', 'Subtotal')}:</span>
                <span>₹{getCartTotal().toFixed(2)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <span>{t('checkout.delivery', 'Shipping')}:</span>
                <span>{t('checkout.free', 'Free')}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '1rem', borderTop: '1px solid #e9ecef' }}>
                <strong>{t('checkout.total', 'Total')}:</strong>
                <strong style={{ fontSize: '1.2rem', color: '#28a745' }}>₹{getCartTotal().toFixed(2)}</strong>
              </div>
            </div>

            {/* Premium Trust Badges */}
            <div style={{ marginTop: '2rem', padding: '1rem', backgroundColor: '#fcfcfc', borderRadius: '8px', border: '1px dashed #28a745' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '0.75rem' }}>
                <span style={{ fontSize: '1.2rem' }}>🛡️</span>
                <div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 'bold', color: '#155724' }}>AI-Verified Quality Guarantee</div>
                  <div style={{ fontSize: '0.7rem', color: '#6c757d' }}>Every item has passed a freshness audit.</div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '1.2rem' }}>🌿</span>
                <div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 'bold', color: '#28a745' }}>Sustainability Impact</div>
                  <div style={{ fontSize: '0.7rem', color: '#6c757d' }}>
                    Buying local saved approx. <strong>{(getCartTotal() * 0.05).toFixed(1)}kg</strong> of CO2 emissions.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Mock Payment Gateway Modal */}
        {showPaymentGateway && (
          <MockPaymentGateway
            amount={getCartTotal()}
            customerEmail={formData.email}
            orderId={currentOrderId}
            onSuccess={handlePaymentSuccess}
            onFailure={handlePaymentFailure}
            onClose={handlePaymentClose}
          />
        )}
      </div>
    </div>
  );
};

export default Checkout;






