-- Raito — Row Level Security
--
-- Access model: the backend Express API uses the SERVICE ROLE key, which bypasses
-- RLS entirely. All writes and most reads flow through the backend. RLS here is the
-- safety net for the anon/authenticated keys used client-side.
--
-- We enable RLS on every table (default-deny) and add only the few policies the
-- client genuinely needs: a logged-in user reading/updating their own profile so the
-- frontend can bootstrap the user's role after login.

alter table profiles               enable row level security;
alter table vehicles               enable row level security;
alter table drivers                enable row level security;
alter table services               enable row level security;
alter table bookings               enable row level security;
alter table booking_status_history enable row level security;

-- profiles: a user can read and update their own row.
create policy "profiles_self_select" on profiles
  for select using (auth.uid() = id);

create policy "profiles_self_update" on profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- Everything else has no client policy => locked to the service role (backend) only.
-- Public guest reads (published services, booking-by-token) go through backend endpoints.

-- Auto-create a profile row when a new auth user is created (default role: admin).
-- The seed/admin tooling overrides role as needed.
create or replace function handle_new_user() returns trigger as $$
begin
  insert into public.profiles (id, full_name, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''),
          coalesce((new.raw_user_meta_data->>'role')::user_role, 'admin'))
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();
