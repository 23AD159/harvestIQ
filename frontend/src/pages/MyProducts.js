import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

import { useTranslation } from 'react-i18next';
import config from '../config';

const MyProducts = () => {
    const { t } = useTranslation();
    const { user } = useAuth();
    const [products, setProducts] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [editingProduct, setEditingProduct] = useState(null);
    const [editFormData, setEditFormData] = useState({
        price: '',
        stock: '',
        description: ''
    });

    useEffect(() => {
        fetchMyProducts();
    }, [user]);

    const fetchMyProducts = async () => {
        if (!user || user.userType !== 'farmer') {
            setIsLoading(false);
            return;
        }

        try {
            const response = await fetch(config.endpoints.products);
            if (response.ok) {
                const allProducts = await response.json();
                // Filter to show only this farmer's products
                const myProducts = allProducts.filter(p => p.farmerEmail === user.email);
                setProducts(myProducts);
            } else {
                setError(t('errors.fetch_failed', 'Failed to fetch products'));
            }
        } catch (err) {
            console.error('Error fetching products:', err);
            setError(t('errors.load_error', 'Error loading products'));
        } finally {
            setIsLoading(false);
        }
    };

    const handleEditClick = (product) => {
        setEditingProduct(product);
        setEditFormData({
            price: product.price,
            stock: product.stock,
            description: product.description || ''
        });
    };

    const handleUpdateProduct = async (e) => {
        e.preventDefault();
        try {
            const response = await fetch(`${config.endpoints.products}/${editingProduct._id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    farmerEmail: user.email,
                    ...editFormData
                })
            });

            if (response.ok) {
                setSuccess(t('messages.update_success', 'Product updated successfully!'));
                setEditingProduct(null);
                fetchMyProducts();
                setTimeout(() => setSuccess(''), 3000);
            } else {
                const data = await response.json();
                setError(data.error || 'Failed to update product');
                setTimeout(() => setError(''), 3000);
            }
        } catch (err) {
            console.error('Error updating product:', err);
            setError('Error updating product');
            setTimeout(() => setError(''), 3000);
        }
    };

    const handleDeleteProduct = async (productId, productName) => {
        if (!window.confirm(t('messages.confirm_delete', `Are you sure you want to delete "${productName}"? This action cannot be undone.`))) {
            return;
        }

        try {
            const response = await fetch(`${config.endpoints.products}/${productId}`, {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    farmerEmail: user.email
                })
            });

            if (response.ok) {
                setSuccess(`Product "${productName}" deleted successfully!`);
                // Remove from local state
                setProducts(products.filter(p => p._id !== productId));
                setTimeout(() => setSuccess(''), 3000);
            } else {
                const data = await response.json();
                setError(data.error || 'Failed to delete product');
                setTimeout(() => setError(''), 3000);
            }
        } catch (err) {
            console.error('Error deleting product:', err);
            setError('Error deleting product');
            setTimeout(() => setError(''), 3000);
        }
    };

    if (isLoading) {
        return (
            <div style={{ padding: '4rem 0', textAlign: 'center' }}>
                <div className="spinner"></div>
                <p>{t('messages.loading', 'Loading your products...')}</p>
            </div>
        );
    }

    return (
        <div style={{ padding: '4rem 0', minHeight: '80vh' }}>
            <div className="container">
                <div className="dashboard-header">
                    <h1 className="dashboard-title">📦 {t('my_products.title', 'My Products')}</h1>
                    <p>{t('my_products.subtitle', 'Manage your uploaded products')}</p>
                </div>

                {error && (
                    <div className="alert alert-error" style={{ marginBottom: '2rem' }}>{error}</div>
                )}

                {success && (
                    <div className="alert alert-success" style={{ marginBottom: '2rem' }}>{success}</div>
                )}

                {/* Edit Product Modal */}
                {editingProduct && (
                    <div style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        backgroundColor: 'rgba(0,0,0,0.5)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        zIndex: 1000
                    }}>
                        <div className="card" style={{ maxWidth: '500px', width: '90%', padding: '2rem' }}>
                            <h3 style={{ marginBottom: '1.5rem' }}>{t('my_products.edit_title', 'Edit Product')}: {editingProduct.name}</h3>
                            <form onSubmit={handleUpdateProduct}>
                                <div className="form-group">
                                    <label className="form-label">{t('common.price', 'Price')} (₹) *</label>
                                    <input
                                        type="number"
                                        value={editFormData.price}
                                        onChange={(e) => setEditFormData({ ...editFormData, price: e.target.value })}
                                        className="form-input"
                                        required
                                    />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">{t('common.stock', 'Stock')} ({editingProduct.unit}) *</label>
                                    <input
                                        type="number"
                                        value={editFormData.stock}
                                        onChange={(e) => setEditFormData({ ...editFormData, stock: e.target.value })}
                                        className="form-input"
                                        required
                                    />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">{t('common.description', 'Description')}</label>
                                    <textarea
                                        value={editFormData.description}
                                        onChange={(e) => setEditFormData({ ...editFormData, description: e.target.value })}
                                        className="form-input"
                                        rows="3"
                                    />
                                </div>
                                <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                                    <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                                        {t('common.save', 'Save Changes')}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setEditingProduct(null)}
                                        className="btn btn-secondary"
                                        style={{ flex: 1 }}
                                    >
                                        {t('common.cancel', 'Cancel')}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {products.length === 0 ? (
                    <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
                        <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>📦</div>
                        <h3 style={{ marginBottom: '1rem' }}>{t('my_products.no_products', 'No Products Yet')}</h3>
                        <p style={{ color: '#6c757d', marginBottom: '2rem' }}>
                            {t('my_products.start_uploading', "You haven't uploaded any products. Start by uploading your first product!")}
                        </p>
                        <a href="/product-upload" className="btn btn-primary">
                            {t('my_products.upload_btn', 'Upload Product')}
                        </a>
                    </div>
                ) : (
                    <div className="grid grid-3">
                        {products.map(product => (
                            <div key={product._id} className="card">
                                <div style={{ position: 'relative' }}>
                                    <div style={{
                                        fontSize: '4rem',
                                        textAlign: 'center',
                                        padding: '2rem',
                                        backgroundColor: '#f8f9fa',
                                        borderRadius: '8px',
                                        marginBottom: '1rem'
                                    }}>
                                        {product.image || '📦'}
                                    </div>
                                    <span style={{
                                        position: 'absolute',
                                        top: '1rem',
                                        right: '1rem',
                                        backgroundColor: product.stock > 0 ? '#28a745' : '#dc3545',
                                        color: 'white',
                                        padding: '0.25rem 0.75rem',
                                        borderRadius: '12px',
                                        fontSize: '0.85rem',
                                        fontWeight: '600'
                                    }}>
                                        {product.stock > 0 ? t('common.in_stock', 'In Stock') : t('common.out_of_stock', 'Out of Stock')}
                                    </span>
                                </div>

                                <h3 style={{ marginBottom: '0.5rem' }}>{t(`crops.${product.crop?.toLowerCase().replace(/\s+/g, '')}`, product.name)}</h3>
                                <p style={{ color: '#6c757d', fontSize: '0.9rem', marginBottom: '1rem' }}>
                                    {t(`categories_list.${product.category}`, product.category)}
                                </p>

                                <div style={{ marginBottom: '1rem' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                                        <span style={{ color: '#6c757d' }}>{t('common.price', 'Price')}:</span>
                                        <strong style={{ color: '#28a745' }}>₹{product.price}/{t(`units.${product.unit}`, product.unit)}</strong>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                                        <span style={{ color: '#6c757d' }}>{t('common.stock', 'Stock')}:</span>
                                        <strong>{product.stock} {t(`units.${product.unit}`, product.unit)}</strong>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                                        <span style={{ color: '#6c757d' }}>{t('common.location', 'Location')}:</span>
                                        <strong style={{ fontSize: '0.85rem' }}>{(() => {
                                            const city = product.location?.split(',')[0].trim();
                                            const cityKey = city?.toLowerCase().replace(/\s+/g, '');
                                            const translatedCity = t(`locations.${cityKey}`, city);
                                            return product.location?.includes(',') ? `${translatedCity}, ${t('locations.tamil_nadu')}` : translatedCity;
                                        })()}</strong>
                                    </div>
                                    {product.harvestDate && (
                                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                            <span style={{ color: '#6c757d' }}>{t('common.harvested', 'Harvested')}:</span>
                                            <strong style={{ fontSize: '0.85rem' }}>
                                                {new Date(product.harvestDate).toLocaleDateString()}
                                            </strong>
                                        </div>
                                    )}
                                </div>

                                {product.description && (
                                    <p style={{
                                        fontSize: '0.85rem',
                                        color: '#6c757d',
                                        marginBottom: '1rem',
                                        borderTop: '1px solid #e9ecef',
                                        paddingTop: '1rem'
                                    }}>
                                        {product.description}
                                    </p>
                                )}

                                <div style={{ display: 'flex', gap: '0.5rem' }}>
                                    <button
                                        onClick={() => handleEditClick(product)}
                                        className="btn btn-secondary"
                                        style={{
                                            flex: 1,
                                            padding: '0.75rem',
                                            borderRadius: '8px',
                                            cursor: 'pointer',
                                            fontWeight: '600'
                                        }}
                                    >
                                        ✏️ {t('common.edit', 'Edit')}
                                    </button>
                                    <button
                                        onClick={() => handleDeleteProduct(product._id, product.name)}
                                        className="btn btn-danger"
                                        style={{
                                            flex: 1,
                                            backgroundColor: '#dc3545',
                                            color: 'white',
                                            border: 'none',
                                            padding: '0.75rem',
                                            borderRadius: '8px',
                                            cursor: 'pointer',
                                            fontWeight: '600'
                                        }}
                                    >
                                        🗑️ {t('common.delete', 'Delete')}
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                <div style={{ marginTop: '2rem', textAlign: 'center' }}>
                    <a href="/product-upload" className="btn btn-primary">
                        + {t('my_products.upload_new', 'Upload New Product')}
                    </a>
                </div>
            </div>
        </div>
    );
};

export default MyProducts;
