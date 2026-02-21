# FleetFlow: Modular Fleet & Logistics Management System

## Overview

A full-stack, industry-grade Fleet & Logistics Management System replacing manual logbooks with a centralized digital hub. Built with **Django REST Framework** (backend), **Vanilla JS + HTML/CSS** (frontend), and **MySQL** (primary DB with SQLite fallback).

---

## User Review Required

> [!IMPORTANT]
> **MySQL vs SQLite Fallback:** The `.env` file controls DB credentials. If MySQL credentials are absent/invalid, Django automatically falls back to SQLite. This is handled via `try/except` in `settings.py`.

> [!IMPORTANT]
> **JWT Authentication:** All API endpoints (except login) require a Bearer token. Frontend stores tokens in `localStorage`.

> [!WARNING]
> **Role-Based Access Control (RBAC):** Four roles exist: `Manager`, `Dispatcher`, `Safety Officer`, `Financial Analyst`. Some pages are restricted based on role. The admin superuser can manage all roles.

---

## Project Structure

```
OdooFleetFlow/
├── backend/                    # Django REST API
│   ├── fleetflow/              # Django project config
│   │   ├── settings.py
│   │   ├── urls.py
│   │   ├── wsgi.py
│   │   └── asgi.py
│   ├── apps/
│   │   ├── accounts/           # User auth & RBAC
│   │   ├── vehicles/           # Vehicle registry
│   │   ├── drivers/            # Driver profiles
│   │   ├── trips/              # Trip management
│   │   ├── maintenance/        # Service logs
│   │   ├── fuel/               # Fuel & expense logs
│   │   ├── analytics/          # Reports & KPIs
│   │   └── safety/             # Safety incidents
│   ├── manage.py
│   ├── requirements.txt
│   └── .env
├── frontend/                   # Vanilla JS SPA
│   ├── index.html              # Entry point
│   ├── assets/
│   │   ├── css/
│   │   │   ├── main.css        # Global styles
│   │   │   ├── components.css  # Reusable components
│   │   │   └── pages.css       # Page-specific styles
│   │   ├── js/
│   │   │   ├── api.js          # Axios/fetch API layer
│   │   │   ├── auth.js         # Auth & token management
│   │   │   ├── router.js       # SPA routing
│   │   │   ├── utils.js        # Shared utilities
│   │   │   └── pages/
│   │   │       ├── login.js
│   │   │       ├── dashboard.js
│   │   │       ├── vehicles.js
│   │   │       ├── trips.js
│   │   │       ├── maintenance.js
│   │   │       ├── fuel.js
│   │   │       ├── drivers.js
│   │   │       └── analytics.js
│   │   └── img/
│   ├── components/
│   │   ├── sidebar.html
│   │   ├── header.html
│   │   └── modals.html
│   └── pages/
│       ├── login.html
│       ├── dashboard.html
│       ├── vehicles.html
│       ├── trips.html
│       ├── maintenance.html
│       ├── fuel.html
│       ├── drivers.html
│       └── analytics.html
├── .gitignore
└── README.md
```

---

## Database Schema (MySQL)

### Table Architecture (10 core tables)

```
┌─────────────────┐     ┌─────────────────┐
│   auth_user     │     │    vehicles      │
│ (CustomUser)    │     │─────────────────│
│─────────────────│     │ id (PK)         │
│ id (PK)         │     │ name            │
│ email           │     │ model           │
│ role            │◄────│ license_plate   │
│ is_active       │     │ vehicle_type    │
└─────────────────┘     │ max_capacity_kg │
         │              │ odometer        │
         │              │ status          │
         ▼              │ acquisition_cost│
┌─────────────────┐     │ region          │
│    drivers      │     │ is_retired      │
│─────────────────│     └────────┬────────┘
│ id (PK)         │              │
│ user_id (FK)    │      ┌───────┴────────┐
│ full_name       │      │                │
│ license_number  │   ┌──┴──────┐  ┌──────┴─────┐
│ license_expiry  │   │  trips  │  │maintenance  │
│ license_category│   │─────────│  │   _logs     │
│ safety_score    │   │ id (PK) │  │────────────│
│ status          │   │vehicle_↑│  │id (PK)     │
│ phone           │   │driver_↑ │  │vehicle_FK  │
│ joined_date     │   │origin   │  │service_type│
└────────┬────────┘   │dest     │  │cost        │
         │            │cargo_kg │  │date         │
         └────────────│status   │  │description  │
                      │start_dt │  │odometer_in  │
                      │end_dt   │  │technician   │
                      │distance │  └────────────┘
                      │revenue  │
                      └────┬────┘
                           │
            ┌──────────────┼──────────────┐
            │              │              │
    ┌───────┴──────┐ ┌────┴────┐ ┌──────┴──────┐
    │  fuel_logs   │ │expenses │ │  safety_    │
    │──────────────│ │─────────│ │ incidents   │
    │ id (PK)      │ │id (PK)  │ │─────────────│
    │ vehicle_FK   │ │vehicle_F│ │id (PK)      │
    │ trip_FK      │ │trip_FK  │ │driver_FK    │
    │ liters       │ │category │ │trip_FK      │
    │ cost         │ │amount   │ │type         │
    │ date         │ │date     │ │severity     │
    │ odometer     │ │notes    │ │date         │
    │ station      │ └─────────┘ │description  │
    └──────────────┘             └─────────────┘
```

---

## Backend Apps & APIs

### `accounts` App
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/auth/login/` | POST | Login → returns JWT tokens |
| `/api/auth/logout/` | POST | Blacklist refresh token |
| `/api/auth/token/refresh/` | POST | Refresh access token |
| `/api/auth/forgot-password/` | POST | Send reset email |
| `/api/auth/users/` | GET/POST | List/create users (Manager only) |
| `/api/auth/users/<id>/` | GET/PUT/DELETE | User detail |

### `vehicles` App
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/vehicles/` | GET/POST | List/create vehicles |
| `/api/vehicles/<id>/` | GET/PUT/DELETE | Vehicle CRUD |
| `/api/vehicles/<id>/toggle-service/` | PATCH | Toggle In Shop ↔ Available |
| `/api/vehicles/<id>/retire/` | PATCH | Mark as Out of Service |
| `/api/vehicles/available/` | GET | Get available (not on trip, not in shop) |

### `drivers` App
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/drivers/` | GET/POST | List/create drivers |
| `/api/drivers/<id>/` | GET/PUT/DELETE | Driver CRUD |
| `/api/drivers/<id>/toggle-status/` | PATCH | On Duty / Off Duty / Suspended |
| `/api/drivers/available/` | GET | Get on-duty, license-valid drivers |

### `trips` App
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/trips/` | GET/POST | List/create trips (with validation) |
| `/api/trips/<id>/` | GET/PUT/DELETE | Trip CRUD |
| `/api/trips/<id>/dispatch/` | PATCH | Draft → Dispatched |
| `/api/trips/<id>/complete/` | PATCH | Dispatched → Completed |
| `/api/trips/<id>/cancel/` | PATCH | → Cancelled |

### `maintenance` App
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/maintenance/` | GET/POST | List/create service logs |
| `/api/maintenance/<id>/` | GET/PUT/DELETE | Log CRUD |
| `/api/maintenance/<id>/complete/` | PATCH | Mark complete → vehicle back Available |

### `fuel` App
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/fuel/` | GET/POST | List/create fuel logs |
| `/api/fuel/<id>/` | GET/PUT/DELETE | Fuel log CRUD |
| `/api/expenses/` | GET/POST | List/create expenses |
| `/api/expenses/<id>/` | GET/PUT/DELETE | Expense CRUD |

### `analytics` App
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/analytics/dashboard-kpis/` | GET | Active fleet, alerts, utilization, pending cargo |
| `/api/analytics/fuel-efficiency/` | GET | km/L per vehicle |
| `/api/analytics/vehicle-roi/` | GET | Revenue – Costs / Acquisition Cost |
| `/api/analytics/cost-per-vehicle/` | GET | Total ops cost per vehicle |
| `/api/analytics/export/csv/` | GET | Export report as CSV |
| `/api/analytics/export/pdf/` | GET | Export report as PDF |

### `safety` App
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/safety/incidents/` | GET/POST | List/create incidents |
| `/api/safety/incidents/<id>/` | GET/PUT/DELETE | Incident CRUD |
| `/api/safety/driver-scores/` | GET | Safety score leaderboard |

---

## Frontend Pages

| Page | File | Role Access |
|------|------|-------------|
| Login | `login.html` | Public |
| Dashboard | `dashboard.html` | All roles |
| Vehicle Registry | `vehicles.html` | Manager |
| Trip Dispatcher | `trips.html` | Dispatcher, Manager |
| Maintenance Logs | `maintenance.html` | Manager |
| Fuel & Expense | `fuel.html` | Financial Analyst, Manager |
| Driver Profiles | `drivers.html` | Safety Officer, Manager |
| Analytics | `analytics.html` | Financial Analyst, Manager |

---

## Key Business Logic

1. **Capacity Validation:** Trip form blocks if `cargo_weight > vehicle.max_capacity_kg`
2. **License Block:** Driver assignment blocked if `license_expiry < today`
3. **Auto Status:** Adding to maintenance → Vehicle status = `IN_SHOP` → hidden from trip form
4. **Trip Lifecycle:** `DRAFT → DISPATCHED → COMPLETED / CANCELLED`
5. **KPI Calc:** Utilization = `(on_trip_count / total_active) * 100`
6. **ROI Calc:** `(total_revenue - (total_fuel + total_maintenance)) / acquisition_cost * 100`

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Django 4.2 + Django REST Framework |
| Auth | `djangorestframework-simplejwt` |
| DB (Primary) | MySQL 8.x (`mysqlclient`) |
| DB (Fallback) | SQLite3 (built-in) |
| PDF Export | `reportlab` |
| CORS | `django-cors-headers` |
| Env Config | `python-decouple` |
| Frontend | Vanilla JS (ES6+), HTML5, CSS3 |
| Charts | Chart.js (CDN) |
| Tables | DataTables.js (CDN) |

---

## Files to Create

### Backend
- `[NEW]` `backend/fleetflow/settings.py`
- `[NEW]` `backend/fleetflow/urls.py`
- `[NEW]` `backend/apps/accounts/models.py`, `serializers.py`, `views.py`, `urls.py`
- `[NEW]` `backend/apps/vehicles/models.py`, `serializers.py`, `views.py`, `urls.py`
- `[NEW]` `backend/apps/drivers/models.py`, `serializers.py`, `views.py`, `urls.py`
- `[NEW]` `backend/apps/trips/models.py`, `serializers.py`, `views.py`, `urls.py`
- `[NEW]` `backend/apps/maintenance/models.py`, `serializers.py`, `views.py`, `urls.py`
- `[NEW]` `backend/apps/fuel/models.py`, `serializers.py`, `views.py`, `urls.py`
- `[NEW]` `backend/apps/analytics/views.py`, `urls.py`
- `[NEW]` `backend/apps/safety/models.py`, `serializers.py`, `views.py`, `urls.py`
- `[NEW]` `backend/requirements.txt`
- `[NEW]` `backend/.env`

### Frontend
- `[NEW]` `frontend/index.html`
- `[NEW]` `frontend/assets/css/main.css`
- `[NEW]` `frontend/assets/js/api.js`, `auth.js`, `router.js`, `utils.js`
- `[NEW]` `frontend/assets/js/pages/*.js` (8 page scripts)
- `[NEW]` `frontend/pages/*.html` (8 page HTML files)

### Root
- `[NEW]` `README.md`
- `[NEW]` `.gitignore`

---

## Verification Plan

### Automated Tests
```bash
cd backend
python manage.py test apps.accounts apps.vehicles apps.drivers apps.trips apps.maintenance apps.fuel apps.safety
```

### Manual Verification (Browser)
1. Open `frontend/index.html` in browser (or use `python -m http.server 8080` in frontend/)
2. Login with credentials from `.env` (admin user)
3. Verify Dashboard KPIs load
4. Create a vehicle → verify it appears in Vehicle Registry
5. Create a driver → assign to trip
6. Create a trip → check capacity validation fires if overloaded
7. Add maintenance log → verify vehicle status changes to "In Shop"
8. Navigate to Analytics → verify charts render

### Server Start
```bash
cd backend
python manage.py runserver 8000
```
