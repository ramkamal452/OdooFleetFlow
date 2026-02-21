/**
 * Vehicle Registry Page
 */
let allVehicles = [];
let currentVehicleId = null;

Router.register('vehicles', async () => {
    await loadVehicles();
});

async function loadVehicles(search = '') {
    Utils.showLoading('vehicles-table-body');
    try {
        const params = search ? `?search=${encodeURIComponent(search)}` : '';
        const data = await Api.vehicles.list(params);
        allVehicles = data.results || data;
        renderVehiclesTable(allVehicles);
    } catch (err) {
        document.getElementById('vehicles-table-body').innerHTML =
            `<tr><td colspan="9"><div class="alert alert-danger">${Utils.getError(err)}</div></td></tr>`;
    }
}

function renderVehiclesTable(vehicles) {
    const tbody = document.getElementById('vehicles-table-body');
    if (!vehicles.length) {
        tbody.innerHTML = `<tr><td colspan="9">${Utils.emptyState('🚛', 'No vehicles found', 'Add your first vehicle to get started')}</td></tr>`;
        return;
    }
    tbody.innerHTML = vehicles.map(v => `
    <tr>
      <td><strong>${v.name}</strong><br><small class="text-muted">${v.model} ${v.year || ''}</small></td>
      <td><code>${v.license_plate}</code></td>
      <td>${v.type_display || v.vehicle_type}</td>
      <td>${Utils.fmtNumber(v.max_capacity_kg, 0)} kg</td>
      <td>${Utils.fmtNumber(v.odometer, 0)} km</td>
      <td>${v.region || '—'}</td>
      <td>${Utils.pill(v.status)}</td>
      <td>${v.is_retired ? '<span class="pill pill-retired">Retired</span>' : '<span class="pill pill-available">Active</span>'}</td>
      <td>
        <div class="flex gap-2">
          <button class="btn btn-outline btn-sm btn-icon" onclick="editVehicle(${v.id})" title="Edit">✏️</button>
          <button class="btn btn-outline btn-sm btn-icon" onclick="toggleVehicleService(${v.id}, '${v.status}')" title="Toggle Service">🔧</button>
          <button class="btn btn-outline btn-sm btn-icon" onclick="retireVehicle(${v.id}, ${v.is_retired})" title="${v.is_retired ? 'Reactivate' : 'Retire'}">
            ${v.is_retired ? '♻️' : '🚫'}
          </button>
          <button class="btn btn-danger btn-sm btn-icon" onclick="deleteVehicle(${v.id})" title="Delete">🗑️</button>
        </div>
      </td>
    </tr>
  `).join('');
}

function openAddVehicleModal() {
    currentVehicleId = null;
    document.getElementById('vehicle-form').reset();
    document.getElementById('vehicle-modal-title').textContent = '➕ Add Vehicle';
    Utils.openModal('vehicle-modal');
}

async function editVehicle(id) {
    currentVehicleId = id;
    try {
        const v = await Api.vehicles.get(id);
        const f = document.getElementById('vehicle-form');
        f.querySelector('[name="name"]').value = v.name;
        f.querySelector('[name="model"]').value = v.model;
        f.querySelector('[name="license_plate"]').value = v.license_plate;
        f.querySelector('[name="vehicle_type"]').value = v.vehicle_type;
        f.querySelector('[name="year"]').value = v.year || '';
        f.querySelector('[name="max_capacity_kg"]').value = v.max_capacity_kg;
        f.querySelector('[name="fuel_type"]').value = v.fuel_type;
        f.querySelector('[name="acquisition_cost"]').value = v.acquisition_cost;
        f.querySelector('[name="odometer"]').value = v.odometer;
        f.querySelector('[name="region"]').value = v.region || '';
        f.querySelector('[name="notes"]').value = v.notes || '';
        document.getElementById('vehicle-modal-title').textContent = '✏️ Edit Vehicle';
        Utils.openModal('vehicle-modal');
    } catch (err) { Utils.toast(Utils.getError(err), 'error'); }
}

async function saveVehicle() {
    const f = document.getElementById('vehicle-form');
    const data = {
        name: f.querySelector('[name="name"]').value,
        model: f.querySelector('[name="model"]').value,
        license_plate: f.querySelector('[name="license_plate"]').value,
        vehicle_type: f.querySelector('[name="vehicle_type"]').value,
        year: f.querySelector('[name="year"]').value || null,
        max_capacity_kg: f.querySelector('[name="max_capacity_kg"]').value,
        fuel_type: f.querySelector('[name="fuel_type"]').value,
        acquisition_cost: f.querySelector('[name="acquisition_cost"]').value || 0,
        odometer: f.querySelector('[name="odometer"]').value || 0,
        region: f.querySelector('[name="region"]').value,
        notes: f.querySelector('[name="notes"]').value,
    };
    try {
        if (currentVehicleId) {
            await Api.vehicles.update(currentVehicleId, data);
            Utils.toast('Vehicle updated successfully', 'success');
        } else {
            await Api.vehicles.create(data);
            Utils.toast('Vehicle added successfully', 'success');
        }
        Utils.closeModal('vehicle-modal');
        await loadVehicles();
    } catch (err) { Utils.toast(Utils.getError(err), 'error'); }
}

async function toggleVehicleService(id, currentStatus) {
    if (currentStatus === 'on_trip') return Utils.toast('Vehicle is currently on a trip', 'warning');
    try {
        const res = await Api.vehicles.toggleService(id);
        Utils.toast(res.message, 'success');
        await loadVehicles();
    } catch (err) { Utils.toast(Utils.getError(err), 'error'); }
}

async function retireVehicle(id, isRetired) {
    const action = isRetired ? 'reactivate' : 'retire';
    if (!await Utils.confirm(`Are you sure you want to ${action} this vehicle?`)) return;
    try {
        if (isRetired) await Api.vehicles.reactivate(id);
        else await Api.vehicles.retire(id);
        Utils.toast(`Vehicle ${action}d`, 'success');
        await loadVehicles();
    } catch (err) { Utils.toast(Utils.getError(err), 'error'); }
}

async function deleteVehicle(id) {
    if (!await Utils.confirm('Delete this vehicle? This action cannot be undone.')) return;
    try {
        await Api.vehicles.delete(id);
        Utils.toast('Vehicle deleted', 'success');
        await loadVehicles();
    } catch (err) { Utils.toast(Utils.getError(err), 'error'); }
}

// Vehicle type filter
function filterVehiclesByType(type) {
    if (!type) { renderVehiclesTable(allVehicles); return; }
    renderVehiclesTable(allVehicles.filter(v => v.vehicle_type === type));
}
function filterVehiclesByStatus(status) {
    if (!status) { renderVehiclesTable(allVehicles); return; }
    renderVehiclesTable(allVehicles.filter(v => v.status === status));
}
