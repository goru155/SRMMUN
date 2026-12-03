-- Initial Supabase/PostgreSQL schema for the college cultural fest platform.
-- Apply through Supabase migrations. This migration intentionally does not
-- install extensions or create Auth users; Supabase manages auth.users.

create extension if not exists pgcrypto with schema extensions;

create type public.institution_type as enum ('SRM', 'NON_SRM');
create type public.registration_status as enum ('PENDING', 'CONFIRMED', 'FAILED', 'CANCELLED', 'REFUNDED');
create type public.payment_status as enum ('CREATED', 'AUTHORIZED', 'CAPTURED', 'FAILED', 'REFUNDED');
create type public.staff_role as enum ('SUPER_ADMIN', 'ADMIN', 'REGISTRATION_TEAM', 'FINANCE_TEAM', 'MARKETING_TEAM');

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null,
  role public.staff_role not null default 'REGISTRATION_TEAM',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_email_not_blank check (btrim(email) <> ''),
  constraint profiles_name_not_blank check (btrim(full_name) <> '')
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  description text not null default '',
  category text not null,
  banner_image_path text,
  rules text,
  eligibility text,
  team_size_min integer,
  team_size_max integer,
  fee_paise integer not null default 0,
  capacity integer,
  registration_open boolean not null default false,
  is_published boolean not null default false,
  is_featured boolean not null default false,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint events_title_not_blank check (btrim(title) <> ''),
  constraint events_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  constraint events_fee_nonnegative check (fee_paise >= 0),
  constraint events_capacity_positive check (capacity is null or capacity > 0),
  constraint events_team_size_valid check (
    (team_size_min is null and team_size_max is null)
    or (team_size_min is not null and team_size_max is not null and team_size_min > 0 and team_size_max >= team_size_min)
  )
);

create table public.event_schedule (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  venue text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint event_schedule_time_valid check (ends_at > starts_at),
  constraint event_schedule_venue_not_blank check (btrim(venue) <> '')
);

create table public.email_otps (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  otp_hash text not null,
  expires_at timestamptz not null,
  attempt_count smallint not null default 0,
  verified_at timestamptz,
  verification_token_hash text,
  verification_token_expires_at timestamptz,
  rate_limit_meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint email_otps_email_not_blank check (btrim(email) <> ''),
  constraint email_otps_hash_not_blank check (btrim(otp_hash) <> ''),
  constraint email_otps_attempts_valid check (attempt_count between 0 and 5),
  constraint email_otps_expiry_valid check (expires_at > created_at)
);

create index email_otps_email_created_idx on public.email_otps (lower(email), created_at desc);
create index email_otps_expiry_idx on public.email_otps (expires_at);

create table public.registrations (
  id uuid primary key default gen_random_uuid(),
  registration_code text not null unique default ('FEST-' || upper(encode(gen_random_bytes(6), 'hex'))),
  participant_user_id uuid references auth.users(id) on delete set null,
  event_id uuid not null references public.events(id) on delete restrict,
  full_name text not null,
  email text not null,
  phone text not null,
  department text,
  year_of_study smallint,
  institution_type public.institution_type not null,
  institution_name text not null,
  -- Format validation is intentionally not hard-coded until organizers confirm it.
  srm_registration_number text,
  college_id_path text,
  email_verified_at timestamptz,
  amount_paise integer not null,
  status public.registration_status not null default 'PENDING',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint registrations_code_not_blank check (btrim(registration_code) <> ''),
  constraint registrations_name_not_blank check (btrim(full_name) <> ''),
  constraint registrations_email_not_blank check (btrim(email) <> ''),
  constraint registrations_phone_not_blank check (btrim(phone) <> ''),
  constraint registrations_institution_not_blank check (btrim(institution_name) <> ''),
  constraint registrations_amount_nonnegative check (amount_paise >= 0),
  constraint registrations_year_valid check (year_of_study is null or year_of_study between 1 and 10),
  constraint registrations_institution_fields check (
    (institution_type = 'SRM' and college_id_path is null)
    or
    (institution_type = 'NON_SRM' and nullif(btrim(college_id_path), '') is not null and srm_registration_number is null)
  )
);

create index registrations_event_id_idx on public.registrations (event_id);
create index registrations_participant_user_id_idx on public.registrations (participant_user_id);
create index registrations_status_idx on public.registrations (status);
create index registrations_email_idx on public.registrations (lower(email));
create index registrations_created_at_idx on public.registrations (created_at desc);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  registration_id uuid not null references public.registrations(id) on delete restrict,
  razorpay_order_id text not null unique,
  razorpay_payment_id text unique,
  amount_paise integer not null,
  currency text not null default 'INR',
  status public.payment_status not null default 'CREATED',
  -- Never expose this internal verification metadata through participant views.
  signature_verification_meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint payments_amount_nonnegative check (amount_paise >= 0),
  constraint payments_currency_inr check (currency = 'INR'),
  constraint payments_order_not_blank check (btrim(razorpay_order_id) <> '')
);

create index payments_registration_id_idx on public.payments (registration_id);
create index payments_status_idx on public.payments (status);
create index payments_created_at_idx on public.payments (created_at desc);

create table public.participant_passes (
  id uuid primary key default gen_random_uuid(),
  registration_id uuid not null unique references public.registrations(id) on delete restrict,
  qr_token text not null unique default encode(gen_random_bytes(32), 'hex'),
  checked_in boolean not null default false,
  checked_in_at timestamptz,
  checked_in_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint participant_passes_checkin_consistent check (
    (checked_in = false and checked_in_at is null)
    or (checked_in = true and checked_in_at is not null)
  )
);

create table public.sponsors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  logo_path text,
  website_url text,
  description text not null default '',
  tier text not null,
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sponsors_name_not_blank check (btrim(name) <> ''),
  constraint sponsors_tier_not_blank check (btrim(tier) <> '')
);

create table public.sponsor_placements (
  id uuid primary key default gen_random_uuid(),
  sponsor_id uuid not null references public.sponsors(id) on delete cascade,
  placement text not null,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  constraint sponsor_placements_placement_not_blank check (btrim(placement) <> '')
);

create table public.advertisements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  image_path text not null,
  destination_url text,
  placement text not null,
  starts_at timestamptz,
  ends_at timestamptz,
  is_active boolean not null default false,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint advertisements_dates_valid check (starts_at is null or ends_at is null or ends_at > starts_at),
  constraint advertisements_title_not_blank check (btrim(title) <> '')
);

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  content text not null,
  published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint announcements_title_not_blank check (btrim(title) <> '')
);

create table public.contact_enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  subject text not null,
  message text not null,
  enquiry_type text not null default 'GENERAL',
  status text not null default 'NEW',
  assigned_to uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint contact_enquiries_fields_not_blank check (
    btrim(name) <> '' and btrim(email) <> '' and btrim(subject) <> '' and btrim(message) <> ''
  )
);

create table public.site_settings (
  id uuid primary key default gen_random_uuid(),
  singleton boolean not null default true unique check (singleton),
  fest_name text not null default 'College Cultural Fest',
  edition text,
  tagline text not null default '',
  event_date timestamptz,
  venue text not null default '',
  registration_open boolean not null default false,
  contact_email text,
  contact_phone text,
  whatsapp_url text,
  social_links jsonb not null default '{}'::jsonb,
  homepage_content jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint site_settings_fest_name_not_blank check (btrim(fest_name) <> '')
);

-- Registration validation knobs live in the database so campus/format rules
-- can be set after organizer confirmation without changing application logic.
create table public.registration_config (
  id boolean primary key default true check (id),
  srm_registration_regex text,
  srm_institutions text[] not null default '{}',
  non_srm_institution_mode text not null default 'FREE_TEXT'
    check (non_srm_institution_mode in ('FREE_TEXT', 'SEARCHABLE_LIST')),
  non_srm_institutions text[] not null default '{}',
  college_id_max_bytes integer not null default 5242880 check (college_id_max_bytes > 0),
  college_id_allow_pdf boolean not null default false,
  updated_at timestamptz not null default now()
);
insert into public.registration_config (id) values (true);

insert into public.site_settings (singleton) values (true);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_profile_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint audit_logs_action_not_blank check (btrim(action) <> ''),
  constraint audit_logs_entity_not_blank check (btrim(entity_type) <> '')
);

create index audit_logs_created_at_idx on public.audit_logs (created_at desc);
create index audit_logs_actor_profile_id_idx on public.audit_logs (actor_profile_id);

create table public.webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider_event_id text not null unique,
  event_type text not null,
  processing_status text not null default 'RECEIVED',
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  constraint webhook_events_provider_id_not_blank check (btrim(provider_event_id) <> ''),
  constraint webhook_events_type_not_blank check (btrim(event_type) <> '')
);

create index webhook_events_status_received_idx on public.webhook_events (processing_status, received_at);

-- Keep mutable records timestamped consistently.
create trigger profiles_set_updated_at before update on public.profiles for each row execute function public.set_updated_at();
create trigger events_set_updated_at before update on public.events for each row execute function public.set_updated_at();
create trigger event_schedule_set_updated_at before update on public.event_schedule for each row execute function public.set_updated_at();
create trigger registrations_set_updated_at before update on public.registrations for each row execute function public.set_updated_at();
create trigger payments_set_updated_at before update on public.payments for each row execute function public.set_updated_at();
create trigger sponsors_set_updated_at before update on public.sponsors for each row execute function public.set_updated_at();
create trigger advertisements_set_updated_at before update on public.advertisements for each row execute function public.set_updated_at();
create trigger announcements_set_updated_at before update on public.announcements for each row execute function public.set_updated_at();
create trigger contact_enquiries_set_updated_at before update on public.contact_enquiries for each row execute function public.set_updated_at();
create trigger site_settings_set_updated_at before update on public.site_settings for each row execute function public.set_updated_at();
