-- Raito — initial schema
-- Surfaces: guest (public booking), console (admin), driver app (role=driver)
-- Single-operator fleet now; structured to allow a marketplace later.

create extension if not exists pgcrypto;

-- ---------- Enums ----------
create type user_role         as enum ('admin', 'driver');
create type driver_status     as enum ('pending', 'active', 'inactive');
create type vehicle_status    as enum ('active', 'inactive');
create type vehicle_type      as enum ('sedan', 'suv', 'van', 'minibus', 'luxury');
create type service_type      as enum ('hourly', 'tour');
create type pricing_unit      as enum ('per_hour', 'per_day', 'fixed');
create type booking_status    as enum ('requested', 'confirmed', 'assigned', 'en_route', 'in_progress', 'completed', 'cancelled');
create type assignment_status as enum ('unassigned', 'offered', 'accepted', 'declined');

-- ---------- updated_at helper ----------
create or replace function set_updated_at() returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- ---------- profiles (extends auth.users) ----------
create table profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  role       user_role not null default 'admin',
  full_name  text,
  phone      text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_profiles_updated before update on profiles
  for each row execute function set_updated_at();

-- ---------- vehicles ----------
create table vehicles (
  id               uuid primary key default gen_random_uuid(),
  label            text not null,
  vehicle_type     vehicle_type not null default 'sedan',
  make             text,
  model            text,
  year             int,
  plate            text,
  color            text,
  capacity_pax     int not null default 4,
  capacity_luggage int not null default 2,
  photos           jsonb not null default '[]'::jsonb,
  status           vehicle_status not null default 'active',
  notes            text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create trigger trg_vehicles_updated before update on vehicles
  for each row execute function set_updated_at();

-- ---------- drivers ----------
-- profile_id is nullable: an admin can add a driver record before (or without) a login account.
create table drivers (
  id                 uuid primary key default gen_random_uuid(),
  profile_id         uuid references profiles(id) on delete set null,
  full_name          text not null,
  email              text,
  phone              text,
  license_no         text,
  languages          text[] not null default '{}',
  photo_url          text,
  bio                text,
  default_vehicle_id uuid references vehicles(id) on delete set null,
  status             driver_status not null default 'active',
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create index idx_drivers_profile on drivers(profile_id);
create trigger trg_drivers_updated before update on drivers
  for each row execute function set_updated_at();

-- ---------- services (guest-facing offerings) ----------
create table services (
  id           uuid primary key default gen_random_uuid(),
  slug         text unique not null,
  title        text not null,
  summary      text,
  description  text,
  service_type service_type not null default 'hourly',
  pricing_unit pricing_unit not null default 'per_hour',
  base_price   numeric(12,2) not null default 0,
  currency     text not null default 'JPY',
  min_duration numeric(5,1) not null default 1,   -- hours (hourly) or days (tour)
  max_pax      int not null default 4,
  region       text,
  cover_image  text,
  gallery      jsonb not null default '[]'::jsonb,
  itinerary    jsonb,                              -- tours: [{ time, title, description }]
  is_published boolean not null default false,
  sort_order   int not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index idx_services_published on services(is_published);
create trigger trg_services_updated before update on services
  for each row execute function set_updated_at();

-- ---------- bookings ----------
create table bookings (
  id                uuid primary key default gen_random_uuid(),
  booking_ref       text unique not null
                      default ('RT-' || upper(substr(encode(gen_random_bytes(4), 'hex'), 1, 8))),
  service_id        uuid references services(id) on delete set null,
  status            booking_status not null default 'requested',
  assignment_status assignment_status not null default 'unassigned',

  -- guest (no account)
  guest_name        text not null,
  guest_email       text not null,
  guest_phone       text,

  -- trip details
  pax               int not null default 1,
  luggage           int not null default 0,
  pickup_location   text not null,
  dropoff_location  text,
  start_datetime    timestamptz not null,
  duration          numeric(5,1) not null default 1,   -- hours or days, matches service pricing_unit
  notes             text,

  -- assignment
  assigned_driver_id  uuid references drivers(id) on delete set null,
  assigned_vehicle_id uuid references vehicles(id) on delete set null,

  -- quote (no payment yet; informational)
  quoted_price      numeric(12,2),
  currency          text not null default 'JPY',

  -- guest access (tokened status page, no login)
  access_token      text not null default encode(gen_random_bytes(24), 'hex'),

  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index idx_bookings_status        on bookings(status);
create index idx_bookings_driver        on bookings(assigned_driver_id);
create index idx_bookings_start         on bookings(start_datetime);
create unique index idx_bookings_token  on bookings(access_token);
create trigger trg_bookings_updated before update on bookings
  for each row execute function set_updated_at();

-- ---------- booking_status_history ----------
create table booking_status_history (
  id          uuid primary key default gen_random_uuid(),
  booking_id  uuid not null references bookings(id) on delete cascade,
  from_status booking_status,
  to_status   booking_status not null,
  changed_by  uuid references profiles(id) on delete set null,
  note        text,
  created_at  timestamptz not null default now()
);
create index idx_status_history_booking on booking_status_history(booking_id);
