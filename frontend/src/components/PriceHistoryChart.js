import React, { useState, useEffect } from 'react';
import config from '../config';
import { Line } from 'react-chartjs-2';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    Filler
} from 'chart.js';

// Register Chart.js components
ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    Filler
);

const PriceHistoryChart = ({ crop, region }) => {
    const [historyData, setHistoryData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!crop || !region) return;

        const fetchHistory = async () => {
            setLoading(true);
            try {
                const response = await fetch(
                    `${config.endpoints.marketPricesHistory}?crop=${encodeURIComponent(crop)}&region=${encodeURIComponent(region)}&days=7`
                );
                const data = await response.json();

                if (data.success) {
                    setHistoryData(data);
                }
            } catch (error) {
                console.error('Error fetching price history:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchHistory();
    }, [crop, region]);

    if (loading) {
        return (
            <div style={{ padding: '2rem', textAlign: 'center' }}>
                <div className="spinner"></div>
                <p>Loading price history...</p>
            </div>
        );
    }

    if (!historyData || !historyData.history) {
        return (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#6c757d' }}>
                <p>No price history available for {crop}</p>
            </div>
        );
    }

    const chartData = {
        labels: historyData.history.map(h => h.formatted_date),
        datasets: [
            {
                label: `${crop} Price (₹/${historyData.history[0]?.unit || 'kg'})`,
                data: historyData.history.map(h => h.price),
                borderColor: '#28a745',
                backgroundColor: 'rgba(40, 167, 69, 0.1)',
                borderWidth: 3,
                fill: true,
                tension: 0.4,
                pointRadius: 5,
                pointHoverRadius: 7,
                pointBackgroundColor: '#28a745',
                pointBorderColor: '#fff',
                pointBorderWidth: 2
            }
        ]
    };

    const options = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                display: true,
                position: 'top',
                labels: {
                    font: {
                        size: 14,
                        weight: 'bold'
                    },
                    color: '#333'
                }
            },
            title: {
                display: true,
                text: `${crop} Price Trend - Last 7 Days`,
                font: {
                    size: 18,
                    weight: 'bold'
                },
                color: '#333',
                padding: 20
            },
            tooltip: {
                backgroundColor: 'rgba(0, 0, 0, 0.8)',
                titleFont: {
                    size: 14
                },
                bodyFont: {
                    size: 13
                },
                padding: 12,
                displayColors: false,
                callbacks: {
                    label: function (context) {
                        return `Price: ₹${context.parsed.y.toFixed(2)}`;
                    }
                }
            }
        },
        scales: {
            y: {
                beginAtZero: false,
                ticks: {
                    callback: function (value) {
                        return '₹' + value.toFixed(0);
                    },
                    font: {
                        size: 12
                    }
                },
                grid: {
                    color: 'rgba(0, 0, 0, 0.05)'
                }
            },
            x: {
                grid: {
                    display: false
                },
                ticks: {
                    font: {
                        size: 12
                    }
                }
            }
        }
    };

    const priceChange = historyData.history[historyData.history.length - 1].price - historyData.history[0].price;
    const percentChange = ((priceChange / historyData.history[0].price) * 100).toFixed(1);

    return (
        <div style={{
            backgroundColor: '#fff',
            borderRadius: '12px',
            padding: '1.5rem',
            boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
            marginBottom: '2rem'
        }}>
            <div style={{ height: '350px', marginBottom: '1rem' }}>
                <Line data={chartData} options={options} />
            </div>

            <div style={{
                display: 'flex',
                justifyContent: 'space-around',
                padding: '1rem',
                backgroundColor: '#f8f9fa',
                borderRadius: '8px',
                marginTop: '1rem'
            }}>
                <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '0.9rem', color: '#6c757d', marginBottom: '0.25rem' }}>Current Price</div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#28a745' }}>
                        ₹{historyData.current_price.toFixed(2)}
                    </div>
                </div>
                <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '0.9rem', color: '#6c757d', marginBottom: '0.25rem' }}>7-Day Change</div>
                    <div style={{
                        fontSize: '1.5rem',
                        fontWeight: 'bold',
                        color: priceChange >= 0 ? '#28a745' : '#dc3545'
                    }}>
                        {priceChange >= 0 ? '+' : ''}₹{priceChange.toFixed(2)}
                        <span style={{ fontSize: '1rem', marginLeft: '0.5rem' }}>
                            ({percentChange}%)
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PriceHistoryChart;
