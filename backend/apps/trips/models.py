"""Trip model with lifecycle management and cargo validation"""
from django.db import models
from django.core.exceptions import ValidationError
from django.utils import timezone


class Trip(models.Model):
    DRAFT = 'draft'
    DISPATCHED = 'dispatched'
    IN_TRANSIT = 'in_transit'
    COMPLETED = 'completed'
    CANCELLED = 'cancelled'

    STATUS_CHOICES = [
        (DRAFT, 'Draft'),
        (DISPATCHED, 'Dispatched'),
        (IN_TRANSIT, 'In Transit'),
        (COMPLETED, 'Completed'),
        (CANCELLED, 'Cancelled'),
    ]

    # Trip Identity
    trip_reference = models.CharField(max_length=30, unique=True, blank=True)
    vehicle = models.ForeignKey(
        'vehicles.Vehicle', on_delete=models.PROTECT, related_name='trips'
    )
    driver = models.ForeignKey(
        'drivers.Driver', on_delete=models.PROTECT, related_name='trips'
    )
    created_by = models.ForeignKey(
        'accounts.CustomUser', on_delete=models.SET_NULL,
        null=True, blank=True, related_name='created_trips'
    )

    # Route
    origin = models.CharField(max_length=200)
    destination = models.CharField(max_length=200)
    waypoints = models.TextField(blank=True, help_text='Comma-separated intermediate stops')

    # Cargo
    cargo_description = models.CharField(max_length=300, blank=True)
    cargo_weight_kg = models.DecimalField(max_digits=10, decimal_places=2)

    # Status & Timing
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default=DRAFT)
    scheduled_start = models.DateTimeField(null=True, blank=True)
    actual_start = models.DateTimeField(null=True, blank=True)
    actual_end = models.DateTimeField(null=True, blank=True)

    # Odometer
    odometer_start = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    odometer_end = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)

    # Financial
    estimated_revenue = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    actual_revenue = models.DecimalField(max_digits=14, decimal_places=2, default=0)

    cancel_reason = models.TextField(blank=True)
    notes = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'ff_trips'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.trip_reference}: {self.origin} → {self.destination}"

    def clean(self):
        # Capacity validation
        if self.vehicle_id and self.cargo_weight_kg:
            if self.cargo_weight_kg > self.vehicle.max_capacity_kg:
                raise ValidationError(
                    f"Cargo ({self.cargo_weight_kg}kg) exceeds vehicle capacity "
                    f"({self.vehicle.max_capacity_kg}kg)."
                )
        # License validation
        if self.driver_id:
            if not self.driver.is_license_valid:
                raise ValidationError("Driver's license has expired. Cannot create trip.")
            if self.driver.status == 'suspended':
                raise ValidationError("Suspended driver cannot be assigned to a trip.")

    def save(self, *args, **kwargs):
        if not self.trip_reference:
            import uuid
            self.trip_reference = f"TRP-{str(uuid.uuid4())[:8].upper()}"
        self.full_clean()
        super().save(*args, **kwargs)

    @property
    def distance_km(self):
        if self.odometer_end and self.odometer_start:
            return float(self.odometer_end - self.odometer_start)
        return None

    @property
    def duration_hours(self):
        if self.actual_end and self.actual_start:
            delta = self.actual_end - self.actual_start
            return round(delta.total_seconds() / 3600, 2)
        return None
