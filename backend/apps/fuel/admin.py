"""Fuel admin"""
from django.contrib import admin
from .models import FuelLog, Expense


@admin.register(FuelLog)
class FuelLogAdmin(admin.ModelAdmin):
    list_display = ['vehicle', 'date', 'liters', 'total_cost', 'fuel_station']
    list_filter = ['full_tank']
    search_fields = ['vehicle__name', 'fuel_station']


@admin.register(Expense)
class ExpenseAdmin(admin.ModelAdmin):
    list_display = ['category', 'vehicle', 'amount', 'date', 'receipt_number']
    list_filter = ['category']
    search_fields = ['vehicle__name', 'description', 'receipt_number']
