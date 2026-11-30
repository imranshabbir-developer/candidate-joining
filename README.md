# IPS Pakistan — Candidate Onboarding

Paperless HR onboarding for joining candidates: React dashboard + Django REST API + PostgreSQL.

## Stack

- Frontend: React, Vite, TypeScript, Tailwind CSS v4, Radix/shadcn-style UI, Recharts
- Backend: Django 5, DRF, SimpleJWT, django-filter, Pillow
- Database: PostgreSQL (`candidate_onboarding_hr_db`)

## Quick start

### 1. Database

PostgreSQL must be running locally with:

```
DB_HOST=127.0.0.1
DB_PORT=5432
POSTGRES_DB=candidate_onboarding_hr_db
POSTGRES_SUPERUSER=postgres
POSTGRES_SUPERUSER_PASSWORD=ipsdb
```

### 2. Backend

```bash
cd onboard-candidate-backend
python -m venv venv
# Windows
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_data
python manage.py runserver 8001
```

API: `http://127.0.0.1:8001/api/`  
Uploads: `onboard-candidate-backend/media/uploads/`

> Note: use port **8001** if another Django app already occupies 8000.

### 3. Frontend

```bash
cd onboard-candidate-frontend
npm install
npm run dev
```

App: `http://localhost:5173`

## Demo users (seeded)

| Role | Email | Password |
|------|-------|----------|
| HR Admin | admin@ips.pk | Admin@123 |
| HR Officer | hr@ips.pk | Hr@12345 |
| Department Head | head@ips.pk | Head@123 |
| Candidate (fill from home) | newjoiner@example.com | Cand@123 |

Login page role chips auto-fill these credentials from the live `/api/auth/demo-credentials/` endpoint.

### Candidate fill-from-home flow

1. HR opens **Candidates → Invite to fill from home** (or uses seeded `newjoiner@example.com`).
2. Candidate signs in and is taken to **My Application**.
3. They complete the full form + documents from home; draft/submit saves to PostgreSQL.
4. HR / Dept Head dashboards and candidate lists show the same live record.

## Workflow

`Draft → Submitted → Under Review → Documents Verified → Approved / Rejected`
