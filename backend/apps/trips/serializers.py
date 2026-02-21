"""Trip serializers"""
from rest_framework import serializers
from django.utils import timezone
from .models import Trip
from apps.vehicles.serializers import VehicleListSerializer
from apps.drivers.serializers import DriverListSerializer


class TripSerializer(serializers.ModelSerializer):
    vehicle_detail = VehicleListSerializer(source='vehicle', read_only=True)
    driver_detail = DriverListSerializer(source='driver', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    distance_km = serializers.FloatField(read_only=True)
    duration_hours = serializers.FloatField(read_only=True)

    class Meta:
        model = Trip
        fields = '__all__'
        read_only_fields = ['trip_reference', 'created_at', 'updated_at']

    def validate(self, data):
        vehicle = data.get('vehicle')
        cargo_weight = data.get('cargo_weight_kg')
        driver = data.get('driver')

        if vehicle and cargo_weight and cargo_weight > vehicle.max_capacity_kg:
            raise serializers.ValidationError(
                f"Cargo weight ({cargo_weight}kg) exceeds vehicle capacity ({vehicle.max_capacity_kg}kg)."
            )
        if vehicle and vehicle.status != 'available':
            raise serializers.ValidationError(
                f"Vehicle is not available (currently: {vehicle.get_status_display()})."
            )
        if driver and not driver.is_license_valid:
            raise serializers.ValidationError("Driver's license has expired.")
        if driver and vehicle:
            # License Category Matching
            # A -> Bike
            # B -> Van, Pickup
            # C -> Truck
            # D -> Trailer
            # ALL -> Everything
            category = driver.license_category
            v_type = vehicle.vehicle_type
            
            allowed = False
            if category == 'ALL':
                allowed = True
            elif category == 'A' and v_type == 'bike':
                allowed = True
            elif category == 'B' and v_type in ['van', 'pickup']:
                allowed = True
            elif category == 'C' and v_type == 'truck':
                allowed = True
            elif category == 'D' and v_type == 'trailer':
                allowed = True

            if not allowed:
                raise serializers.ValidationError(
                    f"Driver's license category '{category}' is not valid for vehicle type '{v_type}'."
                )

        return data


class TripListSerializer(serializers.ModelSerializer):
    vehicle_name = serializers.CharField(source='vehicle.name', read_only=True)
    driver_name = serializers.CharField(source='driver.full_name', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        model = Trip
        fields = ['id', 'trip_reference', 'vehicle_name', 'driver_name',
                  'origin', 'destination', 'cargo_weight_kg', 'status',
                  'status_display', 'scheduled_start', 'actual_start', 'actual_end',
                  'actual_revenue', 'created_at']
