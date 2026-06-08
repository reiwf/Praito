# Raito — Architecture

Private driver + vehicle booking platform. A **monorepo** (npm workspaces) with three
deployable surfaces and one shared library, all backed by a single Supabase project.
No payment yet — the core flow is **guest requests → admin confirms → driver fulfills**.

## Surfaces

| Workspace   | Surface                              | Stack                    | Port |
|-------------|--------------------------------------|--------------------------|------|
| `public/`   | Guest/tourist booking site           | Next.js 14 (App Router)  | 3002 |
| `frontend/` | Console (admin) + Driver app         | React + Vite (SPA)       | 3000 |
| `backend/`  | REST API                             | Express + TypeScript     | 3001 |
| `shared/`   | Zod schemas & types (`@raito/shared`)| tsup                     | —    |

Backed by **Supabase** (Postgres + Auth + Storage), **Resend** (email), deploying to **Fly.io**.

## System diagram

```mermaid
flowchart TB
    subgraph users["End users"]
        guest["Guests / tourists<br/>(no account)"]
        admin["Admin / operator<br/>(login)"]
        driver["Drivers<br/>(login)"]
    end

    subgraph public["public/ · :3002 · Next.js 14 (SSR)"]
        pub_pages["Landing · /services/[slug]<br/>/booking/[token] (status)<br/>/manage (lookup)"]
        pub_actions["Server Actions"]
    end

    subgraph frontend["frontend/ · :3000 · React + Vite (SPA)"]
        console["Console (admin)<br/>/ · /calendar · /bookings<br/>/drivers · /vehicles · /services"]
        driverapp["Driver app<br/>/driver"]
        guard["ProtectedRoute + AuthContext (role-gated)"]
    end

    subgraph backend["backend/ · :3001 · Express + TypeScript"]
        mw["middleware/auth.ts<br/>verify Bearer → load profiles.role → req.user"]
        rpublic["/api/public/*  (no auth)"]
        radmin["/api/admin/*  requireAuth(['admin'])"]
        rdriver["/api/driver/*  requireAuth(['driver','admin'])"]
    end

    subgraph supabase["Supabase"]
        pg["Postgres + RLS<br/>profiles · vehicles · drivers<br/>services · bookings · booking_status_history"]
        sbauth["Auth (admin/driver logins)"]
        storage["Storage · bucket: raito-media"]
    end

    resend["Resend (email)<br/>request received · confirmed"]
    shared["shared/ · @raito/shared<br/>Zod schemas · types · enums · BOOKING_TRANSITIONS"]

    guest --> pub_pages
    admin --> console
    driver --> driverapp
    console --- guard
    driverapp --- guard

    pub_pages --> pub_actions
    pub_actions -- "server fetch, no token" --> rpublic
    guard -- "fetch + Bearer access_token" --> radmin
    guard -- "fetch + Bearer access_token" --> rdriver

    frontend -- "anon key: login + read own role" --> sbauth

    mw -. guards .-> radmin
    mw -. guards .-> rdriver
    mw -- "verify token" --> sbauth

    radmin -- "service_role (bypasses RLS)" --> pg
    rdriver -- "service_role" --> pg
    rpublic -- "service_role" --> pg
    radmin -- "image upload" --> storage
    backend -- "SDK (no-op without key)" --> resend

    shared -.-> backend
    shared -.-> frontend
    shared -.-> public
```

## Authentication & authorization

- **Supabase Auth** issues JWTs. The **frontend** logs in directly against Supabase
  (`signInWithPassword`) and reads its own `profiles.role` row — the only client read RLS allows.
- All data mutations flow through the **backend**, which verifies the Bearer token via
  `supabaseAnon.auth.getUser()`, then looks up the role server-side and attaches `req.user`.
  Fail-closed: a missing/failed role lookup returns **403** and never defaults to a privileged role.
- The backend uses the **`service_role` key** (bypasses RLS) for all data work. RLS is
  **default-deny** on every table — a safety net for the client keys, not the primary access control.
  The only client policies are `profiles_self_select` / `profiles_self_update`.

## Surfaces share one backend

- `public/` (Next.js) calls the backend **server-side** via Server Actions / `lib/api.ts`
  with **no token**, only hitting `/api/public/*`.
- `frontend/` (Vite SPA) is a single app serving **two role-gated experiences** — Console (admin)
  and Driver app — split by `ProtectedRoute allow={[...]}`.

## Core domain flow — the booking pipeline

```
guest request → requested → confirmed → assigned → en_route → in_progress → completed
                    │            │           ▲                              (or cancelled)
            (admin confirm   (driver offered)  (driver accepts)
             + email)
```

- Transitions are validated against `BOOKING_TRANSITIONS` in `@raito/shared` — enforced on
  **both** admin and driver routes.
- Every change is appended to `booking_status_history` (audit trail).
- Guests access bookings via an **unguessable `access_token`** (tokened status page, no login).
  An email-based lookup exists as a fallback but is intentionally weak — see `docs/GUARDRAILS.md`.

## Notable design choices

- `drivers.profile_id` is nullable — an admin can create a driver record first, then **invite**
  (creates the Supabase auth user via `auth.admin.createUser` and links it).
- A generic `crudRouter(table, ZodSchema)` backs `vehicles` / `drivers` / `services` CRUD.
- Image uploads **proxy through the backend** (`/api/admin/upload`, multer in-memory) into the
  `raito-media` Storage bucket.
- Emails are **fire-and-forget** and **no-op without `RESEND_API_KEY`**, so dev works offline.
- A `handle_new_user` trigger auto-creates a `profiles` row on signup; `set_updated_at` keeps
  `updated_at` current.

## Data model

```mermaid
erDiagram
    profiles ||--o| drivers : "profile_id"
    services ||--o{ bookings : "service_id"
    drivers  ||--o{ bookings : "assigned_driver_id"
    vehicles ||--o{ bookings : "assigned_vehicle_id"
    vehicles ||--o{ drivers  : "default_vehicle_id"
    bookings ||--o{ booking_status_history : "booking_id"
    profiles ||--o{ booking_status_history : "changed_by"

    profiles {
        uuid id PK
        user_role role
        text full_name
    }
    vehicles {
        uuid id PK
        text label
        vehicle_type vehicle_type
        vehicle_status status
    }
    drivers {
        uuid id PK
        uuid profile_id FK
        text full_name
        driver_status status
    }
    services {
        uuid id PK
        text slug
        service_type service_type
        boolean is_published
    }
    bookings {
        uuid id PK
        text booking_ref
        booking_status status
        assignment_status assignment_status
        text access_token
    }
    booking_status_history {
        uuid id PK
        uuid booking_id FK
        booking_status to_status
    }
```

## Build & run

`@raito/shared` must be built first — the other packages import it.

```bash
npm install
npm run build:shared
npm run dev            # backend + console + guest site concurrently
```

## Status

Per the README roadmap, **Phases 0–5 are complete** (scaffold, schema/RLS/auth, console CRUD,
guest booking, bookings inbox/confirm, driver app). **Phase 6 — deploy both Fly apps — remains**;
there is no deploy config in the repo yet.
