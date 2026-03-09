import React, { useState, useEffect } from 'react';

function WishlistButton({ product }) {
    const [isInWishlist, setIsInWishlist] = useState(false);

    useEffect(() => {
        const wishlist = JSON.parse(localStorage.getItem('wishlist') || '[]');
        setIsInWishlist(wishlist.some(item => item._id === product._id));
    }, [product]);

    const toggleWishlist = () => {
        let wishlist = JSON.parse(localStorage.getItem('wishlist') || '[]');

        if (isInWishlist) {
            // Remove from wishlist
            wishlist = wishlist.filter(item => item._id !== product._id);
            setIsInWishlist(false);
        } else {
            // Add to wishlist
            wishlist.push(product);
            setIsInWishlist(true);
        }

        localStorage.setItem('wishlist', JSON.stringify(wishlist));
    };

    return (
        <button
            onClick={toggleWishlist}
            style={{
                backgroundColor: isInWishlist ? '#dc3545' : 'white',
                color: isInWishlist ? 'white' : '#dc3545',
                border: '2px solid #dc3545',
                padding: '8px 16px',
                borderRadius: '5px',
                cursor: 'pointer',
                fontSize: '14px',
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                transition: 'all 0.3s'
            }}
        >
            {isInWishlist ? '❤️ Saved' : '🤍 Save for Later'}
        </button>
    );
}

export default WishlistButton;
