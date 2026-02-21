/**
 * FleetFlow SPA Router
 */
const Router = {
    pages: {},
    currentPage: null,

    register(name, initFn) {
        this.pages[name] = initFn;
    },

    navigate(name, params = {}) {
        // Auth guard
        if (name !== 'login' && !Auth.isLoggedIn()) {
            this.show('login');
            return;
        }
        if (name === 'login' && Auth.isLoggedIn()) {
            this.show('dashboard');
            return;
        }
        this.show(name, params);
        history.pushState({ page: name }, '', `#${name}`);
    },

    show(name, params = {}) {
        // Hide all pages
        document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
        document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

        const loginPage = document.getElementById('login-page');
        const appWrapper = document.getElementById('app-wrapper');

        if (name === 'login') {
            if (loginPage) loginPage.style.display = 'flex';
            if (appWrapper) appWrapper.style.display = 'none';
        } else {
            if (loginPage) loginPage.style.display = 'none';
            if (appWrapper) appWrapper.style.display = 'flex';
            Auth.init();

            const page = document.getElementById(`page-${name}`);
            if (page) page.classList.add('active');

            const navItem = document.querySelector(`[data-page="${name}"]`);
            if (navItem) navItem.classList.add('active');

            // Update header title
            const titles = {
                dashboard: ['🏠 Command Center', 'Real-time fleet overview'],
                vehicles: ['🚛 Vehicle Registry', 'Fleet asset management'],
                trips: ['📍 Trip Management', 'Dispatch & track shipments'],
                maintenance: ['🔧 Maintenance Logs', 'Service & health tracking'],
                fuel: ['⛽ Fuel & Expenses', 'Financial cost tracking'],
                drivers: ['👤 Driver Profiles', 'Safety & compliance management'],
                analytics: ['📊 Analytics & Reports', 'Data-driven fleet insights'],
            };
            const [title, subtitle] = titles[name] || [name, ''];
            const headerTitle = document.querySelector('.header-title');
            const headerSub = document.querySelector('.header-subtitle');
            if (headerTitle) headerTitle.innerHTML = `${title} <small class="header-subtitle">${subtitle}</small>`;
        }

        this.currentPage = name;
        if (this.pages[name]) this.pages[name](params);
    },

    init() {
        // Handle browser back/forward
        window.addEventListener('popstate', (e) => {
            if (e.state?.page) this.show(e.state.page);
        });

        // Handle initial hash
        const hash = location.hash.replace('#', '');
        if (hash && hash !== 'login') {
            if (Auth.isLoggedIn()) this.navigate(hash);
            else this.navigate('login');
        } else {
            if (Auth.isLoggedIn()) this.navigate('dashboard');
            else this.navigate('login');
        }
    }
};
