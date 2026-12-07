# Product Requirements Document (PRD) — College Cultural Fest Website & Operations Platform

> **Source Reference:** Consolidated from [College_Cultural_Fest_Website_Requirements_Blueprint_Final.docx](./College_Cultural_Fest_Website_Requirements_Blueprint_Final.docx) (prepared 2 December 2026) and [ARCHITECTURE_AND_FLOW_DESIGN.md](./ARCHITECTURE_AND_FLOW_DESIGN.md).  
> **Purpose:** Complete milestone-by-milestone requirements and step-by-step execution guide for designing, building, testing, and launching the platform.

---

## 1. Product Vision, Scope & Constraints

### 1.1 Product Vision
Build a visually distinctive, responsive, reusable cultural-fest web platform that:
- Promotes the festival through an immersive public website (referencing [Unorouter on Dribbble](https://dribbble.com/shots/27921113-Unorouter) as visual/motion direction, not a literal template).
- Enables smooth mobile-first event discovery and **passwordless individual paid registration** (no pre-created password account required to register).
- Includes a **Participant Dashboard** (`/dashboard`, accessed via Email OTP login on `/login`) where registered participants can view their registration details, payment status, and QR entry pass (**exact UI/display format to be decided during Milestone 2**).
- Enforces **institution-based branching (`SRM` vs `NON_SRM`)**, **private college ID collection** for non-SRM participants, and **mandatory Email OTP verification** prior to payment.
- Processes payments reliably via **Razorpay**, issues a unique registration code and an **opaque QR entry pass**, and sends email confirmations.
- Provides a full **role-based Admin Dashboard** to manage events, registrations, payments, sponsors, advertisements, announcements, enquiries, site settings, and single-use QR check-in without touching source code.

### 1.2 Target Scale & Budget Constraints
| Parameter | Specification |
| :--- | :--- |
| **Expected Registrations** | Below 500 |
| **Registration Model** | Individual registration without pre-signup; Email OTP links participant identity for **Participant Dashboard** access |
| **Participant Dashboard** | Included in core website (`/login`, `/dashboard`); backend/RLS architecture fixed now, UI display format decided in Milestone 2 |
| **Infrastructure Budget** | Near **₹0 fixed cost** using free tiers (Cloudflare Pages `.pages.dev` + Supabase Free + GitHub), excluding Razorpay transaction fees/taxes and email provider limits |
| **Frontend Stack** | React + Vite + TypeScript + Tailwind CSS + **Anime.js** (primary JS animation engine) |
| **Backend Stack** | Supabase (PostgreSQL + RLS, Auth for staff + passwordless participant OTP sessions, Public & Private Storage, Edge Functions) |
| **Payments** | Razorpay Standard Checkout + Webhooks |

### 1.3 Global Non-Functional Requirements
- **Security:** RLS enabled on every Supabase table; zero service-role or Razorpay secrets in frontend code; server-authoritative pricing (`paise`), capacity, OTP, payment verification, and RBAC.
- **Accessibility & Motion:** Respect `prefers-reduced-motion`; never hide essential content behind animations; never block navigation, registration, or payment with loading/intro animations; maintain accessible touch targets and keyboard navigation.
- **Data Integrity:** All currency values stored in **integer `paise`** (INR); all timestamps stored in **UTC** and displayed in the event's local timezone; UUID primary keys on all tables.
- **Reusability:** All fest branding, events, schedules, sponsors, ads, and notices must be stored in the database and editable via Admin.

---

## 2. Pre-Development Checklist: Organizer Inputs & Deferred Decisions

Before finalizing validation rules and production content, track and confirm these items with the organizing team. **Do not hardcode assumptions** where the blueprint marks an item as pending.

### 2.1 Explicitly Deferred Development Decisions (Addendum §8)
| **Decision** | **What Must Be Confirmed** | **Engineering Rule Until Confirmed** |
| :--- | :--- | :--- |
| **1. SRM Registration-Number Convention** | Official length, allowed characters, prefixes, and campus-specific variations | Build validation as a **configurable rule** (client + server). **Do not** assume 15 characters or any hardcoded pattern. |
| **2. Institution Selection & SRM Campus List** | Which SRM campuses/institutions count as `SRM`, and whether `NON_SRM` institution input is free text, searchable select, or curated list | Build `institution_type` (`SRM` \| `NON_SRM`) cleanly and keep the SRM campus list & non-SRM input mode configurable. |
| **3. Participant Dashboard Display Format** | Exact visual layout, field grouping, card/table style, and receipt/pass presentation on `/dashboard` | Build the backend data contract, auth, and RLS now; finalize the UI format with the organizer/you during **Milestone 2 (UI Milestone)**. |

### 2.2 General Organizer Inputs Required Before Launch (§2 & §17)
- Official fest name, edition/year, logo, visual identity, dates, opening/closing times, and venue address.
- Final event catalog: titles, slugs, descriptions, categories, rules, eligibility, optional team-size info, fees (INR), capacities, schedules, and organizer contacts.
- Policy confirmations:
  - Single-event registration vs. all-access pass; whether one person can register for multiple events (determines unique `(event_id, lower(email))` constraint).
  - Whether check-in is **per-fest** or **per-individual-event**.
  - Pending-registration expiry duration and whether capacity is reserved during checkout.
  - Refund, cancellation, transfer, and payment-failure policies.
  - Data retention/deletion policy and privacy notice approver.
- Commercial & operational setup:
  - Razorpay merchant account owner, KYC completion, settlement bank account, and finance approver.
  - Transactional email provider account and verified sender identity.
  - Sponsor tiers, approved logos, descriptions, URLs, and advertisement slot/campaign commitments.
  - Official contact email, phone/WhatsApp link, social links, and initial staff/admin list with role assignments.

---

## 3. Milestone-by-Milestone Requirements & Stepwise Execution Plan

> **Execution Rule (Blueprint §15):** Complete, test, and verify each milestone before moving to the next.

---

### Milestone 1: Foundation & Project Scaffolding
**Goal:** Establish the repository, tooling, folder architecture, design tokens, layouts, and routing shell.

#### Stepwise Tasks
1. **Step 1.1 — Initialize Repository & Toolchain**
   - Create a GitHub repository and initialize a **Vite + React + TypeScript** project.
   - Install and configure **Tailwind CSS** and **Anime.js** (do **not** install GSAP or Motion for React).
   - Add `.gitignore` (ensuring `.env`, `.env.local`, and secrets are excluded) and `.env.example` containing only safe placeholder keys (public Supabase URL/anon key, public Razorpay Key ID—never secret keys).
2. **Step 1.2 — Create Standard Folder Structure**
   - Set up the blueprint directories:
     - `public/` (`images/`, `fonts/`, `icons/`, `robots.txt`)
     - `src/assets/`, `src/animations/`, `src/components/{common,layout,home,events,registration,dashboard,admin}/`
     - `src/pages/{public,participant,admin}/`, `src/hooks/`, `src/services/`, `src/types/`, `src/lib/`
     - `supabase/{migrations,functions}/` and `supabase/config.toml`
3. **Step 1.3 — Define Design Tokens & Layout Shells**
   - Configure Tailwind theme tokens (typography scale, color palette, spacing, breakpoints) aligned with an experimental editorial cultural-fest identity.
   - Build `MainLayout` (responsive Navbar with Register & Participant Dashboard/Login links, Footer with social/contact placeholders), `ParticipantLayout`, and `AdminLayout` (sidebar navigation shell).
   - Build common UI primitives (`Button`, `Loader`, `Modal`) with accessible focus states, touch targets, and CSS/Tailwind hover transitions.
4. **Step 1.4 — Configure Application Routing**
   - Wire client-side routes:
     - Public: `/`, `/about`, `/events`, `/events/:slug`, `/schedule`, `/sponsors`, `/register`, `/payment`, `/confirmation`, `/contact`, `/faq`
     - Participant: `/login` (Email OTP sign-in), `/dashboard` (Participant Dashboard, guarded for authenticated participants)
     - Admin: `/admin/login`, `/admin/*` (with route guard placeholder for Milestone 6).

#### Milestone 1 Acceptance Criteria
- [ ] `npm run build` succeeds cleanly with zero TypeScript errors.
- [ ] All 15 routes (public, participant, and admin shells) resolve without broken layouts on mobile, tablet, and desktop viewports.

---

### Milestone 2: Public & Participant Website UI + Anime.js Motion System
**Goal:** Build all public-facing pages and the Participant Dashboard UI (finalizing the dashboard's visual display format in this milestone) with responsive, accessible UI and purposeful Anime.js motion.

#### Stepwise Tasks
1. **Step 2.1 — Build Scoped Anime.js Motion Helpers**
   - Implement reusable animation helpers in `src/animations/` using Anime.js's React/scoped lifecycle pattern so animations clean up on unmount.
   - Restrict animations to GPU-friendly properties (`transform`, `opacity`, SVG line/detail reveals) and avoid layout-thrashing properties.
   - Implement `prefers-reduced-motion` detection so essential content is always immediately visible and usable without animation.
   - *(Optional only if justified)* Evaluate Lenis for smooth scrolling and Three.js for a hero accent—only keep them if mobile performance and keyboard/anchor accessibility remain uncompromised.
2. **Step 2.2 — Build Homepage (`/`)**
   - **Hero Section:** Oversized animated title, fest edition/tagline, date/venue, and prominent **Register Now** and **Explore Events** CTAs.
   - **Live Countdown:** Accessible countdown component driven by `site_settings` event date.
   - **Content Sections:** Fest introduction, featured events & categories, optional guest/speaker spotlight, sponsor logo showcase, lazy-loaded promotional banners/video, latest announcements/notices, and full footer.
3. **Step 2.3 — Build About (`/about`), Events (`/events`), and Event Details (`/events/:slug`)**
   - `/about`: Fest overview, theme, objectives, college/organizer details.
   - `/events`: Category filters, event cards showing image, title, short description, fee, registration open/closed badge, and capacity availability, sorted by admin `display_order` / `is_featured`.
   - `/events/:slug`: Full description, rules, eligibility, team-size info (if applicable), venue, schedule slot, fee, remaining capacity, organizer contact, and direct **Register** CTA.
4. **Step 2.4 — Build Schedule (`/schedule`), Sponsors (`/sponsors`), FAQ (`/faq`), and Contact (`/contact`)**
   - `/schedule`: Timetable grouped by date/time and venue.
   - `/sponsors`: Tiered sponsor showcase (title, presenting, gold, silver, media/knowledge partner), clickable sponsor profiles/links, advertisement banner slots (supporting campaign dates/placement without obstructing registration), plus sponsorship enquiry CTA/proposal download link.
   - `/faq`: Structured accordion covering registration, OTP, payment, venue, rules, and refund/cancellation policies.
   - `/contact`: General & sponsorship enquiry form (name, email, subject, enquiry type, message) with client validation, plus official email, phone/WhatsApp link, social links, and venue/map section.
5. **Step 2.5 — Finalize Format & Build Participant Dashboard UI (`/login` & `/dashboard`)**
   - `/login`: Clean passwordless Email OTP login form for returning participants.
   - `/dashboard`: **Confirm the exact visual layout and display format with you in this milestone**, then build the UI bound to typed participant view-models:
     - Registration summary (registration code, status, institution type/name, SRM registration number or non-SRM College ID upload status, email verification badge).
     - Event & schedule details (title, venue, start/end time).
     - Payment status & receipt summary (`amount_paise`, currency, order ID, status, retry CTA if `PENDING`/`FAILED`).
     - Confirmed QR entry pass (`qr_token` rendered as QR code + printable/downloadable pass) and check-in status.

#### Milestone 2 Acceptance Criteria
- [ ] All public routes and the Participant Dashboard (`/login`, `/dashboard`) render cleanly across mobile, tablet, and desktop.
- [ ] Participant Dashboard display format is approved and matches the typed data contract.
- [ ] `prefers-reduced-motion` works without hiding content or breaking flows.
- [ ] No hover-only critical information; images, fonts, and media are optimized/lazy-loaded.
- [ ] No GSAP or Motion for React packages installed.

---

### Milestone 3: Backend Foundation (Supabase Schema, Auth, Storage & RLS)
**Goal:** Provision the relational database, staff authentication, public/private storage buckets, strict RLS policies, and Edge Function scaffolding.

#### Stepwise Tasks
1. **Step 3.1 — Initialize Supabase Project & Environment**
   - Create the Supabase project and link local CLI/migrations (`supabase/migrations/`).
   - Configure public env vars (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) for frontend; store `SUPABASE_SERVICE_ROLE_KEY` and third-party secrets strictly in Supabase Edge Function secrets.
2. **Step 3.2 — Write Database Schema Migrations**
   - Create tables with UUID primary keys, UTC `timestamptz`, integer `paise` money columns, foreign keys, check/unique constraints, indexes, and `updated_at` triggers:
     1. `profiles` (`id` FK → `auth.users`, `full_name`, `email`, `role`, `created_at`) — staff/admin only.
     2. `events` (`id`, `title`, `slug` unique, `description`, `category`, `banner_image`, `rules`, `fee_paise`, `capacity`, `registration_open`, `is_featured`, `display_order`, timestamps).
     3. `event_schedule` (`id`, `event_id` FK, `venue`, `starts_at`, `ends_at`).
     4. `registrations` (`id`, `registration_code` unique, `participant_user_id` nullable FK → `auth.users`, `event_id` FK, `full_name`, `email`, `phone`, `department`, `year_of_study`, `institution_type` CHECK `IN ('SRM','NON_SRM')`, `institution_name`, `srm_registration_number`, `college_id_path`, `email_verified_at`, `amount_paise`, `status` (`PENDING`, `CONFIRMED`, `FAILED`, `CANCELLED`, `REFUNDED`), `created_at`).
     5. `email_otps` (`id`, `email`, `otp_hash`, `expires_at`, `attempt_count`, `verified_at`, `rate_limit_meta`, `created_at`).
     6. `payments` (`id`, `registration_id` FK, `razorpay_order_id` unique, `razorpay_payment_id` unique when present, `amount_paise`, `currency`, `status`, `signature_verification_meta`, timestamps).
     7. `participant_passes` (`id`, `registration_id` unique FK, `qr_token` unique, `checked_in`, `checked_in_at`, `checked_in_by` FK → `profiles`).
     8. `sponsors` (`id`, `name`, `logo_path`, `website_url`, `description`, `tier`, `is_active`) & `sponsor_placements` (`id`, `sponsor_id` FK, `placement`, `display_order`, plus ad/banner campaign dates/URL fields if combined or in an `advertisements` table).
     9. `announcements` (`id`, `title`, `content`, `published`, `published_at`, `created_at`).
     10. `contact_enquiries` (`id`, `name`, `email`, `subject`, `message`, `enquiry_type`, `status`, `created_at`).
     11. `site_settings` (single row: fest title/name, tagline, event_date, venue, registration_open, contact details, `social_links` JSONB, `updated_at`).
     12. `audit_logs` (`id`, `actor_profile_id` FK, `action`, `entity_type`, `entity_id`, `metadata` JSONB, `created_at`).
     13. `webhook_events` (`id`, `provider_event_id` unique, `event_type`, `processing_status`, `received_at`, `processed_at`).
   - Add database indexes on `event_id`, `participant_user_id`, `registrations.status`, `email`, `registration_code`, `razorpay_order_id`, `razorpay_payment_id`, and filter timestamps.
   - Add DB check constraints enforcing institution-specific requirements (`NON_SRM` requires `college_id_path`; `SRM` requires `srm_registration_number` once convention is confirmed).
3. **Step 3.3 — Configure Supabase Auth & Storage Buckets**
   - Disable public **admin/staff** sign-up; keep staff accounts strictly in `profiles` (with MFA where supported). Configure passwordless **Email OTP** authentication for participants so their `auth.uid()` session stays strictly isolated from staff roles.
   - Create a **public** Storage bucket for approved event banners, sponsor logos, and ad banners.
   - Create a **private** Storage bucket for non-SRM `college_id_path` uploads (no public URL access; access strictly via authenticated/authorized signed URLs).
4. **Step 3.4 — Implement Row Level Security (RLS) Policies**
   - Enable RLS on **all** tables.
   - Anonymous (`anon`) role: `SELECT` only on published `events`, `event_schedule`, active `sponsors`/`sponsor_placements`, published `announcements`, and `site_settings`. Zero direct access to `registrations`, `payments`, `participant_passes`, `email_otps`, `contact_enquiries`, `profiles`, `audit_logs`, `webhook_events`.
   - Participant sessions (`authenticated` with no staff `profiles` row): `SELECT` **only** their own `registrations` (`participant_user_id = auth.uid()`), linked `payments`, and `participant_passes` (read-only). Zero access to other participants' data, `email_otps`, `profiles`, `audit_logs`, `webhook_events`, or private College ID storage objects.
   - Staff roles (`Super Admin`, `Admin`, `Registration Team`, `Finance Team`, `Marketing Team`): enforce role-specific `SELECT`/`INSERT`/`UPDATE`/`DELETE` policies in SQL.
5. **Step 3.5 — Wire Public Pages to Live Supabase Read Services**
   - Replace Milestone 2 seed data in `src/services/` with typed Supabase queries for events, schedule, sponsors, announcements, and `site_settings`.

#### Milestone 3 Acceptance Criteria
- [ ] All migrations apply cleanly from scratch.
- [ ] Automated/manual RLS tests confirm `anon` cannot read any participant, OTP, payment, pass, or audit data, and cannot query private storage objects.
- [ ] RLS tests confirm an authenticated participant can read **only** their own registration/payment/pass rows and cannot access any admin/staff tables or other participants' rows.
- [ ] Public website displays live seeded content from Supabase.

---

### Milestone 4: Passwordless Registration, Institution Branching & Email OTP Flow
**Goal:** Implement the dynamic SRM/Non-SRM registration form, private college ID upload, mandatory 6-digit email OTP verification, participant identity linking, and atomic pending registration creation.

#### Stepwise Tasks
1. **Step 4.1 — Build Dynamic `/register` Form UI**
   - Implement passwordless registration (no pre-signup required) with instant, reload-free branching on `institution_type` (`SRM` vs `NON_SRM`):
     - **When `SRM`:** Show SRM institution selection, show mandatory `srm_registration_number` (live validation against configurable rule in `src/lib/`), hide College ID upload.
     - **When `NON_SRM`:** Hide `srm_registration_number`, show required `institution_name` input/select, show mandatory College ID file uploader (`JPG`, `JPEG`, `PNG`, configurable optional `PDF`, configurable 5 MB max, allow file replacement before submission).
   - Collect `full_name`, `email`, `phone` (format/country validation), optional `department` & `year_of_study`, `event_id`, and mandatory consent checkbox (privacy, terms, event/refund policies).
2. **Step 4.2 — Implement Private College ID Upload Flow**
   - Upload non-SRM ID images to the **private** Storage bucket via a controlled Edge Function or signed upload flow that validates MIME type, file extension, file size, and binds `college_id_path` to the registration session.
3. **Step 4.3 — Build Email OTP Edge Functions (`send-email-otp` & `verify-email-otp`)**
   - Integrate the chosen transactional email provider using server-side secrets.
   - `send-email-otp`:
     - Enforce rate limits by email address and source IP.
     - Enforce configurable **60-second resend cooldown**.
     - Generate a random **6-digit OTP**, store a **cryptographic hash** (never plaintext) in `email_otps` with a configurable **5-minute expiry**, `attempt_count = 0`, and dispatch via email.
   - `verify-email-otp`:
     - Validate non-expired, unverified OTP record; enforce **max 5 verification attempts** per OTP; compare cryptographic hash in constant time.
     - On success, invalidate the OTP (`verified_at = NOW()`) to prevent replay and unlock the registration/payment progression.
4. **Step 4.4 — Build `validate-registration` & `create-registration` Edge Functions**
   - Re-validate all fields server-side: event open status, institution-specific fields, configurable SRM registration-number rule, private `college_id_path` existence (if `NON_SRM`), and confirmed email verification.
   - Enforce the organizer's duplicate policy (e.g., `(event_id, lower(email))` if single registration per event) and **atomic capacity check** (PostgreSQL transaction / RPC so concurrent submissions cannot oversell).
   - Generate a unique `registration_code`, link `participant_user_id` (from the verified participant OTP identity), copy trusted `fee_paise` from `events`, and create the `registrations` row with `status = 'PENDING'`.
5. **Step 4.5 — Wire Participant Dashboard Login (`/login`) & Live Read Service**
   - Connect `/login` (Email OTP verification) and `/dashboard` to Supabase so a returning participant can sign in with their verified email and view their live `registrations`, `payments`, and `participant_passes` (formatted per Milestone 2).
6. **Step 4.6 — Implement Contact Form Submission & Email Notification**
   - Back `/contact` with an Edge Function (or validated endpoint) with spam/rate-limit protection that stores records in `contact_enquiries` and notifies the organizing team by email.

#### Milestone 4 Acceptance Criteria
- [ ] Form switches between `SRM` and `NON_SRM` fields cleanly without page reload.
- [ ] Non-SRM registration cannot submit without a valid private College ID upload; College ID URLs are inaccessible publicly.
- [ ] OTP expiry (5 min), cooldown (60s), attempt cap (5), hashing, replay prevention, and rate limits work server-side.
- [ ] Unverified emails cannot create a pending registration or proceed to payment.
- [ ] Returning participants can authenticate via Email OTP on `/login` and view only their own registration details on `/dashboard`.
- [ ] Concurrent registration tests cannot oversell event capacity.

---

### Milestone 5: Razorpay Payments, Idempotent Verification & QR Pass Issuance
**Goal:** Implement secure, server-authoritative Razorpay payments, idempotent webhook/callback confirmation, opaque QR pass generation, and confirmation emails.

#### Stepwise Tasks
1. **Step 5.1 — Build `create-payment-order` Edge Function**
   - Accept `registration_id`; **independently reject** if `email_verified_at IS NULL`, registration is not `PENDING` (or expired), or event capacity is exhausted.
   - Fetch `fee_paise` directly from the trusted `events` / `registrations` DB record (never accept amount from client).
   - Call Razorpay Orders API using the server-side `RAZORPAY_KEY_SECRET` to create an `INR` order.
   - Insert a `payments` row (`status = 'CREATED'`, `razorpay_order_id`, `amount_paise`) and return `order_id`, `amount_paise`, `currency`, and public `RAZORPAY_KEY_ID`.
2. **Step 5.2 — Build `/payment` Page & Razorpay Standard Checkout**
   - Display order summary (event, participant, institution, fee) and launch Razorpay Standard Checkout.
   - Handle failed, cancelled, or abandoned checkouts gracefully, recording failed attempts in `payments` and allowing safe retry without creating duplicate confirmed charges.
3. **Step 5.3 — Build Shared Idempotent Confirmation Routine (`verify-payment` & `razorpay-webhook`)**
   - `verify-payment`: Verify Razorpay Checkout HMAC-SHA256 signature (`order_id|payment_id`) server-side and verify payment status (`captured`) with Razorpay.
   - `razorpay-webhook`: Verify `X-Razorpay-Signature` against the **raw request body** and `RAZORPAY_WEBHOOK_SECRET`; insert/deduplicate `provider_event_id` in `webhook_events`.
   - Route both paths into **one shared, transactional, idempotent confirmation routine** (using row-level locking on `registrations` / `payments`):
     - Verify `order_id`, `amount_paise`, `currency = 'INR'`, and captured status.
     - If already `CONFIRMED`, return success cleanly without creating duplicate passes or sending duplicate emails.
     - Otherwise, mark `payments` as `CAPTURED`, mark `registrations` as `CONFIRMED`, and insert **one** `participant_passes` record with a **cryptographically random, opaque `qr_token`** (no PII or sequential IDs).
4. **Step 5.4 — Build `send-confirmation` Edge Function & `/confirmation` Page**
   - Trigger `send-confirmation` exactly once upon transition to `CONFIRMED` to email the registration code, payment receipt summary, event details, and QR pass.
   - Build `/confirmation` to display registration code, verified payment status, printable/downloadable pass with rendered QR code (`qr_token`), link to `/dashboard`, and clear refund/cancellation/support instructions.
   - Ensure confirmed payment status and QR pass immediately appear on `/dashboard` (allowing retry from `/dashboard` if payment was previously `PENDING`/`FAILED`).

#### Milestone 5 Acceptance Criteria
- [ ] Direct calls to `create-payment-order` with unverified email or tampered amount fail server-side.
- [ ] Razorpay test-mode payments transition registration to `CONFIRMED`, generate 1 QR pass, and send 1 confirmation email.
- [ ] Replaying webhooks, firing webhook + callback simultaneously, or retrying failed payments never creates duplicate passes or duplicate confirmation emails.
- [ ] QR code payload contains only the opaque `qr_token` (no name, email, phone, or sequential ID).

---

### Milestone 6: Admin Dashboard, RBAC Operations & QR Check-in
**Goal:** Build the full protected `/admin/*` operations suite with strict server-enforced RBAC and event-day QR check-in.

#### Stepwise Tasks
1. **Step 6.1 — Build `/admin/login` & RBAC Guard**
   - Implement staff sign-in via Supabase Auth (with MFA support where configured; no public sign-up).
   - Fetch authenticated staff `profiles.role` and adapt `AdminLayout` navigation per role (`Super Admin`, `Admin`, `Registration Team`, `Finance Team`, `Marketing Team`), remembering that RLS and Edge Functions enforce true access control.
2. **Step 6.2 — Build Overview Module**
   - Display total registrations, paid/pending/failed counts, total revenue (`paise` formatted to INR), event-wise registration totals, popular events, trends, and recent activity.
3. **Step 6.3 — Build Registrations & Non-SRM ID Review Module**
   - Search and filter by event, payment/registration status, `institution_type` (`SRM` / `NON_SRM`), and email verification status (`email_verified_at`).
   - Display `institution_name` and `srm_registration_number` where applicable.
   - Provide an authorized **Private College ID Preview** backed by a role-checked Edge Function generating short-lived signed URLs (and logging access in `audit_logs`).
   - Implement CSV export including `institution_type` and `institution_name`, excluding sensitive College ID links unless explicitly authorized and securely handled.
   - Support controlled status/detail corrections logged to `audit_logs`.
4. **Step 6.4 — Build Payments & Reconciliation Module**
   - View order/payment IDs, amounts, statuses, timestamps, and webhook reconciliation state.
   - Restrict refund actions strictly to `Finance Team` / `Super Admin` via server-side Edge Function + `audit_logs` entry.
5. **Step 6.5 — Build Content, Sponsor, Ad, Enquiry, Team & Settings Modules**
   - **Events:** Create/edit/archive events, fees, capacities, rules, banner images, categories, `registration_open` toggle, `is_featured` & `display_order`.
   - **Sponsors & Advertisements:** Manage sponsor tiers, logos, links, active status, placements/order, and ad campaign banners with destination URLs and start/end dates.
   - **Announcements:** Draft, publish, edit, and unpublish notices.
   - **Enquiries:** View, filter, assign/update status of `contact_enquiries`.
   - **Team Access (`Super Admin`):** Create/disable staff accounts and assign roles.
   - **Site Settings:** Manage fest title/name, tagline, event date, venue, contact details, social links, global registration switch, and homepage content.
   - **Audit Logs:** Read-only log viewer for sensitive actions (refunds, role changes, ID views, manual status overrides, check-ins).
6. **Step 6.6 — Build QR Check-in Scanner & `check-in-participant` Edge Function**
   - Build mobile-friendly camera QR scanner + manual lookup fallback (by `registration_code` / email).
   - `check-in-participant` Edge Function verifies staff role, looks up `participant_passes` by `qr_token`, validates `registration.status === 'CONFIRMED'`, `payment.status === 'CAPTURED'`, and event match.
   - Atomically update `checked_in = true`, `checked_in_at = NOW()`, `checked_in_by = staff_id` only if `checked_in = false` (preventing double entry; support authorized override only if organizers require it) and record in `audit_logs`.

#### Milestone 6 Acceptance Criteria
- [ ] Every admin module works end-to-end for its permitted roles and returns authorization errors for unauthorized roles.
- [ ] Authorized staff can filter SRM/non-SRM registrations, preview private IDs securely, and export accurate CSVs.
- [ ] QR check-in accepts valid confirmed passes once and rejects unpaid, cancelled/refunded, invalid, or already checked-in passes.
- [ ] All sensitive actions write safe entries (no secrets/card data) to `audit_logs`.

---

### Milestone 7: Security Review, QA, Deployment & Production Launch
**Goal:** Harden security, validate performance and backup/recovery procedures, deploy to Cloudflare Pages + Supabase production, and switch to live Razorpay credentials.

#### Stepwise Tasks
1. **Step 7.1 — Security, RLS & Secret Hygiene Audit**
   - Test RLS across `anon` and all 5 staff roles; inspect built `dist/` bundle and Git history to verify zero secret keys (`SERVICE_ROLE`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`) exist client-side.
   - Verify rate limiting, input sanitization (XSS prevention on admin/user-rendered text), and MFA on privileged accounts.
2. **Step 7.2 — Legal, Privacy & Operational Readiness**
   - Publish Privacy Notice, Terms, Event Rules, and Cancellation/Refund Policy pages/modals before accepting live payments.
   - Confirm data retention/deletion procedure and test a full Supabase database export/backup and restore drill.
   - Document incident contact and payment reconciliation SOPs for the organizing team.
3. **Step 7.3 — Performance & Cross-Device QA**
   - Test public pages, registration, OTP, and animations on mid-range Android devices, throttled connections, and desktop browsers; confirm `prefers-reduced-motion` and touch usability.
4. **Step 7.4 — Deploy to Cloudflare Pages & Verify Staging End-to-End**
   - Connect GitHub repo to Cloudflare Pages (`npm run build`, output directory `dist`).
   - Set only public `VITE_*` variables in Cloudflare Pages.
   - Verify full end-to-end flow on the `.pages.dev` preview/production URL using Razorpay **Test** mode and real test webhooks.
5. **Step 7.5 — Final Pre-Launch Switch-Over & Event Monitoring**
   - Confirm the 2 deferred addendum decisions (SRM registration-number format & institution list) and all organizer inputs (§2) are locked and configured.
   - After Razorpay merchant KYC and settlement setup are approved, switch Edge Function secrets to **Live** Razorpay keys and live webhook endpoint.
   - Run a live ₹1 / minimum smoke test (and refund/reconcile) and monitor Supabase Free quotas, email quotas, error logs, and payment reconciliation throughout the fest.

#### Milestone 7 Acceptance Criteria (Master Launch Checklist)
- [ ] All public routes load, are responsive, and reflect live admin data.
- [ ] Registration works without pre-created passwords, with dynamic SRM/Non-SRM fields, private College ID upload, and mandatory Email OTP gate.
- [ ] Returning participants can log in via Email OTP and view their own registration details, payment status, and QR pass on `/dashboard` (with zero access to other users' data or `/admin/*`).
- [ ] Server-side pricing, atomic capacity, duplicate rules, Razorpay signatures/webhooks, idempotency, single confirmation email, and single opaque QR pass all pass live smoke tests.
- [ ] Admin RBAC, private ID preview, CSV export, QR check-in, and audit logs verified.
- [ ] RLS verified for `anon`, participant sessions, and all 5 staff roles; zero secrets in frontend; backups tested; policies published; live Razorpay reconciliation confirmed.
