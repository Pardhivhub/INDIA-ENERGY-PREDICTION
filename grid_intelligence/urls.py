from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import RegionViewSet, DemandRecordViewSet, ForecastResultViewSet, get_forecast, iot_pulse

router = DefaultRouter()
router.register(r'regions', RegionViewSet)
router.register(r'demand', DemandRecordViewSet)
router.register(r'forecasts', ForecastResultViewSet)

urlpatterns = [
    path('', include(router.urls)),
    path('forecast/', get_forecast, name='get_forecast'),
    path('iot-pulse/', iot_pulse, name='iot_pulse'),
]
