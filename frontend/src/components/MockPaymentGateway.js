import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

const MockPaymentGateway = ({ amount, customerEmail, orderId, onSuccess, onFailure, onClose }) => {
    const { t } = useTranslation();
    const [isProcessing, setIsProcessing] = useState(false);

    const generateTransactionId = () => {
        const timestamp = Date.now();
        const random = Math.random().toString(36).substring(2, 8).toUpperCase();
        return `TXN${timestamp}${random}`;
    };

    const handlePayment = async (status) => {
        setIsProcessing(true);

        try {
            // Simulate payment processing delay
            await new Promise(resolve => setTimeout(resolve, 1500));

            const transactionId = generateTransactionId();

            // Call parent callback
            if (status === 'success') {
                onSuccess(transactionId);
            } else {
                onFailure(transactionId);
            }
        } catch (error) {
            console.error('Payment processing error:', error);
            onFailure('ERROR');
        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999
        }}>
            <div style={{
                backgroundColor: 'white',
                borderRadius: '12px',
                padding: '2rem',
                maxWidth: '500px',
                width: '90%',
                boxShadow: '0 10px 40px rgba(0,0,0,0.3)'
            }}>
                {/* Header */}
                <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                    <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>💳</div>
                    <h2 style={{ color: '#28a745', marginBottom: '0.5rem' }}>{t('checkout.secure_gateway')}</h2>
                    <p style={{ color: '#6c757d', fontSize: '0.9rem' }}>
                        {t('checkout.complete_securely')}
                    </p>
                </div>

                {/* Payment Details */}
                <div style={{
                    backgroundColor: '#f8f9fa',
                    padding: '1.5rem',
                    borderRadius: '8px',
                    marginBottom: '2rem'
                }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                        <span style={{ color: '#6c757d' }}>{t('dashboard.order_id')}:</span>
                        <strong>{orderId}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                        <span style={{ color: '#6c757d' }}>{t('checkout.customer')}:</span>
                        <strong>{customerEmail}</strong>
                    </div>
                    <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        paddingTop: '0.75rem',
                        borderTop: '2px solid #dee2e6'
                    }}>
                        <span style={{ color: '#6c757d', fontSize: '1.1rem' }}>{t('checkout.amount')}:</span>
                        <strong style={{ fontSize: '1.5rem', color: '#28a745' }}>₹{amount.toFixed(2)}</strong>
                    </div>
                </div>

                {/* Payment Buttons */}
                {!isProcessing ? (
                    <div style={{ marginBottom: '1rem' }}>
                        <button
                            onClick={() => handlePayment('success')}
                            style={{
                                width: '100%',
                                padding: '1rem',
                                backgroundColor: '#28a745',
                                color: 'white',
                                border: 'none',
                                borderRadius: '8px',
                                fontSize: '1rem',
                                fontWeight: '600',
                                cursor: 'pointer',
                                transition: 'background-color 0.3s'
                            }}
                            onMouseOver={(e) => e.target.style.backgroundColor = '#218838'}
                            onMouseOut={(e) => e.target.style.backgroundColor = '#28a745'}
                        >
                            ✓ {t('checkout.pay_now')}
                        </button>
                    </div>
                ) : (
                    <div style={{ textAlign: 'center', padding: '2rem' }}>
                        <div className="spinner" style={{ margin: '0 auto 1rem' }}></div>
                        <p style={{ color: '#6c757d' }}>{t('checkout.processing_payment')}</p>
                    </div>
                )}

                {/* Cancel Button */}
                {!isProcessing && (
                    <button
                        onClick={onClose}
                        style={{
                            width: '100%',
                            padding: '0.75rem',
                            backgroundColor: '#f8f9fa',
                            color: '#6c757d',
                            border: '1px solid #dee2e6',
                            borderRadius: '8px',
                            fontSize: '0.9rem',
                            cursor: 'pointer'
                        }}
                    >
                        {t('checkout.cancel_payment')}
                    </button>
                )}
            </div>
        </div>
    );
};

export default MockPaymentGateway;
