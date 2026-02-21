/** Analytics & Reports Page */
Router.register('analytics', async () => {
    await loadAnalytics();
});

async function loadAnalytics() {
    Utils.showLoading('roi-table-body');
    try {
        const [roi, fuel, costs, safety] = await Promise.all([
            Api.analytics.vehicleROI(),
            Api.analytics.fuelEfficiency(),
            Api.analytics.costPerVehicle(),
            Api.safety.scores(),
        ]);
        renderROITable(roi);
        renderFuelEfficiencyTable(fuel);
        renderCostTable(costs);
        renderSafetyLeaderboard(safety);
        renderROIChart(roi.slice(0, 8));
        renderCostChart(costs.slice(0, 8));
    } catch (err) {
        Utils.toast('Failed to load analytics: ' + Utils.getError(err), 'error');
    }
}

function renderROITable(data) {
    const tbody = document.getElementById('roi-table-body');
    if (!data.length) { tbody.innerHTML = `<tr><td colspan="8">${Utils.emptyState('📊', 'No ROI data yet', 'Complete trips and log expenses to see ROI')}</td></tr>`; return; }
    tbody.innerHTML = data.map(v => `<tr>
    <td><strong>${v.vehicle_name}</strong><br><small>${v.license_plate}</small></td>
    <td>${Utils.fmtCurrency(v.total_revenue)}</td>
    <td>${Utils.fmtCurrency(v.total_fuel_cost)}</td>
    <td>${Utils.fmtCurrency(v.total_maintenance_cost)}</td>
    <td>${Utils.fmtCurrency(v.total_operational_cost)}</td>
    <td><strong class="${v.net_profit >= 0 ? 'text-success' : 'text-danger'}">${Utils.fmtCurrency(v.net_profit)}</strong></td>
    <td>${Utils.fmtCurrency(v.acquisition_cost)}</td>
    <td><strong class="${v.roi_percent >= 0 ? 'text-success' : 'text-danger'}">${v.roi_percent}%</strong></td>
  </tr>`).join('');
}

function renderFuelEfficiencyTable(data) {
    const tbody = document.getElementById('fuel-eff-table-body');
    if (!tbody) return;
    tbody.innerHTML = data.length ? data.map(v => `<tr>
    <td>${v.vehicle_name}</td>
    <td>${Utils.fmtNumber(v.total_liters, 2)} L</td>
    <td>${Utils.fmtCurrency(v.total_fuel_cost)}</td>
    <td>${Utils.fmtNumber(v.total_distance_km, 2)} km</td>
    <td><strong>${v.fuel_efficiency_km_per_liter} km/L</strong></td>
  </tr>`).join('') : `<tr><td colspan="5">${Utils.emptyState('⛽', 'No fuel data')}</td></tr>`;
}

function renderCostTable(data) {
    const tbody = document.getElementById('cost-table-body');
    if (!tbody) return;
    tbody.innerHTML = data.length ? data.map(v => `<tr>
    <td>${v.vehicle_name}</td>
    <td>${Utils.fmtCurrency(v.fuel_cost)}</td>
    <td>${Utils.fmtCurrency(v.maintenance_cost)}</td>
    <td>${Utils.fmtCurrency(v.other_expenses)}</td>
    <td><strong>${Utils.fmtCurrency(v.total_operational_cost)}</strong></td>
    <td>${v.completed_trips}</td>
    <td>${Utils.fmtCurrency(v.cost_per_trip)}</td>
  </tr>`).join('') : `<tr><td colspan="7">No cost data</td></tr>`;
}

function renderSafetyLeaderboard(data) {
    const tbody = document.getElementById('safety-table-body');
    if (!tbody) return;
    tbody.innerHTML = data.length ? data.map((d, i) => `<tr>
    <td>${i + 1 <= 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</td>
    <td><strong>${d.driver_name}</strong><br><small>${d.employee_id}</small></td>
    <td>${Utils.scoreBar(d.safety_score)}</td>
    <td>${d.total_incidents}</td>
    <td class="${d.unresolved_incidents > 0 ? 'text-danger' : 'text-success'}">${d.unresolved_incidents}</td>
    <td>${d.trip_completion_rate}%</td>
    <td>${Utils.pill(d.status?.toLowerCase()?.replace(' ', '_') || 'on_duty')}</td>
  </tr>`).join('') : `<tr><td colspan="7">No driver safety data</td></tr>`;
}

function renderROIChart(data) {
    const ctx = document.getElementById('roi-chart');
    if (!ctx || !data.length) return;
    if (window._roiChart) window._roiChart.destroy();
    window._roiChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: data.map(d => d.vehicle_name),
            datasets: [
                { label: 'Revenue', data: data.map(d => d.total_revenue), backgroundColor: 'rgba(16,185,129,0.7)', borderRadius: 4 },
                { label: 'Op. Cost', data: data.map(d => d.total_operational_cost), backgroundColor: 'rgba(239,68,68,0.7)', borderRadius: 4 },
            ]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { labels: { color: '#94a3b8' } } },
            scales: {
                x: { ticks: { color: '#94a3b8', font: { size: 10 } }, grid: { color: '#1e293b' } },
                y: { ticks: { color: '#94a3b8', callback: v => '₹' + v.toLocaleString('en-IN') }, grid: { color: '#1e293b' } }
            }
        }
    });
}

function renderCostChart(data) {
    const ctx = document.getElementById('cost-breakdown-chart');
    if (!ctx || !data.length) return;
    if (window._costChart) window._costChart.destroy();
    window._costChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: data.map(d => d.vehicle_name),
            datasets: [
                { label: 'Fuel', data: data.map(d => d.fuel_cost), backgroundColor: '#f59e0b', borderRadius: 4 },
                { label: 'Maintenance', data: data.map(d => d.maintenance_cost), backgroundColor: '#8b5cf6', borderRadius: 4 },
                { label: 'Other', data: data.map(d => d.other_expenses), backgroundColor: '#06b6d4', borderRadius: 4 },
            ]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { labels: { color: '#94a3b8' } } },
            scales: {
                x: { stacked: true, ticks: { color: '#94a3b8', font: { size: 10 } }, grid: { color: '#1e293b' } },
                y: { stacked: true, ticks: { color: '#94a3b8' }, grid: { color: '#1e293b' } }
            }
        }
    });
}

async function exportData(type) {
    try {
        Utils.toast(`Exporting ${type} report...`, 'info');
        await Api.analytics.exportCSV(type);
        Utils.toast(`${type} export downloaded!`, 'success');
    } catch (err) { Utils.toast('Export failed: ' + Utils.getError(err), 'error'); }
}

async function exportPDF() {
    try {
        Utils.toast('Generating PDF...', 'info');
        await Api.analytics.exportPDF();
        Utils.toast('PDF downloaded!', 'success');
    } catch (err) { Utils.toast('PDF export failed: ' + Utils.getError(err), 'error'); }
}
