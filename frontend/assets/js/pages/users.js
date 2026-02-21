/**
 * User Management Page
 */
const UsersPage = {
    async init() {
        if (!Auth.canAccess(['manager'])) {
            Utils.toast('Access denied. Managers only.', 'error');
            Router.navigate('dashboard');
            return;
        }
        this.render();
        await this.loadUsers();
    },

    render() {
        const container = document.getElementById('page-users');
        container.innerHTML = `
            <div class="dashboard-header">
                <div class="category-filters">
                    <button class="filter-chip active" data-role="all">All Roles</button>
                    <button class="filter-chip" data-role="manager">Managers</button>
                    <button class="filter-chip" data-role="dispatcher">Dispatchers</button>
                    <button class="filter-chip" data-role="safety_officer">Safety</button>
                    <button class="filter-chip" data-role="financial_analyst">Finance</button>
                </div>
                <button class="btn btn-primary" onclick="UsersPage.showAddModal()">
                    <span>➕</span> Add New User
                </button>
            </div>

            <div class="card">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>User</th>
                            <th>Role</th>
                            <th>Status</th>
                            <th>Joined</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody id="users-table-body">
                        <tr><td colspan="5" style="text-align:center">Loading users...</td></tr>
                    </tbody>
                </table>
            </div>
        `;

        // Add filter listeners
        container.querySelectorAll('.filter-chip').forEach(chip => {
            chip.addEventListener('click', (e) => {
                container.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
                e.target.classList.add('active');
                this.loadUsers(e.target.dataset.role);
            });
        });
    },

    async loadUsers(role = 'all') {
        try {
            Utils.loading(true);
            const response = await Api.auth.users.list();
            console.log('Users API response:', response);

            let users = [];
            if (Array.isArray(response)) {
                users = response;
            } else if (response && Array.isArray(response.results)) {
                users = response.results;
            } else {
                console.error('Invalid users response format:', response);
                throw new Error('Data format error');
            }

            const filtered = role === 'all' ? users : users.filter(u => u.role === role);

            const tbody = document.getElementById('users-table-body');
            if (filtered.length === 0) {
                tbody.innerHTML = '<tr><td colspan="5" style="text-align:center">No users found.</td></tr>';
                return;
            }

            tbody.innerHTML = filtered.map(user => `
                <tr>
                    <td>
                        <div style="display:flex; align-items:center; gap:10px">
                            <div class="user-avatar-small">${user.first_name[0]}${user.last_name[0]}</div>
                            <div>
                                <div style="font-weight:600">${user.first_name} ${user.last_name}</div>
                                <div style="font-size:12px; color:var(--text-muted)">${user.email}</div>
                            </div>
                        </div>
                    </td>
                    <td>${Utils.roleBadge(user.role)}</td>
                    <td>${Utils.statusPill(user.is_active ? 'active' : 'inactive')}</td>
                    <td>${new Date(user.date_joined).toLocaleDateString()}</td>
                    <td>
                        <div class="action-buttons">
                            <button class="btn-icon" onclick="UsersPage.editUser('${user.id}')" title="Edit">✏️</button>
                        </div>
                    </td>
                </tr>
            `).join('');
        } catch (err) {
            Utils.toast('Failed to load users', 'error');
        } finally {
            Utils.loading(false);
        }
    },

    showAddModal() {
        document.getElementById('user-modal-title').innerText = 'Add New User';
        document.getElementById('user-form').reset();
        document.getElementById('user-id').value = '';
        document.getElementById('user-password-group').style.display = 'block';
        Utils.modal('user-modal', true);
    },

    async saveUser(e) {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = Object.fromEntries(formData.entries());
        const id = document.getElementById('user-id').value;

        try {
            if (id) {
                // Update (excluding password if empty)
                if (!data.password) delete data.password;
                await Api.patch(`/auth/users/${id}/`, data);
                Utils.toast('User updated successfully');
            } else {
                // Create
                await Api.auth.users.create(data);
                Utils.toast('User created successfully');
            }
            Utils.modal('user-modal', false);
            this.loadUsers();
        } catch (err) {
            Utils.toast(err.data?.detail || 'Failed to save user', 'error');
        }
    },

    async editUser(id) {
        try {
            const user = await Api.get(`/auth/users/${id}/`);
            document.getElementById('user-modal-title').innerText = 'Edit User';
            document.getElementById('user-id').value = user.id;
            document.getElementById('user-email').value = user.email;
            document.getElementById('user-username').value = user.username;
            document.getElementById('user-first_name').value = user.first_name;
            document.getElementById('user-last_name').value = user.last_name;
            document.getElementById('user-role').value = user.role;
            document.getElementById('user-phone').value = user.phone || '';
            document.getElementById('user-password-group').style.display = 'none'; // Don't show password on edit for simplicity
            Utils.modal('user-modal', true);
        } catch (err) {
            Utils.toast('Failed to load user details', 'error');
        }
    }
};

Router.register('users', () => UsersPage.init());
