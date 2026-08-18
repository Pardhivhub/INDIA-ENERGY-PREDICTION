import os
import pandas as pd
import numpy as np
import joblib
from sklearn.metrics import mean_absolute_percentage_error, mean_absolute_error, r2_score
from django.conf import settings
from .models import RenewablePredictorModels

class ModelTrainer:
    def __init__(self, state):
        self.state = state
        self.processed_dir = os.path.join(settings.BASE_DIR, 'grid_intelligence', 'data', 'processed')
        self.artifacts_dir = os.path.join(settings.BASE_DIR, 'grid_intelligence', 'ml', 'artifacts')
        os.makedirs(self.artifacts_dir, exist_ok=True)
        
    def load_data(self):
        filepath = os.path.join(self.processed_dir, f"{self.state}_features.parquet")
        if not os.path.exists(filepath):
            raise FileNotFoundError(f"Feature file not found for {self.state}")
        
        df = pd.read_parquet(filepath)
        # Sort by date for time series split
        df = df.sort_values('date')
        
        # Features and target
        features = [
            '2m_temperature_mean', 'surface_solar_radiation_downwards_mean', 
            'total_cloud_cover_mean', 'wind_speed_10m', 'cdd', 'hdd',
            'day_of_week', 'day_of_year', 'month_sin', 'month_cos',
            'demand_lag_1', 'demand_lag_2', 'demand_lag_3', 'demand_lag_7'
        ]
        
        # Make sure all features exist
        missing = [f for f in features if f not in df.columns]
        if missing:
            raise ValueError(f"Missing features: {missing}")
            
        X = df[features]
        y = df['demand_mu']
        
        # Time series split: last 365 days for testing
        train_size = len(df) - 365
        if train_size < 100:
            # Fallback for small datasets
            train_size = int(len(df) * 0.8)
            
        self.X_train, self.X_test = X.iloc[:train_size], X.iloc[train_size:]
        self.y_train, self.y_test = y.iloc[:train_size], y.iloc[train_size:]
        self.dates_test = df['date'].iloc[train_size:]
        
    def train_and_evaluate(self):
        print(f"Training ensemble model for {self.state}...")
        
        xgb_model = RenewablePredictorModels.get_xgboost()
        lgb_model = RenewablePredictorModels.get_lightgbm()
        ensemble = RenewablePredictorModels.get_ensemble(xgb_model, lgb_model)
        
        ensemble.fit(self.X_train, self.y_train)
        
        # Predict on test set
        y_pred = ensemble.predict(self.X_test)
        
        # Metrics
        mape = mean_absolute_percentage_error(self.y_test, y_pred) * 100
        mae = mean_absolute_error(self.y_test, y_pred)
        r2 = r2_score(self.y_test, y_pred)
        
        metrics = {
            'MAPE': mape,
            'MAE': mae,
            'R2': r2
        }
        
        print(f"Metrics for {self.state}: MAPE={mape:.2f}%, MAE={mae:.2f} MU, R2={r2:.4f}")
        
        # Save model and metrics
        model_path = os.path.join(self.artifacts_dir, f"{self.state}_ensemble.pkl")
        joblib.dump(ensemble, model_path)
        
        metrics_path = os.path.join(self.artifacts_dir, f"{self.state}_metrics.json")
        pd.Series(metrics).to_json(metrics_path)
        
        return metrics

def train_all_states():
    states = ['Maharashtra', 'Karnataka', 'Gujarat', 'Tamil_Nadu', 'Uttar_Pradesh']
    results = {}
    for state in states:
        try:
            trainer = ModelTrainer(state)
            trainer.load_data()
            metrics = trainer.train_and_evaluate()
            results[state] = metrics
        except Exception as e:
            print(f"Failed to train {state}: {e}")
    return results
