"""Driver model with license compliance and safety tracking"""
from django.db import models
from django.utils import timezone
from django.core.validators import MinValueValidator, MaxValueValidator


class Driver(models.Model):
    ON_DUTY = 'on_duty'
    OFF_DUTY = 'off_duty'
    SUSPENDED = 'suspended'
    ON_TRIP = 'on_trip'

    STATUS_CHOICES = [
        (ON_DUTY, 'On Duty'),
        (OFF_DUTY, 'Off Duty'),
        (SUSPENDED, 'Suspended'),
        (ON_TRIP, 'On Trip'),
    ]

    LICENSE_VEHICLE_MAP = [
        ('A', 'Bike/Motorcycle'),
        ('B', 'Van/Car'),
        ('C', 'Truck/HGV'),
        ('D', 'Trailer/Heavy'),
        ('ALL', 'All Categories'),
    ]

    # Identity
    employee_id = models.CharField(max_length=20, unique=True, blank=True)
    full_name = models.CharField(max_length=150)
    email = models.EmailField(unique=True, blank=True, null=True)
    phone = models.CharField(max_length=20)
    photo = models.ImageField(upload_to='drivers/', blank=True, null=True)
    address = models.TextField(blank=True)
    date_of_birth = models.DateField(null=True, blank=True)

    # License
    license_number = models.CharField(max_length=50, unique=True)
    license_category = models.CharField(max_length=10, choices=LICENSE_VEHICLE_MAP, default='B')
    license_expiry = models.DateField()
    license_issued_by = models.CharField(max_length=100, blank=True)

    # Status & Performance
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default=ON_DUTY)
    safety_score = models.PositiveSmallIntegerField(
        default=100,
        validators=[MinValueValidator(0), MaxValueValidator(100)]
    )
    total_trips = models.PositiveIntegerField(default=0)
    completed_trips = models.PositiveIntegerField(default=0)
    cancelled_trips = models.PositiveIntegerField(default=0)

    # Meta
    joined_date = models.DateField(default=timezone.now)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    notes = models.TextField(blank=True)

    class Meta:
        db_table = 'ff_drivers'
        ordering = ['full_name']

    def __str__(self):
        return f"{self.full_name} ({self.license_number})"

    @property
    def is_license_valid(self):
        return self.license_expiry >= timezone.now().date()

    @property
    def is_available_for_trip(self):
        return self.status == self.ON_DUTY and self.is_license_valid

    @property
    def trip_completion_rate(self):
        if self.total_trips == 0:
            return 0
        return round((self.completed_trips / self.total_trips) * 100, 1)

    def save(self, *args, **kwargs):
        if not self.employee_id:
            import uuid
            self.employee_id = f"DRV-{str(uuid.uuid4())[:6].upper()}"
        super().save(*args, **kwargs)
