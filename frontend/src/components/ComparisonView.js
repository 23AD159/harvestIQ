import React, { useState, useEffect } from 'react';
import config from '../config';

const ComparisonView = ({ crop, defaultRegions = [] }) => {
    const [comparisonData, setComparisonData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [selectedRegions, setSelectedRegions] = useState(defaultRegions.slice(0, 3));

    const availableRegions = [
        'Coimbatore, Tamil Nadu',
        'Chennai, Tamil Nadu',
        'Madurai, Tamil Nadu',
        'Salem, Tamil Nadu',
        'Erode, Tamil Nadu',
        'Tiruppur, Tamil Nadu',
        'Vellore, Tamil Nadu',
        'Karur, Tamil Nadu'
    ];

    useEffect(() => {
        if (!crop || selectedRegions.length === 0) return;

        const fetchComparison = async () => {
            setLoading(true);
            try {
                const regionsParam = selectedRegions.join(',');
                const response = await fetch(
                    `${config.endpoints.marketPricesCompare}?crop=${encodeURIComponent(crop)}&regions=${encodeURIComponent(regionsParam)}`
                );
                const data = await response.json();

                if (data.success) {
                    setComparisonData(data);
                }
            } catch (error) {
                console.error('Error fetching comparison:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchComparison();
    }, [crop, selectedRegions]);

    const toggleRegion = (region) => {
        if (selectedRegions.includes(region)) {
            setSelectedRegions(selectedRegions.filter(r => r !== region));
        } else if (selectedRegions.length < 5) {
            setSelectedRegions([...selectedRegions, region]);
        }
    };

    if (loading) {
        return (
            <div style={{ padding: '2rem', textAlign: 'center' }}>
                <div className="spinner"></div>
                <p>Loading comparison...</p>
            </div>
        );
    }

    return (
        <div style={{
            backgroundColor: '#fff',
            borderRadius: '12px',
            padding: '1.5rem',
            boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
            marginBottom: '2rem'
        }}>
            <h3 style={{ marginBottom: '1rem', color: '#333' }}>
                🔄 Compare {crop} Prices Across Regions
            </h3>

            {/* Region Selection */}
            <div style={{ marginBottom: '1.5rem' }}>
                <p style={{ fontSize: '0.9rem', color: '#6c757d', marginBottom: '0.5rem' }}>
                    Select regions to compare (max 5):
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                    {availableRegions.map(region => (
                        <button
                            key={region}
                            onClick={() => toggleRegion(region)}
                            style={{
                                padding: '0.5rem 1rem',
                                borderRadius: '20px',
                                border: selectedRegions.includes(region) ? '2px solid #28a745' : '2px solid #e9ecef',
                                backgroundColor: selectedRegions.includes(region) ? '#28a745' : '#fff',
                                color: selectedRegions.includes(region) ? '#fff' : '#333',
                                cursor: 'pointer',
                                fontSize: '0.85rem',
                                fontWeight: '500',
                                transition: 'all 0.2s'
                            }}
                        >
                            {region.split(',')[0]}
                        </button>
                    ))}
                </div>
            </div>

            {/* Comparison Table */}
            {comparisonData && comparisonData.comparison && comparisonData.comparison.length > 0 ? (
                <>
                    <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <thead>
                                <tr style={{ backgroundColor: '#f8f9fa', borderBottom: '2px solid #dee2e6' }}>
                                    <th style={{ padding: '1rem', textAlign: 'left', fontWeight: '600' }}>Region</th>
                                    <th style={{ padding: '1rem', textAlign: 'center', fontWeight: '600' }}>Price</th>
                                    <th style={{ padding: '1rem', textAlign: 'center', fontWeight: '600' }}>Stock</th>
                                    <th style={{ padding: '1rem', textAlign: 'left', fontWeight: '600' }}>Farmer</th>
                                    <th style={{ padding: '1rem', textAlign: 'center', fontWeight: '600' }}>Difference</th>
                                </tr>
                            </thead>
                            <tbody>
                                {comparisonData.comparison.map((item, index) => (
                                    <tr
                                        key={index}
                                        style={{
                                            borderBottom: '1px solid #e9ecef',
                                            backgroundColor: item.is_best ? '#d4edda' : item.is_worst ? '#f8d7da' : '#fff'
                                        }}
                                    >
                                        <td style={{ padding: '1rem' }}>
                                            <div style={{ fontWeight: '500' }}>{item.city}</div>
                                            {item.is_best && (
                                                <span style={{ fontSize: '0.75rem', color: '#28a745', fontWeight: 'bold' }}>
                                                    ✓ Best Price
                                                </span>
                                            )}
                                        </td>
                                        <td style={{
                                            padding: '1rem',
                                            textAlign: 'center',
                                            fontSize: '1.1rem',
                                            fontWeight: 'bold',
                                            color: item.is_best ? '#28a745' : item.is_worst ? '#dc3545' : '#333'
                                        }}>
                                            ₹{item.price.toFixed(2)}
                                        </td>
                                        <td style={{ padding: '1rem', textAlign: 'center' }}>
                                            {item.stock} {item.unit}
                                        </td>
                                        <td style={{ padding: '1rem', fontSize: '0.9rem', color: '#6c757d' }}>
                                            {item.farmer_name}
                                        </td>
                                        <td style={{
                                            padding: '1rem',
                                            textAlign: 'center',
                                            color: item.diff_from_best === 0 ? '#28a745' : '#dc3545'
                                        }}>
                                            {item.diff_from_best === 0 ? '—' : `+₹${item.diff_from_best.toFixed(2)}`}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Summary */}
                    <div style={{
                        marginTop: '1.5rem',
                        padding: '1rem',
                        backgroundColor: '#f8f9fa',
                        borderRadius: '8px',
                        display: 'flex',
                        justifyContent: 'space-around',
                        flexWrap: 'wrap',
                        gap: '1rem'
                    }}>
                        <div style={{ textAlign: 'center' }}>
                            <div style={{ fontSize: '0.85rem', color: '#6c757d', marginBottom: '0.25rem' }}>
                                Best Price
                            </div>
                            <div style={{ fontSize: '1.3rem', fontWeight: 'bold', color: '#28a745' }}>
                                ₹{comparisonData.best_price.toFixed(2)}
                            </div>
                        </div>
                        <div style={{ textAlign: 'center' }}>
                            <div style={{ fontSize: '0.85rem', color: '#6c757d', marginBottom: '0.25rem' }}>
                                Highest Price
                            </div>
                            <div style={{ fontSize: '1.3rem', fontWeight: 'bold', color: '#dc3545' }}>
                                ₹{comparisonData.worst_price.toFixed(2)}
                            </div>
                        </div>
                        <div style={{ textAlign: 'center' }}>
                            <div style={{ fontSize: '0.85rem', color: '#6c757d', marginBottom: '0.25rem' }}>
                                Price Range
                            </div>
                            <div style={{ fontSize: '1.3rem', fontWeight: 'bold', color: '#17a2b8' }}>
                                ₹{comparisonData.price_range.toFixed(2)}
                            </div>
                        </div>
                    </div>

                    <div style={{
                        marginTop: '1rem',
                        padding: '0.75rem',
                        backgroundColor: '#d1ecf1',
                        borderLeft: '4px solid #17a2b8',
                        borderRadius: '4px'
                    }}>
                        <strong>💡 Tip:</strong> {comparisonData.comparison.find(c => c.is_best)?.city} offers the best price.
                        You could save up to ₹{comparisonData.price_range.toFixed(2)} per {comparisonData.comparison[0]?.unit} by choosing the right market!
                    </div>
                </>
            ) : (
                <div style={{ padding: '2rem', textAlign: 'center', color: '#6c757d' }}>
                    <p>No comparison data available. Select regions above to compare prices.</p>
                </div>
            )}
        </div>
    );
};

export default ComparisonView;
