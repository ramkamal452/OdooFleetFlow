"""Vehicle models"""
from django.db import models
from django.core.validators import MinValueValidator


class Vehicle(models.Model):
    TRUCK = 'truck'
    VAN = 'van'
    BIKE = 'bike'
    PICKUP = 'pickup'
    TRAILER = 'trailer'

    TYPE_CHOICES = [
        (TRUCK, 'Truck'),
        (VAN, 'Van'),
        (BIKE, 'Bike'),
        (PICKUP, 'Pickup'),
        (TRAILER, 'Trailer'),
    ]

    AVAILABLE = 'available'
    ON_TRIP = 'on_trip'
    IN_SHOP = 'in_shop'
    RETIRED = 'retired'

    STATUS_CHOICES = [
        (AVAILABLE, 'Available'),
        (ON_TRIP, 'On Trip'),
        (IN_SHOP, 'In Shop'),
        (RETIRED, 'Retired'),
    ]

    # Identity
    name = models.CharField(max_length=100)
    model = models.CharField(max_length=100)
    license_plate = models.CharField(max_length=20, unique=True)
    vehicle_type = models.CharField(max_length=20, choices=TYPE_CHOICES, default=VAN)
    year = models.PositiveSmallIntegerField(null=True, blank=True)
    color = models.CharField(max_length=50, blank=True)

    # Operational
    max_capacity_kg = models.DecimalField(
        max_digits=10, decimal_places=2,
        validators=[MinValueValidator(0)],
        help_text='Maximum cargo weight in kilograms'
    )
    odometer = models.DecimalField(
        max_digits=12, decimal_places=2, default=0,
        help_text='Current odometer reading in km'
    )
    fuel_type = models.CharField(max_length=20, default='diesel',
                                  choices=[('diesel','Diesel'),('petrol','Petrol'),('cng','CNG'),('electric','Electric')])

    # Financial
    acquisition_cost = models.DecimalField(max_digits=14, decimal_places=2, default=0)

    # Status
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default=AVAILABLE)
    is_retired = models.BooleanField(default=False)

    # Location
    region = models.CharField(max_length=100, blank=True)
    home_depot = models.CharField(max_length=100, blank=True)

    # Meta
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    notes = models.TextField(blank=True)

    class Meta:
        db_table = 'ff_vehicles'
        ordering = ['name']

    def __str__(self):
        return f"{self.name} ({self.license_plate})"

    @property
    def is_available_for_trip(self):
        return self.status == self.AVAILABLE and not self.is_retired
