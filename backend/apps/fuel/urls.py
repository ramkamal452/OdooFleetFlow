"""Fuel and Expense URL routing"""
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import FuelLogViewSet, ExpenseViewSet

router = DefaultRouter()
router.register('fuel', FuelLogViewSet, basename='fuel')
router.register('expenses', ExpenseViewSet, basename='expenses')

urlpatterns = [
    path('', include(router.urls)),
]
