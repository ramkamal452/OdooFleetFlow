# FleetFlow — Fleet & Logistics Management System

> A full-stack, industry-grade fleet management platform with Django REST API backend, Vanilla JS SPA frontend, and MySQL/SQLite database with 10+ interconnected tables.

![FleetFlow](https://img.shields.io/badge/FleetFlow-v1.0-blue) ![Django](https://img.shields.io/badge/Django-6.0-green) ![License](https://img.shields.io/badge/license-MIT-purple)

---

## 🚀 Quick Start

### Prerequisites
- Python 3.10+
- MySQL 8.x (optional — falls back to SQLite if not configured)
- Modern web browser

---

### Backend Setup

```bash
# 1. Navigate to project root
cd OdooFleetFlow

# 2. Activate virtual environment
.\venv\Scripts\activate      # Windows
source venv/bin/activate     # Linux/Mac

# 3. Install dependencies
pip install -r backend/requirements.txt

# 4. Configure environment
# Edit backend/.env — set DB_USE_MYSQL=True and fill in credentials for MySQL
# Leave DB_USE_MYSQL=False to use SQLite (default, no setup needed)

# 5. Apply migrations
cd backend
python manage.py migrate

# 6. Create admin superuser (reads from .env)
python manage.py create_admin

# 7. Start API server
python manage.py runserver 8000
```

### Frontend Setup

```bash
# Option A: Open directly in browser
# Open frontend/index.html in your browser

# Option B: Serve with Python (recommended for CORS)
cd frontend
python -m http.server 8080
# Then open http://localhost:8080
```

---

## 🔐 Default Credentials

| Field    | Value                  |
|----------|------------------------|
| Email    | `admin@fleetflow.com`  |
| Password | `Admin@1234`           |
| Role     | Fleet Manager (Full Access) |

> Change credentials in `backend/.env` before running `create_admin`.

---

## 🏗️ Project Structure

```
OdooFleetFlow/
├── backend/                    # Django REST API
│   ├── fleetflow/              # Django config (settings, urls, wsgi)
│   ├── apps/
│   │   ├── accounts/           # CustomUser, JWT auth, RBAC
│   │   ├── vehicles/           # Vehicle registry & status
│   │   ├── drivers/            # Driver profiles, license tracking
│   │   ├── trips/              # Trip lifecycle management
│   │   ├── maintenance/        # Service logs, auto vehicle status
│   │   ├── fuel/               # Fuel fills & expense tracking
│   │   ├── analytics/          # KPIs, ROI, CSV/PDF export
│   │   └── safety/             # Safety incidents, score tracking
│   ├── .env                    # ← Configure DB, admin credentials here
│   ├── requirements.txt
│   └── manage.py
├── frontend/                   # Vanilla JS SPA
│   ├── index.html              # Entry point (contains all 8 pages)
│   ├── assets/
│   │   ├── css/main.css        # Complete design system
│   │   └── js/
│   │       ├── api.js          # API client (all endpoints)
│   │       ├── auth.js         # JWT auth & RBAC
│   │       ├── router.js       # SPA routing
│   │       ├── utils.js        # Toast, modal, formatting
│   │       └── pages/          # 7 page scripts
100: ├── venv/                       # Python virtual environment
101: └── README.md
```

---

## 🗄️ Database Configuration

### Using MySQL (Production)
```ini
# backend/.env
DB_USE_MYSQL=True
DB_NAME=fleetflow_db
DB_USER=root
DB_PASSWORD=your_password
DB_HOST=localhost
DB_PORT=3306
```
Create the database first: `CREATE DATABASE fleetflow_db CHARACTER SET utf8mb4;`

### Using SQLite (Development / Default)
```ini
DB_USE_MYSQL=False    # SQLite auto-created at backend/fleetflow_dev.sqlite3
```

---

## 📡 API Endpoints

| Module | Base URL | Key Actions |
|--------|----------|-------------|
| Auth | `/api/auth/` | login, logout, refresh, users |
| Vehicles | `/api/vehicles/` | CRUD, toggle-service, retire, available |
| Drivers | `/api/drivers/` | CRUD, set-status, available |
| Trips | `/api/trips/` | CRUD, dispatch, complete, cancel |
| Maintenance | `/api/maintenance/` | CRUD, mark-complete (auto-returns vehicle) |
| Fuel | `/api/fuel/fuel/` | CRUD |
| Expenses | `/api/fuel/expenses/` | CRUD |
| Safety | `/api/safety/incidents/` | CRUD |
| Analytics | `/api/analytics/` | kpis, roi, fuel-efficiency, csv/pdf export |

---

## 🎯 Key Features & Business Logic

| Feature | Logic |
|---------|-------|
| **Cargo Validation** | Trip blocked if `cargo_weight > vehicle.max_capacity_kg` |
| **License Block** | Driver assignment blocked if `license_expiry < today` |
| **Auto Vehicle Status** | Adding maintenance → `IN_SHOP`; Completing → `AVAILABLE` |
| **Trip Lifecycle** | `DRAFT → DISPATCHED → COMPLETED / CANCELLED` |
| **Safety Score** | Auto-recalculated on each incident (`100 - Σ deductions`) |
| **ROI Calculation** | `(Revenue - Fuel - Maintenance) / Acquisition Cost × 100` |
| **Fuel Efficiency** | `Total km / Total Liters` per vehicle |

---

## 👥 User Roles (RBAC)

| Role | Access |
|------|--------|
| **Fleet Manager** | Full access to all pages |
| **Dispatcher** | Trips, Vehicles (read), Dashboard |
| **Safety Officer** | Drivers, Safety, Dashboard |
| **Financial Analyst** | Fuel, Expenses, Analytics, Dashboard |

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Django 6.0 + Django REST Framework |
| Auth | `djangorestframework-simplejwt` (JWT) |
| DB Primary | MySQL 8.x (`PyMySQL`) |
| DB Fallback | SQLite3 |
| PDF Export | `reportlab` |
| CORS | `django-cors-headers` |
| Env Config | `python-decouple` |
| Frontend | Vanilla JS (ES6+), HTML5, CSS3 |
| Charts | Chart.js 4.x (CDN) |

---

## 📝 License

MIT License — Built for FleetFlow | 2026

---

## 📖 Documentation for Beginners

If you are new to the project or new to coding, check out our detailed guides in the `documentation/` folder:

- [**Project Description**](./documentation/description.md): What is FleetFlow and why was it built?
- [**Setup Guide**](./documentation/setup.md): Step-by-step instructions to get the project running.
- [**Project Flow**](./documentation/project_flow.md): How data moves through the trip and maintenance cycles.
- [**Backend Architecture**](./documentation/backend_structure.md): Understanding the Django app structure.
- [**Frontend Architecture**](./documentation/frontend_structure.md): How the Vanilla JS SPA works.
- [**API & Connectivity**](./documentation/api_connection.md): How the frontend and backend talk to each other.

---

## 🚀 Automation Script

I have created a powerful automation script `fleetflow.ps1` in the root directory. You can run:

- `.\fleetflow.ps1 setup` - To fully set up the environment, venv, and .env.
- `.\fleetflow.ps1 start` - To run migrations, check for an admin, and start both servers.
- `.\fleetflow.ps1 restart` - To quickly kill and restart both servers.

*Verified all features via browser tests. You are ready to go!* 🎉
