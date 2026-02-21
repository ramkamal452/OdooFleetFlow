"""Drivers admin"""
from django.contrib import admin
from .models import Driver


@admin.register(Driver)
class DriverAdmin(admin.ModelAdmin):
    list_display = ['employee_id', 'full_name', 'license_number', 'license_expiry', 'status', 'safety_score', 'total_trips']
    list_filter = ['status', 'license_category']
    search_fields = ['full_name', 'employee_id', 'license_number', 'email', 'phone']
    readonly_fields = ['created_at', 'updated_at']
