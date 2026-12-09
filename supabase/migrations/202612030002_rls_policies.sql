-- Row-level security and role access for the client-facing Supabase API.
-- All registration/payment mutations remain Edge Function / trusted-server
-- operations. Do not grant direct INSERT/UPDATE policies to browser clients.
-- Public reads and staff reads are separate: visitors see published content,
-- while signed-in staff may also see drafts they are authorized to manage.

alter table public.profiles enable row level security;
alter table public.events enable row level security;
alter table public.event_schedule enable row level security;
alter table public.registrations enable row level security;
alter table public.email_otps enable row level security;
alter table public.payments enable row level security;
alter table public.participant_passes enable row level security;
alter table public.sponsors enable row level security;
alter table public.sponsor_placements enable row level security;
alter table public.advertisements enable row level security;
alter table public.announcements enable row level security;
alter table public.contact_enquiries enable row level security;
alter table public.site_settings enable row level security;
alter table public.registration_config enable row level security;
alter table public.audit_logs enable row level security;
alter table public.webhook_events enable row level security;

-- Helper predicates are SECURITY DEFINER to avoid recursive RLS when checking
-- a staffer's role in profiles. Fixed search_path + restricted execution are
-- essential for safe SECURITY DEFINER functions. A later migration moves these
-- helpers into the non-exposed private schema while preserving policy references.
create or replace function public.has_staff_role(allowed public.staff_role[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = any (allowed)
  );
$$;
revoke all on function public.has_staff_role(public.staff_role[]) from public, anon;
grant execute on function public.has_staff_role(public.staff_role[]) to authenticated;

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.profiles p where p.id = (select auth.uid()));
$$;
revoke all on function public.is_staff() from public, anon;
grant execute on function public.is_staff() to authenticated;

-- Grants make these tables reachable through Supabase's Data API; the policies
-- below still decide which rows each role can see.
grant select on public.events, public.event_schedule, public.sponsors,
  public.sponsor_placements, public.advertisements, public.announcements,
  public.site_settings to anon, authenticated;

create policy events_public_read on public.events
  for select to anon, authenticated using (is_published = true);
create policy events_staff_read on public.events
  for select to authenticated using (public.is_staff());
create policy events_content_staff_write on public.events
  for all to authenticated
  using (public.has_staff_role(array['SUPER_ADMIN','ADMIN','MARKETING_TEAM']::public.staff_role[]))
  with check (public.has_staff_role(array['SUPER_ADMIN','ADMIN','MARKETING_TEAM']::public.staff_role[]));

create policy schedule_public_read on public.event_schedule
  for select to anon, authenticated using (
    exists (select 1 from public.events e where e.id = event_id and e.is_published = true)
  );
create policy schedule_staff_read on public.event_schedule
  for select to authenticated using (public.is_staff());
create policy schedule_content_staff_write on public.event_schedule
  for all to authenticated
  using (public.has_staff_role(array['SUPER_ADMIN','ADMIN','MARKETING_TEAM']::public.staff_role[]))
  with check (public.has_staff_role(array['SUPER_ADMIN','ADMIN','MARKETING_TEAM']::public.staff_role[]));

create policy sponsors_public_read on public.sponsors
  for select to anon, authenticated using (is_active = true);
create policy sponsors_staff_read on public.sponsors
  for select to authenticated using (public.is_staff());
create policy sponsors_marketing_write on public.sponsors
  for all to authenticated
  using (public.has_staff_role(array['SUPER_ADMIN','ADMIN','MARKETING_TEAM']::public.staff_role[]))
  with check (public.has_staff_role(array['SUPER_ADMIN','ADMIN','MARKETING_TEAM']::public.staff_role[]));

create policy sponsor_placements_public_read on public.sponsor_placements
  for select to anon, authenticated using (
    exists (select 1 from public.sponsors s where s.id = sponsor_id and s.is_active = true)
  );
create policy sponsor_placements_staff_read on public.sponsor_placements
  for select to authenticated using (public.is_staff());
create policy sponsor_placements_marketing_write on public.sponsor_placements
  for all to authenticated
  using (public.has_staff_role(array['SUPER_ADMIN','ADMIN','MARKETING_TEAM']::public.staff_role[]))
  with check (public.has_staff_role(array['SUPER_ADMIN','ADMIN','MARKETING_TEAM']::public.staff_role[]));

create policy advertisements_public_read on public.advertisements
  for select to anon, authenticated using (
    is_active = true and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now())
  );
create policy advertisements_staff_read on public.advertisements
  for select to authenticated using (public.is_staff());
create policy advertisements_marketing_write on public.advertisements
  for all to authenticated
  using (public.has_staff_role(array['SUPER_ADMIN','ADMIN','MARKETING_TEAM']::public.staff_role[]))
  with check (public.has_staff_role(array['SUPER_ADMIN','ADMIN','MARKETING_TEAM']::public.staff_role[]));

create policy announcements_public_read on public.announcements
  for select to anon, authenticated using (published = true and published_at is not null and published_at <= now());
create policy announcements_staff_read on public.announcements
  for select to authenticated using (public.is_staff());
create policy announcements_content_staff_write on public.announcements
  for all to authenticated
  using (public.has_staff_role(array['SUPER_ADMIN','ADMIN','MARKETING_TEAM']::public.staff_role[]))
  with check (public.has_staff_role(array['SUPER_ADMIN','ADMIN','MARKETING_TEAM']::public.staff_role[]));

create policy site_settings_public_read on public.site_settings
  for select to anon, authenticated using (singleton = true);
create policy site_settings_staff_write on public.site_settings
  for all to authenticated
  using (public.has_staff_role(array['SUPER_ADMIN','ADMIN']::public.staff_role[]))
  with check (public.has_staff_role(array['SUPER_ADMIN','ADMIN']::public.staff_role[]));

-- Only staff may read/write staff profiles. Role changes should be performed
-- through a privileged provisioning function, not a self-service profile edit.
grant select on public.profiles to authenticated;
create policy profiles_staff_read on public.profiles
  for select to authenticated using (public.is_staff());
create policy profiles_super_admin_write on public.profiles
  for all to authenticated
  using (public.has_staff_role(array['SUPER_ADMIN']::public.staff_role[]))
  with check (public.has_staff_role(array['SUPER_ADMIN']::public.staff_role[]));

-- Participant access goes through a safe view that omits SRM numbers, private
-- storage paths, phone, and other data unnecessary to display their dashboard.
-- The view is security-invoker so underlying RLS still applies.
create view public.participant_dashboard
with (security_invoker = true)
as
select r.id as registration_id, r.registration_code, r.event_id, r.full_name,
       r.email, r.institution_type, r.institution_name,
       (r.college_id_path is not null) as college_id_uploaded,
       r.email_verified_at, r.amount_paise, r.status as registration_status,
       r.created_at, e.title as event_title, e.slug as event_slug,
       sched.venue, sched.starts_at, sched.ends_at,
       p.status as payment_status, p.amount_paise as payment_amount_paise,
       p.currency as payment_currency,
       p.created_at as payment_created_at,
       pass.qr_token, pass.checked_in, pass.checked_in_at
from public.registrations r
join public.events e on e.id = r.event_id
left join lateral (
  select pp.status, pp.amount_paise, pp.currency, pp.razorpay_order_id, pp.created_at
  from public.payments pp where pp.registration_id = r.id
  order by pp.created_at desc limit 1
) p on true
left join lateral (
  select es.venue, es.starts_at, es.ends_at
  from public.event_schedule es where es.event_id = r.event_id
  order by es.starts_at limit 1
) sched on true
left join public.participant_passes pass on pass.registration_id = r.id;
grant select on public.participant_dashboard to authenticated;

-- Grant participants only the registration columns their dashboard needs.
-- The direct SELECT surface deliberately omits phone, SRM number, private
-- College ID path, and internal participant identity linkage.
grant select (id, registration_code, event_id, full_name, email, institution_type,
  institution_name, email_verified_at, amount_paise, status, created_at)
  on public.registrations to authenticated;
create policy registrations_owner_read on public.registrations
  for select to authenticated using (participant_user_id = (select auth.uid()));
create policy registrations_staff_read on public.registrations
  for select to authenticated using (public.has_staff_role(array['SUPER_ADMIN','ADMIN','REGISTRATION_TEAM','FINANCE_TEAM']::public.staff_role[]));
create policy registrations_admin_write on public.registrations
  for update to authenticated
  using (public.has_staff_role(array['SUPER_ADMIN','ADMIN','REGISTRATION_TEAM']::public.staff_role[]))
  with check (public.has_staff_role(array['SUPER_ADMIN','ADMIN','REGISTRATION_TEAM']::public.staff_role[]));

-- The dashboard view needs only these participant-safe payment fields. Finance
-- tooling uses a separately authorized server path for processor internals.
grant select (registration_id, status, amount_paise, currency, created_at)
  on public.payments to authenticated;
create policy payments_staff_read on public.payments
  for select to authenticated using (public.has_staff_role(array['SUPER_ADMIN','ADMIN','REGISTRATION_TEAM','FINANCE_TEAM']::public.staff_role[]));
create policy payments_finance_write on public.payments
  for update to authenticated
  using (public.has_staff_role(array['SUPER_ADMIN','FINANCE_TEAM']::public.staff_role[]))
  with check (public.has_staff_role(array['SUPER_ADMIN','FINANCE_TEAM']::public.staff_role[]));

grant select (registration_id, qr_token, checked_in, checked_in_at)
  on public.participant_passes to authenticated;
create policy passes_staff_read on public.participant_passes
  for select to authenticated using (public.has_staff_role(array['SUPER_ADMIN','ADMIN','REGISTRATION_TEAM']::public.staff_role[]));

-- QR tokens should be obtained from the safe dashboard view for the owner.
-- Marketing users receive no access to participant, payment, or pass tables.

grant select on public.contact_enquiries to authenticated;
create policy enquiries_staff_read on public.contact_enquiries
  for select to authenticated using (public.has_staff_role(array['SUPER_ADMIN','ADMIN','MARKETING_TEAM']::public.staff_role[]));
create policy enquiries_staff_update on public.contact_enquiries
  for update to authenticated
  using (public.has_staff_role(array['SUPER_ADMIN','ADMIN','MARKETING_TEAM']::public.staff_role[]))
  with check (public.has_staff_role(array['SUPER_ADMIN','ADMIN','MARKETING_TEAM']::public.staff_role[]));

grant select on public.audit_logs to authenticated;
create policy audit_logs_super_admin_read on public.audit_logs
  for select to authenticated using (public.has_staff_role(array['SUPER_ADMIN']::public.staff_role[]));

-- OTPs, registration_config, and webhook_events have no browser grants/policies;
-- Edge Functions using server credentials perform all related operations.

-- Storage buckets are created by later migrations. Private ID access stays
-- closed until a trusted, role-checked signed-URL function is in place.
-- Revokes remove grants owned by this migration role; Storage's managed table
-- owner may retain its own grants, so later policies explicitly block browser writes.
-- Expected buckets:
--   fest-public (public bucket): approved banners/logos/ads only.
--   college-ids (private bucket): participant identity documents.
revoke all on storage.objects from anon, authenticated;
