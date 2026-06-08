# Raito

Private driver + vehicle booking platform. Guests/tourists book a private driver for **hourly hire** or a **full-day tour/charter**. Single-operator fleet (marketplace-ready), no payment yet — bookings are **request → admin confirms**.

## Surfaces

| Workspace | Surface | Stack | Port |
|-----------|---------|-------|------|
| `public/`   | Guest/tourist booking site | Next.js 14 (App Router) | 3002 |
| `frontend/` | Console (admin) + Driver app (role-gated) | React + Vite | 3000 |
| `backend/`  | REST API | Express + TypeScript | 3001 |
| `shared/`   | Zod schemas & types (`@raito/shared`) | tsup | — |

## Stack
Supabase (Postgres + Auth + Storage) · Resend (email) · Fly.io (deploy) · TypeScript · TailwindCSS.

## Setup

```bash
npm install            # installs all workspaces
npm run build:shared   # build @raito/shared first (other packages import it)
```

Fill in env files (copy from each `.env.example`):
- `backend/.env` — **paste the `service_role` secret** from Supabase dashboard → Project Settings → API.
- `frontend/.env`, `public/.env.local` — already pre-filled with URL + anon key.

Create the first admin login:
```bash
npm run seed:admin     # uses SEED_ADMIN_* from backend/.env
```

## Develop

```bash
npm run dev            # backend + console + guest site concurrently
# or individually:
npm run dev:backend    # http://localhost:3001/api/health
npm run dev:frontend   # http://localhost:3000  (console / driver)
npm run dev:public     # http://localhost:3002  (guest site)
```

## Database

Migrations live in `backend/database/migrations/` (`001_init.sql`, `002_rls.sql`) and seed in `backend/database/seed.sql`. They are already applied to the Supabase project `Raito` (ref `vtvxgzlkelychcjvvkwz`).

Supabase project: org `xqxuatamwnmwsqalkbfp`, region `ap-northeast-1` (Tokyo).

## Roadmap
- [x] **Phase 0** — Scaffold monorepo, shared types, Supabase project
- [x] **Phase 1** — Schema + RLS + seed, admin auth
- [x] **Phase 2** — Console: vehicles / drivers / services CRUD + image upload (`raito-media` bucket)
- [x] **Phase 3** — Guest site: service detail + booking request (server action) + token status page + Resend "request received" email
- [x] **Phase 4** — Console: bookings inbox, confirm + assign driver/vehicle + quote, status pipeline, "confirmed" email
- [x] **Phase 5** — Driver app: login accounts (admin invite), assigned trips, accept/decline, status updates
- [ ] **Phase 6** — Deploy both Fly apps
