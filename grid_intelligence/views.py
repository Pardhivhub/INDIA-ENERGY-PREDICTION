from rest_framework import viewsets
from rest_framework.decorators import api_view
from rest_framework.response import Response
from .models import Region, DemandRecord, ForecastResult
from .serializers import RegionSerializer, DemandRecordSerializer, ForecastResultSerializer
from .services import (
    get_live_renewable_pulse, 
    get_ml_metrics, 
    simulate_capacity_expansion, 
    get_hourly_24h_forecast,
    get_zone_live_pulse,
    get_all_zones_flat,
    get_zones_for_state,
    get_state_market_analysis,
    optimize_investment_portfolio,
    search_area_geocoding,
    analyze_custom_coordinates,
    simulate_custom_area_project
)
from family_expense.services import (
    parse_sms_with_ai,
    record_transaction,
    get_family_analytics,
    get_n8n_workflow_template
)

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
    return Response({"message": "Use /api/live-pulse/ for live ML predictions."})

@api_view(['GET'])
def live_pulse(request):
    state_code = request.GET.get('state', 'KA')
    pulse_data = get_live_renewable_pulse(state_code)
    return Response(pulse_data)

@api_view(['GET'])
def hourly_forecast(request):
    state_code = request.GET.get('state', 'KA')
    try:
        bess_mwh = float(request.GET.get('bess_mwh', 2000))
    except (ValueError, TypeError):
        bess_mwh = 2000
    data = get_hourly_24h_forecast(state_code, bess_mwh)
    return Response(data)

@api_view(['GET'])
def model_metrics(request):
    state_code = request.GET.get('state', 'KA')
    metrics = get_ml_metrics(state_code)
    return Response(metrics)

@api_view(['GET'])
def simulate(request):
    state_code = request.GET.get('state', 'KA')
    try:
        add_solar = float(request.GET.get('add_solar_mw', 0))
        add_wind = float(request.GET.get('add_wind_mw', 0))
        add_bess = float(request.GET.get('add_bess_mwh', 1000))
    except (ValueError, TypeError):
        return Response({"error": "Parameters must be numeric."}, status=400)
    result = simulate_capacity_expansion(state_code, add_solar, add_wind, add_bess)
    return Response(result)

@api_view(['GET'])
def list_zones(request):
    state_code = request.GET.get('state')
    if state_code:
        zones = get_zones_for_state(state_code)
        res = []
        for zid, zdata in zones.items():
            item = zdata.copy()
            item['zone_id'] = zid
            res.append(item)
        return Response(res)
    return Response(get_all_zones_flat())

@api_view(['GET'])
def zone_pulse(request, zone_id):
    data = get_zone_live_pulse(zone_id)
    return Response(data)

@api_view(['GET'])
def market_suitability(request):
    state_code = request.GET.get('state', 'KA')
    analysis = get_state_market_analysis(state_code)
    return Response(analysis)

@api_view(['GET'])
def investment_optimizer(request):
    state_code = request.GET.get('state', 'KA')
    try:
        budget_cr = float(request.GET.get('budget_cr', 1000.0))
    except (ValueError, TypeError):
        budget_cr = 1000.0
        
    result = optimize_investment_portfolio(state_code, budget_cr)
    return Response(result)

@api_view(['GET'])
def area_search(request):
    """Searches Open-Meteo Geocoding API for any area, taluk, neighborhood, or landmark."""
    q = request.GET.get('q', '')
    if not q or len(q.strip()) < 2:
        return Response([])
    results = search_area_geocoding(q.strip())
    return Response(results)

@api_view(['GET'])
def analyze_coords(request):
    """Runs hyper-local micro-grid analysis for any lat/lon coordinates."""
    try:
        lat = float(request.GET.get('lat', 14.1018))
        lon = float(request.GET.get('lon', 77.2721))
        name = request.GET.get('name', 'Searched Location')
    except (ValueError, TypeError):
        return Response({"error": "Invalid lat/lon parameters"}, status=400)
        
    analysis = analyze_custom_coordinates(lat, lon, name)
    return Response(analysis)

@api_view(['GET'])
def simulate_custom_area(request):
    """Simulates a custom user-configured micro-grid plant on exact lat/lon coordinates using LIVE satellite weather."""
    try:
        lat = float(request.GET.get('lat', 14.1018))
        lon = float(request.GET.get('lon', 77.2721))
        add_solar = float(request.GET.get('add_solar_mw', 50.0))
        add_wind = float(request.GET.get('add_wind_mw', 20.0))
        add_bess = float(request.GET.get('add_bess_mwh', 100.0))
        name = request.GET.get('name', 'Custom Area Project')
    except (ValueError, TypeError):
        return Response({"error": "Invalid lat/lon/MW parameters"}, status=400)

    result = simulate_custom_area_project(lat, lon, add_solar, add_wind, add_bess, name)
    return Response(result)

# =====================================================================
# FAMILY EXPENSE & AI BUDGET PLANNER API ENDPOINTS
# =====================================================================
@api_view(['GET'])
def family_expense_analytics(request):
    """Returns complete family expense analytics, member breakdown, category spend, and AI recommendations."""
    return Response(get_family_analytics())

@api_view(['POST'])
def family_expense_webhook(request):
    """Webhook endpoint receiving raw SMS / payment notifications from family phones or simulator."""
    raw_sms = request.data.get('raw_sms', '')
    member_id = request.data.get('member_id', 'YOU')
    if not raw_sms:
        return Response({"error": "raw_sms payload required"}, status=400)

    parsed = parse_sms_with_ai(raw_sms, member_id)
    recorded = record_transaction(parsed)
    return Response(recorded)

@api_view(['GET'])
def family_expense_n8n_export(request):
    """Returns official ready-to-import n8n Workflow JSON."""
    return Response(get_n8n_workflow_template())
