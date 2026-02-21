"""Safety incident views"""
from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.filters import SearchFilter, OrderingFilter
from .models import SafetyIncident
from .serializers import SafetyIncidentSerializer


class SafetyIncidentViewSet(viewsets.ModelViewSet):
    queryset = SafetyIncident.objects.select_related('driver', 'vehicle', 'trip').all()
    serializer_class = SafetyIncidentSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [SearchFilter, OrderingFilter]
    search_fields = ['driver__full_name', 'description', 'location']
    ordering_fields = ['incident_date', 'severity', 'score_deduction']
    ordering = ['-incident_date']

    def get_queryset(self):
        qs = SafetyIncident.objects.select_related('driver').all()
        driver_id = self.request.query_params.get('driver')
        severity = self.request.query_params.get('severity')
        incident_type = self.request.query_params.get('type')
        if driver_id:
            qs = qs.filter(driver_id=driver_id)
        if severity:
            qs = qs.filter(severity=severity)
        if incident_type:
            qs = qs.filter(incident_type=incident_type)
        return qs

    def perform_create(self, serializer):
        serializer.save(reported_by=self.request.user)
