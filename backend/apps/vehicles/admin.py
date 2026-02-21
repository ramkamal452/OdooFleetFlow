"""Vehicles admin"""
from django.contrib import admin
from .models import Vehicle


@admin.register(Vehicle)
class VehicleAdmin(admin.ModelAdmin):
    list_display = ['name', 'license_plate', 'vehicle_type', 'max_capacity_kg', 'status', 'region', 'odometer']
    list_filter = ['status', 'vehicle_type', 'is_retired', 'fuel_type']
    search_fields = ['name', 'model', 'license_plate', 'region']
    readonly_fields = ['created_at', 'updated_at']
    list_editable = ['status']
