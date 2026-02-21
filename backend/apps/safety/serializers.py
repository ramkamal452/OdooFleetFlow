"""Safety incident serializers"""
from rest_framework import serializers
from .models import SafetyIncident
from apps.drivers.serializers import DriverListSerializer


class SafetyIncidentSerializer(serializers.ModelSerializer):
    driver_detail = DriverListSerializer(source='driver', read_only=True)
    incident_type_display = serializers.CharField(source='get_incident_type_display', read_only=True)
    severity_display = serializers.CharField(source='get_severity_display', read_only=True)

    class Meta:
        model = SafetyIncident
        fields = '__all__'
