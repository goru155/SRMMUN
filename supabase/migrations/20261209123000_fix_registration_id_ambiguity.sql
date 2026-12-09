-- Fix PL/pgSQL name ambiguity in the registration RPC.
-- The function returns a table with an output column named `id`, so every
-- table reference to an `id` column must be qualified with its table alias.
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
returns table (
  id uuid,
  registration_code text,
  status public.registration_status,
  amount_paise integer,
  reservation_expires_at timestamptz
)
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
  -- Lock the selected event so capacity checks and seat reservations serialize.
  select e.* into v_event
  from public.events as e
  where e.id = p_event_id and e.is_published and e.registration_open
  for update;
  if not found then raise exception 'EVENT_CLOSED'; end if;

  -- Expired pending reservations no longer count against event capacity.
  update public.registrations as r
  set status = 'CANCELLED', reservation_expires_at = null
  where r.event_id = p_event_id and r.status = 'PENDING'
    and (r.reservation_expires_at is null or r.reservation_expires_at <= now());

  -- Enforce one active registration per event and email.
  if exists (
    select 1 from public.registrations as r
    where r.event_id = p_event_id and lower(r.email) = v_email
      and r.status in ('PENDING', 'CONFIRMED')
  ) then raise exception 'DUPLICATE_REGISTRATION'; end if;

  -- Do not reserve a seat when the configured event capacity is already full.
  if v_event.capacity is not null and (
    select count(*) from public.registrations as r
    where r.event_id = p_event_id
      and (r.status = 'CONFIRMED' or (r.status = 'PENDING' and r.reservation_expires_at > now()))
  ) >= v_event.capacity then raise exception 'EVENT_FULL'; end if;

  -- Consume this verified token exactly once; qualify `id` to avoid colliding
  -- with this function's returned `id` column.
  update public.email_otps as o
  set verification_token_consumed_at = now()
  where lower(o.email) = v_email
    and o.verification_token_hash = p_verification_token_hash
    and o.verified_at is not null
    and o.verification_token_expires_at > now()
    and o.verification_token_consumed_at is null
  returning o.id into v_otp_id;
  if v_otp_id is null then raise exception 'OTP_VERIFICATION_EXPIRED'; end if;

  -- Create the pending registration and hold its seat for 15 minutes.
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
