/** Fuel & Expense Page */
Router.register('fuel', async () => {
    await loadFuelLogs();
    await loadExpenses();
});

async function loadFuelLogs() {
    Utils.showLoading('fuel-table-body');
    try {
        const data = await Api.fuel.list();
        const logs = data.results || data;
        const tbody = document.getElementById('fuel-table-body');
        if (!logs.length) { tbody.innerHTML = `<tr><td colspan="7">${Utils.emptyState('⛽', 'No fuel logs', 'Log fuel fills to track expenses')}</td></tr>`; return; }
        tbody.innerHTML = logs.map(f => `<tr>
      <td>${Utils.fmtDate(f.date)}</td>
      <td><strong>${f.vehicle_detail?.name || '—'}</strong></td>
      <td>${Utils.fmtNumber(f.liters, 2)} L</td>
      <td>${Utils.fmtCurrency(f.cost_per_liter)}/L</td>
      <td><strong>${Utils.fmtCurrency(f.total_cost)}</strong></td>
      <td>${f.odometer ? Utils.fmtNumber(f.odometer, 0) + ' km' : '—'}</td>
      <td>${f.fuel_station || '—'}</td>
      <td><button class="btn btn-danger btn-sm btn-icon" onclick="deleteFuel(${f.id})">🗑️</button></td>
    </tr>`).join('');
    } catch (err) { document.getElementById('fuel-table-body').innerHTML = `<tr><td colspan="7">${Utils.getError(err)}</td></tr>`; }
}

async function loadExpenses() {
    try {
        const data = await Api.expenses.list();
        const expenses = data.results || data;
        const tbody = document.getElementById('expenses-table-body');
        if (!tbody) return;
        if (!expenses.length) { tbody.innerHTML = `<tr><td colspan="6">${Utils.emptyState('💸', 'No expenses', 'Log expenses for full cost tracking')}</td></tr>`; return; }
        tbody.innerHTML = expenses.map(e => `<tr>
      <td>${Utils.fmtDate(e.date)}</td>
      <td>${e.category_display || e.category}</td>
      <td>${e.vehicle_detail?.name || '—'}</td>
      <td><strong>${Utils.fmtCurrency(e.amount)}</strong></td>
      <td>${e.description || '—'}</td>
      <td><button class="btn btn-danger btn-sm btn-icon" onclick="deleteExpense(${e.id})">🗑️</button></td>
    </tr>`).join('');
    } catch { }
}

async function openAddFuelModal() {
    const vehicles = await Api.vehicles.list();
    const vList = vehicles.results || vehicles;
    document.getElementById('fuel-vehicle').innerHTML = '<option value="">Select Vehicle</option>' +
        vList.map(v => `<option value="${v.id}">${v.name} (${v.license_plate})</option>`).join('');
    document.getElementById('fuel-form').reset();
    Utils.openModal('fuel-modal');
}

async function saveFuel() {
    const f = document.getElementById('fuel-form');
    const liters = parseFloat(f.querySelector('[name="liters"]').value);
    const cpl = parseFloat(f.querySelector('[name="cost_per_liter"]').value);
    const data = {
        vehicle: f.querySelector('[name="vehicle"]').value,
        date: f.querySelector('[name="date"]').value,
        liters: liters,
        cost_per_liter: cpl,
        total_cost: (liters * cpl).toFixed(2),
        odometer: f.querySelector('[name="odometer"]').value || null,
        fuel_station: f.querySelector('[name="fuel_station"]').value,
    };
    try {
        await Api.fuel.create(data);
        Utils.toast('Fuel log added', 'success');
        Utils.closeModal('fuel-modal');
        await loadFuelLogs();
    } catch (err) { Utils.toast(Utils.getError(err), 'error'); }
}

async function deleteFuel(id) {
    if (!await Utils.confirm('Delete fuel log?')) return;
    try { await Api.fuel.delete(id); Utils.toast('Deleted', 'success'); await loadFuelLogs(); }
    catch (err) { Utils.toast(Utils.getError(err), 'error'); }
}

async function openAddExpenseModal() {
    const vehicles = await Api.vehicles.list();
    const vList = vehicles.results || vehicles;
    document.getElementById('exp-vehicle').innerHTML = '<option value="">Select Vehicle</option>' +
        vList.map(v => `<option value="${v.id}">${v.name}</option>`).join('');
    document.getElementById('expense-form').reset();
    Utils.openModal('expense-modal');
}

async function saveExpense() {
    const f = document.getElementById('expense-form');
    const data = {
        vehicle: f.querySelector('[name="vehicle"]').value || null,
        category: f.querySelector('[name="category"]').value,
        amount: f.querySelector('[name="amount"]').value,
        date: f.querySelector('[name="date"]').value,
        description: f.querySelector('[name="description"]').value,
        receipt_number: f.querySelector('[name="receipt_number"]').value,
    };
    try {
        await Api.expenses.create(data);
        Utils.toast('Expense logged', 'success');
        Utils.closeModal('expense-modal');
        await loadExpenses();
    } catch (err) { Utils.toast(Utils.getError(err), 'error'); }
}

async function deleteExpense(id) {
    if (!await Utils.confirm('Delete expense?')) return;
    try { await Api.expenses.delete(id); Utils.toast('Deleted', 'success'); await loadExpenses(); }
    catch (err) { Utils.toast(Utils.getError(err), 'error'); }
}
