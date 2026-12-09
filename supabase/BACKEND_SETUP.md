# Supabase backend setup

## Connect the frontend

1. Create a Supabase project.
2. Copy its Project URL and publishable key (or legacy anon key) into `.env.local` as `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
3. Never put a `service_role` / secret key or Razorpay secret in a `VITE_*` variable.

The frontend client is in `src/services/supabase.ts`; public event/settings reads are in `src/services/public-data.ts`.

## Apply schema and create storage buckets

Use Supabase CLI after installing it and linking the project, or paste the migration contents into the SQL editor in filename order:

1. `migrations/202612030001_initial_schema.sql`
2. `migrations/202612030002_rls_policies.sql`

Create two buckets in Storage: `fest-public` (public assets only) and `college-ids` (private). Keep College ID access behind staff-authorized signed URL Edge Functions. The migrations revoke direct browser access to Storage objects.

## Edge Function secrets

Set the following with Supabase Function secrets; do not commit them:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `RESEND_API_KEY`
- `OTP_FROM_EMAIL`
- `APP_ORIGIN`

Deploy `send-email-otp`, `verify-email-otp`, and `create-registration` after applying migrations. Configure Supabase Auth email OTP for participant dashboard sign-in separately. Razorpay order/verification/webhook functions are not implemented yet.

## Important current limitation

`create-registration` calls an atomic `create_pending_registration` Postgres RPC. That RPC is intentionally not included until organizers confirm duplicate-registration and pending-capacity reservation/expiry rules. The function will fail closed until the RPC is added. The OTP verification token is a short-lived bearer credential; keep it in memory during registration and do not store it in local storage. The current OTP sender/verification functions are scaffolding and need security review plus rate-limit hardening before public use.
