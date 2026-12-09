-- Keep SECURITY DEFINER helpers out of the exposed PostgREST schema. Existing
-- RLS policies retain their function references when the functions are moved.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

alter function public.has_staff_role(public.staff_role[]) set schema private;
alter function public.is_staff() set schema private;

revoke all on function private.has_staff_role(public.staff_role[]) from public, anon;
revoke all on function private.is_staff() from public, anon;
grant execute on function private.has_staff_role(public.staff_role[]) to authenticated;
grant execute on function private.is_staff() to authenticated;
