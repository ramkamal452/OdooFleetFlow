"""FleetFlow URL Configuration"""
from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static

admin.site.site_header = "FleetFlow Admin"
admin.site.site_title = "FleetFlow"
admin.site.index_title = "Fleet & Logistics Management"

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/auth/', include('apps.accounts.urls')),
    path('api/vehicles/', include('apps.vehicles.urls')),
    path('api/drivers/', include('apps.drivers.urls')),
    path('api/trips/', include('apps.trips.urls')),
    path('api/maintenance/', include('apps.maintenance.urls')),
    path('api/fuel/', include('apps.fuel.urls')),
    path('api/analytics/', include('apps.analytics.urls')),
    path('api/safety/', include('apps.safety.urls')),
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
