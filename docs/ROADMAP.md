# Master Development Roadmap

## Phase 1 — Foundation (`feat/phase-1-foundation` · PR #1 OPEN)
- [x] Next.js 15 + TypeScript + Tailwind CSS dark cinematic studio console
- [x] FastAPI + SQLAlchemy 2.0 + Alembic backend (PostgreSQL 16 ready, SQLite local fallback)
- [x] Auth-ready JWT + `bcrypt` architecture (`AUTH_REQUIRED`, `ALLOW_SELF_REGISTRATION`)
- [x] Projects & Campaigns CRUD with strict immutable `growth_reel` / `brand_promotion` separation
- [x] Live `/health` (DB + FFmpeg) and DB-only `/dashboard/stats`
- [x] Pre-merge review, security hardening, `npm audit` (`0` vulns), `10/10` tests passing
- [ ] User approval to merge PR #1 into `main`

## Phase 2 — Growth Reels Studio & Brand Promotion Studio (`feat/phase-2-production-modes`)
- [x] Dedicated isolated DB tables (`growth_reel_concepts`, `brand_products`, `brand_assets`, `brand_promotion_briefs`, `brand_promotion_revisions`, `audit_logs`)
- [x] Alembic migration `0002_phase2_production_modes`
- [x] Mandatory Growth Reel compliance validator (URLs, pricing, CTAs, promo language, dynamic brand/product cross-check)
- [x] Human review & override workflow with audit trail
- [x] Product Reference Library (verified specs separated from client claims)
- [x] Brand Asset Library with secure multipart file uploads, allowlist, size limit, SHA-256 hash, permission tracking
- [x] Brand Promotion Briefs with client approval state machine & immutable revision history
- [x] Cross-mode backend enforcement + audit logging of violation attempts
- [x] Full working UIs for `/growth-reels`, `/brand-promotion`, `/products`, `/brand-assets`, `/system-health`

## Phase 3 — AI Creative Engine
- [ ] Modular provider adapter layer (image, video, voice, audio)
- [ ] Connection status, health check, timeout, retry, job tracking, usage & cost tracking
- [ ] ComfyUI / FLUX / Wan / Piper / Kokoro adapter stubs (honestly marked unconfigured until host/keys supplied)

## Phase 4 — Video Editing, FFmpeg Assembly, Subtitles & QC
- [ ] Multi-scene timeline & shot assembly using real local FFmpeg
- [ ] Vertical (`9:16`, 1080×1920), horizontal (`16:9`), and square (`1:1`) export presets
- [ ] Subtitle generation & burn-in
- [ ] Automated QC (resolution, aspect ratio, duration, audio stream check) + human review

## Phase 5 — Social Media Publishing & Content Calendar
- [ ] YouTube, Instagram, and Facebook OAuth integration architecture (encrypted tokens, revocation)
- [ ] Publishing center & manual export fallback
- [ ] Monthly/weekly/daily timezone-aware content calendar

## Phase 6 — Client CRM, Portfolio, Proposals & Pricing
- [ ] Client CRM with lead stages (New → Won/Lost) & communication logs
- [ ] Public portfolio clearly labeling concept/spec ads
- [ ] Proposal/quotation builder & pricing packages

## Phase 7 — Revenue, Analytics, Monetization & i18n
- [ ] Decimal-safe multi-currency revenue, expenses, invoices, profitability (INR/USD/GBP/EUR/AED)
- [ ] Real database analytics & platform insights ingestion
- [ ] English / Hindi localization foundation

## Phase 8 — Security Hardening, Performance & Deployment
- [ ] Production HttpOnly Secure SameSite cookie auth + CSRF protection
- [ ] Redis queue / background worker abstraction & S3-compatible object storage adapter
- [ ] Rate limiting, structured logging, CI checks, and deployment guides
