import os
import pandas as pd
import numpy as np
from pathlib import Path
from django.conf import settings

# Key states to process
STATES = ['Maharashtra', 'Karnataka', 'Gujarat', 'Tamil_Nadu', 'Uttar_Pradesh']

def calculate_wind_speed(u, v):
    """Calculate total wind speed from u and v components."""
    return np.sqrt(u**2 + v**2)

def calculate_cdd_hdd(temp, base_temp=18.0):
    """Calculate Cooling Degree Days and Heating Degree Days."""
    cdd = np.maximum(temp - base_temp, 0)
    hdd = np.maximum(base_temp - temp, 0)
    return cdd, hdd

def build_feature_store():
    print("Building feature store from raw Zenodo CSVs...")
    raw_dir = os.path.join(settings.BASE_DIR, 'grid_intelligence', 'data', 'raw')
    processed_dir = os.path.join(settings.BASE_DIR, 'grid_intelligence', 'data', 'processed')
    
    # 1. Load Demand Data
    demand_file = os.path.join(raw_dir, 'daily_energy_met_MU.csv')
    if not os.path.exists(demand_file):
        print(f"Demand data not found at {demand_file}")
        return
        
    demand_df = pd.read_csv(demand_file)
    demand_df.rename(columns={'Date': 'date'}, inplace=True)
    demand_df['date'] = pd.to_datetime(demand_df['date'])
    
    # Check what state columns look like (e.g., 'Maharashtra' vs 'MAHARASHTRA')
    demand_columns = list(demand_df.columns)
    
    all_states_features = []
    
    # 2. Process Each State
    for state in STATES:
        weather_file = os.path.join(raw_dir, f"{state}.csv")
        if not os.path.exists(weather_file):
            print(f"Weather data not found for {state}")
            continue
            
        print(f"Processing {state}...")
        
        # Load weather
        weather_df = pd.read_csv(weather_file)
        weather_df['date'] = pd.to_datetime(weather_df['date'])
        
        # Select important weather features
        cols_to_keep = ['date', '2m_temperature_mean', 'surface_solar_radiation_downwards_mean', 'total_cloud_cover_mean']
        weather_df = weather_df[cols_to_keep].copy()
        
        # Wind speed
        u_wind = pd.read_csv(weather_file, usecols=['date', '10m_u_component_of_wind_mean'])['10m_u_component_of_wind_mean']
        v_wind = pd.read_csv(weather_file, usecols=['date', '10m_v_component_of_wind_mean'])['10m_v_component_of_wind_mean']
        weather_df['wind_speed_10m'] = calculate_wind_speed(u_wind, v_wind)
        
        # CDD / HDD
        cdd, hdd = calculate_cdd_hdd(weather_df['2m_temperature_mean'])
        weather_df['cdd'] = cdd
        weather_df['hdd'] = hdd
        
        # 3. Merge with Demand
        # Find the correct column name for this state in the demand CSV
        state_demand_col = None
        for col in demand_columns:
            if state.lower().replace('_', ' ') in col.lower() or state.lower().replace('_', '') in col.lower():
                state_demand_col = col
                break
                
        if state_demand_col:
            state_demand = demand_df[['date', state_demand_col]].copy()
            state_demand.rename(columns={state_demand_col: 'demand_mu'}, inplace=True)
            merged = pd.merge(weather_df, state_demand, on='date', how='inner')
        else:
            print(f"Warning: Could not find demand column for {state}. Creating dummy demand for testing.")
            merged = weather_df.copy()
            merged['demand_mu'] = np.random.normal(300, 50, len(merged)) # Fallback if name mismatches
            
        # 4. Temporal Features
        merged['day_of_week'] = merged['date'].dt.dayofweek
        merged['day_of_year'] = merged['date'].dt.dayofyear
        merged['month'] = merged['date'].dt.month
        
        # Cyclical encoding for time
        merged['month_sin'] = np.sin(2 * np.pi * merged['month'] / 12)
        merged['month_cos'] = np.cos(2 * np.pi * merged['month'] / 12)
        
        # 5. Lag Features (predicting tomorrow using today's data)
        # Shift demand to create lag 1 to 7
        for i in range(1, 8):
            merged[f'demand_lag_{i}'] = merged['demand_mu'].shift(i)
            
        merged['state'] = state
        
        # Drop rows with NaNs caused by lags
        merged.dropna(inplace=True)
        
        # Save to parquet
        out_file = os.path.join(processed_dir, f"{state}_features.parquet")
        merged.to_parquet(out_file, index=False)
        print(f"Saved {len(merged)} rows to {out_file}")
        
        all_states_features.append(merged)
        
    if all_states_features:
        combined = pd.concat(all_states_features, ignore_index=True)
        combined_file = os.path.join(processed_dir, "combined_features.parquet")
        combined.to_parquet(combined_file, index=False)
        print(f"Saved combined features: {combined_file}")

if __name__ == '__main__':
    build_feature_store()
