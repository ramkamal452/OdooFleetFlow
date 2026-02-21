"""Safety incident tracking model"""
from django.db import models


class SafetyIncident(models.Model):
    MINOR = 'minor'
    MODERATE = 'moderate'
    SEVERE = 'severe'
    CRITICAL = 'critical'

    SEVERITY_CHOICES = [
        (MINOR, 'Minor'),
        (MODERATE, 'Moderate'),
        (SEVERE, 'Severe'),
        (CRITICAL, 'Critical'),
    ]

    SPEEDING = 'speeding'
    ACCIDENT = 'accident'
    NEAR_MISS = 'near_miss'
    FATIGUE = 'fatigue'
    TRAFFIC_VIOLATION = 'traffic_violation'
    CARGO_DAMAGE = 'cargo_damage'
    VEHICLE_DAMAGE = 'vehicle_damage'
    OTHER = 'other'

    INCIDENT_TYPE_CHOICES = [
        (SPEEDING, 'Speeding'),
        (ACCIDENT, 'Accident'),
        (NEAR_MISS, 'Near Miss'),
        (FATIGUE, 'Fatigue/Drowsy Driving'),
        (TRAFFIC_VIOLATION, 'Traffic Violation'),
        (CARGO_DAMAGE, 'Cargo Damage'),
        (VEHICLE_DAMAGE, 'Vehicle Damage'),
        (OTHER, 'Other'),
    ]

    driver = models.ForeignKey(
        'drivers.Driver', on_delete=models.CASCADE, related_name='incidents'
    )
    trip = models.ForeignKey(
        'trips.Trip', on_delete=models.SET_NULL,
        null=True, blank=True, related_name='incidents'
    )
    vehicle = models.ForeignKey(
        'vehicles.Vehicle', on_delete=models.SET_NULL,
        null=True, blank=True, related_name='incidents'
    )
    reported_by = models.ForeignKey(
        'accounts.CustomUser', on_delete=models.SET_NULL,
        null=True, blank=True, related_name='reported_incidents'
    )

    incident_type = models.CharField(max_length=30, choices=INCIDENT_TYPE_CHOICES)
    severity = models.CharField(max_length=20, choices=SEVERITY_CHOICES, default=MINOR)
    description = models.TextField()
    location = models.CharField(max_length=200, blank=True)
    incident_date = models.DateField()

    # Score impact
    score_deduction = models.PositiveSmallIntegerField(default=5)
    is_resolved = models.BooleanField(default=False)
    resolution_notes = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'ff_safety_incidents'
        ordering = ['-incident_date']

    def __str__(self):
        return f"{self.driver.full_name} - {self.get_incident_type_display()} ({self.incident_date})"

    def save(self, *args, **kwargs):
        super().save(*args, **kwargs)
        # Recalculate driver safety score
        total_deductions = SafetyIncident.objects.filter(
            driver=self.driver, is_resolved=False
        ).aggregate(models.Sum('score_deduction'))['score_deduction__sum'] or 0
        new_score = max(0, 100 - total_deductions)
        self.driver.safety_score = new_score
        self.driver.save(update_fields=['safety_score'])
