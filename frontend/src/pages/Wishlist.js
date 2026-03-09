import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

function Wishlist() {
    const [wishlist, setWishlist] = useState([]);
    const navigate = useNavigate();

    useEffect(() => {
        loadWishlist();
    }, []);

    const loadWishlist = () => {
        const saved = JSON.parse(localStorage.getItem('wishlist') || '[]');
        setWishlist(saved);
    };

    const removeFromWishlist = (productId) => {
        const updated = wishlist.filter(item => item._id !== productId);
        localStorage.setItem('wishlist', JSON.stringify(updated));
        setWishlist(updated);
    };

    const addToCart = (product) => {
        const cart = JSON.parse(localStorage.getItem('cart') || '[]');
        const existingIndex = cart.findIndex(item => item._id === product._id);

        if (existingIndex >= 0) {
            cart[existingIndex].quantity += 1;
        } else {
            cart.push({ ...product, quantity: 1 });
        }

        localStorage.setItem('cart', JSON.stringify(cart));
        alert('Added to cart!');
    };

    return (
        <div style={{ padding: '40px 20px', maxWidth: '1200px', margin: '0 auto', minHeight: '80vh' }}>
            <h1 style={{ color: '#28a745', marginBottom: '30px', fontSize: '32px' }}>
                ❤️ My Wishlist ({wishlist.length})
            </h1>

            {wishlist.length === 0 ? (
                <div style={{
                    textAlign: 'center',
                    padding: '60px 20px',
                    backgroundColor: '#f8f9fa',
                    borderRadius: '10px'
                }}>
                    <p style={{ fontSize: '18px', color: '#6c757d', marginBottom: '20px' }}>
                        Your wishlist is empty
                    </p>
                    <p style={{ fontSize: '14px', color: '#6c757d', marginBottom: '30px' }}>
                        Save products you like to buy them later!
                    </p>
                    <button
                        onClick={() => navigate('/products')}
                        style={{
                            padding: '12px 30px',
                            backgroundColor: '#28a745',
                            color: 'white',
                            border: 'none',
                            borderRadius: '5px',
                            cursor: 'pointer',
                            fontSize: '16px',
                            fontWeight: '500'
                        }}
                    >
                        Browse Products
                    </button>
                </div>
            ) : (
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                    gap: '20px'
                }}>
                    {wishlist.map((product) => (
                        <div key={product._id} style={{
                            backgroundColor: 'white',
                            borderRadius: '10px',
                            padding: '20px',
                            boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                            transition: 'transform 0.3s',
                            cursor: 'pointer'
                        }}
                            onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-5px)'}
                            onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
                        >
                            <img
                                src={product.imageUrl || '/placeholder.jpg'}
                                alt={product.name}
                                style={{
                                    width: '100%',
                                    height: '200px',
                                    objectFit: 'cover',
                                    borderRadius: '8px',
                                    marginBottom: '15px'
                                }}
                            />

                            {product.isFresh && (
                                <span style={{
                                    backgroundColor: '#28a745',
                                    color: 'white',
                                    padding: '4px 8px',
                                    borderRadius: '4px',
                                    fontSize: '12px',
                                    fontWeight: 'bold'
                                }}>
                                    ✓ Fresh
                                </span>
                            )}

                            <h3 style={{
                                marginTop: '10px',
                                color: '#333',
                                fontSize: '18px',
                                fontWeight: '600'
                            }}>
                                {product.name}
                            </h3>

                            <p style={{
                                fontSize: '20px',
                                fontWeight: 'bold',
                                color: '#28a745',
                                margin: '10px 0'
                            }}>
                                ₹{product.price}/{product.unit}
                            </p>

                            <p style={{
                                color: '#6c757d',
                                fontSize: '14px',
                                marginBottom: '5px'
                            }}>
                                📍 {product.location}
                            </p>

                            <p style={{
                                color: '#6c757d',
                                fontSize: '14px',
                                marginBottom: '15px'
                            }}>
                                by {product.farmerName}
                            </p>

                            <div style={{ display: 'flex', gap: '10px' }}>
                                <button
                                    onClick={() => addToCart(product)}
                                    style={{
                                        flex: 1,
                                        padding: '10px',
                                        backgroundColor: '#28a745',
                                        color: 'white',
                                        border: 'none',
                                        borderRadius: '5px',
                                        cursor: 'pointer',
                                        fontWeight: '500',
                                        transition: 'background-color 0.3s'
                                    }}
                                    onMouseEnter={(e) => e.target.style.backgroundColor = '#218838'}
                                    onMouseLeave={(e) => e.target.style.backgroundColor = '#28a745'}
                                >
                                    Add to Cart
                                </button>
                                <button
                                    onClick={() => removeFromWishlist(product._id)}
                                    style={{
                                        padding: '10px 15px',
                                        backgroundColor: '#dc3545',
                                        color: 'white',
                                        border: 'none',
                                        borderRadius: '5px',
                                        cursor: 'pointer',
                                        fontSize: '16px',
                                        transition: 'background-color 0.3s'
                                    }}
                                    onMouseEnter={(e) => e.target.style.backgroundColor = '#c82333'}
                                    onMouseLeave={(e) => e.target.style.backgroundColor = '#dc3545'}
                                    title="Remove from wishlist"
                                >
                                    🗑️
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export default Wishlist;
