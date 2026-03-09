import pandas as pd
import numpy as np
import random
import os

# Define ideal conditions for various crops
crops_ideal = {
    'Rice': {'soil_types': ['clay', 'loam'], 'ph_range': (5.5, 7.5), 'nitrogen': (50, 80), 'phosphorus': (30, 60), 'potassium': (30, 55), 'temp': (20, 35), 'humidity': (70, 90), 'rainfall': (800, 1500), 'seasons': ['monsoon', 'summer']},
    'Wheat': {'soil_types': ['loam', 'clay'], 'ph_range': (6.0, 7.5), 'nitrogen': (40, 70), 'phosphorus': (40, 65), 'potassium': (40, 60), 'temp': (15, 25), 'humidity': (40, 70), 'rainfall': (200, 500), 'seasons': ['winter', 'rabi']},
    'Maize': {'soil_types': ['loam', 'sandy'], 'ph_range': (5.5, 8.0), 'nitrogen': (60, 90), 'phosphorus': (35, 60), 'potassium': (40, 70), 'temp': (18, 27), 'humidity': (50, 75), 'rainfall': (500, 1000), 'seasons': ['monsoon', 'summer', 'kharif']},
    'Cotton': {'soil_types': ['black', 'clay'], 'ph_range': (5.8, 8.0), 'nitrogen': (40, 60), 'phosphorus': (25, 50), 'potassium': (30, 50), 'temp': (21, 30), 'humidity': (40, 80), 'rainfall': (500, 1200), 'seasons': ['monsoon', 'summer', 'kharif']},
    'Sugarcane': {'soil_types': ['loam', 'clay', 'black'], 'ph_range': (6.5, 7.5), 'nitrogen': (70, 100), 'phosphorus': (40, 70), 'potassium': (70, 100), 'temp': (20, 35), 'humidity': (60, 90), 'rainfall': (1500, 2500), 'seasons': ['summer', 'monsoon']},
    'Tomato': {'soil_types': ['loam', 'sandy'], 'ph_range': (6.0, 7.0), 'nitrogen': (30, 50), 'phosphorus': (40, 70), 'potassium': (50, 80), 'temp': (20, 28), 'humidity': (40, 85), 'rainfall': (400, 800), 'seasons': ['winter', 'summer', 'rabi']},
    'Potato': {'soil_types': ['loam', 'sandy'], 'ph_range': (5.0, 6.5), 'nitrogen': (40, 60), 'phosphorus': (30, 55), 'potassium': (50, 80), 'temp': (15, 20), 'humidity': (60, 80), 'rainfall': (300, 700), 'seasons': ['winter', 'rabi']},
    'Onion': {'soil_types': ['loam', 'sandy'], 'ph_range': (6.0, 7.5), 'nitrogen': (30, 50), 'phosphorus': (40, 60), 'potassium': (40, 70), 'temp': (15, 30), 'humidity': (40, 70), 'rainfall': (300, 600), 'seasons': ['winter', 'rabi']},
    'Banana': {'soil_types': ['loam', 'clay'], 'ph_range': (6.5, 7.5), 'nitrogen': (80, 120), 'phosphorus': (40, 60), 'potassium': (100, 150), 'temp': (26, 32), 'humidity': (75, 95), 'rainfall': (1500, 2500), 'seasons': ['monsoon', 'summer']},
    'Groundnut': {'soil_types': ['sandy', 'loam', 'red'], 'ph_range': (5.5, 7.0), 'nitrogen': (20, 40), 'phosphorus': (30, 50), 'potassium': (20, 40), 'temp': (25, 30), 'humidity': (50, 70), 'rainfall': (500, 1000), 'seasons': ['kharif', 'summer']},
    'Watermelon': {'soil_types': ['sandy', 'loam'], 'ph_range': (6.0, 7.0), 'nitrogen': (30, 50), 'phosphorus': (40, 60), 'potassium': (40, 70), 'temp': (25, 35), 'humidity': (40, 60), 'rainfall': (200, 400), 'seasons': ['summer']},
    'Soybean': {'soil_types': ['clay', 'loam', 'black'], 'ph_range': (6.0, 7.5), 'nitrogen': (30, 50), 'phosphorus': (40, 60), 'potassium': (30, 50), 'temp': (20, 30), 'humidity': (40, 70), 'rainfall': (600, 1000), 'seasons': ['kharif', 'monsoon']},
    'Chilli': {'soil_types': ['loam', 'red', 'black'], 'ph_range': (6.0, 7.0), 'nitrogen': (40, 60), 'phosphorus': (30, 50), 'potassium': (30, 50), 'temp': (20, 30), 'humidity': (50, 70), 'rainfall': (600, 1200), 'seasons': ['kharif', 'rabi', 'summer']},
    'Mustard': {'soil_types': ['loam', 'sandy'], 'ph_range': (6.0, 7.5), 'nitrogen': (30, 50), 'phosphorus': (20, 40), 'potassium': (20, 40), 'temp': (15, 25), 'humidity': (40, 65), 'rainfall': (200, 400), 'seasons': ['rabi', 'winter']},
}

data = []

np.random.seed(42)
random.seed(42)

for crop, req in crops_ideal.items():
    # generate 200 samples per crop
    for _ in range(200):
        soil = random.choice(req['soil_types'])
        season = random.choice(req['seasons'])
        
        # Add some random noise to bounds
        ph = np.random.uniform(req['ph_range'][0]-0.2, req['ph_range'][1]+0.2)
        n = np.random.uniform(req['nitrogen'][0]-5, req['nitrogen'][1]+5)
        p = np.random.uniform(req['phosphorus'][0]-5, req['phosphorus'][1]+5)
        k = np.random.uniform(req['potassium'][0]-5, req['potassium'][1]+5)
        temp = np.random.uniform(req['temp'][0]-2, req['temp'][1]+2)
        hum = np.random.uniform(req['humidity'][0]-5, req['humidity'][1]+5)
        rain = np.random.uniform(req['rainfall'][0]-50, req['rainfall'][1]+50)
        
        # constrain bounds
        ph = max(1.0, min(14.0, ph))
        n = max(0, n)
        p = max(0, p)
        k = max(0, k)
        hum = max(0.0, min(100.0, hum))
        rain = max(0, rain)
        
        data.append({
            'soil_type': soil,
            'ph': round(ph, 2),
            'nitrogen': round(n, 2),
            'phosphorus': round(p, 2),
            'potassium': round(k, 2),
            'temperature': round(temp, 2),
            'humidity': round(hum, 2),
            'rainfall': round(rain, 2),
            'season': season,
            'recommended_crop': crop
        })

df = pd.DataFrame(data)

os.makedirs('ml_models', exist_ok=True)
csv_path = 'ml_models/crop_training_data.csv'

# Shuffle dataset
df = df.sample(frac=1, random_state=42).reset_index(drop=True)

df.to_csv(csv_path, index=False)
print(f"✅ Generated new dataset at {csv_path} with {len(df)} samples across {df['recommended_crop'].nunique()} crops!")
