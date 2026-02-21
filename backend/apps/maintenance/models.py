"""Maintenance and Service Log models"""
from django.db import models


class MaintenanceLog(models.Model):
    # Service types
    OIL_CHANGE = 'oil_change'
    TIRE_ROTATION = 'tire_rotation'
    BRAKE_SERVICE = 'brake_service'
    ENGINE_REPAIR = 'engine_repair'
    TRANSMISSION = 'transmission'
    BODY_REPAIR = 'body_repair'
    ELECTRICAL = 'electrical'
    AC_SERVICE = 'ac_service'
    INSPECTION = 'inspection'
    OTHER = 'other'

    SERVICE_TYPE_CHOICES = [
        (OIL_CHANGE, 'Oil Change'),
        (TIRE_ROTATION, 'Tire Rotation'),
        (BRAKE_SERVICE, 'Brake Service'),
        (ENGINE_REPAIR, 'Engine Repair'),
        (TRANSMISSION, 'Transmission'),
        (BODY_REPAIR, 'Body Repair'),
        (ELECTRICAL, 'Electrical'),
        (AC_SERVICE, 'A/C Service'),
        (INSPECTION, 'Inspection'),
        (OTHER, 'Other'),
    ]

    PENDING = 'pending'
    IN_PROGRESS = 'in_progress'
    COMPLETED = 'completed'

    STATUS_CHOICES = [
        (PENDING, 'Pending'),
        (IN_PROGRESS, 'In Progress'),
        (COMPLETED, 'Completed'),
    ]

    vehicle = models.ForeignKey(
        'vehicles.Vehicle', on_delete=models.CASCADE, related_name='maintenance_logs'
    )
    service_type = models.CharField(max_length=30, choices=SERVICE_TYPE_CHOICES)
    description = models.TextField()
    technician = models.CharField(max_length=150, blank=True)
    service_centre = models.CharField(max_length=200, blank=True)

    # Financial
    cost = models.DecimalField(max_digits=12, decimal_places=2, default=0)

    # Odometer
    odometer_at_service = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    next_service_odometer = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)

    # Dates
    service_date = models.DateField()
    estimated_completion = models.DateField(null=True, blank=True)
    completed_date = models.DateField(null=True, blank=True)

    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default=PENDING)

    logged_by = models.ForeignKey(
        'accounts.CustomUser', on_delete=models.SET_NULL,
        null=True, blank=True, related_name='maintenance_logs'
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    notes = models.TextField(blank=True)

    class Meta:
        db_table = 'ff_maintenance_logs'
        ordering = ['-service_date']

    def __str__(self):
        return f"{self.vehicle} - {self.get_service_type_display()} ({self.service_date})"

    def save(self, *args, **kwargs):
        # Auto-set vehicle status to IN_SHOP when maintenance is added
        if self.status in [self.PENDING, self.IN_PROGRESS]:
            self.vehicle.status = 'in_shop'
            self.vehicle.save(update_fields=['status'])
        elif self.status == self.COMPLETED:
            # Return vehicle to available if no other pending maintenance
            other_open = MaintenanceLog.objects.filter(
                vehicle=self.vehicle,
                status__in=[self.PENDING, self.IN_PROGRESS]
            ).exclude(pk=self.pk).exists()
            if not other_open:
                self.vehicle.status = 'available'
                self.vehicle.save(update_fields=['status'])
        super().save(*args, **kwargs)
