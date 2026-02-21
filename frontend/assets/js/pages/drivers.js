/** Driver Profiles & Safety Page */
let currentDriverId = null;

Router.register('drivers', async () => { await loadDrivers(); });

async function loadDrivers(search = '') {
    Utils.showLoading('drivers-table-body');
    try {
        const params = search ? `?search=${encodeURIComponent(search)}` : '';
        const data = await Api.drivers.list(params);
        const drivers = data.results || data;
        const tbody = document.getElementById('drivers-table-body');
        if (!drivers.length) { tbody.innerHTML = `<tr><td colspan="9">${Utils.emptyState('👤', 'No drivers', 'Add drivers to assign to trips')}</td></tr>`; return; }
        tbody.innerHTML = drivers.map(d => `<tr>
      <td><strong>${d.full_name}</strong><br><small class="text-muted">${d.employee_id}</small></td>
      <td><code>${d.license_number}</code><br><small>${d.license_category}</small></td>
      <td>
        ${Utils.fmtDate(d.license_expiry)}<br>
        <small class="${d.is_license_valid ? 'text-success' : 'text-danger'}">
          ${d.is_license_valid ? `✓ Valid (${d.days_until_license_expiry}d)` : '❌ Expired'}
        </small>
      </td>
      <td>${d.phone || '—'}</td>
      <td>${Utils.pill(d.status)}</td>
      <td>${Utils.scoreBar(d.safety_score)}</td>
      <td>${d.total_trips || 0} / ${d.trip_completion_rate || 0}%</td>
      <td>
        <div class="flex gap-2">
          <button class="btn btn-outline btn-sm btn-icon" onclick="editDriver(${d.id})" title="Edit">✏️</button>
          <select class="form-control" style="width:auto;padding:4px 8px;font-size:11px" onchange="setDriverStatus(${d.id}, this.value)">
            <option value="">Set Status</option>
            <option value="on_duty" ${d.status === 'on_duty' ? 'selected' : ''}>On Duty</option>
            <option value="off_duty" ${d.status === 'off_duty' ? 'selected' : ''}>Off Duty</option>
            <option value="suspended" ${d.status === 'suspended' ? 'selected' : ''}>Suspended</option>
          </select>
          <button class="btn btn-danger btn-sm btn-icon" onclick="deleteDriver(${d.id})">🗑️</button>
        </div>
      </td>
    </tr>`).join('');
    } catch (err) { document.getElementById('drivers-table-body').innerHTML = `<tr><td colspan="9">${Utils.getError(err)}</td></tr>`; }
}

function openAddDriverModal() {
    currentDriverId = null;
    document.getElementById('driver-form').reset();
    document.getElementById('driver-modal-title').textContent = '➕ Add Driver';
    Utils.openModal('driver-modal');
}

async function editDriver(id) {
    currentDriverId = id;
    try {
        const d = await Api.drivers.get(id);
        const f = document.getElementById('driver-form');
        f.querySelector('[name="full_name"]').value = d.full_name;
        f.querySelector('[name="email"]').value = d.email || '';
        f.querySelector('[name="phone"]').value = d.phone;
        f.querySelector('[name="license_number"]').value = d.license_number;
        f.querySelector('[name="license_category"]').value = d.license_category;
        f.querySelector('[name="license_expiry"]').value = d.license_expiry;
        f.querySelector('[name="date_of_birth"]').value = d.date_of_birth || '';
        f.querySelector('[name="joined_date"]').value = d.joined_date || '';
        f.querySelector('[name="notes"]').value = d.notes || '';
        document.getElementById('driver-modal-title').textContent = '✏️ Edit Driver';
        Utils.openModal('driver-modal');
    } catch (err) { Utils.toast(Utils.getError(err), 'error'); }
}

async function saveDriver() {
    const f = document.getElementById('driver-form');
    const data = {
        full_name: f.querySelector('[name="full_name"]').value,
        email: f.querySelector('[name="email"]').value || null,
        phone: f.querySelector('[name="phone"]').value,
        license_number: f.querySelector('[name="license_number"]').value,
        license_category: f.querySelector('[name="license_category"]').value,
        license_expiry: f.querySelector('[name="license_expiry"]').value,
        date_of_birth: f.querySelector('[name="date_of_birth"]').value || null,
        joined_date: f.querySelector('[name="joined_date"]').value || null,
        notes: f.querySelector('[name="notes"]').value,
    };
    try {
        if (currentDriverId) { await Api.drivers.update(currentDriverId, data); Utils.toast('Driver updated', 'success'); }
        else { await Api.drivers.create(data); Utils.toast('Driver added', 'success'); }
        Utils.closeModal('driver-modal');
        await loadDrivers();
    } catch (err) { Utils.toast(Utils.getError(err), 'error'); }
}

async function setDriverStatus(id, status) {
    if (!status) return;
    try {
        await Api.drivers.setStatus(id, status);
        Utils.toast(`Driver status set to ${status.replace('_', ' ')}`, 'success');
        await loadDrivers();
    } catch (err) { Utils.toast(Utils.getError(err), 'error'); }
}

async function deleteDriver(id) {
    if (!await Utils.confirm('Delete this driver?')) return;
    try { await Api.drivers.delete(id); Utils.toast('Driver deleted', 'success'); await loadDrivers(); }
    catch (err) { Utils.toast(Utils.getError(err), 'error'); }
}
