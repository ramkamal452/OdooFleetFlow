"""Fuel and Expense serializers"""
from rest_framework import serializers
from .models import FuelLog, Expense
from apps.vehicles.serializers import VehicleListSerializer


class FuelLogSerializer(serializers.ModelSerializer):
    vehicle_detail = VehicleListSerializer(source='vehicle', read_only=True)

    class Meta:
        model = FuelLog
        fields = '__all__'

    def validate(self, data):
        if data.get('liters') and data.get('cost_per_liter') and not data.get('total_cost'):
            data['total_cost'] = data['liters'] * data['cost_per_liter']
        return data


class ExpenseSerializer(serializers.ModelSerializer):
    category_display = serializers.CharField(source='get_category_display', read_only=True)
    vehicle_detail = VehicleListSerializer(source='vehicle', read_only=True)

    class Meta:
        model = Expense
        fields = '__all__'
