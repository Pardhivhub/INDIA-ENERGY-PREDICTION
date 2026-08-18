import xgboost as xgb
import lightgbm as lgb
from sklearn.ensemble import StackingRegressor
from sklearn.linear_model import Ridge

class RenewablePredictorModels:
    @staticmethod
    def get_xgboost(params=None):
        if params is None:
            params = {
                'n_estimators': 200,
                'learning_rate': 0.05,
                'max_depth': 6,
                'subsample': 0.8,
                'colsample_bytree': 0.8,
                'random_state': 42
            }
        return xgb.XGBRegressor(**params)

    @staticmethod
    def get_lightgbm(params=None):
        if params is None:
            params = {
                'n_estimators': 200,
                'learning_rate': 0.05,
                'num_leaves': 31,
                'subsample': 0.8,
                'colsample_bytree': 0.8,
                'random_state': 42
            }
        return lgb.LGBMRegressor(**params)
        
    @staticmethod
    def get_ensemble(xgb_model, lgb_model):
        estimators = [
            ('xgb', xgb_model),
            ('lgb', lgb_model)
        ]
        # Use Ridge regression to combine the predictions of the base models
        return StackingRegressor(
            estimators=estimators,
            final_estimator=Ridge(alpha=1.0)
        )
