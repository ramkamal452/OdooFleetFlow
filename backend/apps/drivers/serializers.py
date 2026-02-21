"""Driver serializers"""
from rest_framework import serializers
from django.utils import timezone
from .models import Driver


class DriverSerializer(serializers.ModelSerializer):
    is_license_valid = serializers.BooleanField(read_only=True)
    is_available_for_trip = serializers.BooleanField(read_only=True)
    trip_completion_rate = serializers.FloatField(read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    license_category_display = serializers.CharField(source='get_license_category_display', read_only=True)
    days_until_license_expiry = serializers.SerializerMethodField()

    def get_days_until_license_expiry(self, obj):
        return (obj.license_expiry - timezone.now().date()).days

    class Meta:
        model = Driver
        fields = '__all__'


class DriverListSerializer(serializers.ModelSerializer):
    is_license_valid = serializers.BooleanField(read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    days_until_license_expiry = serializers.SerializerMethodField()

    def get_days_until_license_expiry(self, obj):
        return (obj.license_expiry - timezone.now().date()).days

    class Meta:
        model = Driver
        fields = ['id', 'employee_id', 'full_name', 'phone', 'license_number',
                  'license_category', 'license_expiry', 'is_license_valid',
                  'days_until_license_expiry', 'status', 'status_display',
                  'safety_score', 'total_trips', 'trip_completion_rate']
