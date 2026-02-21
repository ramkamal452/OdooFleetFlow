/**
 * Dashboard Page - KPIs and charts
 */
/**
 * Dashboard Page - KPIs and charts
 */
const DashboardPage = {
  async init() {
    Utils.showLoading('kpi-container');
    Utils.showLoading('chart-trip-status');
    await this.loadData();
  },

  async refresh() {
    const type = document.getElementById('db-filter-type').value;
    const status = document.getElementById('db-filter-status').value;
    const region = document.getElementById('db-filter-region').value;

    const params = new URLSearchParams();
    if (type) params.append('type', type);
    if (status) params.append('status', status);
    if (region) params.append('region', region);

    const queryString = params.toString() ? '?' + params.toString() : '';
    await this.loadData(queryString);
  },

  async loadData(params = '') {
    try {
      const kpis = await Api.get('/analytics/dashboard-kpis/' + params);
      renderKPIs(kpis);

      // Load charts (charts are usually fleet-wide unless specified, 
      // but we'll reflect the filters for consistency where possible)
      const [tripData, fuelData] = await Promise.all([
        Api.trips.list(params ? params + '&ordering=-created_at' : '?ordering=-created_at').catch(() => ({ results: [] })),
        Api.analytics.fuelEfficiency().catch(() => []),
      ]);
      renderTripStatusChart(tripData.results || tripData);
      renderFuelChart(fuelData.slice(0, 8));
    } catch (err) {
      document.getElementById('kpi-container').innerHTML =
        '<div class="alert alert-danger">Failed to load dashboard data. Make sure the backend is running.</div>';
    }
  }
};

Router.register('dashboard', () => DashboardPage.init());

function renderKPIs(kpis) {
  document.getElementById('kpi-container').innerHTML = `
    <div class="kpi-grid">
      <div class="kpi-card blue">
        <div class="kpi-icon">🚛</div>
        <div class="kpi-value">${kpis.active_fleet}</div>
        <div class="kpi-label">Active Fleet (On Trip)</div>
        <span class="kpi-change up">↑ ${kpis.utilization_rate}% utilization</span>
      </div>
      <div class="kpi-card orange">
        <div class="kpi-icon">🔧</div>
        <div class="kpi-value">${kpis.maintenance_alerts}</div>
        <div class="kpi-label">Maintenance Alerts</div>
        <span class="kpi-change ${kpis.maintenance_alerts > 0 ? 'down' : 'up'}">${kpis.maintenance_alerts > 0 ? '⚠ In Shop' : '✓ All Clear'}</span>
      </div>
      <div class="kpi-card green">
        <div class="kpi-icon">📦</div>
        <div class="kpi-value">${kpis.pending_cargo}</div>
        <div class="kpi-label">Pending Cargo</div>
        <span class="kpi-change up">${kpis.idle_vehicles} vehicles idle</span>
      </div>
      <div class="kpi-card cyan">
        <div class="kpi-icon">👤</div>
        <div class="kpi-value">${kpis.total_active_drivers}</div>
        <div class="kpi-label">Active Drivers</div>
        <span class="kpi-change ${kpis.licenses_expiring_soon > 0 ? 'down' : 'up'}">${kpis.licenses_expiring_soon} licenses expiring</span>
      </div>
      <div class="kpi-card blue">
        <div class="kpi-icon">💰</div>
        <div class="kpi-value">${Utils.fmtCurrency(kpis.monthly_revenue)}</div>
        <div class="kpi-label">Monthly Revenue</div>
        <span class="kpi-change up">This month</span>
      </div>
      <div class="kpi-card red">
        <div class="kpi-icon">⛽</div>
        <div class="kpi-value">${Utils.fmtCurrency(kpis.monthly_fuel_cost)}</div>
        <div class="kpi-label">Fuel Cost</div>
        <span class="kpi-change down">This month</span>
      </div>
      <div class="kpi-card purple">
        <div class="kpi-icon">📊</div>
        <div class="kpi-value">${Utils.fmtCurrency(kpis.monthly_net)}</div>
        <div class="kpi-label">Net Profit</div>
        <span class="kpi-change ${kpis.monthly_net >= 0 ? 'up' : 'down'}">This month</span>
      </div>
      <div class="kpi-card green">
        <div class="kpi-icon">📈</div>
        <div class="kpi-value">${kpis.utilization_rate}%</div>
        <div class="kpi-label">Fleet Utilization</div>
        <span class="kpi-change ${kpis.utilization_rate >= 70 ? 'up' : 'down'}">${kpis.total_vehicles} total vehicles</span>
      </div>
    </div>
  `;
}

function renderTripStatusChart(trips) {
  const counts = { draft: 0, dispatched: 0, in_transit: 0, completed: 0, cancelled: 0 };
  trips.forEach(t => { if (counts[t.status] !== undefined) counts[t.status]++; });

  const ctx = document.getElementById('trip-status-chart');
  if (!ctx) return;
  if (window._tripChart) window._tripChart.destroy();
  window._tripChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Draft', 'Dispatched', 'In Transit', 'Completed', 'Cancelled'],
      datasets: [{ data: Object.values(counts), backgroundColor: ['#64748b', '#3b82f6', '#06b6d4', '#10b981', '#ef4444'], borderWidth: 0 }]
    },
    options: { responsive: true, plugins: { legend: { position: 'bottom', labels: { color: '#94a3b8', font: { size: 12 } } } } }
  });
  document.getElementById('chart-trip-status').innerHTML = '';
}

function renderFuelChart(data) {
  const ctx = document.getElementById('fuel-efficiency-chart');
  if (!ctx || !data.length) return;
  if (window._fuelChart) window._fuelChart.destroy();
  window._fuelChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: data.map(d => d.vehicle_name),
      datasets: [{
        label: 'km/L',
        data: data.map(d => d.fuel_efficiency_km_per_liter),
        backgroundColor: 'rgba(59,130,246,0.7)',
        borderRadius: 6,
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: '#94a3b8', font: { size: 11 } }, grid: { color: '#1e293b' } },
        y: { ticks: { color: '#94a3b8' }, grid: { color: '#1e293b' } }
      }
    }
  });
}
