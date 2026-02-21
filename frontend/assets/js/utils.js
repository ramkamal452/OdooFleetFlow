/**
 * FleetFlow Utility Functions
 */
const Utils = {
    // Toast notifications
    toast(message, type = 'success', duration = 3500) {
        const container = document.getElementById('toast-container');
        const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `<span>${icons[type] || 'ℹ️'}</span><span>${message}</span>`;
        container.appendChild(toast);
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateX(100%)';
            setTimeout(() => toast.remove(), 300);
        }, duration);
    },

    // Open/Close modals
    openModal(id) {
        const el = document.getElementById(id);
        if (el) { el.classList.add('open'); el.querySelector('.modal')?.classList.add('open'); }
    },
    closeModal(id) {
        const el = document.getElementById(id);
        if (el) el.classList.remove('open');
    },
    modal(id, open) {
        if (open) this.openModal(id);
        else this.closeModal(id);
    },
    closeAllModals() {
        document.querySelectorAll('.modal-backdrop.open').forEach(m => m.classList.remove('open'));
    },

    // Format date
    fmtDate(d) {
        if (!d) return '—';
        return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    },
    fmtDateTime(d) {
        if (!d) return '—';
        return new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    },
    fmtCurrency(n) {
        return '₹' + parseFloat(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    },
    fmtNumber(n, decimals = 0) {
        return parseFloat(n || 0).toFixed(decimals);
    },

    // Status pill
    pill(status) {
        const labels = {
            available: 'Available', on_trip: 'On Trip', in_shop: 'In Shop', retired: 'Retired',
            on_duty: 'On Duty', off_duty: 'Off Duty', suspended: 'Suspended',
            draft: 'Draft', dispatched: 'Dispatched', in_transit: 'In Transit',
            completed: 'Completed', cancelled: 'Cancelled',
            pending: 'Pending', in_progress: 'In Progress',
            active: 'Active', inactive: 'Inactive'
        };
        const label = labels[status] || status;
        return `<span class="pill pill-${status}">${label}</span>`;
    },
    statusPill(s) { return this.pill(s); },

    roleBadge(role) {
        const badges = {
            manager: ['Manager', 'bg-error'],
            dispatcher: ['Dispatcher', 'bg-primary'],
            safety_officer: ['Safety Officer', 'bg-warning'],
            financial_analyst: ['Financial Analyst', 'bg-success']
        };
        const [label, color] = badges[role] || [role, 'bg-muted'];
        return `<span class="badge ${color}">${label}</span>`;
    },

    // Score bar
    scoreBar(score) {
        const color = score >= 80 ? '#10b981' : score >= 60 ? '#f59e0b' : '#ef4444';
        return `<div><strong>${score}/100</strong><div class="score-bar"><div class="score-fill" style="width:${score}%;background:${color}"></div></div></div>`;
    },

    // Loading state
    showLoading(containerId) {
        const el = document.getElementById(containerId);
        if (el) el.innerHTML = '<div class="loading"><div class="spinner"></div></div>';
    },

    loading(show) {
        const loader = document.getElementById('global-loader');
        if (loader) loader.style.display = show ? 'flex' : 'none';
    },

    // Empty state
    emptyState(icon, title, subtitle = '') {
        return `<div class="empty-state"><div class="empty-icon">${icon}</div><h3>${title}</h3><p>${subtitle}</p></div>`;
    },

    // Clock
    startClock() {
        const el = document.getElementById('time-display');
        if (!el) return;
        const update = () => {
            const now = new Date();
            el.textContent = now.toLocaleString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
        };
        update();
        setInterval(update, 60000);
    },

    // Extract API error
    getError(err) {
        if (!err) return 'An error occurred';
        if (err.data) {
            if (typeof err.data === 'string') return err.data;
            if (err.data.detail) return err.data.detail;
            if (err.data.non_field_errors) return err.data.non_field_errors[0];
            const msgs = Object.entries(err.data).map(([k, v]) => `${k}: ${Array.isArray(v) ? v[0] : v}`);
            return msgs.join(', ');
        }
        return 'Request failed';
    },

    // Debounce
    debounce(fn, delay = 300) {
        let t;
        return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), delay); };
    },

    // Confirm dialog
    async confirm(message) {
        return window.confirm(message);
    }
};

// Close modal when clicking backdrop
document.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal-backdrop')) Utils.closeAllModals();
    if (e.target.classList.contains('modal-close')) {
        const backdrop = e.target.closest('.modal-backdrop');
        if (backdrop) backdrop.classList.remove('open');
    }
});
