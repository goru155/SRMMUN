# Supabase backend setup

## Connect the frontend

1. Create a Supabase project.
2. Copy its Project URL and publishable key (or legacy anon key) into `.env.local` as `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
3. Never put a `service_role` / secret key or Razorpay secret in a `VITE_*` variable.

The frontend client is in `src/services/supabase.ts`; public event/settings reads are in `src/services/public-data.ts`.

The pinned `@supabase/supabase-js` dependency in `package.json` is the browser SDK used by that client. `package-lock.json` records the exact dependency tree so teammates install the same versions; JSON files do not support comments.

## Apply schema and create storage buckets

Use Supabase CLI after installing it and linking the project, or paste the migration contents into the SQL editor in filename order:

1. `migrations/202612030001_initial_schema.sql`
2. `migrations/202612030002_rls_policies.sql`
3. `migrations/20261207091319_storage_buckets.sql`
4. `migrations/20261207091716_storage_write_lockdown.sql`
5. `migrations/20261207092011_storage_write_policies.sql`
6. `migrations/20261207092114_move_staff_helpers_private.sql`
7. `migrations/20261207103119_milestone4_registration.sql`
8. `migrations/20261207103739_milestone4_college_id_pdf.sql`
9. `migrations/20261207111756_contact_enquiry_rate_limits.sql`
10. `migrations/20261207113100_registration_name_only_fee_tbd.sql`
11. `migrations/20261209123000_fix_registration_id_ambiguity.sql`

This creates `fest-public` (public images and PDFs, up to 10 MB) and `college-ids` (private images, up to 5 MB). Browser clients can read public assets but cannot upload, edit, or delete objects. Per the organizer's updated rule, non-SRM registration now asks for the college name only and does not require a College ID upload; the private bucket is retained for possible later staff workflows.

## Edge Function secrets

Set the following with Supabase Function secrets; do not commit them:

- `RESEND_API_KEY`
- `OTP_FROM_EMAIL`
- `APP_ORIGIN`
- `ENQUIRY_TO_EMAIL`

Supabase automatically supplies `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to Edge Functions. Do not add the service-role key to the frontend or source files. Set the three Resend-related values above to send OTPs and team enquiry notifications; `APP_ORIGIN` must match the website origin (for local development, `http://localhost:5173`).

Deploy `get-registration-config`, `send-email-otp`, `verify-email-otp`, `create-registration`, and `submit-contact-enquiry` after the migration. Registration is open only for published events with `registration_open = true`; an undecided fee may remain `NULL`, but payment must stay disabled until a fee is set. Razorpay order/verification/webhook functions are not implemented yet.

## First staff account

Public sign-up is not part of the staff UI. Create the initial staff user in Supabase Dashboard → Authentication → Users, then run this once in the SQL Editor, replacing the name and email:

```sql
insert into public.profiles (id, full_name, email, role)
select id, 'Your Name', email, 'SUPER_ADMIN'::public.staff_role
from auth.users
where lower(email) = lower('you@example.com');
```

Only accounts with a matching `profiles` row can sign in to `/admin`. Until staff provisioning is implemented, the project owner must create each staff user and profile manually. Do not add public profile sign-up.

## Participant credentials

The browser exchanges the one-time token hash returned by `verify-email-otp` for a standard Supabase Auth session. A short-lived registration verification token then authorizes one database-created pending registration. Keep that token in memory only; never store it in local storage. Staff profiles are blocked from participant registration and login.

The Milestone 4 migrations install atomic email/IP OTP throttling, five-attempt OTP verification, one active registration per event/email, a 15-minute unpaid seat hold, and contact-form rate limits. The database serializes registrations for each event to prevent two requests from overselling the last seat.
