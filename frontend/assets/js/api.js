/**
 * FleetFlow API Layer
 * All backend communication goes through this module
 */

const BASE_URL = 'http://localhost:8000/api';

const Api = {
  // ─── Token Management ───────────────────────────────────────────────────────
  getToken() { return localStorage.getItem('ff_access'); },
  getRefresh() { return localStorage.getItem('ff_refresh'); },
  setTokens(access, refresh) {
    localStorage.setItem('ff_access', access);
    if (refresh) localStorage.setItem('ff_refresh', refresh);
  },
  clearTokens() {
    localStorage.removeItem('ff_access');
    localStorage.removeItem('ff_refresh');
    localStorage.removeItem('ff_user');
  },

  // ─── HTTP ────────────────────────────────────────────────────────────────────
  async request(method, endpoint, data = null, isRetry = false) {
    const headers = { 'Content-Type': 'application/json' };
    const token = this.getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const options = { method, headers };
    if (data && ['POST', 'PUT', 'PATCH'].includes(method)) {
      options.body = JSON.stringify(data);
    }

    const url = endpoint.startsWith('http') ? endpoint : `${BASE_URL}${endpoint}`;
    let res = await fetch(url, options);

    // Auto-refresh token on 401
    if (res.status === 401 && !isRetry && this.getRefresh()) {
      const refreshed = await this.refreshToken();
      if (refreshed) return this.request(method, endpoint, data, true);
      else { Auth.logout(); return; }
    }

    const contentType = res.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      const json = await res.json();
      if (!res.ok) throw { status: res.status, data: json };
      return json;
    }
    if (!res.ok) throw { status: res.status };
    return res;  // For CSV/PDF downloads
  },

  async refreshToken() {
    try {
      const res = await fetch(`${BASE_URL}/auth/token/refresh/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh: this.getRefresh() }),
      });
      if (!res.ok) return false;
      const data = await res.json();
      this.setTokens(data.access, data.refresh);
      return true;
    } catch { return false; }
  },

  get(endpoint) { return this.request('GET', endpoint); },
  post(endpoint, data) { return this.request('POST', endpoint, data); },
  put(endpoint, data) { return this.request('PUT', endpoint, data); },
  patch(endpoint, data) { return this.request('PATCH', endpoint, data); },
  delete(endpoint) { return this.request('DELETE', endpoint); },

  // ─── Download (CSV / PDF) ────────────────────────────────────────────────────
  async download(endpoint, filename) {
    const token = this.getToken();
    const res = await fetch(`${BASE_URL}${endpoint}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
  },

  // ─── Auth ─────────────────────────────────────────────────────────────────────
  auth: {
    login: (data) => Api.post('/auth/login/', data),
    logout: (refresh) => Api.post('/auth/logout/', { refresh }),
    profile: () => Api.get('/auth/profile/'),
    forgotPassword: (email) => Api.post('/auth/forgot-password/', { email }),
    users: { list: () => Api.get('/auth/users/'), create: (d) => Api.post('/auth/users/', d) },
  },

  // ─── Vehicles ─────────────────────────────────────────────────────────────────
  vehicles: {
    list: (params = '') => Api.get(`/vehicles/${params}`),
    get: (id) => Api.get(`/vehicles/${id}/`),
    create: (d) => Api.post('/vehicles/', d),
    update: (id, d) => Api.put(`/vehicles/${id}/`, d),
    delete: (id) => Api.delete(`/vehicles/${id}/`),
    available: () => Api.get('/vehicles/available/'),
    toggleService: (id) => Api.patch(`/vehicles/${id}/toggle-service/`),
    retire: (id) => Api.patch(`/vehicles/${id}/retire/`),
    reactivate: (id) => Api.patch(`/vehicles/${id}/reactivate/`),
  },

  // ─── Drivers ──────────────────────────────────────────────────────────────────
  drivers: {
    list: (params = '') => Api.get(`/drivers/${params}`),
    get: (id) => Api.get(`/drivers/${id}/`),
    create: (d) => Api.post('/drivers/', d),
    update: (id, d) => Api.put(`/drivers/${id}/`, d),
    delete: (id) => Api.delete(`/drivers/${id}/`),
    available: () => Api.get('/drivers/available/'),
    setStatus: (id, status) => Api.patch(`/drivers/${id}/set-status/`, { status }),
  },

  // ─── Trips ────────────────────────────────────────────────────────────────────
  trips: {
    list: (params = '') => Api.get(`/trips/${params}`),
    get: (id) => Api.get(`/trips/${id}/`),
    create: (d) => Api.post('/trips/', d),
    update: (id, d) => Api.put(`/trips/${id}/`, d),
    delete: (id) => Api.delete(`/trips/${id}/`),
    dispatch: (id) => Api.patch(`/trips/${id}/dispatch/`),
    complete: (id, d) => Api.patch(`/trips/${id}/complete/`, d),
    cancel: (id, reason) => Api.patch(`/trips/${id}/cancel/`, { reason }),
  },

  // ─── Maintenance ──────────────────────────────────────────────────────────────
  maintenance: {
    list: (params = '') => Api.get(`/maintenance/${params}`),
    get: (id) => Api.get(`/maintenance/${id}/`),
    create: (d) => Api.post('/maintenance/', d),
    update: (id, d) => Api.put(`/maintenance/${id}/`, d),
    delete: (id) => Api.delete(`/maintenance/${id}/`),
    markComplete: (id) => Api.patch(`/maintenance/${id}/mark-complete/`),
  },

  // ─── Fuel ─────────────────────────────────────────────────────────────────────
  fuel: {
    list: (params = '') => Api.get(`/fuel/fuel/${params}`),
    create: (d) => Api.post('/fuel/fuel/', d),
    update: (id, d) => Api.put(`/fuel/fuel/${id}/`, d),
    delete: (id) => Api.delete(`/fuel/fuel/${id}/`),
  },
  expenses: {
    list: (params = '') => Api.get(`/fuel/expenses/${params}`),
    create: (d) => Api.post('/fuel/expenses/', d),
    update: (id, d) => Api.put(`/fuel/expenses/${id}/`, d),
    delete: (id) => Api.delete(`/fuel/expenses/${id}/`),
  },

  // ─── Safety ───────────────────────────────────────────────────────────────────
  safety: {
    list: (params = '') => Api.get(`/safety/incidents/${params}`),
    create: (d) => Api.post('/safety/incidents/', d),
    update: (id, d) => Api.put(`/safety/incidents/${id}/`, d),
    delete: (id) => Api.delete(`/safety/incidents/${id}/`),
    scores: () => Api.get('/analytics/driver-safety-scores/'),
  },

  // ─── Analytics ────────────────────────────────────────────────────────────────
  analytics: {
    kpis: () => Api.get('/analytics/dashboard-kpis/'),
    fuelEfficiency: () => Api.get('/analytics/fuel-efficiency/'),
    vehicleROI: () => Api.get('/analytics/vehicle-roi/'),
    costPerVehicle: () => Api.get('/analytics/cost-per-vehicle/'),
    exportCSV: (type) => Api.download(`/analytics/export/csv/?type=${type}`, `fleetflow_${type}.csv`),
    exportPDF: () => Api.download('/analytics/export/pdf/', 'fleetflow_report.pdf'),
  },
};
