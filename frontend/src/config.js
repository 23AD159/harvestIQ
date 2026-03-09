const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const config = {
    API_BASE_URL,
    endpoints: {
        login: `${API_BASE_URL}/api/login`,
        register: `${API_BASE_URL}/register`,
        users: `${API_BASE_URL}/api/users`,
        products: `${API_BASE_URL}/api/products`,
        farmers: `${API_BASE_URL}/api/farmers`,
        customers: `${API_BASE_URL}/api/customers`,
        orders: `${API_BASE_URL}/api/orders`,
        notifications: `${API_BASE_URL}/api/notifications`,
        predict: `${API_BASE_URL}/predict`,
        predictPrice: `${API_BASE_URL}/api/predict-price`,

        // Dynamic pricing with government APMC data
        predictPriceDynamic: `${API_BASE_URL}/predict_price_dynamic`,
        governmentPrices: `${API_BASE_URL}/government_prices`,

        marketPrices: `${API_BASE_URL}/api/market-prices/by-products`,
        marketPricesCompare: `${API_BASE_URL}/api/market-prices/compare`,
        marketPricesHistory: `${API_BASE_URL}/api/market-prices/history`,
        weather: `${API_BASE_URL}/api/weather`,
        weatherSnapshot: `${API_BASE_URL}/weather_snapshot`,
        cropRecommendation: `${API_BASE_URL}/api/crop-recommendation`,
        payment: {
            createOrder: `${API_BASE_URL}/api/payment/create-order`,
            verify: `${API_BASE_URL}/api/payment/verify`
        }
    }
};

export default config;
