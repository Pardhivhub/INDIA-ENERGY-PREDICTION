import urllib.request
import json
from datetime import datetime
import pandas as pd

# State capitals lat/lon fallback for backward compatibility
STATE_COORDS = {
    'Maharashtra': (19.0760, 72.8777), # Mumbai
    'Karnataka': (12.9716, 77.5946), # Bangalore
    'Gujarat': (23.2156, 72.6369), # Gandhinagar
    'Tamil_Nadu': (13.0827, 80.2707), # Chennai
    'Uttar_Pradesh': (26.8467, 80.9462) # Lucknow
}

def fetch_live_weather_by_coords(lat: float, lon: float):
    """Fetches hourly weather data directly for any lat/lon coordinates."""
    url = f"https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}&hourly=shortwave_radiation,windspeed_80m,windspeed_120m,temperature_2m,cloudcover&forecast_days=1&timezone=Asia/Kolkata"
    
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
    try:
        response = urllib.request.urlopen(req, timeout=5).read()
        data = json.loads(response)
        
        hourly = data['hourly']
        df = pd.DataFrame(hourly)
        df['time'] = pd.to_datetime(df['time'])
        return df
    except Exception as e:
        print(f"Error fetching live weather for coords ({lat}, {lon}): {e}")
        return None

def fetch_live_weather(state):
    """Backward compatible state weather fetcher."""
    if state not in STATE_COORDS:
        raise ValueError(f"State {state} not supported")
    lat, lon = STATE_COORDS[state]
    return fetch_live_weather_by_coords(lat, lon)

def fetch_daily_weather_forecast(state, days=3):
    """Fetches daily aggregated weather for prediction."""
    if state in STATE_COORDS:
        lat, lon = STATE_COORDS[state]
    else:
        lat, lon = (19.0760, 72.8777)
        
    url = f"https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}&daily=temperature_2m_mean,shortwave_radiation_sum&forecast_days={days}&timezone=Asia/Kolkata"
    
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
    try:
        response = urllib.request.urlopen(req, timeout=5).read()
        data = json.loads(response)
        daily = data['daily']
        df = pd.DataFrame(daily)
        df['time'] = pd.to_datetime(df['time'])
        return df
    except Exception as e:
        print(f"Error fetching daily forecast for {state}: {e}")
        return None
