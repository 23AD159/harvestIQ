"""
Weather Service Module
Provides weather data from OpenWeatherMap API
"""
import requests
import os
from datetime import datetime
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# OpenWeatherMap API Configuration
# Get your free API key from: https://openweathermap.org/api
API_KEY = os.getenv("OPENWEATHER_API_KEY", "YOUR_API_KEY_HERE")
BASE_URL = "https://api.openweathermap.org/data/2.5"

def get_current_weather(city="Coimbatore", country_code="IN"):
    """
    Get current weather data for a city
    
    Args:
        city (str): City name
        country_code (str): Country code (default: IN for India)
    
    Returns:
        dict: Weather data or error message
    """
    try:
        url = f"{BASE_URL}/weather"
        params = {
            "q": f"{city},{country_code}",
            "appid": API_KEY,
            "units": "metric"  # Use Celsius
        }
        
        response = requests.get(url, params=params)
        
        if response.status_code == 200:
            data = response.json()
            return {
                "success": True,
                "city": data["name"],
                "country": data["sys"]["country"],
                "temperature": round(data["main"]["temp"], 1),
                "feels_like": round(data["main"]["feels_like"], 1),
                "temp_min": round(data["main"]["temp_min"], 1),
                "temp_max": round(data["main"]["temp_max"], 1),
                "humidity": data["main"]["humidity"],
                "pressure": data["main"]["pressure"],
                "description": data["weather"][0]["description"].title(),
                "icon": data["weather"][0]["icon"],
                "wind_speed": data["wind"]["speed"],
                "clouds": data["clouds"]["all"],
                "timestamp": datetime.fromtimestamp(data["dt"]).isoformat()
            }
        else:
            return {
                "success": False,
                "error": f"Failed to fetch weather data: {response.status_code}"
            }
    except Exception as e:
        return {
            "success": False,
            "error": f"Error fetching weather data: {str(e)}"
        }

def get_forecast(city="Coimbatore", country_code="IN", days=5):
    """
    Get weather forecast for a city
    
    Args:
        city (str): City name
        country_code (str): Country code (default: IN for India)
        days (int): Number of days for forecast (max 5)
    
    Returns:
        dict: Forecast data or error message
    """
    try:
        url = f"{BASE_URL}/forecast"
        params = {
            "q": f"{city},{country_code}",
            "appid": API_KEY,
            "units": "metric",
            "cnt": days * 8  # API returns data every 3 hours, so 8 entries per day
        }
        
        response = requests.get(url, params=params)
        
        if response.status_code == 200:
            data = response.json()
            forecasts = []
            
            # Group by day and get daily summary
            daily_data = {}
            for item in data["list"]:
                date = datetime.fromtimestamp(item["dt"]).date().isoformat()
                if date not in daily_data:
                    daily_data[date] = {
                        "temps": [],
                        "humidity": [],
                        "descriptions": [],
                        "icons": [],
                        "rain": 0
                    }
                
                daily_data[date]["temps"].append(item["main"]["temp"])
                daily_data[date]["humidity"].append(item["main"]["humidity"])
                daily_data[date]["descriptions"].append(item["weather"][0]["description"])
                daily_data[date]["icons"].append(item["weather"][0]["icon"])
                
                if "rain" in item and "3h" in item["rain"]:
                    daily_data[date]["rain"] += item["rain"]["3h"]
            
            # Create daily summaries
            for date, values in list(daily_data.items())[:days]:
                forecasts.append({
                    "date": date,
                    "temp_min": round(min(values["temps"]), 1),
                    "temp_max": round(max(values["temps"]), 1),
                    "temp_avg": round(sum(values["temps"]) / len(values["temps"]), 1),
                    "humidity": round(sum(values["humidity"]) / len(values["humidity"]), 1),
                    "description": max(set(values["descriptions"]), key=values["descriptions"].count).title(),
                    "icon": max(set(values["icons"]), key=values["icons"].count),
                    "rainfall": round(values["rain"], 2)
                })
            
            return {
                "success": True,
                "city": data["city"]["name"],
                "country": data["city"]["country"],
                "forecasts": forecasts
            }
        else:
            return {
                "success": False,
                "error": f"Failed to fetch forecast data: {response.status_code}"
            }
    except Exception as e:
        return {
            "success": False,
            "error": f"Error fetching forecast data: {str(e)}"
        }

def get_farming_recommendations(weather_data):
    """
    Generate farming recommendations based on weather data
    
    Args:
        weather_data (dict): Current weather data
    
    Returns:
        list: List of farming recommendations
    """
    recommendations = []
    
    if not weather_data.get("success"):
        return ["Unable to generate recommendations due to weather data unavailability"]
    
    temp = weather_data.get("temperature", 0)
    humidity = weather_data.get("humidity", 0)
    description = weather_data.get("description", "").lower()
    
    # Temperature-based recommendations
    if temp > 35:
        recommendations.append("🌡️ High temperature alert: Ensure adequate irrigation for crops")
        recommendations.append("💧 Consider mulching to retain soil moisture")
    elif temp < 15:
        recommendations.append("❄️ Low temperature: Protect sensitive crops from cold stress")
        recommendations.append("🌱 Good time for cool-season crops like lettuce and spinach")
    else:
        recommendations.append("✅ Optimal temperature for most crop growth")
    
    # Humidity-based recommendations
    if humidity > 80:
        recommendations.append("💦 High humidity: Monitor for fungal diseases")
        recommendations.append("🍃 Ensure good air circulation around plants")
    elif humidity < 40:
        recommendations.append("🌵 Low humidity: Increase irrigation frequency")
    
    # Weather condition recommendations
    if "rain" in description:
        recommendations.append("🌧️ Rainfall expected: Postpone irrigation and fertilizer application")
        recommendations.append("⚠️ Ensure proper drainage to prevent waterlogging")
    elif "clear" in description or "sun" in description:
        recommendations.append("☀️ Clear weather: Good for harvesting and field operations")
        recommendations.append("🌾 Ideal conditions for drying harvested crops")
    elif "cloud" in description:
        recommendations.append("☁️ Cloudy conditions: Reduced evaporation, adjust irrigation accordingly")
    
    return recommendations

# Mock data function for when API key is not set
def get_mock_weather_data(city="Coimbatore"):
    """
    Returns mock weather data for testing when API key is not available
    """
    return {
        "success": True,
        "city": city,
        "country": "IN",
        "temperature": 28.5,
        "feels_like": 30.2,
        "temp_min": 24.0,
        "temp_max": 32.0,
        "humidity": 65,
        "pressure": 1013,
        "description": "Partly Cloudy",
        "icon": "02d",
        "wind_speed": 3.5,
        "clouds": 40,
        "timestamp": datetime.now().isoformat()
    }

def get_mock_forecast_data(city="Coimbatore"):
    """
    Returns mock forecast data for testing when API key is not available
    """
    from datetime import timedelta
    
    forecasts = []
    base_date = datetime.now().date()
    
    for i in range(5):
        date = (base_date + timedelta(days=i)).isoformat()
        forecasts.append({
            "date": date,
            "temp_min": 24.0 + i,
            "temp_max": 32.0 + i,
            "temp_avg": 28.0 + i,
            "humidity": 65 - (i * 2),
            "description": ["Partly Cloudy", "Sunny", "Cloudy", "Light Rain", "Clear"][i],
            "icon": ["02d", "01d", "03d", "10d", "01d"][i],
            "rainfall": [0, 0, 0, 2.5, 0][i]
        })
    
    return {
        "success": True,
        "city": city,
        "country": "IN",
        "forecasts": forecasts
    }
