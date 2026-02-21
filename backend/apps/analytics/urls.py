"""Analytics URL routing"""
from django.urls import path
from . import views

urlpatterns = [
    path('dashboard-kpis/', views.DashboardKPIView.as_view(), name='dashboard_kpis'),
    path('fuel-efficiency/', views.FuelEfficiencyView.as_view(), name='fuel_efficiency'),
    path('vehicle-roi/', views.VehicleROIView.as_view(), name='vehicle_roi'),
    path('cost-per-vehicle/', views.CostPerVehicleView.as_view(), name='cost_per_vehicle'),
    path('driver-safety-scores/', views.DriverSafetyScoresView.as_view(), name='driver_safety_scores'),
    path('export/csv/', views.ExportCSVView.as_view(), name='export_csv'),
    path('export/pdf/', views.ExportPDFView.as_view(), name='export_pdf'),
]
