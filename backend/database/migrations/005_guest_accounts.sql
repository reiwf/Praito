-- Raito — silent guest accounts.
-- A passwordless 'guest' auth user is auto-created at booking time and linked to the booking.
-- (No guest login UI yet — this is the foundation for a future "My bookings" page.)

-- 1. New role.
alter type user_role add value if not exists 'guest';

-- 2. Default new signups to 'guest' (was 'admin') so a stray/auto signup can't become an admin.
--    The seed-admin and driver-invite paths still pass role explicitly, so they're unaffected.
create or replace function handle_new_user() returns trigger as $$
begin
  insert into public.profiles (id, full_name, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''),
          coalesce((new.raw_user_meta_data->>'role')::public.user_role, 'guest'))
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer set search_path = '';

-- 3. Optional link from a booking to the guest's account.
alter table bookings add column if not exists guest_user_id uuid references auth.users(id) on delete set null;

-- 4. Service-role-only helper to find an existing auth user by email.
create or replace function get_user_id_by_email(p_email text) returns uuid as $$
  select id from auth.users where lower(email) = lower(p_email) limit 1;
$$ language sql security definer set search_path = '';

revoke execute on function get_user_id_by_email(text) from public;
grant execute on function get_user_id_by_email(text) to service_role;
