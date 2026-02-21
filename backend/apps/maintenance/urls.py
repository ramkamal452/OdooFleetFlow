"""Maintenance URL routing"""
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import MaintenanceLogViewSet

router = DefaultRouter()
router.register('', MaintenanceLogViewSet, basename='maintenance')

urlpatterns = [
    path('', include(router.urls)),
]
