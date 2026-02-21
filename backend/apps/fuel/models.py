"""Fuel and Expense models for financial tracking"""
from django.db import models
from django.core.validators import MinValueValidator


class FuelLog(models.Model):
    vehicle = models.ForeignKey(
        'vehicles.Vehicle', on_delete=models.CASCADE, related_name='fuel_logs'
    )
    trip = models.ForeignKey(
        'trips.Trip', on_delete=models.SET_NULL,
        null=True, blank=True, related_name='fuel_logs'
    )
    logged_by = models.ForeignKey(
        'accounts.CustomUser', on_delete=models.SET_NULL,
        null=True, blank=True, related_name='fuel_logs'
    )

    date = models.DateField()
    liters = models.DecimalField(
        max_digits=8, decimal_places=2,
        validators=[MinValueValidator(0)]
    )
    cost_per_liter = models.DecimalField(max_digits=8, decimal_places=2, default=0)
    total_cost = models.DecimalField(max_digits=12, decimal_places=2)
    odometer = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    fuel_station = models.CharField(max_length=150, blank=True)
    full_tank = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)
    notes = models.TextField(blank=True)

    class Meta:
        db_table = 'ff_fuel_logs'
        ordering = ['-date']

    def __str__(self):
        return f"{self.vehicle} - {self.liters}L on {self.date}"

    def save(self, *args, **kwargs):
        if self.liters and self.cost_per_liter and not self.total_cost:
            self.total_cost = self.liters * self.cost_per_liter
        super().save(*args, **kwargs)


class Expense(models.Model):
    FUEL = 'fuel'
    MAINTENANCE = 'maintenance'
    TOLL = 'toll'
    PARKING = 'parking'
    INSURANCE = 'insurance'
    SALARY = 'salary'
    FINE = 'fine'
    MISCELLANEOUS = 'miscellaneous'

    CATEGORY_CHOICES = [
        (FUEL, 'Fuel'),
        (MAINTENANCE, 'Maintenance'),
        (TOLL, 'Toll/Tax'),
        (PARKING, 'Parking'),
        (INSURANCE, 'Insurance'),
        (SALARY, 'Driver Salary'),
        (FINE, 'Traffic Fine'),
        (MISCELLANEOUS, 'Miscellaneous'),
    ]

    vehicle = models.ForeignKey(
        'vehicles.Vehicle', on_delete=models.CASCADE, related_name='expenses',
        null=True, blank=True
    )
    trip = models.ForeignKey(
        'trips.Trip', on_delete=models.SET_NULL,
        null=True, blank=True, related_name='expenses'
    )
    logged_by = models.ForeignKey(
        'accounts.CustomUser', on_delete=models.SET_NULL,
        null=True, blank=True, related_name='expenses'
    )

    category = models.CharField(max_length=30, choices=CATEGORY_CHOICES)
    amount = models.DecimalField(max_digits=14, decimal_places=2, validators=[MinValueValidator(0)])
    date = models.DateField()
    description = models.TextField(blank=True)
    receipt_number = models.CharField(max_length=100, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'ff_expenses'
        ordering = ['-date']

    def __str__(self):
        return f"{self.get_category_display()} - ₹{self.amount} ({self.date})"
