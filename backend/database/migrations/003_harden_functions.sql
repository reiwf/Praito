-- Raito — security hardening for the two functions (resolves advisor WARNs).
-- 1. Pin search_path so the functions can't be hijacked via a mutable path.
-- 2. handle_new_user is a trigger function only — it must not be callable as an
--    RPC by anon/authenticated, so revoke EXECUTE from the API roles.

create or replace function set_updated_at() returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql set search_path = '';

create or replace function handle_new_user() returns trigger as $$
begin
  insert into public.profiles (id, full_name, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''),
          coalesce((new.raw_user_meta_data->>'role')::public.user_role, 'admin'))
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer set search_path = '';

revoke execute on function public.handle_new_user() from anon, authenticated, public;
revoke execute on function public.set_updated_at() from anon, authenticated, public;
