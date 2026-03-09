import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import config from '../config';
import './MarketPricesDynamic.css'; // Reuse existing styles for consistency

// Mock Data (Simulate API fetch)
const mockFarmers = {
    "1": {
        name: "Muthu Kumar",
        location: "Coimbatore, Tamil Nadu",
        bio: "Farming organic tomatoes for over 15 years. Dedicated to sustainable practices and zero-pesticide farming.",
        rating: 4.8,
        reviews: 124,
        joined: "2018",
        crops: ["Tomato", "Chilli", "Brinjal"],
        badges: ["🌱 Organic Certified", "⭐ Top Rated", "🛡️ Fair Trade Partner"],
        image: "https://via.placeholder.com/150",
        stats: {
            harvested: "12,500 kg",
            customers: "340+"
        },
        trustScore: 98
    },
    "2": {
        name: "Lakshmi Devi",
        location: "Madurai, Tamil Nadu",
        bio: "Specialist in heritage rice varieties and fresh greens. Bringing the traditional taste back to your kitchen.",
        rating: 4.9,
        reviews: 89,
        joined: "2020",
        crops: ["Spinach", "Okra", "Pumpkin"],
        badges: ["🌿 Heritage Guardian", "⚡ Fast Delivery"],
        image: "https://via.placeholder.com/150",
        stats: {
            harvested: "8,200 kg",
            customers: "210+"
        },
        trustScore: 94
    }
};

const FarmerProfile = () => {
    const { id } = useParams();
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [farmer, setFarmer] = useState(null);
    const [loading, setLoading] = useState(true);
    const [isMessaging, setIsMessaging] = useState(false);
    const [messageText, setMessageText] = useState("");

    useEffect(() => {
        const fetchFarmerProfile = async () => {
            try {
                // Since we don't have a direct "get by ID" that matches exactly in all cases, 
                // we'll try to fetch by email if the ID looks like an email, 
                // otherwise we might need to search or use the specialized endpoint.

                // For now, let's assume the ID passed is the email (common pattern in this app) or we allow searching
                // If ID is numeric/mock-style, we keep mock fallback for demo stability

                if (['1', '2'].includes(id)) {
                    setFarmer(mockFarmers[id]);
                    setLoading(false);
                    return;
                }

                const response = await fetch(`${config.endpoints.farmers}/${id}`);

                if (response.ok) {
                    const data = await response.json();
                    setFarmer({
                        name: `${data.firstName} ${data.lastName}`,
                        location: `${data.city || 'Coimbatore'}, ${data.state || 'Tamil Nadu'}`,
                        bio: data.bio || `Passionate farmer from ${data.city || 'Tamil Nadu'}. Focused on sustainable agriculture.`,
                        rating: data.rating || 4.5,
                        reviews: data.reviews || 0,
                        joined: new Date(data.registrationDate || Date.now()).getFullYear(),
                        crops: data.crops && data.crops.length > 0 ? data.crops : ["Rice", "Tomato"],
                        badges: data.certifications && data.certifications.length > 0 ? data.certifications : ["🌱 Verified Farmer"],
                        image: "https://via.placeholder.com/150", // Placeholder if no image uploaded
                        stats: {
                            harvested: `${data.farmSize || 5} acres`,
                            customers: "50+"
                        },
                        trustScore: 85 // Default trust score
                    });
                } else {
                    // Fallback to mock if API fails or not found (for smooth demo)
                    console.log("Farmer API not found, falling back to mock");
                    setFarmer(mockFarmers["1"]);
                }
            } catch (error) {
                console.error("Error fetching farmer:", error);
                setFarmer(mockFarmers["1"]);
            } finally {
                setLoading(false);
            }
        };

        fetchFarmerProfile();
    }, [id]);

    if (loading) {
        return <div className="loading-spinner">Loading Farmer Profile...</div>;
    }

    if (!farmer) return <div>Farmer not found</div>;

    return (
        <div className="market-prices-container fade-in">
            <button onClick={() => navigate(-1)} className="btn btn-outline-secondary mb-3">
                ← {t('buttons.back', 'Back')}
            </button>

            <div className="farmer-profile-card" style={{
                background: 'white',
                borderRadius: '12px',
                padding: '2rem',
                boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
                display: 'flex',
                flexWrap: 'wrap',
                gap: '2rem'
            }}>

                {/* Left Column: Image & Badges */}
                <div style={{ flex: '0 0 250px', textAlign: 'center' }}>
                    <img
                        src={farmer.image}
                        alt={farmer.name}
                        style={{
                            width: '150px',
                            height: '150px',
                            borderRadius: '50%',
                            objectFit: 'cover',
                            border: '4px solid #fff',
                            boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                        }}
                    />
                    <div className="mt-3">
                        {farmer.badges.map((badge, index) => (
                            <div key={index} style={{
                                background: '#e8f5e9',
                                color: '#2e7d32',
                                padding: '6px 12px',
                                borderRadius: '20px',
                                margin: '4px 0',
                                fontSize: '0.85rem',
                                fontWeight: '600'
                            }}>
                                {badge}
                            </div>
                        ))}
                    </div>
                </div>

                {/* Right Column: Info */}
                <div style={{ flex: '1', minWidth: '300px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <h2 style={{ fontSize: '2rem', marginBottom: '0.5rem', color: '#2c3e50' }}>{farmer.name}</h2>
                        <div style={{ background: '#fef3c7', padding: '5px 12px', borderRadius: '8px', color: '#d97706', fontWeight: 'bold' }}>
                            ★ {farmer.rating} ({farmer.reviews} reviews)
                        </div>
                    </div>

                    <p style={{ color: '#666', fontSize: '1.1rem', marginBottom: '1.5rem' }}>📍 {farmer.location}</p>

                    <div style={{ background: '#f8f9fa', padding: '1.5rem', borderRadius: '12px', marginBottom: '1.5rem' }}>
                        <h4 style={{ color: '#2c3e50', marginBottom: '0.5rem' }}>About the Farmer</h4>
                        <p style={{ lineHeight: '1.6', color: '#555' }}>
                            "{farmer.bio}"
                        </p>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
                        <div className="stat-card" style={{ padding: '1rem', background: '#e3f2fd', borderRadius: '8px', textAlign: 'center' }}>
                            <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#1565c0' }}>{farmer.stats.harvested}</div>
                            <div style={{ fontSize: '0.8rem', color: '#555' }}>Produce Harvested</div>
                        </div>
                        <div className="stat-card" style={{ padding: '1rem', background: '#fff3e0', borderRadius: '8px', textAlign: 'center' }}>
                            <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#ef6c00' }}>{farmer.stats.customers}</div>
                            <div style={{ fontSize: '0.8rem', color: '#555' }}>Happy Customers</div>
                        </div>
                        <div className="stat-card" style={{ padding: '1rem', background: '#f3e5f5', borderRadius: '8px', textAlign: 'center' }}>
                            <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#7b1fa2' }}>{farmer.joined}</div>
                            <div style={{ fontSize: '0.8rem', color: '#555' }}>Member Since</div>
                        </div>
                        <div className="stat-card" style={{ padding: '1rem', background: '#e8f5e9', borderRadius: '8px', textAlign: 'center', border: '2px solid #4caf50' }}>
                            <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#2e7d32' }}>{farmer.trustScore}%</div>
                            <div style={{ fontSize: '0.8rem', color: '#555' }}>Trust Index</div>
                        </div>
                    </div>

                    {!isMessaging ? (
                        <button className="btn btn-primary btn-lg btn-block" onClick={() => setIsMessaging(true)}>
                            💬 Message Farmer
                        </button>
                    ) : (
                        <div style={{ marginTop: '1rem', background: '#f8f9fa', padding: '1rem', borderRadius: '8px', border: '1px solid #ddd' }}>
                            <h4 style={{ marginBottom: '0.5rem', color: '#2c3e50' }}>Send Message to {farmer.name}</h4>
                            <textarea
                                value={messageText}
                                onChange={(e) => setMessageText(e.target.value)}
                                placeholder="Type your message here... (e.g., asking about bulk availability)"
                                style={{ width: '100%', padding: '0.75rem', borderRadius: '6px', border: '1px solid #ccc', minHeight: '100px', marginBottom: '0.5rem' }}
                            />
                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                                <button
                                    className="btn btn-primary"
                                    style={{ flex: 1 }}
                                    onClick={() => {
                                        if (!messageText.trim()) {
                                            alert("⚠️ Please enter a message before sending.");
                                            return;
                                        }
                                        // Mock send
                                        alert(`✅ Message sent to ${farmer.name}:\n"${messageText}"`);
                                        setMessageText("");
                                        setIsMessaging(false);
                                    }}
                                >
                                    Send
                                </button>
                                <button
                                    className="btn btn-secondary"
                                    style={{ flex: 1 }}
                                    onClick={() => {
                                        setIsMessaging(false);
                                        setMessageText("");
                                    }}
                                >
                                    Cancel
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default FarmerProfile;
