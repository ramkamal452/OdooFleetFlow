"""Maintenance admin"""
from django.contrib import admin
from .models import MaintenanceLog


@admin.register(MaintenanceLog)
class MaintenanceLogAdmin(admin.ModelAdmin):
    list_display = ['vehicle', 'service_type', 'service_date', 'cost', 'status', 'technician']
    list_filter = ['status', 'service_type']
    search_fields = ['vehicle__name', 'technician', 'service_centre']
    readonly_fields = ['created_at', 'updated_at']
