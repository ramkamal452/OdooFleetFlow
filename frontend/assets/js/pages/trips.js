/**
 * Trip Dispatcher & Management Page
 */
let allTrips = [];

Router.register('trips', async () => {
    await loadTrips();
});

async function loadTrips(search = '') {
    Utils.showLoading('trips-table-body');
    try {
        const params = search ? `?search=${encodeURIComponent(search)}` : '';
        const data = await Api.trips.list(params);
        allTrips = data.results || data;
        renderTripsTable(allTrips);
    } catch (err) {
        document.getElementById('trips-table-body').innerHTML =
            `<tr><td colspan="9"><div class="alert alert-danger">${Utils.getError(err)}</div></td></tr>`;
    }
}

function renderTripsTable(trips) {
    const tbody = document.getElementById('trips-table-body');
    if (!trips.length) {
        tbody.innerHTML = `<tr><td colspan="9">${Utils.emptyState('📍', 'No trips found', 'Create a trip to start dispatching')}</td></tr>`;
        return;
    }
    tbody.innerHTML = trips.map(t => `
    <tr>
      <td><code>${t.trip_reference}</code></td>
      <td><strong>${t.vehicle_name || '—'}</strong></td>
      <td>${t.driver_name || '—'}</td>
      <td>${t.origin}</td>
      <td>${t.destination}</td>
      <td>${Utils.fmtNumber(t.cargo_weight_kg, 0)} kg</td>
      <td>${Utils.pill(t.status)}</td>
      <td>${Utils.fmtCurrency(t.actual_revenue)}</td>
      <td>
        <div class="flex gap-2">
          ${t.status === 'draft' ? `<button class="btn btn-primary btn-sm" onclick="dispatchTrip(${t.id})">🚀 Dispatch</button>` : ''}
          ${t.status === 'dispatched' ? `<button class="btn btn-success btn-sm" onclick="completeTrip(${t.id})">✅ Complete</button>` : ''}
          ${['draft', 'dispatched', 'in_transit'].includes(t.status) ? `<button class="btn btn-danger btn-sm" onclick="cancelTrip(${t.id})">❌</button>` : ''}
          <button class="btn btn-outline btn-sm btn-icon" onclick="viewTrip(${t.id})" title="View">👁️</button>
        </div>
      </td>
    </tr>
  `).join('');
}

async function openCreateTripModal() {
    // Load available vehicles and drivers
    try {
        const [vehicles, drivers] = await Promise.all([
            Api.vehicles.available(),
            Api.drivers.available(),
        ]);
        const vSelect = document.getElementById('trip-vehicle');
        const dSelect = document.getElementById('trip-driver');
        vSelect.innerHTML = '<option value="">Select Vehicle</option>' +
            vehicles.map(v => `<option value="${v.id}" data-capacity="${v.max_capacity_kg}">${v.name} (${v.license_plate}) - Cap: ${Utils.fmtNumber(v.max_capacity_kg, 0)}kg</option>`).join('');
        dSelect.innerHTML = '<option value="">Select Driver</option>' +
            drivers.map(d => `<option value="${d.id}">${d.full_name} (${d.license_category}) - Score: ${d.safety_score}</option>`).join('');
        document.getElementById('trip-form').reset();
        Utils.openModal('trip-modal');
    } catch (err) { Utils.toast('Failed to load vehicles/drivers: ' + Utils.getError(err), 'error'); }
}

// Live cargo validation
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('trip-cargo')?.addEventListener('input', function () {
        const vSelect = document.getElementById('trip-vehicle');
        const selected = vSelect?.selectedOptions[0];
        const capacity = parseFloat(selected?.dataset.capacity || 0);
        const cargo = parseFloat(this.value || 0);
        const warning = document.getElementById('cargo-warning');
        if (warning) {
            if (capacity && cargo > capacity) {
                warning.textContent = `⚠️ Cargo (${cargo}kg) exceeds vehicle capacity (${capacity}kg)!`;
                warning.style.display = 'block';
            } else {
                warning.style.display = 'none';
            }
        }
    });
});

async function saveTrip() {
    const f = document.getElementById('trip-form');
    const data = {
        vehicle: f.querySelector('[name="vehicle"]').value,
        driver: f.querySelector('[name="driver"]').value,
        origin: f.querySelector('[name="origin"]').value,
        destination: f.querySelector('[name="destination"]').value,
        cargo_description: f.querySelector('[name="cargo_description"]').value,
        cargo_weight_kg: f.querySelector('[name="cargo_weight_kg"]').value,
        scheduled_start: f.querySelector('[name="scheduled_start"]').value || null,
        estimated_revenue: f.querySelector('[name="estimated_revenue"]').value || 0,
        notes: f.querySelector('[name="notes"]').value,
    };

    if (!data.vehicle || !data.driver) return Utils.toast('Please select vehicle and driver', 'warning');
    if (!data.origin || !data.destination) return Utils.toast('Origin and destination are required', 'warning');

    try {
        await Api.trips.create(data);
        Utils.toast('Trip created and vehicle/driver marked On Trip!', 'success');
        Utils.closeModal('trip-modal');
        await loadTrips();
    } catch (err) { Utils.toast(Utils.getError(err), 'error'); }
}

async function dispatchTrip(id) {
    try {
        await Api.trips.dispatch(id);
        Utils.toast('Trip dispatched!', 'success');
        await loadTrips();
    } catch (err) { Utils.toast(Utils.getError(err), 'error'); }
}

async function completeTrip(id) {
    const odometer = prompt('Enter final odometer reading (km):');
    const revenue = prompt('Enter actual revenue (₹):');
    try {
        await Api.trips.complete(id, {
            odometer_end: odometer || undefined,
            actual_revenue: revenue || undefined,
        });
        Utils.toast('Trip completed! Vehicle and driver are now available.', 'success');
        await loadTrips();
    } catch (err) { Utils.toast(Utils.getError(err), 'error'); }
}

async function cancelTrip(id) {
    const reason = prompt('Cancellation reason:');
    if (reason === null) return;
    try {
        await Api.trips.cancel(id, reason);
        Utils.toast('Trip cancelled', 'success');
        await loadTrips();
    } catch (err) { Utils.toast(Utils.getError(err), 'error'); }
}

async function viewTrip(id) {
    try {
        const t = await Api.trips.get(id);
        const content = `
      <div class="form-grid">
        <div><label class="form-label">Reference</label><p><code>${t.trip_reference}</code></p></div>
        <div><label class="form-label">Status</label><p>${Utils.pill(t.status)}</p></div>
        <div><label class="form-label">Vehicle</label><p>${t.vehicle_detail?.name || '—'} (${t.vehicle_detail?.license_plate || ''})</p></div>
        <div><label class="form-label">Driver</label><p>${t.driver_detail?.full_name || '—'}</p></div>
        <div><label class="form-label">Origin</label><p>${t.origin}</p></div>
        <div><label class="form-label">Destination</label><p>${t.destination}</p></div>
        <div><label class="form-label">Cargo</label><p>${t.cargo_weight_kg} kg - ${t.cargo_description || ''}</p></div>
        <div><label class="form-label">Revenue</label><p>${Utils.fmtCurrency(t.actual_revenue)}</p></div>
        <div><label class="form-label">Start</label><p>${Utils.fmtDateTime(t.actual_start)}</p></div>
        <div><label class="form-label">End</label><p>${Utils.fmtDateTime(t.actual_end)}</p></div>
        <div><label class="form-label">Distance</label><p>${t.distance_km ? t.distance_km + ' km' : '—'}</p></div>
        <div><label class="form-label">Duration</label><p>${t.duration_hours ? t.duration_hours + ' hrs' : '—'}</p></div>
      </div>
      ${t.notes ? `<div class="mt-4"><label class="form-label">Notes</label><p>${t.notes}</p></div>` : ''}
    `;
        document.getElementById('trip-detail-content').innerHTML = content;
        Utils.openModal('trip-detail-modal');
    } catch (err) { Utils.toast(Utils.getError(err), 'error'); }
}

function filterTripsByStatus(status) {
    if (!status) { renderTripsTable(allTrips); return; }
    renderTripsTable(allTrips.filter(t => t.status === status));
}
