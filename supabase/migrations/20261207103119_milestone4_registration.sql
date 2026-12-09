-- Milestone 4 registration rules: one active registration per event/email,
-- an atomic 15-minute pending-seat hold, and atomic OTP throttling/verification.

alter table public.registrations
  add column if not exists reservation_expires_at timestamptz;
alter table public.registrations
  add column if not exists portfolio_preference text;

-- Add the temporary hold deadline to the existing participant-safe view so
-- each delegate can see when their own reservation expires.
drop view public.participant_dashboard;
create view public.participant_dashboard
with (security_invoker = true)
as
select r.id as registration_id, r.registration_code, r.event_id, r.full_name,
       r.email, r.institution_type, r.institution_name,
       r.email_verified_at, r.amount_paise, r.status as registration_status,
       r.created_at, e.title as event_title, e.slug as event_slug,
       sched.venue, sched.starts_at, sched.ends_at,
       p.status as payment_status, p.amount_paise as payment_amount_paise,
       p.currency as payment_currency,
       p.created_at as payment_created_at,
       pass.qr_token, pass.checked_in, pass.checked_in_at,
       r.reservation_expires_at
from public.registrations r
join public.events e on e.id = r.event_id
left join lateral (
  select pp.status, pp.amount_paise, pp.currency, pp.created_at
  from public.payments pp where pp.registration_id = r.id
  order by pp.created_at desc limit 1
) p on true
left join lateral (
  select es.venue, es.starts_at, es.ends_at
  from public.event_schedule es where es.event_id = r.event_id
  order by es.starts_at limit 1
) sched on true
left join lateral (
  select pp.qr_token, pp.checked_in, pp.checked_in_at
  from public.participant_passes pp where pp.registration_id = r.id
) pass on true;
grant select on public.participant_dashboard to authenticated;
grant select (reservation_expires_at) on public.registrations to authenticated;

-- Let a participant view payment/pass details linked to their own registration.
create policy payments_owner_read on public.payments
  for select to authenticated
  using (exists (
    select 1 from public.registrations r
    where r.id = registration_id and r.participant_user_id = (select auth.uid())
  ));
create policy passes_owner_read on public.participant_passes
  for select to authenticated
  using (exists (
    select 1 from public.registrations r
    where r.id = registration_id and r.participant_user_id = (select auth.uid())
  ));

alter table public.email_otps
  add column if not exists verification_token_consumed_at timestamptz;

create table if not exists public.otp_send_limits (
  scope text not null check (scope in ('email', 'ip')),
  key_hash text not null,
  window_started_at timestamptz not null,
  request_count integer not null default 0 check (request_count >= 0),
  last_sent_at timestamptz not null,
  primary key (scope, key_hash)
);
alter table public.otp_send_limits enable row level security;
revoke all on public.otp_send_limits from anon, authenticated;

-- Inactive/expired pending registrations do not reserve capacity or block a retry.
create unique index if not exists registrations_active_event_email_uidx
  on public.registrations (event_id, lower(email))
  where status in ('PENDING', 'CONFIRMED');
create index if not exists registrations_active_reservation_idx
  on public.registrations (event_id, reservation_expires_at)
  where status = 'PENDING';

-- Hashes for both the email and IP are generated in the Edge Function, so raw IP
-- addresses never need to be retained in the database.
create or replace function public.reserve_email_otp_send(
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
  insert into public.otp_send_limits(scope, key_hash, window_started_at, request_count, last_sent_at)
  values ('ip', p_ip_hash, v_now, 1, v_now)
  on conflict (scope, key_hash) do update
    set window_started_at = case
          when public.otp_send_limits.window_started_at <= v_now - interval '15 minutes' then v_now
          else public.otp_send_limits.window_started_at end,
        request_count = case
          when public.otp_send_limits.window_started_at <= v_now - interval '15 minutes' then 1
          else public.otp_send_limits.request_count + 1 end,
        last_sent_at = v_now
    where public.otp_send_limits.window_started_at <= v_now - interval '15 minutes'
       or public.otp_send_limits.request_count < 10
  returning true into v_ok;
  if not coalesce(v_ok, false) then return 'ip_limited'; end if;

  v_ok := null;
  insert into public.otp_send_limits(scope, key_hash, window_started_at, request_count, last_sent_at)
  values ('email', p_email_hash, v_now, 1, v_now)
  on conflict (scope, key_hash) do update
    set window_started_at = v_now,
        request_count = public.otp_send_limits.request_count + 1,
        last_sent_at = v_now
    where public.otp_send_limits.last_sent_at <= v_now - interval '60 seconds'
  returning true into v_ok;
  if not coalesce(v_ok, false) then return 'email_cooldown'; end if;
  return 'ok';
end;
$$;
revoke all on function public.reserve_email_otp_send(text, text) from public, anon, authenticated;
grant execute on function public.reserve_email_otp_send(text, text) to service_role;

-- The Edge Function supplies a candidate HMAC and a newly generated one-time
-- registration token hash; row locking makes the five-attempt limit race-safe.
create or replace function public.verify_email_otp_atomic(
  p_email text,
  p_candidate_hash text,
  p_verification_token_hash text
)
returns table (verified boolean, otp_id uuid, attempts_remaining integer)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_otp public.email_otps%rowtype;
begin
  select * into v_otp
  from public.email_otps
  where lower(email) = lower(p_email)
    and verified_at is null
    and expires_at > now()
    and attempt_count < 5
  order by created_at desc
  limit 1
  for update;

  if not found then
    return query select false, null::uuid, 0;
    return;
  end if;

  if v_otp.otp_hash <> p_candidate_hash then
    update public.email_otps set attempt_count = attempt_count + 1 where id = v_otp.id;
    return query select false, v_otp.id, greatest(0, 4 - v_otp.attempt_count);
    return;
  end if;

  update public.email_otps
  set verified_at = now(),
      verification_token_hash = p_verification_token_hash,
      verification_token_expires_at = now() + interval '15 minutes'
  where id = v_otp.id;
  return query select true, v_otp.id, 5;
end;
$$;
revoke all on function public.verify_email_otp_atomic(text, text, text) from public, anon, authenticated;
grant execute on function public.verify_email_otp_atomic(text, text, text) to service_role;

-- Called only by a service-role Edge Function after it validates the Auth JWT,
-- event configuration, verification token, and private upload metadata.
create or replace function public.create_pending_registration(
  p_event_id uuid,
  p_email text,
  p_full_name text,
  p_phone text,
  p_department text,
  p_year_of_study smallint,
  p_portfolio_preference text,
  p_institution_type public.institution_type,
  p_institution_name text,
  p_srm_registration_number text,
  p_college_id_path text,
  p_participant_user_id uuid,
  p_verification_token_hash text
)
returns table (id uuid, registration_code text, status public.registration_status,
               amount_paise integer, reservation_expires_at timestamptz)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_event public.events%rowtype;
  v_registration public.registrations%rowtype;
  v_otp_id uuid;
  v_email text := lower(btrim(p_email));
begin
  select * into v_event from public.events
  where id = p_event_id and is_published and registration_open
  for update;
  if not found then raise exception 'EVENT_CLOSED'; end if;

  update public.registrations
  set status = 'CANCELLED', reservation_expires_at = null
  where event_id = p_event_id and status = 'PENDING'
    and (reservation_expires_at is null or reservation_expires_at <= now());

  if exists (
    select 1 from public.registrations r
    where r.event_id = p_event_id and lower(r.email) = v_email
      and r.status in ('PENDING', 'CONFIRMED')
  ) then raise exception 'DUPLICATE_REGISTRATION'; end if;

  if v_event.capacity is not null and (
    select count(*) from public.registrations r
    where r.event_id = p_event_id
      and (r.status = 'CONFIRMED' or (r.status = 'PENDING' and r.reservation_expires_at > now()))
  ) >= v_event.capacity then raise exception 'EVENT_FULL'; end if;

  update public.email_otps
  set verification_token_consumed_at = now()
  where lower(email) = v_email
    and verification_token_hash = p_verification_token_hash
    and verified_at is not null
    and verification_token_expires_at > now()
    and verification_token_consumed_at is null
  returning id into v_otp_id;
  if v_otp_id is null then raise exception 'OTP_VERIFICATION_EXPIRED'; end if;

  insert into public.registrations (
    participant_user_id, event_id, full_name, email, phone, department, year_of_study, portfolio_preference,
    institution_type, institution_name, srm_registration_number, college_id_path,
    email_verified_at, amount_paise, status, reservation_expires_at
  ) values (
    p_participant_user_id, p_event_id, btrim(p_full_name), v_email, btrim(p_phone),
    nullif(btrim(p_department), ''), p_year_of_study, nullif(btrim(p_portfolio_preference), ''),
    p_institution_type, btrim(p_institution_name),
    p_srm_registration_number, p_college_id_path, now(), v_event.fee_paise,
    'PENDING', now() + interval '15 minutes'
  ) returning * into v_registration;

  return query select v_registration.id, v_registration.registration_code,
    v_registration.status, v_registration.amount_paise, v_registration.reservation_expires_at;
end;
$$;
revoke all on function public.create_pending_registration(uuid, text, text, text, text, smallint, text, public.institution_type, text, text, text, uuid, text)
  from public, anon, authenticated;
grant execute on function public.create_pending_registration(uuid, text, text, text, text, smallint, text, public.institution_type, text, text, text, uuid, text)
  to service_role;
