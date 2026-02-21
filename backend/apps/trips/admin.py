"""Trips admin"""
from django.contrib import admin
from .models import Trip


@admin.register(Trip)
class TripAdmin(admin.ModelAdmin):
    list_display = ['trip_reference', 'vehicle', 'driver', 'origin', 'destination',
                    'cargo_weight_kg', 'status', 'actual_revenue', 'created_at']
    list_filter = ['status']
    search_fields = ['trip_reference', 'origin', 'destination', 'vehicle__name', 'driver__full_name']
    readonly_fields = ['trip_reference', 'created_at', 'updated_at']
