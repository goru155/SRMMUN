# Database decisions still needed

These are intentionally unresolved in the project requirements. The schema keeps them configurable or leaves enforcement to a later trusted database function until organizers confirm the policy.

1. **SRM number format and campus list** — `registration_config` stores the regex and accepted institutions. The registration row constraint only enforces that the field is absent for non-SRM records; server-side validation must require and check it for SRM before registration/payment.
2. **Non-SRM institution selection** — `registration_config.non_srm_institution_mode` supports free text or a maintained list.
3. **Duplicate registration policy** — decide whether one email can register once per event or more than once. Add the corresponding normalized unique index only after confirmation.
4. **Capacity policy** — decide whether pending checkouts reserve capacity and for how long. Enforce the decision in an atomic Postgres function/RPC; the `events.capacity` column alone does not prevent overselling.
5. **Check-in scope** — confirm per-fest vs per-event before defining any multi-event pass model.
6. **Data retention and deletion** — define cleanup/retention for participant records, private IDs, OTPs, payments, webhook payload metadata, and audit records.
7. **Storage setup** — create `fest-public` and `college-ids` buckets in Supabase Dashboard/CLI. The migration keeps browser access to storage objects revoked; implement public asset reads and short-lived, audited College ID previews through controlled Edge Functions.

## Important migration notes

- The included migrations are intended for a fresh Supabase project. If the earlier versions have already been applied to a database, these edited initial migrations will not be replayed automatically; write a follow-up migration or reset only a disposable development database.
- Run migrations in a Supabase development project and test each role (anon, participant, and each staff role) before production. The codebase currently has no local PostgreSQL/Supabase CLI available to execute that validation.
