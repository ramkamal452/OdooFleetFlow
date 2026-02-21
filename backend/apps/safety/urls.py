"""Safety URL routing"""
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import SafetyIncidentViewSet

router = DefaultRouter()
router.register('incidents', SafetyIncidentViewSet, basename='incidents')

urlpatterns = [
    path('', include(router.urls)),
]
