# Architecture — AI Product Advertising Studio

## Overview

A monorepo containing a decoupled dark cinematic studio frontend and a Python FastAPI backend backed by PostgreSQL (with SQLite fallback for zero-dependency local dev/testing).

```
apps/
├── web/   Next.js (App Router) + TypeScript + Tailwind CSS
└── api/   Python 3.12 + FastAPI + SQLAlchemy 2.0 + Alembic + psycopg
```

## Phase 1 Foundation

### Backend (`apps/api`)
- **Configuration (`app/core/config.py`)**: Environment-driven settings via `pydantic-settings`. No secrets are committed to source control.
- **Database (`app/core/database.py`, `alembic/`)**:
  - Production target: PostgreSQL 16 (`postgresql+psycopg://...`), provisioned locally via `docker-compose.yml`.
  - Development/test fallback: SQLite with foreign keys enforced (`PRAGMA foreign_keys=ON`).
  - Portable schema using `String(36)` UUID keys, timezone-aware timestamps, and explicit SQL `CHECK` constraints.
  - Versioned Alembic migration: `0001_phase1_foundation`.
- **Auth-Ready Security (`app/core/security.py`, `app/routers/auth.py`)**:
  - `bcrypt` password hashing and `PyJWT` bearer tokens.
  - First registered account receives the `admin` role; subsequent users receive `producer`.
  - `AUTH_REQUIRED=false` allows immediate local studio usage; `AUTH_REQUIRED=true` enforces JWT auth on all studio endpoints.
- **Strict Production Mode Separation**:
  - `campaigns.mode` enforces `CHECK (mode IN ('growth_reel', 'brand_promotion'))`.
  - `CampaignUpdate` intentionally omits `mode`, making mode immutable after creation.
- **Real Statistics Only (`app/routers/dashboard.py`)**:
  - All counts, status breakdowns, recent lists, and integration checks come directly from the live database and runtime environment.
- **Runtime Checks (`app/services/system.py`, `/api/v1/health`)**:
  - Verifies database connectivity (`SELECT 1`), active dialect, and FFmpeg availability.

### Frontend (`apps/web`)
- Dark cinematic obsidian/amber/teal theme with responsive sidebar + mobile drawer.
- Live backend health indicator in the top header.
- Functional pages:
  - `/` — Production Control Room (live DB statistics & honest integration status)
  - `/projects` — Search, filter, create, edit, delete (cascade confirmation)
  - `/campaigns` — Search, mode/status filter, create (locked mode), edit, delete
  - `/auth` — Register, sign in, session management, profile update
  - `/settings` — Persisted studio defaults and guardrails
- Honest roadmap pages for Phases 2–5 (`/growth-reels`, `/brand-promotion`, `/creative-engine`, `/social-media`, `/business`).
