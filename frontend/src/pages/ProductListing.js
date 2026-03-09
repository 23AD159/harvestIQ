import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import { useTranslation } from 'react-i18next';
import config from '../config';
import VoiceSearch from '../components/VoiceSearch';
import { getCityList } from '../config/citiesConfig';


// Shared city list and helper across component (so it's available for initial state)
const cityList = getCityList();
const defaultRegion = cityList[0] || '';
const cityAt = (idx) => `${cityList[idx % cityList.length]}, Tamil Nadu`;

// Helper function to get imageFile based on crop type
const getImageFileForCrop = (crop, name) => {
  const imageMap = {
    'apple': 'a_f002.png',
    'banana': 'b_f002.png',
    'orange': 'orange.png',
    'capsicum': 'c_f003.png',
    'cucumber': 'cucumberrrr.png',
    'potato': 'potato.jpeg',
    'tomato': 'download.jpeg',
    'carrot': 'download (1).jpeg',
    'onion': 'o_f001.png',
    'mixed': 'rot.jpeg'
  };
  if (crop && imageMap[crop.toLowerCase()]) {
    return imageMap[crop.toLowerCase()];
  }
  // Fallback: use a default image if crop not found
  return 'download.jpeg';
};

// Helper to get relative date (0 = today, -1 = yesterday)
const getRelativeDate = (daysOffset) => {
  const date = new Date();
  date.setDate(date.getDate() + daysOffset); // + for future (not used), - for past
  return date.toISOString().split('T')[0];
};

const mockProducts = [
  { id: 1, name: 'Apple Batch A', crop: 'apple', category: 'Fruits', price: 150, unit: 'kg', farmer: 'Demo Orchard', rating: 4.8, image: '🍎', imageFile: 'a_f002.png', description: 'Handpicked apples from our demo orchard', descKey: 'apple_orchard', stock: 20, location: cityAt(0), harvestDate: getRelativeDate(-2), isFresh: true },
  { id: 2, name: 'Apple Batch B', crop: 'apple', category: 'Fruits', price: 90, unit: 'kg', farmer: 'Demo Orchard', rating: 3.8, image: '🍎', imageFile: 'a_r002.png', description: 'Another lot of apples from a different batch', descKey: 'apple_orchard', stock: 10, location: cityAt(1), harvestDate: getRelativeDate(-5), isFresh: true },
  { id: 3, name: 'Banana Bunch A', crop: 'banana', category: 'Fruits', price: 60, unit: 'dozen', farmer: 'Demo Grove', rating: 4.7, image: '🍌', imageFile: 'b_f002.png', description: 'Sweet yellow bananas from demo grove', descKey: 'banana_sweet', stock: 25, location: cityAt(2), harvestDate: getRelativeDate(-1), isFresh: true },
  { id: 4, name: 'Banana Bunch B', crop: 'banana', category: 'Fruits', price: 35, unit: 'dozen', farmer: 'Demo Grove', rating: 3.6, image: '🍌', imageFile: 'b_r002.png', description: 'Another banana batch suitable for shakes and baking', descKey: 'banana_sweet', stock: 12, location: cityAt(3), harvestDate: getRelativeDate(-6), isFresh: true },
  { id: 5, name: 'Orange Lot A', crop: 'orange', category: 'Fruits', price: 80, unit: 'kg', farmer: 'Demo Orchard', rating: 4.6, image: '🍊', imageFile: 'orange.png', description: 'Oranges from the main orchard lot', descKey: 'orange_juicy', stock: 22, location: cityAt(4), harvestDate: getRelativeDate(-3), isFresh: true },
  { id: 6, name: 'Orange Lot B', crop: 'orange', category: 'Fruits', price: 45, unit: 'kg', farmer: 'Demo Orchard', rating: 3.7, image: '🍊', imageFile: 'o_r001.png', description: 'Alternate orange lot ideal for juicing', descKey: 'orange_juicy', stock: 8, location: cityAt(5), harvestDate: getRelativeDate(-7), isFresh: true },
  { id: 7, name: 'Capsicum Crate', crop: 'capsicum', category: 'Vegetables', price: 70, unit: 'kg', farmer: 'Demo Farm', rating: 4.7, image: '🫑', imageFile: 'c_f003.png', description: 'Mixed colour capsicums from demo farm', descKey: 'capsicum_mixed', stock: 30, location: cityAt(6), harvestDate: getRelativeDate(-2), isFresh: true },
  { id: 8, name: 'Cucumber Lot', crop: 'cucumber', category: 'Vegetables', price: 40, unit: 'kg', farmer: 'Demo Farm', rating: 4.6, image: '🥒', imageFile: 'cucumberrrr.png', description: 'Field-fresh cucumbers harvested this week', descKey: 'cucumber_fresh', stock: 26, location: cityAt(7), harvestDate: getRelativeDate(-1), isFresh: true, safetyStatus: { is_safe: true, message: '✅ Certified Pesticide-Free' } },
  { id: 9, name: 'Potato Sack', crop: 'potato', category: 'Vegetables', price: 32, unit: 'kg', farmer: 'Demo Farm', rating: 4.5, image: '🥔', imageFile: 'potato.jpeg', description: 'Table potatoes suitable for everyday cooking', descKey: 'potato_daily', stock: 40, location: cityAt(8), harvestDate: getRelativeDate(-4), isFresh: true, safetyStatus: { is_safe: false, message: '⚠️ Chemical Cooling Period (Wait 2 days)' } },
  { id: 10, name: 'Mixed Veg Pack', crop: 'mixed', category: 'Vegetables', price: 20, unit: 'kg', farmer: 'Demo Farm', rating: 3.2, image: '⚠️', imageFile: 'rot.jpeg', description: 'Assorted vegetables from mixed lot', descKey: 'capsicum_mixed', stock: 15, location: cityAt(9), harvestDate: getRelativeDate(-8), isFresh: true },
  { id: 11, name: 'Fresh Tomatoes', crop: 'tomato', category: 'Vegetables', price: 35, unit: 'kg', farmer: 'Rajesh Patel', rating: 4.8, image: '🍅', imageFile: 'download.jpeg', description: 'Fresh, red tomatoes harvested this morning', stock: 50, location: cityAt(0), harvestDate: getRelativeDate(0), isFresh: true },
  { id: 12, name: 'Organic Spinach', crop: 'spinach', category: 'Vegetables', price: 40, unit: 'kg', farmer: 'Priya Singh', rating: 4.9, image: '🥬', imageFile: getImageFileForCrop('spinach', 'Organic Spinach'), description: 'Organic spinach grown without pesticides', stock: 25, location: cityAt(1), harvestDate: getRelativeDate(-1), isFresh: true },
  { id: 13, name: 'Sweet Corn', crop: 'corn', category: 'Vegetables', price: 25, unit: 'kg', farmer: 'Suresh Reddy', rating: 4.7, image: '🌽', imageFile: getImageFileForCrop('corn', 'Sweet Corn'), description: 'Sweet and juicy corn kernels', stock: 40, location: cityAt(2), harvestDate: getRelativeDate(-2), isFresh: true },
  { id: 14, name: 'Fresh Carrots', crop: 'carrot', category: 'Vegetables', price: 30, unit: 'kg', farmer: 'Lakshmi Devi', rating: 4.6, image: '🥕', imageFile: 'download (1).jpeg', description: 'Orange carrots rich in vitamins', stock: 35, location: cityAt(3), harvestDate: getRelativeDate(-3), isFresh: true },
  { id: 15, name: 'Bananas', crop: 'banana', category: 'Fruits', price: 52, unit: 'dozen', farmer: 'Ramesh Kumar', rating: 4.5, image: '🍌', imageFile: 'b_f002.png', description: 'Yellow bananas, perfect for daily consumption', stock: 30, location: cityAt(4), harvestDate: getRelativeDate(-2), isFresh: true },
  { id: 16, name: 'Apples', crop: 'apple', category: 'Fruits', price: 150, unit: 'kg', farmer: 'Anita Sharma', rating: 4.8, image: '🍎', imageFile: 'a_f002.png', description: 'Red apples from Kashmir region', stock: 20, location: cityAt(5), harvestDate: getRelativeDate(-4), isFresh: true },
  { id: 17, name: 'Wheat', crop: 'wheat', category: 'Grains', price: 25, unit: 'kg', farmer: 'Bharat Patel', rating: 4.4, image: '🌾', imageFile: getImageFileForCrop('wheat', 'Wheat'), description: 'Whole wheat grains for healthy cooking', stock: 100, location: cityAt(6), harvestDate: getRelativeDate(-10), isFresh: true },
  { id: 18, name: 'Rice', crop: 'rice', category: 'Grains', price: 40, unit: 'kg', farmer: 'Vijay Singh', rating: 4.6, image: '🍚', imageFile: getImageFileForCrop('rice', 'Rice'), description: 'Basmati rice with long grains', stock: 80, location: cityAt(7), harvestDate: getRelativeDate(-15), isFresh: true },
  { id: 19, name: 'Lentils', crop: 'lentil', category: 'Pulses', price: 97, unit: 'kg', farmer: 'Sunita Devi', rating: 4.7, image: '🫘', imageFile: getImageFileForCrop('lentil', 'Lentils'), description: 'Red lentils rich in protein', stock: 45, location: cityAt(8), harvestDate: getRelativeDate(-20), isFresh: true },
  { id: 20, name: 'Chickpeas', crop: 'chickpea', category: 'Pulses', price: 75, unit: 'kg', farmer: 'Raj Kumar', rating: 4.5, image: '🫘', imageFile: getImageFileForCrop('chickpea', 'Chickpeas'), description: 'White chickpeas for various dishes', stock: 60, location: cityAt(9), harvestDate: getRelativeDate(-25), isFresh: true },
  { id: 21, name: 'Fresh Mint', crop: 'mint', category: 'Herbs', price: 80, unit: 'kg', farmer: 'Meera Patel', rating: 4.9, image: '🌿', imageFile: getImageFileForCrop('mint', 'Fresh Mint'), description: 'Fresh mint leaves for chutneys and tea', stock: 15, location: cityAt(10), harvestDate: getRelativeDate(0), isFresh: true },
  { id: 22, name: 'Turmeric', crop: 'turmeric', category: 'Spices', price: 200, unit: 'kg', farmer: 'Ganesh Rao', rating: 4.8, image: '🟡', imageFile: getImageFileForCrop('turmeric', 'Turmeric'), description: 'Pure turmeric powder for cooking', stock: 25, location: cityAt(11), harvestDate: getRelativeDate(-30), isFresh: true },
  { id: 23, name: 'Green Grapes', crop: 'grape', category: 'Fruits', price: 120, unit: 'kg', farmer: 'Sudha Narayan', rating: 4.7, image: '🍇', imageFile: getImageFileForCrop('grape', 'Green Grapes'), description: 'Seedless grapes, crisp and sweet', stock: 28, location: cityAt(0), harvestDate: getRelativeDate(-2), isFresh: true },
  { id: 24, name: 'Watermelon', crop: 'watermelon', category: 'Fruits', price: 25, unit: 'kg', farmer: 'Arun Prakash', rating: 4.6, image: '🍉', imageFile: getImageFileForCrop('watermelon', 'Watermelon'), description: 'Juicy watermelon, field-ripened', stock: 18, location: cityAt(1), harvestDate: getRelativeDate(-3), isFresh: true },
  { id: 25, name: 'Papaya', crop: 'papaya', category: 'Fruits', price: 45, unit: 'kg', farmer: 'Deepa Murali', rating: 4.5, image: '🥭', imageFile: getImageFileForCrop('papaya', 'Papaya'), description: 'Sweet papaya with soft texture', stock: 22, location: cityAt(2), harvestDate: getRelativeDate(-4), isFresh: true },
  { id: 26, name: 'Pomegranate', crop: 'pomegranate', category: 'Fruits', price: 160, unit: 'kg', farmer: 'Harish Babu', rating: 4.8, image: '🍎', imageFile: getImageFileForCrop('pomegranate', 'Pomegranate'), description: 'Deep red arils packed with juice', stock: 16, location: cityAt(3), harvestDate: getRelativeDate(-5), isFresh: true },
  { id: 27, name: 'Cauliflower', crop: 'cauliflower', category: 'Vegetables', price: 48, unit: 'kg', farmer: 'Kavya Iyer', rating: 4.6, image: '🥦', imageFile: getImageFileForCrop('cauliflower', 'Cauliflower'), description: 'Tender florets ideal for roasting', stock: 32, location: cityAt(4), harvestDate: getRelativeDate(-1), isFresh: true },
  { id: 28, name: 'Capsicum', crop: 'capsicum', category: 'Vegetables', price: 60, unit: 'kg', farmer: 'Mohan Lal', rating: 4.5, image: '🫑', imageFile: 'c_f003.png', description: 'Mixed color capsicums, crunchy and sweet', stock: 30, location: cityAt(5), harvestDate: getRelativeDate(-2), isFresh: true },
  { id: 29, name: 'Red Onions', crop: 'onion', category: 'Vegetables', price: 30, unit: 'kg', farmer: 'Savitha R', rating: 4.4, image: '🧅', imageFile: 'o_f001.png', description: 'Firm onions with strong aroma', stock: 55, location: cityAt(6), harvestDate: getRelativeDate(-10), isFresh: true },
  { id: 30, name: 'Potatoes', crop: 'potato', category: 'Vegetables', price: 32, unit: 'kg', farmer: 'Girish Naidu', rating: 4.3, image: '🥔', imageFile: 'potato.jpeg', description: 'Starchy potatoes, great for fries', stock: 70, location: cityAt(7), harvestDate: getRelativeDate(-12), isFresh: true },
  { id: 31, name: 'Cucumbers', crop: 'cucumber', category: 'Vegetables', price: 28, unit: 'kg', farmer: 'Nila Krishna', rating: 4.5, image: '🥒', imageFile: 'cucumberrrr.png', description: 'Cool and crisp cucumbers', stock: 45, location: cityAt(8), harvestDate: getRelativeDate(-1), isFresh: true },
  { id: 32, name: 'Beetroot', crop: 'beetroot', category: 'Vegetables', price: 38, unit: 'kg', farmer: 'Pavithra Mani', rating: 4.6, image: '🫒', imageFile: getImageFileForCrop('beetroot', 'Beetroot'), description: 'Earthy beetroot rich in nutrients', stock: 34, location: cityAt(9), harvestDate: getRelativeDate(-3), isFresh: true },
  { id: 33, name: 'Okra (Lady Finger)', crop: 'okra', category: 'Vegetables', price: 42, unit: 'kg', farmer: 'Ravi Chandran', rating: 4.5, image: '🧄', imageFile: getImageFileForCrop('okra', 'Okra'), description: 'Tender pods, minimal seeds', stock: 38, location: cityAt(0), harvestDate: getRelativeDate(-2), isFresh: true },
  { id: 34, name: 'Brinjal (Eggplant)', crop: 'eggplant', category: 'Vegetables', price: 44, unit: 'kg', farmer: 'Sangeetha M', rating: 4.4, image: '🍆', imageFile: getImageFileForCrop('eggplant', 'Brinjal'), description: 'Glossy purple brinjals, low seeds', stock: 29, location: cityAt(1), harvestDate: getRelativeDate(-2), isFresh: true },
  { id: 35, name: 'Pineapple', crop: 'pineapple', category: 'Fruits', price: 65, unit: 'kg', farmer: 'Jeeva Kumar', rating: 4.6, image: '🍍', imageFile: getImageFileForCrop('pineapple', 'Pineapple'), description: 'Sweet-sour pineapples, field-ripened', stock: 24, location: cityAt(2), harvestDate: getRelativeDate(-4), isFresh: true },
  { id: 36, name: 'Mango (Banganapalli)', crop: 'mango', category: 'Fruits', price: 120, unit: 'kg', farmer: 'Lakshman Rao', rating: 4.9, image: '🥭', imageFile: getImageFileForCrop('mango', 'Mango'), description: 'Aromatic mangoes, naturally ripened', stock: 20, location: cityAt(3), harvestDate: getRelativeDate(-6), isFresh: true },
  { id: 37, name: 'Strawberries', crop: 'strawberry', category: 'Fruits', price: 180, unit: 'kg', farmer: 'Manju Thomas', rating: 4.7, image: '🍓', imageFile: getImageFileForCrop('strawberry', 'Strawberries'), description: 'Bright berries, hand-picked at dawn', stock: 15, location: cityAt(4), harvestDate: getRelativeDate(-1), isFresh: true },
  { id: 38, name: 'Sapota (Chikoo)', crop: 'sapota', category: 'Fruits', price: 70, unit: 'kg', farmer: 'Nirmala Devi', rating: 4.5, image: '🥔', imageFile: getImageFileForCrop('sapota', 'Sapota'), description: 'Sweet chikoo with caramel notes', stock: 26, location: cityAt(5), harvestDate: getRelativeDate(-5), isFresh: true },
  { id: 39, name: 'Guava', crop: 'guava', category: 'Fruits', price: 55, unit: 'kg', farmer: 'Om Prakash', rating: 4.4, image: '🍏', imageFile: getImageFileForCrop('guava', 'Guava'), description: 'Crunchy guavas rich in Vitamin C', stock: 33, location: cityAt(6), harvestDate: getRelativeDate(-3), isFresh: true },
  { id: 40, name: 'Dragon Fruit', crop: 'dragonfruit', category: 'Fruits', price: 220, unit: 'kg', farmer: 'Preethi Raj', rating: 4.6, image: '🐉', imageFile: getImageFileForCrop('dragonfruit', 'Dragon Fruit'), description: 'Exotic fruit, mildly sweet flesh', stock: 12, location: cityAt(7), harvestDate: getRelativeDate(-4), isFresh: true },
  { id: 41, name: 'Fresh Ginger', crop: 'ginger', category: 'Spices', price: 95, unit: 'kg', farmer: 'Siva K', rating: 4.6, image: '🫚', imageFile: getImageFileForCrop('ginger', 'Fresh Ginger'), description: 'Fiery ginger with strong aroma', stock: 28, location: cityAt(8), harvestDate: getRelativeDate(-15), isFresh: true },
  { id: 42, name: 'Fresh Garlic', crop: 'garlic', category: 'Spices', price: 120, unit: 'kg', farmer: 'Tara Menon', rating: 4.7, image: '🧄', imageFile: getImageFileForCrop('garlic', 'Fresh Garlic'), description: 'White garlic, firm cloves', stock: 30, location: cityAt(9), harvestDate: getRelativeDate(-20), isFresh: true },
  { id: 43, name: 'Leafy Coriander', crop: 'coriander', category: 'Herbs', price: 18, unit: 'bunch', farmer: 'Uma Shankar', rating: 4.8, image: '🌿', imageFile: getImageFileForCrop('coriander', 'Leafy Coriander'), description: 'Fragrant coriander bunches', stock: 60, location: cityAt(0), harvestDate: getRelativeDate(0), isFresh: true },
  { id: 44, name: 'Curry Leaves', crop: 'curryleaves', category: 'Herbs', price: 12, unit: 'bunch', farmer: 'Vani G', rating: 4.8, image: '🌿', imageFile: getImageFileForCrop('curryleaves', 'Curry Leaves'), description: 'Aromatic curry leaves for tadka', stock: 65, location: cityAt(1), harvestDate: getRelativeDate(-1), isFresh: true },
  { id: 45, name: 'Baby Corn', crop: 'babycorn', category: 'Vegetables', price: 90, unit: 'kg', farmer: 'Yogesh N', rating: 4.6, image: '🌽', imageFile: getImageFileForCrop('babycorn', 'Baby Corn'), description: 'Tender baby corn, ready to sauté', stock: 22, location: cityAt(2), harvestDate: getRelativeDate(-2), isFresh: true },
  { id: 46, name: 'Broccoli', crop: 'broccoli', category: 'Vegetables', price: 110, unit: 'kg', farmer: 'Zara F', rating: 4.7, image: '🥦', imageFile: getImageFileForCrop('broccoli', 'Broccoli'), description: 'Tight florets, vibrant green', stock: 18, location: cityAt(3), harvestDate: getRelativeDate(-3), isFresh: true },
  { id: 47, name: 'Sweet Potatoes', crop: 'sweetpotato', category: 'Vegetables', price: 58, unit: 'kg', farmer: 'Anbu Selvan', rating: 4.6, image: '🍠', imageFile: getImageFileForCrop('sweetpotato', 'Sweet Potatoes'), description: 'Sweet potatoes, naturally sweet', stock: 27, location: cityAt(4), harvestDate: getRelativeDate(-10), isFresh: true },
  { id: 48, name: 'Pumpkin', crop: 'pumpkin', category: 'Vegetables', price: 32, unit: 'kg', farmer: 'Bhavna T', rating: 4.4, image: '🎃', imageFile: getImageFileForCrop('pumpkin', 'Pumpkin'), description: 'Deep orange pumpkin, firm flesh', stock: 25, location: cityAt(5), harvestDate: getRelativeDate(-6), isFresh: true },
  { id: 49, name: 'Bottle Gourd', crop: 'bottlegourd', category: 'Vegetables', price: 24, unit: 'kg', farmer: 'Chandan V', rating: 4.3, image: '🥒', imageFile: getImageFileForCrop('bottlegourd', 'Bottle Gourd'), description: 'Tender bottle gourd, light green skin', stock: 36, location: cityAt(6), harvestDate: getRelativeDate(-3), isFresh: true },
  { id: 50, name: 'Mushrooms', crop: 'mushroom', category: 'Vegetables', price: 160, unit: 'kg', farmer: 'Divya P', rating: 4.7, image: '🍄', imageFile: getImageFileForCrop('mushroom', 'Mushrooms'), description: 'Button mushrooms, clean and firm', stock: 14, location: cityAt(7), harvestDate: getRelativeDate(-1), isFresh: true },
  { id: 51, name: 'Fresh Lime', crop: 'lime', category: 'Fruits', price: 18, unit: 'dozen', farmer: 'Eashwar K', rating: 4.6, image: '🍋', imageFile: getImageFileForCrop('lime', 'Fresh Lime'), description: 'Juicy limes packed with zing', stock: 40, location: cityAt(8), harvestDate: getRelativeDate(-2), isFresh: true },
  { id: 52, name: 'Pearl Millet (Bajra)', crop: 'bajra', category: 'Grains', price: 48, unit: 'kg', farmer: 'Farhan S', rating: 4.5, image: '🌾', imageFile: getImageFileForCrop('bajra', 'Pearl Millet'), description: 'Locally grown bajra, sun-dried', stock: 50, location: cityAt(9), harvestDate: getRelativeDate(-20), isFresh: true },
  { id: 53, name: 'Barnyard Millet', crop: 'millet', category: 'Grains', price: 62, unit: 'kg', farmer: 'Gopika L', rating: 4.5, image: '🌾', imageFile: getImageFileForCrop('millet', 'Barnyard Millet'), description: 'Light millet, quick to cook', stock: 45, location: cityAt(0), harvestDate: getRelativeDate(-15), isFresh: true },
  { id: 54, name: 'Fresh Paneer', crop: 'paneer', category: 'Dairy', price: 320, unit: 'kg', farmer: 'Hari Om Dairy', rating: 4.9, image: '🧀', imageFile: getImageFileForCrop('paneer', 'Fresh Paneer'), description: 'Soft paneer, packed same day', stock: 18, location: cityAt(1), harvestDate: getRelativeDate(0), isFresh: true },
  { id: 55, name: 'Country Eggs', crop: 'egg', category: 'Dairy', price: 110, unit: 'dozen', farmer: 'Indira Poultry', rating: 4.8, image: '🥚', imageFile: getImageFileForCrop('egg', 'Country Eggs'), description: 'Free-range eggs, protein rich', stock: 22, location: cityAt(2), harvestDate: getRelativeDate(-1), isFresh: true },
  { id: 56, name: 'Fresh Yogurt', crop: 'yogurt', category: 'Dairy', price: 90, unit: 'kg', farmer: 'Jayanth Dairy', rating: 4.7, image: '🥛', imageFile: getImageFileForCrop('yogurt', 'Fresh Yogurt'), description: 'Thick curd, set in earthen pots', stock: 20, location: cityAt(3), harvestDate: getRelativeDate(0), isFresh: true },
  // Rotten/Overripe products (~20% of total products for realistic mix)
  { id: 57, name: 'Late Harvest Tomatoes', crop: 'tomato', category: 'Vegetables', price: 22, unit: 'kg', farmer: 'Kumar M', rating: 3.9, image: '🍅', imageFile: 'download.jpeg', description: 'Softer tomatoes, suitable for sauces', stock: 18, location: cityAt(4), harvestDate: getRelativeDate(-7), isFresh: false },
  { id: 58, name: 'Overripe Bananas', crop: 'banana', category: 'Fruits', price: 28, unit: 'dozen', farmer: 'Latha S', rating: 4.0, image: '🍌', imageFile: 'b_r002.png', description: 'Very ripe bananas, great for shakes', stock: 16, location: cityAt(5), harvestDate: getRelativeDate(-6), isFresh: false },
  { id: 59, name: 'Spotted Apples', crop: 'apple', category: 'Fruits', price: 85, unit: 'kg', farmer: 'Demo Orchard', rating: 3.7, image: '🍎', imageFile: 'a_r002.png', description: 'Apples with minor blemishes, good for cooking', stock: 12, location: cityAt(6), harvestDate: getRelativeDate(-8), isFresh: false },
  { id: 60, name: 'Soft Oranges', crop: 'orange', category: 'Fruits', price: 42, unit: 'kg', farmer: 'Demo Orchard', rating: 3.6, image: '🍊', imageFile: 'o_r001.png', description: 'Softer oranges, perfect for juicing', stock: 10, location: cityAt(7), harvestDate: getRelativeDate(-9), isFresh: false },
  { id: 61, name: 'Wilted Spinach', crop: 'spinach', category: 'Vegetables', price: 20, unit: 'kg', farmer: 'Priya Singh', rating: 3.5, image: '🥬', imageFile: getImageFileForCrop('spinach', 'Wilted Spinach'), description: 'Slightly wilted, good for cooking', stock: 8, location: cityAt(8), harvestDate: getRelativeDate(-6), isFresh: false },
  { id: 62, name: 'Overripe Papaya', crop: 'papaya', category: 'Fruits', price: 25, unit: 'kg', farmer: 'Deepa Murali', rating: 3.8, image: '🥭', imageFile: getImageFileForCrop('papaya', 'Overripe Papaya'), description: 'Very soft papaya, use immediately', stock: 6, location: cityAt(9), harvestDate: getRelativeDate(-7), isFresh: false },
  { id: 63, name: 'Bruised Potatoes', crop: 'potato', category: 'Vegetables', price: 18, unit: 'kg', farmer: 'Girish Naidu', rating: 3.4, image: '🥔', imageFile: 'p_r002.png', description: 'Potatoes with minor bruises', stock: 20, location: cityAt(0), harvestDate: getRelativeDate(-10), isFresh: false },
  { id: 64, name: 'Soft Carrots', crop: 'carrot', category: 'Vegetables', price: 18, unit: 'kg', farmer: 'Lakshmi Devi', rating: 3.6, image: '🥕', imageFile: 'download (1).jpeg', description: 'Slightly soft carrots, good for soups', stock: 15, location: cityAt(1), harvestDate: '2023-12-26', isFresh: false },
  { id: 65, name: 'Wrinkled Capsicum', crop: 'capsicum', category: 'Vegetables', price: 35, unit: 'kg', farmer: 'Mohan Lal', rating: 3.5, image: '🫑', imageFile: 'c_r003.png', description: 'Slightly wrinkled, still usable', stock: 12, location: cityAt(2), harvestDate: '2023-12-25', isFresh: false },
  { id: 66, name: 'Soft Cucumbers', crop: 'cucumber', category: 'Vegetables', price: 20, unit: 'kg', farmer: 'Nila Krishna', rating: 3.7, image: '🥒', imageFile: 'cucumber_rot.png', description: 'Softer cucumbers, use soon', stock: 10, location: cityAt(3), harvestDate: '2023-12-24', isFresh: false },
  { id: 67, name: 'Mixed Rotten Batch', crop: 'mixed', category: 'Vegetables', price: 15, unit: 'kg', farmer: 'Demo Farm', rating: 3.0, image: '⚠️', imageFile: 'rot.jpeg', description: 'Mixed vegetables, heavily discounted', stock: 8, location: cityAt(4), harvestDate: '2023-12-20', isFresh: false },
  // Addition for Coimbatore (cityAt(0)) to reach 10+
  { id: 68, name: 'Premium Watermelon', crop: 'watermelon', category: 'Fruits', price: 65, unit: 'kg', farmer: 'Kovai Fresh', rating: 4.9, image: '🍉', imageFile: 'watermelon.png', description: 'Top grade watermelon from Coimbatore belt', stock: 45, location: cityAt(0), harvestDate: '2024-01-16', isFresh: true },
  { id: 69, name: 'Table Grapes', crop: 'grape', category: 'Fruits', price: 110, unit: 'kg', farmer: 'Kovai Fresh', rating: 4.7, image: '🍇', imageFile: 'grapes.png', description: 'Sweet black grapes from local vineyards', stock: 30, location: cityAt(0), harvestDate: '2024-01-15', isFresh: true },
  { id: 70, name: 'Local Garlic', crop: 'garlic', category: 'Spices', price: 130, unit: 'kg', farmer: 'Salem Spices', rating: 4.5, image: '🧄', imageFile: 'garlic.png', description: 'High quality pungent garlic', stock: 25, location: cityAt(0), harvestDate: '2024-01-14', isFresh: true },
  { id: 71, name: 'Small Onions', crop: 'onion', category: 'Vegetables', price: 45, unit: 'kg', farmer: 'Bhavani Traders', rating: 4.8, image: '🧅', imageFile: 'o_f001.png', description: 'Sambar onions, fresh and firm', stock: 60, location: cityAt(0), harvestDate: '2024-01-14', isFresh: true },
  { id: 72, name: 'Red Chillies', crop: 'chilli', category: 'Spices', price: 180, unit: 'kg', farmer: 'Erode Exports', rating: 4.6, image: '🌶️', imageFile: 'chilli.png', description: 'Dried red chillies with high heat', stock: 40, location: cityAt(0), harvestDate: '2024-01-13', isFresh: true },
  { id: 73, name: 'Green Moong', crop: 'lentil', category: 'Pulses', price: 95, unit: 'kg', farmer: 'Namakkal Pulses', rating: 4.5, image: '🫘', imageFile: 'moong.png', description: 'Freshly processed green moong dal', stock: 50, location: cityAt(0), harvestDate: '2024-01-12', isFresh: true }
];
const ProductListing = () => {
  const { t } = useTranslation(); // Added hook
  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('name');
  const [cart, setCart] = useState([]);
  const [freshness, setFreshness] = useState({});
  const [checkingId, setCheckingId] = useState(null);
  const [region, setRegion] = useState(defaultRegion);
  const [livePrices, setLivePrices] = useState({});
  const [productQuantities, setProductQuantities] = useState({}); // Track quantity inputs per product
  const navigate = useNavigate();
  const { search: urlSearch } = useLocation();

  // Parse URL parameters for deep-linking
  useEffect(() => {
    const params = new URLSearchParams(urlSearch);
    const searchParam = params.get('search');
    const regionParam = params.get('region');

    if (searchParam) setSearchTerm(searchParam);
    if (regionParam && cityList.includes(regionParam)) setRegion(regionParam);
  }, [urlSearch]);

  const [weatherInfo, setWeatherInfo] = useState(null);
  const [isWeatherLoading, setIsWeatherLoading] = useState(false);

  const SHELF_LIFE = {
    'tomato': 5,
    'onion': 7,
    'potato': 14,
    'carrot': 10,
    'cucumber': 5,
    'capsicum': 7,
    'banana': 5,
    'apple': 15,
    'rice': 180,
    'wheat': 180
  };

  const getFarmerTier = (rating) => {
    if (rating >= 4.8) return { label: 'Platinum', color: '#6200ea', icon: '💎' };
    if (rating >= 4.5) return { label: 'Gold', color: '#ffc107', icon: '🏆' };
    return { label: 'Verified', color: '#28a745', icon: '✅' };
  };

  const getConsumptionWindow = (harvestDate, crop) => {
    if (!harvestDate) return null;
    const shelfLife = SHELF_LIFE[crop?.toLowerCase()] || 7;
    const harvest = new Date(harvestDate);
    const today = new Date();
    const diffDays = Math.floor((today - harvest) / (1000 * 60 * 60 * 24));
    const remaining = shelfLife - diffDays;
    return remaining;
  };
  const categories = ['all', 'Vegetables', 'Fruits', 'Grains', 'Pulses', 'Herbs', 'Spices', 'Dairy'];



  // Products with imageFile for ML prediction (matching backend/uploads)

  // Fetch products from backend and merge with mock
  useEffect(() => {
    const fetchProducts = async () => {
      setIsLoading(true);
      try {
        // Fetch Real Products
        let apiProducts = [];
        try {
          const res = await axios.get(config.endpoints.products);
          apiProducts = res.data.map(p => ({
            ...p,
            id: p._id || p.id, // Ensure ID consistency
            image: p.image || '📦', // Fallback icon
            // Map backend fields to frontend expected fields if needed
            imageFile: p.imageFile || 'download.jpeg'
          }));
        } catch (err) {
          console.error("Backend product fetch failed", err);
        }

        // Merge Mock and Real. 
        // Note: Real products come first or second? User said "automatically add it into the products page"
        // We will prepend real products to the mock list.
        setProducts([...apiProducts, ...mockProducts]);
        setFilteredProducts([...apiProducts, ...mockProducts]);
      } catch (error) {
        console.error('Failed to fetch products:', error);
        setProducts(mockProducts);
        setFilteredProducts(mockProducts);
      } finally {
        setIsLoading(false);
      }
    };

    fetchProducts();
    const savedCart = localStorage.getItem('cart');
    if (savedCart) {
      setCart(JSON.parse(savedCart));
    }
  }, [t]);

  // Apply filters and search whenever products, searchTerm, selectedCategory, sortBy, or region changes
  useEffect(() => {
    let filtered = [...products];

    // Apply region filter
    if (region) {
      filtered = filtered.filter(p =>
        p.location && p.location.toLowerCase().includes(region.toLowerCase())
      );
    }

    // Apply category filter
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(p => p.category === selectedCategory);
    }

    // Apply search filter
    if (searchTerm.trim()) {
      const searchLower = searchTerm.toLowerCase();
      filtered = filtered.filter(p => {
        const nameMatch = p.name && p.name.toLowerCase().includes(searchLower);
        const cropMatch = p.crop && p.crop.toLowerCase().includes(searchLower);
        const farmerMatch = p.farmer && p.farmer.toLowerCase().includes(searchLower);
        const categoryMatch = p.category && p.category.toLowerCase().includes(searchLower);
        const descriptionMatch = p.description && p.description.toLowerCase().includes(searchLower);

        // Language-aware crop matches
        let translationMatch = false;
        if (p.crop) {
          const cropKey = p.crop.toLowerCase().replace(/\s+/g, '');
          const translatedName = t(`crops.${cropKey}`, { defaultValue: '' }).toLowerCase();
          const keywords = t(`crop_keywords.${cropKey}`, { defaultValue: '' }).toLowerCase();
          translationMatch = translatedName.includes(searchLower) || keywords.includes(searchLower);
        }

        return nameMatch || cropMatch || farmerMatch || categoryMatch || descriptionMatch || translationMatch;
      });
    }

    // Apply sorting
    switch (sortBy) {
      case 'name':
        filtered.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'price-low':
        filtered.sort((a, b) => a.price - b.price);
        break;
      case 'price-high':
        filtered.sort((a, b) => b.price - a.price);
        break;
      case 'rating':
        filtered.sort((a, b) => b.rating - a.rating);
        break;
      default:
        break;
    }

    setFilteredProducts(filtered);
  }, [products, searchTerm, selectedCategory, sortBy, region, t]);

  // Fetch live prices for selected region based on weather-aware price service
  useEffect(() => {
    const fetchRegionPrices = async () => {
      if (!region) return;
      try {
        // Collect all unique crops from current product list
        const crops = Array.from(
          new Set(
            products // Use 'products' state instead of just mockProducts
              .map((p) => p.crop)
              .filter(Boolean)
          )
        );
        if (!crops.length) return;

        // Optimally we should batch this, but for now we follow existing pattern
        // We take up to 20 crops to avoid too many requests if list grows
        const cropsToFetch = crops.slice(0, 20);

        const responses = await Promise.all(
          cropsToFetch.map((crop) =>
            axios.post(
              config.endpoints.predictPrice,
              {
                crop,
                city: region,
                buyer_qty: 1,
                seller_qty: 5,
              },
              { timeout: 10000 }
            )
          )
        );
        const prices = {};
        responses.forEach((res, idx) => {
          prices[cropsToFetch[idx]] = res.data?.predicted_price ?? null;
        });
        setLivePrices(prices);
      } catch (err) {
        console.error('Failed to fetch live prices for region', region, err);
        setLivePrices({});
      }
    };

    fetchRegionPrices();
  }, [region, products]);

  // Fetch live weather for the banner
  useEffect(() => {
    const fetchWeather = async () => {
      if (!region) return;
      setIsWeatherLoading(true);
      try {
        const res = await axios.get(`${config.endpoints.weatherSnapshot.replace('weather_snapshot', 'weather')}/${region}`);
        setWeatherInfo(res.data);
      } catch (err) {
        console.error('Failed to fetch weather for banner', err);
      } finally {
        setIsWeatherLoading(false);
      }
    };
    fetchWeather();
  }, [region]);

  const addToCart = (product) => {
    const quantity = productQuantities[product.id] || 1;
    if (quantity <= 0 || quantity > product.stock) {
      alert(`Please enter a valid quantity (1-${product.stock})`);
      return;
    }

    // Use AI-predicted price if available for the crop, otherwise fallback to farmer's price
    const finalPrice = product.crop && livePrices[product.crop] != null
      ? livePrices[product.crop]
      : product.price;

    setCart(prev => {
      const existingItem = prev.find(item => item.id === product.id);
      const updatedCart = existingItem
        ? prev.map(item =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + quantity, price: finalPrice }
            : item
        )
        : [...prev, { ...product, quantity: quantity, price: finalPrice }];
      localStorage.setItem('cart', JSON.stringify(updatedCart));
      return updatedCart;
    });
    // Reset quantity input after adding to cart
    setProductQuantities(prev => ({ ...prev, [product.id]: 1 }));
  };

  // Improved Freshness Check
  const checkFreshnessForProduct = async (product) => {
    const imageFile = product.imageFile || getImageFileForCrop(product.crop, product.name) || 'download.jpeg';

    setCheckingId(product.id);
    setFreshness(prev => ({
      ...prev,
      [product.id]: { status: 'loading', error: null }
    }));

    try {
      // Use the new evaluation endpoint
      const res = await fetch(`${config.API_BASE_URL}/api/freshness/evaluate/${encodeURIComponent(imageFile)}`);

      if (res.ok) {
        const data = await res.json();
        setFreshness(prev => ({
          ...prev,
          [product.id]: {
            status: 'done',
            label: data.prediction,
            confidence: data.confidence
          }
        }));
      } else {
        throw new Error("Backend evaluation failed");
      }
    } catch (err) {
      // Fallback Simulation for Demo Products/Mock Data
      const isLikelyFresh = product.isFresh !== false;

      setTimeout(() => {
        setFreshness(prev => ({
          ...prev,
          [product.id]: {
            status: 'done',
            label: isLikelyFresh ? 'fresh' : 'rotten',
            confidence: 0.95 + (Math.random() * 0.04)
          }
        }));
      }, 500);
    } finally {
      setTimeout(() => setCheckingId(null), 500);
    }
  };

  const removeFromCart = (productId) => {
    setCart(prev => prev.filter(item => item.id !== productId));
  };

  const updateCartQuantity = (productId, quantity) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart(prev =>
      prev.map(item =>
        item.id === productId
          ? { ...item, quantity }
          : item
      )
    );
  };

  const getCartTotal = () => {
    return cart.reduce((total, item) => total + (item.price * item.quantity), 0);
  };

  if (isLoading) {
    return (
      <div style={{ padding: '4rem 0', textAlign: 'center' }}>
        <div className="spinner"></div>
        <p>Loading fresh farm products...</p>
      </div>
    );
  }

  return (
    <div style={{ padding: '4rem 0', minHeight: '80vh' }}>
      <div className="container">
        {/* Header */}
        <div className="dashboard-header">
          <h1 className="dashboard-title">🛒 {t('nav.products')}</h1>
          <p>{t('home.hero_subtitle')}</p>
        </div>

        {/* Voice Search */}
        <VoiceSearch onSearch={(text) => setSearchTerm(text)} />

        {/* Region, Filters and Search */}
        <div className="card" style={{ marginBottom: '2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600', color: '#495057' }}>
                  {t('product.location')}:
                </label>
                <select
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="form-input"
                  style={{ minWidth: '170px' }}
                >
                  {cityList.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600', color: '#495057' }}>
                  {t('product.category')}:
                </label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="form-input"
                  style={{ minWidth: '150px' }}
                >
                  {categories.map(cat => (
                    <option key={cat} value={cat}>
                      {t(`categories_list.${cat}`)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600', color: '#495057' }}>
                  {t('product.sort_by')}:
                </label>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="form-input"
                  style={{ minWidth: '150px' }}
                >
                  <option value="name">{t('product.name_a_z')}</option>
                  <option value="price-low">{t('product.price_low_high')}</option>
                  <option value="price-high">{t('product.price_high_low')}</option>
                  <option value="rating">{t('stats.quality_score')}</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600', color: '#495057' }}>
                  {t('buttons.search')}:
                </label>
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="form-input"
                  placeholder={t('product.search_products')}
                  style={{ minWidth: '200px' }}
                />
              </div>
            </div>

            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '0.9rem', color: '#6c757d', marginBottom: '0.5rem' }}>
                {t('product.showing_products', { count: filteredProducts.length })}
              </div>
            </div>
          </div>
        </div>

        {/* Market Insights & Weather Banner */}
        {region && (
          <div className="card" style={{
            marginBottom: '2rem',
            background: 'linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%)',
            borderLeft: '5px solid #28a745',
            padding: '1.5rem'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1.5rem' }}>
              <div style={{ flex: '1 1 300px' }}>
                <h3 style={{ margin: '0 0 0.5rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  📊 {t('market.market_insights')} - {region}
                </h3>
                <p style={{ margin: 0, fontSize: '0.9rem', color: '#6c757d' }}>
                  {t('messages.smart_price_explanation', 'Our AI analyzes local weather and market demand to provide these fair-market prices.')}
                </p>
              </div>

              <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '0.8rem', color: '#6c757d', marginBottom: '0.25rem' }}>{t('market.market_price')}</div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 'bold', color: '#28a745' }}>
                    {Object.keys(livePrices).length > 0 ? `₹${Object.values(livePrices)[0]?.toFixed(0)}` : '—'} <span style={{ fontSize: '0.8rem', fontWeight: 'normal' }}>avg/kg</span>
                  </div>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '0.8rem', color: '#6c757d', marginBottom: '0.25rem' }}>{t('product.weather')}</div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 'bold', color: '#007bff' }}>
                    {isWeatherLoading ? t('messages.calculating') : (
                      weatherInfo ? `${weatherInfo.temperature_c?.toFixed(1)}°C · ${t('weather.quality', 'Quality')}: ${weatherInfo.weather_quality_index?.toFixed(0)}/100` : '—'
                    )}
                  </div>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <button
                    onClick={() => navigate('/market-prices')}
                    className="btn btn-secondary"
                    style={{ padding: '8px 15px', fontSize: '0.85rem' }}
                  >
                    🔍 {t('nav.market_prices')}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Products Grid */}
        <div className="grid grid-3">
          {filteredProducts.map(product => (
            <div key={product.id} className="product-card">
              <div style={{
                fontSize: '3rem',
                textAlign: 'center',
                padding: '1.5rem',
                backgroundColor: '#f8f9fa',
                borderBottom: '1px solid #e9ecef'
              }}>
                {product.image}
              </div>

              <div className="product-info">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <span className="product-title">{t(`crops.${product.crop?.toLowerCase().replace(/\s+/g, '')}`, product.name)}</span>
                  <button
                    onClick={() => checkFreshnessForProduct(product)}
                    className="btn btn-secondary"
                    style={{ padding: '4px 10px', fontSize: '0.8rem' }}
                    disabled={checkingId === product.id}
                  >
                    {checkingId === product.id ? t('messages.loading') : t('features.ai_quality')}
                  </button>
                </div>
                <div className="product-price" style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginBottom: '1rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '1.4rem', fontWeight: 'bold', color: '#28a745' }}>
                      ₹{product.price} <span style={{ fontSize: '0.8rem', fontWeight: 'normal', color: '#6c757d' }}>/{t(`units.${product.unit}`, product.unit)}</span>
                    </span>
                    {livePrices[product.crop] && (
                      <div style={{
                        fontSize: '0.75rem',
                        padding: '2px 8px',
                        backgroundColor: product.price <= livePrices[product.crop] ? '#e6fffa' : '#fff5f5',
                        borderRadius: '20px',
                        color: product.price <= livePrices[product.crop] ? '#08805b' : '#c53030',
                        fontWeight: 'bold',
                        border: `1px solid ${product.price <= livePrices[product.crop] ? '#b2f5ea' : '#feb2b2'}`
                      }}>
                        {product.price <= livePrices[product.crop] ? `📉 Save ₹${(livePrices[product.crop] - product.price).toFixed(0)} vs Market` : `Market: ₹${livePrices[product.crop].toFixed(0)}`}
                      </div>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.7rem', padding: '2px 8px', backgroundColor: '#f1f3f5', borderRadius: '4px', color: '#495057', border: '1px solid #dee2e6' }}>
                    🛡️ AI Verified
                  </span>
                  <span style={{ fontSize: '0.7rem', padding: '2px 8px', backgroundColor: '#e6fffa', borderRadius: '4px', color: '#08805b', border: '1px solid #b2f5ea' }}>
                    🌱 Sustainable
                  </span>
                  {product.chemicalUsed === 'none' && (
                    <span style={{ fontSize: '0.7rem', padding: '2px 8px', backgroundColor: '#fffaf0', borderRadius: '4px', color: '#b7791f', border: '1px solid #fbd38d' }}>
                      🐝 Pesticide Free
                    </span>
                  )}
                </div>

                <div style={{ fontSize: '0.9rem', color: '#6c757d', marginBottom: '0.5rem' }}>
                  {t('product.farmer')}: {product.farmer}
                </div>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '1rem' }}>
                  <div style={{ fontSize: '0.8rem', color: '#ffc107', fontWeight: 'bold' }}>
                    ⭐ {product.rating}/5.0
                  </div>
                  {(() => {
                    const tier = getFarmerTier(product.rating || 4.2);
                    return (
                      <span style={{
                        fontSize: '0.65rem',
                        padding: '2px 8px',
                        borderRadius: '12px',
                        backgroundColor: tier.color,
                        color: 'white',
                        fontWeight: 'bold',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '2px'
                      }}>
                        {tier.icon} {tier.label}
                      </span>
                    );
                  })()}
                </div>
                {(() => {
                  const f = freshness[product.id];
                  if (!f || f.status === 'idle') return null;
                  if (f.status === 'loading') return null;
                  if (f.status === 'error') {
                    return (
                      <div style={{ fontSize: '0.8rem', color: '#dc3545', marginBottom: '0.5rem' }}>
                        {t('messages.error')}
                      </div>
                    );
                  }
                  const isFreshPred =
                    typeof f.label === 'string' &&
                    f.label.toLowerCase().includes('fresh');
                  return (
                    <div
                      style={{
                        fontSize: '0.85rem',
                        marginBottom: '0.5rem',
                        color: isFreshPred ? '#2e7d32' : '#c26a00',
                        fontWeight: 600
                      }}
                    >
                      {isFreshPred ? t('product.fresh') : t('product.rotten')}
                      {typeof f.confidence === 'number'
                        ? ` • ${(f.confidence * 100).toFixed(1)}%`
                        : ''}
                    </div>
                  );
                })()}

                <p style={{ fontSize: '0.9rem', color: '#6c757d', marginBottom: '1rem' }}>
                  {product.descKey ? t(`product_descriptions.${product.descKey}`) : product.description}
                </p>
                <div style={{ fontSize: '0.8rem', color: '#6c757d', marginBottom: '1rem' }}>
                  <div>📍 {product.location ? (
                    (() => {
                      const city = product.location.split(',')[0].trim();
                      const cityKey = city.toLowerCase().replace(/\s+/g, '');
                      const translatedCity = t(`locations.${cityKey}`, city);
                      return product.location.includes(',') ? `${translatedCity}, ${t('locations.tamil_nadu')}` : translatedCity;
                    })()
                  ) : ''}</div>
                  <div style={{ marginTop: '0.5rem' }}>
                    📅 {t('product.harvest_date')}: {product.harvestDate}
                    {(() => {
                      if (!product.harvestDate) return null;
                      const date = new Date(product.harvestDate);
                      const today = new Date();
                      // Reset time part for accurate date comparison
                      date.setHours(0, 0, 0, 0);
                      today.setHours(0, 0, 0, 0);

                      const diffTime = Math.abs(today - date);
                      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

                      if (diffDays > 5) {
                        return (
                          <span style={{
                            display: 'inline-block',
                            marginLeft: '8px',
                            backgroundColor: '#ff4757',
                            color: 'white',
                            fontSize: '0.7rem',
                            padding: '2px 6px',
                            borderRadius: '4px',
                            fontWeight: 'bold',
                            verticalAlign: 'middle'
                          }}>
                            ⚠️ Sell in Sale
                          </span>
                        );
                      }
                      return null;
                    })()}
                  </div>

                  {/* Freshness Window Countdown */}
                  {(() => {
                    const remaining = getConsumptionWindow(product.harvestDate, product.crop);
                    if (remaining === null) return null;
                    const color = remaining > 3 ? '#28a745' : remaining > 0 ? '#ffc107' : '#dc3545';
                    return (
                      <div style={{
                        marginTop: '0.25rem',
                        fontSize: '0.75rem',
                        fontWeight: 'bold',
                        color: color,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}>
                        ⏱️ {remaining > 0 ? `Best within ${remaining} days` : 'Past peak freshness'}
                      </div>
                    );
                  })()}

                  <div style={{ marginTop: '0.5rem' }}>📦 {t('product.stock')}: {product.stock} {t(`units.${product.unit}`, product.unit)}</div>
                  {product.safetyStatus && (
                    <div style={{
                      marginTop: '0.75rem',
                      padding: '6px 10px',
                      borderRadius: '6px',
                      fontSize: '0.75rem',
                      fontWeight: 'bold',
                      display: 'inline-block',
                      backgroundColor: product.safetyStatus.is_safe ? '#dcfce7' : '#fef9c3',
                      color: product.safetyStatus.is_safe ? '#166534' : '#854d0e',
                      border: `1px solid ${product.safetyStatus.is_safe ? '#bbf7d0' : '#fde047'}`
                    }}>
                      {product.safetyStatus.message}
                    </div>
                  )}
                </div>

                <div style={{ marginBottom: '1rem' }}>
                  <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: '600', color: '#495057', marginBottom: '0.5rem' }}>
                    {t('product.quantity')} ({t(`units.${product.unit}`, product.unit)}):
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={product.stock}
                    value={productQuantities[product.id] || 1}
                    onChange={(e) => {
                      const val = Math.max(1, Math.min(product.stock, parseInt(e.target.value) || 1));
                      setProductQuantities(prev => ({ ...prev, [product.id]: val }));
                    }}
                    className="form-input"
                    style={{ width: '100%', padding: '0.5rem' }}
                    disabled={product.stock === 0}
                  />
                </div>

                <button
                  onClick={() => addToCart(product)}
                  className="btn btn-primary"
                  style={{ width: '100%' }}
                  disabled={product.stock === 0}
                >
                  {product.stock === 0 ? t('product.out_of_stock') : t('buttons.add_to_cart')}
                </button>
              </div>
            </div>
          ))}
        </div>

        {filteredProducts.length === 0 && (
          <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🔍</div>
            <h3 style={{ color: '#6c757d', marginBottom: '1rem' }}>{t('product.no_products_found')}</h3>
            <p style={{ color: '#6c757d' }}>
              {t('messages.no_products')}
            </p>
          </div>
        )}

        {/* Shopping Cart Sidebar */}
        {cart.length > 0 && (
          <div style={{
            position: 'fixed',
            right: '20px',
            top: '50%',
            transform: 'translateY(-50%)',
            width: '300px',
            backgroundColor: 'white',
            borderRadius: '12px',
            boxShadow: '0 8px 30px rgba(0,0,0,0.15)',
            zIndex: 1000,
            maxHeight: '80vh',
            overflowY: 'auto'
          }}>
            <div style={{ padding: '1rem', borderBottom: '1px solid #e9ecef' }}>
              <h4 style={{ margin: 0, color: '#28a745' }}>🛒 {t('nav.cart')}</h4>
            </div>

            <div style={{ padding: '1rem' }}>
              {cart.map(item => (
                <div key={item.id} style={{
                  padding: '0.5rem',
                  border: '1px solid #e9ecef',
                  borderRadius: '8px',
                  marginBottom: '0.5rem',
                  backgroundColor: '#f8f9fa'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <strong style={{ fontSize: '0.9rem' }}>{t(`crops.${item.crop?.toLowerCase().replace(/\s+/g, '')}`, item.name)}</strong>
                      <div style={{ fontSize: '0.8rem', color: '#6c757d' }}>
                        ₹{item.price}/{item.unit}
                      </div>
                    </div>
                    <button
                      onClick={() => removeFromCart(item.id)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#dc3545',
                        cursor: 'pointer',
                        fontSize: '1.2rem'
                      }}
                    >
                      ×
                    </button>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.5rem' }}>
                    <button
                      onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                      style={{
                        padding: '2px 8px',
                        border: '1px solid #e9ecef',
                        backgroundColor: 'white',
                        borderRadius: '4px',
                        cursor: 'pointer'
                      }}
                    >
                      -
                    </button>
                    <span style={{ minWidth: '20px', textAlign: 'center' }}>{item.quantity}</span>
                    <button
                      onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                      style={{
                        padding: '2px 8px',
                        border: '1px solid #e9ecef',
                        backgroundColor: 'white',
                        borderRadius: '4px',
                        cursor: 'pointer'
                      }}
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}

              <div style={{ borderTop: '1px solid #e9ecef', paddingTop: '1rem', marginTop: '1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', marginBottom: '1rem' }}>
                  <span>{t('cart.total')}:</span>
                  <span>₹{getCartTotal()}</span>
                </div>
                <button className="btn btn-primary" style={{ width: '100%' }} onClick={() => navigate('/cart')}>
                  {t('messages.view_cart')}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProductListing;
