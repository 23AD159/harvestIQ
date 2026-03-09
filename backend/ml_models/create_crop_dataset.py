"""
Crop Recommendation Training Dataset
Based on soil type, nutrients, climate, and season
"""

import pandas as pd
import numpy as np

# Comprehensive crop recommendation dataset
# Based on agricultural best practices for Tamil Nadu region

crop_data = []

# Rice cultivation parameters
for _ in range(20):
    crop_data.append({
        'soil_type': np.random.choice(['clay', 'loam']),
        'ph': np.random.uniform(5.5, 7.5),
        'nitrogen': np.random.uniform(50, 80),
        'phosphorus': np.random.uniform(30, 50),
        'potassium': np.random.uniform(35, 55),
        'temperature': np.random.uniform(20, 35),
        'humidity': np.random.uniform(70, 90),
        'rainfall': np.random.uniform(800, 1500),
        'season': np.random.choice(['monsoon', 'summer']),
        'recommended_crop': 'Rice'
    })

# Wheat cultivation parameters
for _ in range(20):
    crop_data.append({
        'soil_type': np.random.choice(['loam', 'clay']),
        'ph': np.random.uniform(6.0, 7.5),
        'nitrogen': np.random.uniform(60, 90),
        'phosphorus': np.random.uniform(35, 60),
        'potassium': np.random.uniform(40, 60),
        'temperature': np.random.uniform(10, 25),
        'humidity': np.random.uniform(50, 70),
        'rainfall': np.random.uniform(400, 800),
        'season': np.random.choice(['winter', 'rabi']),
        'recommended_crop': 'Wheat'
    })

# Cotton cultivation parameters
for _ in range(20):
    crop_data.append({
        'soil_type': np.random.choice(['black', 'loam']),
        'ph': np.random.uniform(6.5, 8.0),
        'nitrogen': np.random.uniform(40, 70),
        'phosphorus': np.random.uniform(25, 45),
        'potassium': np.random.uniform(30, 50),
        'temperature': np.random.uniform(25, 35),
        'humidity': np.random.uniform(50, 70),
        'rainfall': np.random.uniform(500, 1000),
        'season': np.random.choice(['summer', 'kharif']),
        'recommended_crop': 'Cotton'
    })

# Sugarcane cultivation parameters
for _ in range(20):
    crop_data.append({
        'soil_type': np.random.choice(['loam', 'clay']),
        'ph': np.random.uniform(6.0, 7.5),
        'nitrogen': np.random.uniform(70, 100),
        'phosphorus': np.random.uniform(40, 70),
        'potassium': np.random.uniform(50, 80),
        'temperature': np.random.uniform(25, 35),
        'humidity': np.random.uniform(70, 90),
        'rainfall': np.random.uniform(1000, 1500),
        'season': np.random.choice(['monsoon', 'summer']),
        'recommended_crop': 'Sugarcane'
    })

# Maize cultivation parameters
for _ in range(20):
    crop_data.append({
        'soil_type': np.random.choice(['loam', 'sandy']),
        'ph': np.random.uniform(5.5, 7.0),
        'nitrogen': np.random.uniform(50, 80),
        'phosphorus': np.random.uniform(30, 50),
        'potassium': np.random.uniform(30, 50),
        'temperature': np.random.uniform(20, 30),
        'humidity': np.random.uniform(60, 80),
        'rainfall': np.random.uniform(500, 900),
        'season': np.random.choice(['kharif', 'summer']),
        'recommended_crop': 'Maize'
    })

# Tomato cultivation parameters
for _ in range(15):
    crop_data.append({
        'soil_type': np.random.choice(['loam', 'sandy loam']),
        'ph': np.random.uniform(6.0, 7.0),
        'nitrogen': np.random.uniform(60, 90),
        'phosphorus': np.random.uniform(40, 60),
        'potassium': np.random.uniform(40, 60),
        'temperature': np.random.uniform(18, 27),
        'humidity': np.random.uniform(60, 80),
        'rainfall': np.random.uniform(400, 700),
        'season': np.random.choice(['winter', 'summer']),
        'recommended_crop': 'Tomato'
    })

# Potato cultivation parameters
for _ in range(15):
    crop_data.append({
        'soil_type': np.random.choice(['loam', 'sandy loam']),
        'ph': np.random.uniform(5.0, 6.5),
        'nitrogen': np.random.uniform(50, 80),
        'phosphorus': np.random.uniform(40, 60),
        'potassium': np.random.uniform(50, 70),
        'temperature': np.random.uniform(15, 25),
        'humidity': np.random.uniform(60, 80),
        'rainfall': np.random.uniform(500, 800),
        'season': np.random.choice(['winter', 'rabi']),
        'recommended_crop': 'Potato'
    })

# Onion cultivation parameters
for _ in range(15):
    crop_data.append({
        'soil_type': np.random.choice(['loam', 'sandy']),
        'ph': np.random.uniform(6.0, 7.0),
        'nitrogen': np.random.uniform(40, 70),
        'phosphorus': np.random.uniform(30, 50),
        'potassium': np.random.uniform(40, 60),
        'temperature': np.random.uniform(15, 25),
        'humidity': np.random.uniform(50, 70),
        'rainfall': np.random.uniform(400, 600),
        'season': np.random.choice(['winter', 'rabi']),
        'recommended_crop': 'Onion'
    })

# Banana cultivation parameters
for _ in range(15):
    crop_data.append({
        'soil_type': np.random.choice(['loam', 'clay loam']),
        'ph': np.random.uniform(6.0, 7.5),
        'nitrogen': np.random.uniform(70, 100),
        'phosphorus': np.random.uniform(50, 70),
        'potassium': np.random.uniform(60, 90),
        'temperature': np.random.uniform(25, 35),
        'humidity': np.random.uniform(75, 95),
        'rainfall': np.random.uniform(1000, 1500),
        'season': np.random.choice(['monsoon', 'summer']),
        'recommended_crop': 'Banana'
    })

# Groundnut cultivation parameters
for _ in range(15):
    crop_data.append({
        'soil_type': np.random.choice(['sandy', 'sandy loam']),
        'ph': np.random.uniform(6.0, 7.0),
        'nitrogen': np.random.uniform(30, 50),
        'phosphorus': np.random.uniform(40, 60),
        'potassium': np.random.uniform(40, 60),
        'temperature': np.random.uniform(25, 35),
        'humidity': np.random.uniform(60, 80),
        'rainfall': np.random.uniform(500, 800),
        'season': np.random.choice(['kharif', 'summer']),
        'recommended_crop': 'Groundnut'
    })

# Create DataFrame
df = pd.DataFrame(crop_data)

# Save to CSV
df.to_csv('crop_training_data.csv', index=False)
print(f"✅ Created training dataset with {len(df)} samples")
print(f"📊 Crops: {df['recommended_crop'].unique()}")
print(f"💾 Saved to: crop_training_data.csv")
