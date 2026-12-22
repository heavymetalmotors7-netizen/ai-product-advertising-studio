# AI Product Advertising Studio

An AI-powered Product Advertising Studio creating cinematic, high-quality product commercials, viral short-form content, and professional brand campaigns for businesses in India and worldwide. Built with open-source AI technologies, automated creative workflows, and a scalable multi-platform publishing system.

## Current Status — Phase 1 Complete (Foundation)

See [docs/ROADMAP.md](docs/ROADMAP.md) for the exact status of completed features and unfinished integrations, and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the technical overview.

### Tech Stack
- **Frontend (`apps/web`):** Next.js 15 (App Router) + TypeScript + Tailwind CSS
- **Backend (`apps/api`):** Python 3.12 + FastAPI + SQLAlchemy 2.0 + Alembic
- **Database:** PostgreSQL 16 (`docker-compose.yml`), with SQLite fallback for zero-dependency local dev/testing
- **Media Processing:** FFmpeg (auto-detected via `/api/v1/health`)
- **Auth:** JWT (`PyJWT`) + `bcrypt` password hashing (toggleable via `AUTH_REQUIRED`)

## Quick Start

### 1. Configure Environment
Copy `.env.example` to `.env` and adjust values as needed. Never commit `.env` or real secrets.

```powershell
Copy-Item .env.example .env
```

### 2. Database (PostgreSQL)
Start PostgreSQL 16 with Docker Compose:

```powershell
docker compose up -d postgres
```

> If Docker/PostgreSQL is not installed locally, leave `DATABASE_URL` empty to use the automatic SQLite development fallback (`apps/api/studio_dev.db`).

### 3. Backend API (`apps/api`)

```powershell
uv venv apps/api/.venv
uv pip install --python apps/api/.venv/Scripts/python.exe -e "./apps/api[dev]"

# Apply database migrations
cd apps/api
.\.venv\Scripts\python.exe -m alembic upgrade head

# Run backend tests
.\.venv\Scripts\python.exe -m pytest -v

# Start FastAPI server (http://localhost:8000)
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

Interactive OpenAPI docs are available at `http://localhost:8000/docs`.

### 4. Frontend Studio Console (`apps/web`)

```powershell
cd apps/web
npm install
npm run dev
```

> On Windows PowerShell systems where `npm.ps1` is blocked by execution policy, use `npm.cmd` instead of `npm`.

Open `http://localhost:3000`.

### Build & Type Checks

```powershell
cd apps/web
npm run typecheck
npm run build
```

## Production Deployment Checklist
1. Set `DATABASE_URL` to a managed PostgreSQL instance.
2. Run `python -m alembic upgrade head`.
3. Generate and set a strong `JWT_SECRET_KEY`.
4. Set `AUTH_REQUIRED=true` and configure `CORS_ORIGINS` to your production frontend domain.
5. Set `NEXT_PUBLIC_API_URL` to your production backend URL before building `apps/web`.
6. Register the first account on `/auth` (automatically assigned the `admin` role).

## License
MIT — see [LICENSE](LICENSE).
