"""Vehicle serializers"""
from rest_framework import serializers
from .models import Vehicle


class VehicleSerializer(serializers.ModelSerializer):
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    type_display = serializers.CharField(source='get_vehicle_type_display', read_only=True)
    is_available_for_trip = serializers.BooleanField(read_only=True)

    class Meta:
        model = Vehicle
        fields = '__all__'


class VehicleListSerializer(serializers.ModelSerializer):
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    type_display = serializers.CharField(source='get_vehicle_type_display', read_only=True)

    class Meta:
        model = Vehicle
        fields = ['id', 'name', 'model', 'license_plate', 'vehicle_type', 'type_display',
                  'max_capacity_kg', 'status', 'status_display', 'region', 'odometer', 'is_retired']
