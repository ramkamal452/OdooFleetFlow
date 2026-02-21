"""Analytics views - KPIs, reports, CSV/PDF export"""
import csv
import io
from datetime import date, timedelta
from django.http import HttpResponse
from django.db.models import Sum, Count, Avg, Q, DecimalField
from django.db.models.functions import Coalesce
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from apps.vehicles.models import Vehicle
from apps.drivers.models import Driver
from apps.trips.models import Trip
from apps.maintenance.models import MaintenanceLog
from apps.fuel.models import FuelLog, Expense
from apps.safety.models import SafetyIncident


class DashboardKPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        status_filter = request.query_params.get('status')
        type_filter = request.query_params.get('type')
        region_filter = request.query_params.get('region')

        vehicles = Vehicle.objects.filter(is_retired=False)
        trips = Trip.objects.all()

        if status_filter:
            vehicles = vehicles.filter(status=status_filter)
        if type_filter:
            vehicles = vehicles.filter(vehicle_type=type_filter)
        if region_filter:
            vehicles = vehicles.filter(region__icontains=region_filter)

        total_vehicles = vehicles.count()
        active_fleet = vehicles.filter(status='on_trip').count()
        maintenance_alerts = vehicles.filter(status='in_shop').count()
        idle_vehicles = vehicles.filter(status='available').count()
        utilization_rate = round((active_fleet / total_vehicles * 100), 1) if total_vehicles else 0

        # Filter trips based on the filtered vehicles
        trips = trips.filter(vehicle__in=vehicles)
        pending_cargo = trips.filter(status=Trip.DRAFT).count()

        # For drivers, we still show systems-wide expiring soon or filtered by trips?
        # Typically drivers/finance are fleet-wide, but we'll stick to filtered vehicles for revenue.
        
        total_drivers = Driver.objects.filter(status__in=['on_duty', 'on_trip']).count()
        from django.utils import timezone
        expiring_soon = Driver.objects.filter(
            license_expiry__lte=timezone.now().date() + timedelta(days=30)
        ).count()

        # Revenue this month (filtered by vehicles)
        today = date.today()
        month_start = today.replace(day=1)
        monthly_revenue = trips.filter(
            status=Trip.COMPLETED,
            actual_end__date__gte=month_start
        ).aggregate(total=Sum('actual_revenue'))['total'] or 0

        monthly_fuel_cost = FuelLog.objects.filter(
            vehicle__in=vehicles,
            date__gte=month_start
        ).aggregate(total=Sum('total_cost'))['total'] or 0

        monthly_maintenance_cost = MaintenanceLog.objects.filter(
            vehicle__in=vehicles,
            service_date__gte=month_start,
            status=MaintenanceLog.COMPLETED
        ).aggregate(total=Sum('cost'))['total'] or 0

        return Response({
            'total_vehicles': total_vehicles,
            'active_fleet': active_fleet,
            'idle_vehicles': idle_vehicles,
            'maintenance_alerts': maintenance_alerts,
            'utilization_rate': utilization_rate,
            'pending_cargo': pending_cargo,
            'total_active_drivers': total_drivers,
            'licenses_expiring_soon': expiring_soon,
            'monthly_revenue': float(monthly_revenue),
            'monthly_fuel_cost': float(monthly_fuel_cost),
            'monthly_maintenance_cost': float(monthly_maintenance_cost),
            'monthly_net': float(monthly_revenue - monthly_fuel_cost - monthly_maintenance_cost),
        })


class FuelEfficiencyView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        vehicles = Vehicle.objects.filter(is_retired=False)
        result = []
        for v in vehicles:
            total_fuel = FuelLog.objects.filter(vehicle=v).aggregate(
                liters=Sum('liters'), cost=Sum('total_cost')
            )
            completed_trips = Trip.objects.filter(vehicle=v, status=Trip.COMPLETED)

            total_distance = sum([t.distance_km or 0 for t in completed_trips])
            liters = float(total_fuel['liters'] or 0)
            total_maintenance = MaintenanceLog.objects.filter(vehicle=v, status=MaintenanceLog.COMPLETED).aggregate(
                total=Sum('cost'))['total'] or 0
            total_cost = float(total_fuel['cost'] or 0) + float(total_maintenance)
            
            efficiency = round(total_distance / liters, 2) if liters > 0 else 0
            cost_per_km = round(total_cost / total_distance, 2) if total_distance > 0 else 0
            
            result.append({
                'vehicle_id': v.id,
                'vehicle_name': v.name,
                'license_plate': v.license_plate,
                'total_liters': liters,
                'total_fuel_cost': float(total_fuel['cost'] or 0),
                'total_maintenance_cost': float(total_maintenance),
                'total_distance_km': round(total_distance, 2),
                'fuel_efficiency_km_per_liter': efficiency,
                'cost_per_km': cost_per_km,
            })
        return Response(result)


class VehicleROIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        vehicles = Vehicle.objects.filter(is_retired=False)
        result = []
        for v in vehicles:
            total_revenue = Trip.objects.filter(vehicle=v, status=Trip.COMPLETED).aggregate(
                total=Sum('actual_revenue'))['total'] or 0
            total_fuel = FuelLog.objects.filter(vehicle=v).aggregate(
                total=Sum('total_cost'))['total'] or 0
            total_maintenance = MaintenanceLog.objects.filter(vehicle=v, status=MaintenanceLog.COMPLETED).aggregate(
                total=Sum('cost'))['total'] or 0
            total_cost = float(total_fuel) + float(total_maintenance)
            profit = float(total_revenue) - total_cost
            roi = round((profit / float(v.acquisition_cost) * 100), 2) if v.acquisition_cost else 0
            result.append({
                'vehicle_id': v.id,
                'vehicle_name': v.name,
                'license_plate': v.license_plate,
                'total_revenue': float(total_revenue),
                'total_fuel_cost': float(total_fuel),
                'total_maintenance_cost': float(total_maintenance),
                'total_operational_cost': total_cost,
                'net_profit': profit,
                'acquisition_cost': float(v.acquisition_cost),
                'roi_percent': roi,
            })
        result.sort(key=lambda x: x['roi_percent'], reverse=True)
        return Response(result)


class CostPerVehicleView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        vehicles = Vehicle.objects.all()
        result = []
        for v in vehicles:
            fuel = float(FuelLog.objects.filter(vehicle=v).aggregate(total=Sum('total_cost'))['total'] or 0)
            maintenance = float(MaintenanceLog.objects.filter(vehicle=v).aggregate(total=Sum('cost'))['total'] or 0)
            expenses = float(Expense.objects.filter(vehicle=v).aggregate(total=Sum('amount'))['total'] or 0)
            total = fuel + maintenance + expenses
            trips_count = Trip.objects.filter(vehicle=v, status=Trip.COMPLETED).count()
            result.append({
                'vehicle_id': v.id,
                'vehicle_name': v.name,
                'license_plate': v.license_plate,
                'fuel_cost': fuel,
                'maintenance_cost': maintenance,
                'other_expenses': expenses,
                'total_operational_cost': total,
                'completed_trips': trips_count,
                'cost_per_trip': round(total / trips_count, 2) if trips_count else 0,
            })
        return Response(result)


class ExportCSVView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        report_type = request.query_params.get('type', 'trips')
        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = f'attachment; filename="fleetflow_{report_type}_{date.today()}.csv"'
        writer = csv.writer(response)

        if report_type == 'trips':
            writer.writerow(['Trip Ref', 'Vehicle', 'Driver', 'Origin', 'Destination',
                             'Cargo (kg)', 'Status', 'Revenue', 'Start', 'End'])
            for t in Trip.objects.select_related('vehicle', 'driver').all():
                writer.writerow([
                    t.trip_reference, t.vehicle.name, t.driver.full_name,
                    t.origin, t.destination, t.cargo_weight_kg, t.get_status_display(),
                    t.actual_revenue, t.actual_start, t.actual_end
                ])
        elif report_type == 'fuel':
            writer.writerow(['Date', 'Vehicle', 'License Plate', 'Liters', 'Total Cost', 'Station'])
            for f in FuelLog.objects.select_related('vehicle').all():
                writer.writerow([f.date, f.vehicle.name, f.vehicle.license_plate,
                                 f.liters, f.total_cost, f.fuel_station])
        elif report_type == 'maintenance':
            writer.writerow(['Date', 'Vehicle', 'Service Type', 'Technician', 'Cost', 'Status'])
            for m in MaintenanceLog.objects.select_related('vehicle').all():
                writer.writerow([m.service_date, m.vehicle.name, m.get_service_type_display(),
                                 m.technician, m.cost, m.get_status_display()])
        elif report_type == 'drivers':
            writer.writerow(['Employee ID', 'Name', 'License', 'Expiry', 'Status', 'Safety Score', 'Trips'])
            for d in Driver.objects.all():
                writer.writerow([d.employee_id, d.full_name, d.license_number,
                                 d.license_expiry, d.get_status_display(), d.safety_score, d.total_trips])
        return response


class ExportPDFView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        from reportlab.lib import colors
        from reportlab.lib.pagesizes import A4, landscape
        from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
        from reportlab.lib.styles import getSampleStyleSheet
        from reportlab.lib.units import inch

        buffer = io.BytesIO()
        doc = SimpleDocTemplate(buffer, pagesize=landscape(A4))
        styles = getSampleStyleSheet()
        elements = []

        elements.append(Paragraph("FleetFlow - Fleet Analytics Report", styles['Title']))
        elements.append(Paragraph(f"Generated: {date.today()}", styles['Normal']))
        elements.append(Spacer(1, 0.3 * inch))

        # Vehicle Summary Table
        elements.append(Paragraph("Vehicle Fleet Summary", styles['Heading2']))
        veh_data = [['Vehicle', 'Plate', 'Type', 'Capacity (kg)', 'Status', 'Odometer']]
        for v in Vehicle.objects.all():
            veh_data.append([v.name, v.license_plate, v.get_vehicle_type_display(),
                             str(v.max_capacity_kg), v.get_status_display(), str(v.odometer)])

        table = Table(veh_data)
        table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#1a365d')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
            ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#f7fafc')]),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
        ]))
        elements.append(table)

        doc.build(elements)
        buffer.seek(0)
        response = HttpResponse(buffer, content_type='application/pdf')
        response['Content-Disposition'] = f'attachment; filename="fleetflow_report_{date.today()}.pdf"'
        return response


class DriverSafetyScoresView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        drivers = Driver.objects.all().order_by('-safety_score')
        result = []
        for d in drivers:
            incidents = SafetyIncident.objects.filter(driver=d)
            result.append({
                'driver_id': d.id,
                'driver_name': d.full_name,
                'employee_id': d.employee_id,
                'safety_score': d.safety_score,
                'total_incidents': incidents.count(),
                'unresolved_incidents': incidents.filter(is_resolved=False).count(),
                'trip_completion_rate': d.trip_completion_rate,
                'status': d.get_status_display(),
                'license_valid': d.is_license_valid,
                'license_expiry': d.license_expiry,
            })
        return Response(result)
