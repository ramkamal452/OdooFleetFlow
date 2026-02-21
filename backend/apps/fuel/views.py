"""Fuel and Expense views"""
from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.filters import SearchFilter, OrderingFilter
from .models import FuelLog, Expense
from .serializers import FuelLogSerializer, ExpenseSerializer


class FuelLogViewSet(viewsets.ModelViewSet):
    queryset = FuelLog.objects.select_related('vehicle', 'trip').all()
    serializer_class = FuelLogSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [SearchFilter, OrderingFilter]
    search_fields = ['vehicle__name', 'vehicle__license_plate', 'fuel_station']
    ordering_fields = ['date', 'liters', 'total_cost']
    ordering = ['-date']

    def get_queryset(self):
        qs = FuelLog.objects.select_related('vehicle').all()
        vehicle_id = self.request.query_params.get('vehicle')
        trip_id = self.request.query_params.get('trip')
        if vehicle_id:
            qs = qs.filter(vehicle_id=vehicle_id)
        if trip_id:
            qs = qs.filter(trip_id=trip_id)
        return qs

    def perform_create(self, serializer):
        serializer.save(logged_by=self.request.user)


class ExpenseViewSet(viewsets.ModelViewSet):
    queryset = Expense.objects.select_related('vehicle', 'trip').all()
    serializer_class = ExpenseSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [SearchFilter, OrderingFilter]
    search_fields = ['vehicle__name', 'description', 'receipt_number']
    ordering_fields = ['date', 'amount', 'category']
    ordering = ['-date']

    def get_queryset(self):
        qs = Expense.objects.select_related('vehicle', 'trip').all()
        vehicle_id = self.request.query_params.get('vehicle')
        category = self.request.query_params.get('category')
        if vehicle_id:
            qs = qs.filter(vehicle_id=vehicle_id)
        if category:
            qs = qs.filter(category=category)
        return qs

    def perform_create(self, serializer):
        serializer.save(logged_by=self.request.user)
