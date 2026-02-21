"""Trip views with full lifecycle management"""
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.filters import SearchFilter, OrderingFilter
from django.utils import timezone
from .models import Trip
from .serializers import TripSerializer, TripListSerializer
from apps.accounts.permissions import IsManagerOrDispatcher


class TripViewSet(viewsets.ModelViewSet):
    queryset = Trip.objects.select_related('vehicle', 'driver', 'created_by').all()
    permission_classes = [IsAuthenticated]
    filter_backends = [SearchFilter, OrderingFilter]
    search_fields = ['trip_reference', 'origin', 'destination', 'cargo_description']
    ordering_fields = ['created_at', 'scheduled_start', 'status', 'cargo_weight_kg']
    ordering = ['-created_at']

    def get_serializer_class(self):
        if self.action == 'list':
            return TripListSerializer
        return TripSerializer

    def get_queryset(self):
        qs = Trip.objects.select_related('vehicle', 'driver').all()
        status_filter = self.request.query_params.get('status')
        vehicle_id = self.request.query_params.get('vehicle')
        driver_id = self.request.query_params.get('driver')
        if status_filter:
            qs = qs.filter(status=status_filter)
        if vehicle_id:
            qs = qs.filter(vehicle_id=vehicle_id)
        if driver_id:
            qs = qs.filter(driver_id=driver_id)
        return qs

    def perform_create(self, serializer):
        trip = serializer.save(created_by=self.request.user)
        # Update vehicle and driver to ON_TRIP
        trip.vehicle.status = 'on_trip'
        trip.vehicle.save(update_fields=['status'])
        trip.driver.status = 'on_trip'
        trip.driver.total_trips = (trip.driver.total_trips or 0) + 1
        trip.driver.save(update_fields=['status', 'total_trips'])

    @action(detail=True, methods=['patch'], url_path='dispatch')
    def dispatch(self, request, pk=None):
        trip = self.get_object()
        if trip.status != Trip.DRAFT:
            return Response({'detail': 'Only Draft trips can be dispatched.'},
                            status=status.HTTP_400_BAD_REQUEST)
        trip.status = Trip.DISPATCHED
        trip.actual_start = timezone.now()
        trip.save(update_fields=['status', 'actual_start'])
        return Response({'status': trip.status, 'message': 'Trip dispatched.'})

    @action(detail=True, methods=['patch'], url_path='complete')
    def complete(self, request, pk=None):
        trip = self.get_object()
        if trip.status not in [Trip.DISPATCHED, Trip.IN_TRANSIT]:
            return Response({'detail': 'Trip must be Dispatched or In Transit to complete.'},
                            status=status.HTTP_400_BAD_REQUEST)
        trip.status = Trip.COMPLETED
        trip.actual_end = timezone.now()
        odometer_end = request.data.get('odometer_end')
        actual_revenue = request.data.get('actual_revenue')
        if odometer_end:
            trip.odometer_end = odometer_end
            trip.vehicle.odometer = odometer_end
            trip.vehicle.save(update_fields=['odometer'])
        if actual_revenue:
            trip.actual_revenue = actual_revenue
        trip.save()

        # Return vehicle and driver to available
        trip.vehicle.status = 'available'
        trip.vehicle.save(update_fields=['status'])
        trip.driver.status = 'on_duty'
        trip.driver.completed_trips = (trip.driver.completed_trips or 0) + 1
        trip.driver.save(update_fields=['status', 'completed_trips'])

        return Response({'status': trip.status, 'message': 'Trip completed successfully.'})

    @action(detail=True, methods=['patch'], url_path='cancel')
    def cancel(self, request, pk=None):
        trip = self.get_object()
        if trip.status == Trip.COMPLETED:
            return Response({'detail': 'Cannot cancel a completed trip.'},
                            status=status.HTTP_400_BAD_REQUEST)
        trip.status = Trip.CANCELLED
        trip.cancel_reason = request.data.get('reason', '')
        trip.save(update_fields=['status', 'cancel_reason'])

        # Return vehicle and driver to available if they were on this trip
        if trip.vehicle.status == 'on_trip':
            trip.vehicle.status = 'available'
            trip.vehicle.save(update_fields=['status'])
        if trip.driver.status == 'on_trip':
            trip.driver.status = 'on_duty'
            trip.driver.cancelled_trips = (trip.driver.cancelled_trips or 0) + 1
            trip.driver.save(update_fields=['status', 'cancelled_trips'])

        return Response({'status': trip.status, 'message': 'Trip cancelled.'})
