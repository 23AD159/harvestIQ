import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Header from './components/Header';
import Footer from './components/Footer';
import BottomNav from './components/BottomNav'; // Mobile Navbar
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import FarmerDashboard from './pages/FarmerDashboard';
import CustomerDashboard from './pages/CustomerDashboard';
import ProductListing from './pages/ProductListing';
import ProductUpload from './pages/ProductUpload';
import CropRecommendation from './pages/CropRecommendation';
import MarketPrices from './pages/MarketPrices';
import Orders from './pages/Orders';
import WeatherInsights from './pages/WeatherInsights';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import Bill from './pages/Bill';
import PriceDashboard from './pages/PriceDashboard';
import Track from './pages/Track';
import Profile from './pages/Profile';
import About from './pages/About';
import Contact from './pages/Contact';
import Features from './pages/Features';
import FarmerProfile from './pages/FarmerProfile';
import './i18n';
import './App.css';


function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="App">
          <Header />
          <main>
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/market-prices" element={<MarketPrices />} />
              <Route path="/weather-insights" element={<WeatherInsights />} />

              {/* Protected Routes - Both Roles */}
              <Route path="/products" element={
                <ProtectedRoute>
                  <ProductListing />
                </ProtectedRoute>
              } />
              <Route path="/orders" element={
                <ProtectedRoute>
                  <Orders />
                </ProtectedRoute>
              } />

              {/* Protected Routes - Farmer Only */}
              <Route path="/farmer-dashboard" element={
                <ProtectedRoute requireFarmer>
                  <FarmerDashboard />
                </ProtectedRoute>
              } />
              <Route path="/upload-product" element={
                <ProtectedRoute requireFarmer>
                  <ProductUpload />
                </ProtectedRoute>
              } />
              <Route path="/crop-recommendation" element={
                <ProtectedRoute requireFarmer>
                  <CropRecommendation />
                </ProtectedRoute>
              } />

              {/* Protected Routes - Customer Only */}
              <Route path="/customer-dashboard" element={
                <ProtectedRoute requireCustomer>
                  <CustomerDashboard />
                </ProtectedRoute>
              } />
              <Route path="/cart" element={
                <ProtectedRoute requireCustomer>
                  <Cart />
                </ProtectedRoute>
              } />
              <Route path="/checkout" element={
                <ProtectedRoute requireCustomer>
                  <Checkout />
                </ProtectedRoute>
              } />
              <Route path="/bill" element={
                <ProtectedRoute requireCustomer>
                  <Bill />
                </ProtectedRoute>
              } />


              {/* Price Dashboard - can be public or protected based on preference */}
              <Route path="/price-dashboard" element={<PriceDashboard />} />

              {/* New Public Pages */}
              <Route path="/about" element={<About />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/features" element={<Features />} />
              <Route path="/farmer-profile/:id" element={<FarmerProfile />} />

              {/* Protected Pages - Authenticated Users */}
              <Route path="/profile" element={
                <ProtectedRoute>
                  <Profile />
                </ProtectedRoute>
              } />
              <Route path="/track" element={
                <ProtectedRoute requireCustomer>
                  <Track />
                </ProtectedRoute>
              } />
            </Routes>
          </main>
          <Footer />
          <BottomNav />
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
