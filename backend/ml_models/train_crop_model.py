"""
Train Crop Recommendation ML Model
Uses RandomForest Classifier to recommend crops based on soil and climate parameters
"""

import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder
from sklearn.metrics import accuracy_score, classification_report
import pickle
import os

# Create ml_models directory if it doesn't exist
os.makedirs('ml_models', exist_ok=True)

print("🌾 Training Crop Recommendation Model...")
print("=" * 50)

# Load dataset
df = pd.read_csv('ml_models/crop_training_data.csv')
print(f"📊 Loaded {len(df)} samples")
print(f"🌱 Crops in dataset: {df['recommended_crop'].nunique()}")
print(f"   {', '.join(df['recommended_crop'].unique())}")
print()

# Label encoding for categorical features
le_soil = LabelEncoder()
le_season = LabelEncoder()
le_crop = LabelEncoder()

df['soil_encoded'] = le_soil.fit_transform(df['soil_type'])
df['season_encoded'] = le_season.fit_transform(df['season'])
df['crop_encoded'] = le_crop.fit_transform(df['recommended_crop'])

# Features and target
feature_columns = ['soil_encoded', 'ph', 'nitrogen', 'phosphorus', 'potassium', 
                   'temperature', 'humidity', 'rainfall', 'season_encoded']
X = df[feature_columns]
y = df['crop_encoded']

# Split dataset
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

print("🔧 Training RandomForest Model...")
# Train RandomForest Classifier
model = RandomForestClassifier(
    n_estimators=100, 
    max_depth=10,
    random_state=42,
    n_jobs=-1
)
model.fit(X_train, y_train)

# Evaluate model
y_pred = model.predict(X_test)
accuracy = accuracy_score(y_test, y_pred)

print(f"✅ Model trained successfully!")
print(f"🎯 Accuracy: {accuracy * 100:.2f}%")
print()

# Feature importance
feature_importance = pd.DataFrame({
    'feature': feature_columns,
    'importance': model.feature_importances_
}).sort_values('importance', ascending=False)

print("📈 Feature Importance:")
for idx, row in feature_importance.iterrows():
    print(f"   {row['feature']}: {row['importance']:.3f}")
print()

# Save model and encoders
print("💾 Saving model and encoders...")
pickle.dump(model, open('ml_models/crop_model.pkl', 'wb'))
pickle.dump(le_soil, open('ml_models/le_soil.pkl', 'wb'))
pickle.dump(le_season, open('ml_models/le_season.pkl', 'wb'))
pickle.dump(le_crop, open('ml_models/le_crop.pkl', 'wb'))

print("✅ Model saved to ml_models/crop_model.pkl")
print("✅ Encoders saved successfully")
print()

# Test prediction
print("🧪 Testing model with sample input...")
sample = pd.DataFrame([{
    'soil_encoded': le_soil.transform(['loam'])[0],
    'ph': 6.5,
    'nitrogen': 70,
    'phosphorus': 40,
    'potassium': 50,
    'temperature': 28,
    'humidity': 75,
    'rainfall': 900,
    'season_encoded': le_season.transform(['monsoon'])[0]
}])

prediction = model.predict(sample)[0]
predicted_crop = le_crop.inverse_transform([prediction])[0]
print(f"   Input: Loam soil, pH 6.5, Monsoon season")
print(f"   Prediction: {predicted_crop}")
print()

print("🎉 Model training complete!")
print("=" * 50)
