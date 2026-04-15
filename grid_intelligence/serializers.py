from rest_framework import serializers
from .models import Region, DemandRecord, ForecastResult

class RegionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Region
        fields = '__all__'

class DemandRecordSerializer(serializers.ModelSerializer):
    region_name = serializers.CharField(source='region.name', read_only=True)
    
    class Meta:
        model = DemandRecord
        fields = ['id', 'region', 'region_name', 'date', 'demand', 'temperature']

class ForecastResultSerializer(serializers.ModelSerializer):
    region_name = serializers.CharField(source='region.name', read_only=True)
    
    class Meta:
        model = ForecastResult
        fields = '__all__'
