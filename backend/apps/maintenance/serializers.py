"""Maintenance serializers"""
from rest_framework import serializers
from .models import MaintenanceLog
from apps.vehicles.serializers import VehicleListSerializer


class MaintenanceLogSerializer(serializers.ModelSerializer):
    vehicle_detail = VehicleListSerializer(source='vehicle', read_only=True)
    service_type_display = serializers.CharField(source='get_service_type_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        model = MaintenanceLog
        fields = '__all__'
