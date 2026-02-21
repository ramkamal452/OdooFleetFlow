"""Safety admin"""
from django.contrib import admin
from .models import SafetyIncident


@admin.register(SafetyIncident)
class SafetyIncidentAdmin(admin.ModelAdmin):
    list_display = ['driver', 'incident_type', 'severity', 'incident_date', 'score_deduction', 'is_resolved']
    list_filter = ['severity', 'incident_type', 'is_resolved']
    search_fields = ['driver__full_name', 'description', 'location']
