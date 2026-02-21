"""Driver views"""
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.filters import SearchFilter, OrderingFilter
from .models import Driver
from .serializers import DriverSerializer, DriverListSerializer
from apps.accounts.permissions import IsManagerOrSafetyOfficer


class DriverViewSet(viewsets.ModelViewSet):
    queryset = Driver.objects.all()
    permission_classes = [IsAuthenticated]
    filter_backends = [SearchFilter, OrderingFilter]
    search_fields = ['full_name', 'employee_id', 'license_number', 'phone', 'email']
    ordering_fields = ['full_name', 'safety_score', 'joined_date', 'license_expiry']
    ordering = ['full_name']

    def get_serializer_class(self):
        if self.action == 'list':
            return DriverListSerializer
        return DriverSerializer

    def get_queryset(self):
        qs = Driver.objects.all()
        status_filter = self.request.query_params.get('status')
        license_cat = self.request.query_params.get('license_category')
        if status_filter:
            qs = qs.filter(status=status_filter)
        if license_cat:
            qs = qs.filter(license_category=license_cat)
        return qs

    @action(detail=False, methods=['get'], url_path='available')
    def available(self, request):
        from django.utils import timezone
        drivers = Driver.objects.filter(
            status='on_duty',
            license_expiry__gte=timezone.now().date()
        )
        serializer = DriverListSerializer(drivers, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['patch'], url_path='set-status')
    def set_status(self, request, pk=None):
        driver = self.get_object()
        new_status = request.data.get('status')
        valid = [s[0] for s in Driver.STATUS_CHOICES]
        if new_status not in valid:
            return Response({'detail': f'Invalid status. Choose from: {valid}'},
                            status=status.HTTP_400_BAD_REQUEST)
        driver.status = new_status
        driver.save(update_fields=['status'])
        return Response({'status': driver.status, 'message': f'Driver {new_status}.'})
