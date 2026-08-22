from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    RegionViewSet, DemandRecordViewSet, ForecastResultViewSet, 
    get_forecast, live_pulse, hourly_forecast, model_metrics, simulate,
    list_zones, zone_pulse, market_suitability, investment_optimizer,
    area_search, analyze_coords, simulate_custom_area,
    family_expense_analytics, family_expense_webhook, family_expense_n8n_export
)

router = DefaultRouter()
router.register(r'regions', RegionViewSet)
router.register(r'demand', DemandRecordViewSet)
router.register(r'forecasts', ForecastResultViewSet)

urlpatterns = [
    path('', include(router.urls)),
    path('forecast/', get_forecast, name='forecast'),
    path('live-pulse/', live_pulse, name='live_pulse'),
    path('hourly-forecast/', hourly_forecast, name='hourly_forecast'),
    path('model-metrics/', model_metrics, name='model_metrics'),
    path('simulate/', simulate, name='simulate'),
    
    # Zone & Market Intelligence Endpoints
    path('zones/', list_zones, name='list_zones'),
    path('zones/<str:zone_id>/pulse/', zone_pulse, name='zone_pulse'),
    path('market-suitability/', market_suitability, name='market_suitability'),
    path('investment-optimizer/', investment_optimizer, name='investment_optimizer'),
    
    # Dynamic Hyper-Local Area Search & Telematics
    path('area-search/', area_search, name='area_search'),
    path('analyze-coords/', analyze_coords, name='analyze_coords'),
    path('simulate-custom-area/', simulate_custom_area, name='simulate_custom_area'),

    # Family Expense & AI Budget Planner Endpoints
    path('family-expense/analytics/', family_expense_analytics, name='family_expense_analytics'),
    path('family-expense/webhook/', family_expense_webhook, name='family_expense_webhook'),
    path('family-expense/n8n-export/', family_expense_n8n_export, name='family_expense_n8n_export'),
]
