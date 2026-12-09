-- Rate-limit public contact submissions by keyed hashes; raw IP addresses are never stored.
create table if not exists public.contact_enquiry_rate_limits (
  scope text not null check (scope in ('email', 'ip')),
  key_hash text not null,
  window_started_at timestamptz not null,
  request_count integer not null default 0 check (request_count >= 0),
  primary key (scope, key_hash)
);
alter table public.contact_enquiry_rate_limits enable row level security;
revoke all on public.contact_enquiry_rate_limits from public, anon, authenticated;

create or replace function public.reserve_contact_enquiry(
  p_email_hash text,
  p_ip_hash text
)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_now timestamptz := now();
  v_ok boolean;
begin
  -- Keep this private limiter table bounded without retaining raw addresses.
  delete from public.contact_enquiry_rate_limits
  where window_started_at < v_now - interval '1 day';

  insert into public.contact_enquiry_rate_limits(scope, key_hash, window_started_at, request_count)
  values ('ip', p_ip_hash, v_now, 1)
  on conflict (scope, key_hash) do update
    set window_started_at = case
          when public.contact_enquiry_rate_limits.window_started_at <= v_now - interval '15 minutes' then v_now
          else public.contact_enquiry_rate_limits.window_started_at end,
        request_count = case
          when public.contact_enquiry_rate_limits.window_started_at <= v_now - interval '15 minutes' then 1
          else public.contact_enquiry_rate_limits.request_count + 1 end
    where public.contact_enquiry_rate_limits.window_started_at <= v_now - interval '15 minutes'
       or public.contact_enquiry_rate_limits.request_count < 20
  returning true into v_ok;
  if not coalesce(v_ok, false) then return 'ip_limited'; end if;

  v_ok := null;
  insert into public.contact_enquiry_rate_limits(scope, key_hash, window_started_at, request_count)
  values ('email', p_email_hash, v_now, 1)
  on conflict (scope, key_hash) do update
    set window_started_at = case
          when public.contact_enquiry_rate_limits.window_started_at <= v_now - interval '15 minutes' then v_now
          else public.contact_enquiry_rate_limits.window_started_at end,
        request_count = case
          when public.contact_enquiry_rate_limits.window_started_at <= v_now - interval '15 minutes' then 1
          else public.contact_enquiry_rate_limits.request_count + 1 end
    where public.contact_enquiry_rate_limits.window_started_at <= v_now - interval '15 minutes'
       or public.contact_enquiry_rate_limits.request_count < 3
  returning true into v_ok;
  if not coalesce(v_ok, false) then return 'email_limited'; end if;
  return 'ok';
end;
$$;
revoke all on function public.reserve_contact_enquiry(text, text) from public, anon, authenticated;
grant execute on function public.reserve_contact_enquiry(text, text) to service_role;
