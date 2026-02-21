"""Vehicle views with full CRUD + custom actions"""
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.filters import SearchFilter, OrderingFilter
from .models import Vehicle
from .serializers import VehicleSerializer, VehicleListSerializer
from apps.accounts.permissions import IsManager, ReadOnlyOrManager


class VehicleViewSet(viewsets.ModelViewSet):
    queryset = Vehicle.objects.all()
    permission_classes = [IsAuthenticated]
    filter_backends = [SearchFilter, OrderingFilter]
    search_fields = ['name', 'model', 'license_plate', 'region']
    ordering_fields = ['name', 'status', 'created_at', 'max_capacity_kg']
    ordering = ['name']

    def get_serializer_class(self):
        if self.action == 'list':
            return VehicleListSerializer
        return VehicleSerializer

    def get_queryset(self):
        qs = Vehicle.objects.all()
        status_filter = self.request.query_params.get('status')
        vtype = self.request.query_params.get('type')
        region = self.request.query_params.get('region')
        if status_filter:
            qs = qs.filter(status=status_filter)
        if vtype:
            qs = qs.filter(vehicle_type=vtype)
        if region:
            qs = qs.filter(region__icontains=region)
        return qs

    @action(detail=False, methods=['get'], url_path='available')
    def available(self, request):
        vehicles = Vehicle.objects.filter(status='available', is_retired=False)
        serializer = VehicleListSerializer(vehicles, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['patch'], url_path='toggle-service')
    def toggle_service(self, request, pk=None):
        vehicle = self.get_object()
        if vehicle.status == 'in_shop':
            vehicle.status = 'available'
            msg = 'Vehicle returned to service.'
        elif vehicle.status == 'available':
            vehicle.status = 'in_shop'
            msg = 'Vehicle marked as In Shop.'
        else:
            return Response({'detail': f'Cannot toggle from {vehicle.status} status.'},
                            status=status.HTTP_400_BAD_REQUEST)
        vehicle.save(update_fields=['status'])
        return Response({'status': vehicle.status, 'message': msg})

    @action(detail=True, methods=['patch'], url_path='retire')
    def retire(self, request, pk=None):
        vehicle = self.get_object()
        vehicle.is_retired = True
        vehicle.status = 'retired'
        vehicle.save(update_fields=['is_retired', 'status'])
        return Response({'detail': 'Vehicle has been retired.'})

    @action(detail=True, methods=['patch'], url_path='reactivate')
    def reactivate(self, request, pk=None):
        vehicle = self.get_object()
        vehicle.is_retired = False
        vehicle.status = 'available'
        vehicle.save(update_fields=['is_retired', 'status'])
        return Response({'detail': 'Vehicle has been reactivated.'})
