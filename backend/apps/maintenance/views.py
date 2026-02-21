"""Maintenance views with auto vehicle status management"""
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.filters import SearchFilter, OrderingFilter
from .models import MaintenanceLog
from .serializers import MaintenanceLogSerializer


class MaintenanceLogViewSet(viewsets.ModelViewSet):
    queryset = MaintenanceLog.objects.select_related('vehicle', 'logged_by').all()
    serializer_class = MaintenanceLogSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [SearchFilter, OrderingFilter]
    search_fields = ['vehicle__name', 'vehicle__license_plate', 'technician', 'service_centre']
    ordering_fields = ['service_date', 'cost', 'status']
    ordering = ['-service_date']

    def get_queryset(self):
        qs = MaintenanceLog.objects.select_related('vehicle').all()
        vehicle_id = self.request.query_params.get('vehicle')
        status_filter = self.request.query_params.get('status')
        service_type = self.request.query_params.get('service_type')
        if vehicle_id:
            qs = qs.filter(vehicle_id=vehicle_id)
        if status_filter:
            qs = qs.filter(status=status_filter)
        if service_type:
            qs = qs.filter(service_type=service_type)
        return qs

    def perform_create(self, serializer):
        serializer.save(logged_by=self.request.user)

    @action(detail=True, methods=['patch'], url_path='mark-complete')
    def mark_complete(self, request, pk=None):
        log = self.get_object()
        from django.utils import timezone
        log.status = MaintenanceLog.COMPLETED
        log.completed_date = timezone.now().date()
        log.save()
        return Response({'status': log.status, 'message': 'Maintenance completed. Vehicle returned to service.'})
