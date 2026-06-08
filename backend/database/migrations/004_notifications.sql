-- Raito — in-app notifications (mirrors what's also emailed).
-- audience 'admin' → shown to all admins (driver_id null).
-- audience 'driver' → shown to one driver (driver_id set).

create table notifications (
  id          uuid primary key default gen_random_uuid(),
  audience    text not null check (audience in ('admin', 'driver')),
  driver_id   uuid references drivers(id) on delete cascade,
  booking_id  uuid references bookings(id) on delete set null,
  type        text not null,
  title       text not null,
  body        text,
  read_at     timestamptz,
  created_at  timestamptz not null default now()
);

create index idx_notifications_admin on notifications (created_at desc) where audience = 'admin';
create index idx_notifications_driver on notifications (driver_id, created_at desc) where audience = 'driver';

-- Service-role only (no client policies) — accessed via the backend, like everything else.
alter table notifications enable row level security;
