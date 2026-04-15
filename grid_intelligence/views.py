from rest_framework import viewsets
from rest_framework.decorators import api_view
from rest_framework.response import Response
from .models import Region, DemandRecord, ForecastResult
from .serializers import RegionSerializer, DemandRecordSerializer, ForecastResultSerializer
from .services import generate_historical_data, calculate_forecasts, get_iot_pulse

class RegionViewSet(viewsets.ModelViewSet):
    queryset = Region.objects.all()
    serializer_class = RegionSerializer

class DemandRecordViewSet(viewsets.ModelViewSet):
    queryset = DemandRecord.objects.all()
    serializer_class = DemandRecordSerializer
    filterset_fields = ['region', 'date']

class ForecastResultViewSet(viewsets.ModelViewSet):
    queryset = ForecastResult.objects.all()
    serializer_class = ForecastResultSerializer
    filterset_fields = ['region', 'model_name']

@api_view(['GET'])
def get_forecast(request):
    state_code = request.GET.get('state', 'MH')
    target_year = int(request.GET.get('year', 2030))
    
    history_data = generate_historical_data(state_code, 2012, 2023)
    predictions = calculate_forecasts(history_data, target_year)
    
    return Response({
        "history": history_data,
        "predictions": predictions
    })

@api_view(['GET'])
def iot_pulse(request):
    state_code = request.GET.get('state', 'MH')
    pulse_data = get_iot_pulse(state_code)
    return Response(pulse_data)
