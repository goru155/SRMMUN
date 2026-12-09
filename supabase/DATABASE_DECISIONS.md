# Database decisions still needed

These settings record organizer decisions and policies that still need confirmation.

1. **SRM number format and campus list — configured** — SRM numbers must match two uppercase letters followed by thirteen digits; the approved campus is `SRM IST Delhi Ncr Campus`. The registration row constraint keeps SRM number and non-SRM details mutually exclusive, and the Edge Function validates this rule.
2. **Non-SRM institution selection — configured** — free text; any institution may enter its college name.
3. **Duplicate registration policy — resolved** — one active registration per event and normalized email. PostgreSQL enforces this with a unique partial index; expired/cancelled registrations do not block a new attempt.
4. **Capacity policy — resolved** — a pending registration reserves one seat for 15 minutes. PostgreSQL serializes seat creation per event and excludes expired holds from capacity counts.
5. **Check-in scope** — confirm per-fest vs per-event before defining any multi-event pass model.
6. **Data retention and deletion** — define cleanup/retention for participant records, private IDs, OTPs, payments, webhook payload metadata, and audit records.
7. **Non-SRM eligibility — configured** — any institution may register by entering its college name as free text; a College ID upload is not required, per organizer direction. The private bucket remains available for possible later staff workflows.
8. **Fee — undecided** — event and pending-registration fee columns allow `NULL` until organizers set the price. Payment checkout must reject or remain unavailable while the fee is `NULL`.

## Milestone 4 delivery notes

- OTP codes are randomly generated, stored only as salted hashes, expire after five minutes, allow five attempts, and are limited to one send per email every 60 seconds plus ten sends per hashed IP per 15 minutes.
- Successful custom OTP verification establishes a normal Supabase Auth session. The service-role key and Resend key stay in Edge Function secrets and are never sent to the browser.
- Pending registrations copy the configured event fee when available and receive a 15-minute reservation deadline. If the fee is `NULL`, it remains unpriced; payment checkout must stay unavailable until organizers set a fee.
- Team email notifications for contact enquiries require `RESEND_API_KEY`, `OTP_FROM_EMAIL`, and `ENQUIRY_TO_EMAIL`. Enquiries are still stored if the notification settings are absent.
- Contact submissions are throttled to 3 per email and 20 per source IP per 15 minutes, with keyed hashes retained only in a private, self-cleaning limiter table; a hidden honeypot filters simple bots.
- The live project has the `SRMMUN` event published and open with no seat limit; its fee is intentionally `NULL` until organizers set the price.

## Important migration notes

- The included migrations are intended for a fresh Supabase project. If the earlier versions have already been applied to a database, these edited initial migrations will not be replayed automatically; write a follow-up migration or reset only a disposable development database.
- Run migrations in a Supabase development project and test each role (anon, participant, and each staff role) before production. The codebase currently has no local PostgreSQL/Supabase CLI available to execute that validation.
