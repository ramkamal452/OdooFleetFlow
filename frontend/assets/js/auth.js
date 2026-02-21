/**
 * FleetFlow Auth Module
 */
const Auth = {
    getUser() {
        try { return JSON.parse(localStorage.getItem('ff_user')); } catch { return null; }
    },
    setUser(user) { localStorage.setItem('ff_user', JSON.stringify(user)); },
    isLoggedIn() { return !!Api.getToken() && !!this.getUser(); },
    hasRole(role) {
        const user = this.getUser();
        return user && (user.role === role || user.role === 'manager');
    },
    canAccess(requiredRoles) {
        const user = this.getUser();
        if (!user) return false;
        if (user.role === 'manager') return true;
        return requiredRoles.includes(user.role);
    },

    async login(email, password) {
        const data = await Api.auth.login({ email, password });
        Api.setTokens(data.access, data.refresh);
        this.setUser(data.user);
        return data.user;
    },

    async logout() {
        try { await Api.auth.logout(Api.getRefresh()); } catch { }
        Api.clearTokens();
        Router.navigate('login');
    },

    init() {
        // Populate user info in sidebar
        const user = this.getUser();
        if (!user) return;
        const nameEl = document.getElementById('user-name');
        const roleEl = document.getElementById('user-role');
        const avatarEl = document.getElementById('user-avatar');
        if (nameEl) nameEl.textContent = user.full_name || user.username;
        if (roleEl) roleEl.textContent = user.role?.replace('_', ' ');
        if (avatarEl) avatarEl.textContent = (user.full_name || user.username || 'U')[0].toUpperCase();

        // Hide nav items based on role
        document.querySelectorAll('[data-role]').forEach(el => {
            const roles = el.dataset.role.split(',');
            if (!this.canAccess(roles)) el.style.display = 'none';
        });
    }
};
