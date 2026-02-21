/** Maintenance Page */
Router.register('maintenance', async () => { await loadMaintenance(); });

async function loadMaintenance(search = '') {
    Utils.showLoading('maintenance-table-body');
    try {
        const params = search ? `?search=${encodeURIComponent(search)}` : '';
        const data = await Api.maintenance.list(params);
        const logs = data.results || data;
        const tbody = document.getElementById('maintenance-table-body');
        if (!logs.length) {
            tbody.innerHTML = `<tr><td colspan="8">${Utils.emptyState('🔧', 'No maintenance logs', 'Add a service log to track vehicle health')}</td></tr>`;
            return;
        }
        tbody.innerHTML = logs.map(m => `
      <tr>
        <td><strong>${m.vehicle_detail?.name || '—'}</strong><br><small class="text-muted">${m.vehicle_detail?.license_plate || ''}</small></td>
        <td>${m.service_type_display || m.service_type}</td>
        <td>${Utils.fmtDate(m.service_date)}</td>
        <td>${m.technician || '—'}</td>
        <td>${m.service_centre || '—'}</td>
        <td>${Utils.fmtCurrency(m.cost)}</td>
        <td>${Utils.pill(m.status)}</td>
        <td>
          <div class="flex gap-2">
            ${m.status !== 'completed' ? `<button class="btn btn-success btn-sm" onclick="completeMaintenance(${m.id})">✅ Complete</button>` : ''}
            <button class="btn btn-danger btn-sm btn-icon" onclick="deleteMaintenance(${m.id})">🗑️</button>
          </div>
        </td>
      </tr>
    `).join('');
    } catch (err) {
        document.getElementById('maintenance-table-body').innerHTML =
            `<tr><td colspan="8"><div class="alert alert-danger">${Utils.getError(err)}</div></td></tr>`;
    }
}

async function openAddMaintenanceModal() {
    try {
        const vehicles = await Api.vehicles.list();
        const vList = vehicles.results || vehicles;
        document.getElementById('maint-vehicle').innerHTML =
            '<option value="">Select Vehicle</option>' +
            vList.map(v => `<option value="${v.id}">${v.name} (${v.license_plate})</option>`).join('');
        document.getElementById('maintenance-form').reset();
        Utils.openModal('maintenance-modal');
    } catch (err) { Utils.toast('Failed to load vehicles', 'error'); }
}

async function saveMaintenance() {
    const f = document.getElementById('maintenance-form');
    const data = {
        vehicle: f.querySelector('[name="vehicle"]').value,
        service_type: f.querySelector('[name="service_type"]').value,
        description: f.querySelector('[name="description"]').value,
        technician: f.querySelector('[name="technician"]').value,
        service_centre: f.querySelector('[name="service_centre"]').value,
        cost: f.querySelector('[name="cost"]').value || 0,
        service_date: f.querySelector('[name="service_date"]').value,
        estimated_completion: f.querySelector('[name="estimated_completion"]').value || null,
        status: f.querySelector('[name="status"]').value,
    };
    if (!data.vehicle || !data.service_type) return Utils.toast('Vehicle and service type required', 'warning');
    try {
        await Api.maintenance.create(data);
        Utils.toast('Maintenance log added. Vehicle status updated to In Shop.', 'success');
        Utils.closeModal('maintenance-modal');
        await loadMaintenance();
    } catch (err) { Utils.toast(Utils.getError(err), 'error'); }
}

async function completeMaintenance(id) {
    if (!await Utils.confirm('Mark maintenance as complete? Vehicle will be returned to Available.')) return;
    try {
        await Api.maintenance.markComplete(id);
        Utils.toast('Maintenance completed! Vehicle is now available.', 'success');
        await loadMaintenance();
    } catch (err) { Utils.toast(Utils.getError(err), 'error'); }
}

async function deleteMaintenance(id) {
    if (!await Utils.confirm('Delete this maintenance log?')) return;
    try { await Api.maintenance.delete(id); Utils.toast('Log deleted', 'success'); await loadMaintenance(); }
    catch (err) { Utils.toast(Utils.getError(err), 'error'); }
}
