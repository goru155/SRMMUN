# College Cultural Fest Website — Flow Design & Technical Architecture

> **Source Baseline:** Derived from [College_Cultural_Fest_Website_Requirements_Blueprint_Final.docx](./College_Cultural_Fest_Website_Requirements_Blueprint_Final.docx) (prepared 2 December 2026), including the **Registration Workflow Addendum**, **Animation Stack Decision**, and the **Participant Dashboard requirement** (format to be finalized in Milestone 2).

---

## 1. System Overview & Architectural Principles

The platform is a public cultural-fest website, passwordless/OTP-backed registration and payment system, **Participant Dashboard**, QR-based check-in system, and role-based admin dashboard designed for **fewer than 500 expected registrations** and **near-₹0 fixed infrastructure costs** (excluding Razorpay transaction fees and taxes).

### Core Architectural Principles
- **Passwordless Registration & Participant Dashboard:** Participants do not need to pre-create a password account to register; their verified email identity (via Email OTP) links their registration(s) so they can log back in via Email OTP to view their **Participant Dashboard** (details, payment status, and QR pass—with UI display format finalized in Milestone 2). Staff/admin accounts remain strictly isolated.
- **Server-Authoritative Truth:** Event fees (stored in integer `paise`), capacity enforcement, email OTP verification, payment confirmation, and QR check-in validation happen strictly on the server (PostgreSQL + Supabase Edge Functions).
- **Idempotency & Race Safety:** Atomic capacity allocation prevents overselling; payment verification (`verify-payment` callback and `razorpay-webhook`) routes through a shared, idempotent confirmation routine.
- **Defense-in-Depth Security:** Row Level Security (RLS) on every table, zero secrets in the frontend bundle, private Storage for non-SRM College IDs, hashed OTPs, and strict isolation between participant sessions and staff RBAC.
- **Configuration-Driven Content:** Fest metadata, events, pricing, schedules, sponsors, ads, and announcements are managed through the Admin Dashboard rather than hardcoded.

---

## 2. High-Level System Architecture

```mermaid
flowchart LR
    subgraph Clients["Client Layer (Browser)"]
        PUB["Public & Participant UI\n(React + Vite + TS + Tailwind + Anime.js)\n(/, /register, /dashboard)"]
        ADM["Admin & Check-in UI\n(/admin/* — Authenticated Staff)"]
    end

    subgraph Hosting["Static Hosting"]
        CF["Cloudflare Pages\n(*.pages.dev)"]
    end

    subgraph Supabase["Backend Platform (Supabase)"]
        AUTH["Supabase Auth\n(Staff Sign-in & MFA + Participant OTP Sessions)"]
        EF["Supabase Edge Functions\n(Registration, OTP, Payments, Check-in)"]
        PG["Supabase PostgreSQL\n(Tables, Constraints, RLS, Audit Logs)"]
        ST_PUB["Storage: Public Bucket\n(Event Banners, Sponsor Logos, Ads)"]
        ST_PRIV["Storage: Private Bucket\n(Non-SRM College IDs)"]
    end

    subgraph External["External Providers"]
        RZP["Razorpay\n(Standard Checkout & Webhooks)"]
        MAIL["Transactional Email Provider\n(OTP, Confirmations, Enquiries)"]
    end

    CF --> PUB
    CF --> ADM

    PUB -->|"Participant OTP login"| AUTH
    PUB -->|"Read published & own participant data (RLS)"| PG
    PUB -->|"Public assets"| ST_PUB
    PUB -->|"Registration, OTP, Payment & Enquiries"| EF

    ADM -->|"Staff login"| AUTH
    ADM -->|"Role-scoped reads/writes (RLS)"| PG
    ADM -->|"Authorized media & private ID preview"| EF
    ADM -->|"Media uploads"| ST_PUB

    EF --> PG
    EF --> ST_PRIV
    EF -->|"Create order & verify status"| RZP
    RZP -->|"Signed webhook events"| EF
    EF -->|"Send OTP & confirmation emails"| MAIL
```

### Technology Stack Summary

| Layer | Choice | Architectural Responsibility |
| :--- | :--- | :--- |
| **Frontend** | React + Vite + TypeScript | SPA, client routing, type-safe UI components |
| **Styling** | Tailwind CSS | Responsive layout, design tokens, simple state/hover transitions |
| **Animation** | **Anime.js** (primary) | Hero reveals, staggered entrances, SVG/timeline choreography, scroll-linked motion *(No GSAP or Motion for React initially; Lenis & Three.js optional only if justified & mobile-performant)* |
| **Hosting** | Cloudflare Pages | Free `.pages.dev` hosting for Vite `dist/` bundle |
| **Database** | Supabase PostgreSQL | Relational data, integer `paise` currency, UTC timestamps, RLS |
| **Auth** | Supabase Auth | Role-isolated Staff/Admin sign-in + passwordless Participant Email OTP sessions (no public admin sign-up) |
| **Server Logic** | Supabase Edge Functions | Validation, OTP lifecycle, Razorpay orders/webhooks, QR check-in, email dispatch |
| **Storage** | Supabase Storage | Public bucket (logos, banners) + Private bucket (non-SRM College IDs) |
| **Payments** | Razorpay | Standard Checkout, server-side signature verification, webhooks |
| **Email** | Transactional Email Provider | 6-digit email OTP delivery, confirmation passes, enquiry alerts |

---

## 3. Information Architecture & Routes

### Public & Participant Routes
| Route | Page | Access & Data Source |
| :--- | :--- | :--- |
| `/` | Homepage | Public; `site_settings`, featured `events`, `sponsors`, `announcements` |
| `/about` | About | Public; fest overview, theme, organizer info |
| `/events` | Events Listing | Public; active `events`, categories, fees, capacity availability |
| `/events/:slug` | Event Details | Public; rules, eligibility, schedule (`event_schedule`), fee, CTA |
| `/schedule` | Schedule | Public; chronological `event_schedule` timetable and venues |
| `/sponsors` | Sponsors | Public; `sponsors` by tier, `sponsor_placements`, sponsorship enquiry |
| `/register` | Registration | Dynamic SRM/Non-SRM form + Email OTP verification & identity linking |
| `/payment` | Payment | Gated by verified email; Razorpay Checkout handoff |
| `/confirmation` | Confirmation | Registration code, payment status, opaque QR entry pass, link to Dashboard |
| `/login` | Participant Login | Passwordless Email OTP login for returning participants |
| `/dashboard` | Participant Dashboard | Authenticated participant view of registered details, payment/status & QR pass *(UI format finalized in Milestone 2)* |
| `/contact` | Contact | Public; general/sponsorship enquiry form → `contact_enquiries` + email alert |
| `/faq` | FAQ | Public; registration, payment, venue, rules, and refund policies |

### Protected Admin Routes (`/admin`)
| Route | Purpose |
| :--- | :--- |
| `/admin/login` | Staff sign-in via Supabase Auth (no public sign-up route) |
| `/admin/*` | Role-gated modules: Overview, Registrations, Payments, Events, Sponsors, Advertisements, Announcements, Enquiries, QR Check-in, Team Access, Site Settings, Audit Logs |

---

## 4. Core System Flows

### 4.1 Registration, Institution Branching & Email OTP Flow (Mandatory Gate)

Participants select an event and complete a single-page dynamic form without reloading. The form branches on a structured `institution_type` (`SRM` or `NON_SRM`) and enforces **Email OTP verification** before payment can begin.

```mermaid
flowchart TD
    A["Participant opens /register & selects Event"] --> B["Select Institution Type\n(institution_type: SRM | NON_SRM)"]

    B -->|SRM| C1["Select/confirm SRM Institution\nEnter srm_registration_number\n(Hide College ID upload)"]
    C1 --> C2["Client & server validate against\nconfigurable SRM reg-no rule"]

    B -->|NON_SRM| D1["Enter/select Non-SRM Institution Name\nUpload College ID Image (JPG/JPEG/PNG, <=5MB)\n(Hide SRM reg-no field)"]
    D1 --> D2["Server validates file type/size\nStore in PRIVATE Supabase Storage bucket\nSave college_id_path"]

    C2 --> E["Enter Full Name, Email, Phone,\noptional Dept/Year, & Policy Consent"]
    D2 --> E

    E --> F["Click 'Send OTP'\n-> Edge Function: send-email-otp"]
    F --> G["Server checks rate limits (Email + IP)\n& 60s resend cooldown"]
    G --> H["Generate 6-digit OTP\nStore cryptographic hash in email_otps\n(expires_at = +5 min, attempt_count = 0)"]
    H --> I["Send OTP via Transactional Email"]

    I --> J["Participant enters 6-digit OTP\n-> Edge Function: verify-email-otp"]
    J --> K{"Valid hash, < 5 attempts,\nnot expired, not reused?"}
    K -->|No| L["Increment attempt_count\nReturn error / block after 5 attempts"]
    K -->|Yes| M["Invalidate OTP (prevent replay)\nSet email_verified_at = NOW()"]

    M --> N["Edge Function: validate-registration / create-registration\nCheck capacity policy & duplicate policy\nLink participant_user_id & create registration (PENDING)"]
    N --> O["Unlock /payment step\n(and enable /dashboard access)"]
```

#### OTP Security & Validation Controls
- **6-digit numeric OTP**, stored **only as a cryptographic hash** in `email_otps` (no public client access to `email_otps`).
- **5-minute expiry** (configurable), **60-second resend cooldown** (configurable), **max 5 verification attempts** per OTP.
- **Rate limiting** by both email address and source IP.
- **Non-bypassable gate:** `create-payment-order` independently verifies `email_verified_at IS NOT NULL` and re-validates institution fields on the backend—direct API calls without verified email are rejected.

---

### 4.2 Payment, Idempotent Confirmation & QR Pass Issuance Flow

```mermaid
sequenceDiagram
    autonumber
    participant U as Participant Browser
    participant EF as Supabase Edge Functions
    participant DB as PostgreSQL (Supabase)
    participant RZP as Razorpay API / Checkout
    participant Mail as Email Provider

    U->>EF: POST create-payment-order (registration_id)
    EF->>DB: Fetch registration + event (fee_paise, capacity, email_verified_at)
    alt Email not verified or invalid/full capacity
        EF-->>U: 400/403 Reject order creation
    else Valid & Verified
        EF->>RZP: Create Order (amount = DB fee_paise, currency = INR)
        RZP-->>EF: razorpay_order_id
        EF->>DB: Insert payments row (status = CREATED, razorpay_order_id)
        EF-->>U: Return order_id + public Razorpay Key ID
    end

    U->>RZP: Open Razorpay Standard Checkout & pay
    RZP-->>U: Payment response (payment_id, order_id, signature)

    par Browser Callback Path
        U->>EF: POST verify-payment (order_id, payment_id, signature)
        EF->>EF: Verify HMAC signature using Razorpay Secret
    and Asynchronous Webhook Path
        RZP->>EF: POST razorpay-webhook (raw body + X-Razorpay-Signature)
        EF->>EF: Verify webhook signature on raw body
        EF->>DB: Deduplicate via webhook_events (provider_event_id unique)
    end

    EF->>DB: Run shared idempotent confirmation transaction
    Note over EF,DB: Lock registration/payment row;<br/>Validate order_id, amount_paise, currency, captured status;<br/>If already CONFIRMED, exit cleanly without duplicates.
    DB->>DB: Update payments -> CAPTURED<br/>Update registrations -> CONFIRMED<br/>Insert participant_passes (opaque random qr_token)

    EF->>Mail: Invoke send-confirmation (receipt + QR pass, once)
    EF-->>U: Confirmation details -> Render /confirmation + QR Pass
```

#### Failure, Retry & Edge-Case Handling
- **Abandoned / Failed Checkout:** Registration stays `PENDING` (subject to configured pending-expiry policy); failed attempts are logged in `payments` so the participant can safely retry without creating duplicate charges or duplicate confirmed registrations.
- **Out-of-Order Events:** Whether the browser callback (`verify-payment`) or `razorpay-webhook` arrives first, both invoke the same idempotent confirmation routine so only **one** `participant_passes` record and **one** confirmation email are ever created.

---

### 4.3 Participant Dashboard Access & Data Flow

Participants can return at any time after registering to inspect their registration details, payment status, and QR entry pass on `/dashboard`. **The visual layout and formatting of `/dashboard` will be decided in Milestone 2 (UI Milestone)**, while the backend/security architecture is fixed upfront:

```mermaid
sequenceDiagram
    autonumber
    participant P as Participant Browser
    participant Auth as Supabase Auth / OTP Edge Fn
    participant DB as PostgreSQL (RLS Enforced)

    P->>Auth: Request Email OTP on /login (or reuse verified registration session)
    Auth-->>P: Send 6-digit OTP email
    P->>Auth: Submit OTP
    Auth-->>P: Issue participant-scoped JWT (auth.uid())

    P->>DB: Query own registrations + events + event_schedule + payments + participant_passes
    Note over DB: RLS checks registrations.participant_user_id = auth.uid()<br/>Staff tables (profiles, audit_logs, webhook_events, email_otps) remain blocked.
    DB-->>P: Return participant's own records & opaque qr_token
    P->>P: Render Participant Dashboard (format decided in Milestone 2)
```

#### Participant Dashboard Security & Data Contract
- **Strict Identity Isolation:** `profiles` remains reserved for staff/admins. Participants authenticate with a participant-scoped session (`auth.uid()`) that has **zero** access to `/admin/*`, staff tables, `email_otps`, or other participants' registrations.
- **Data Exposed to Participant Dashboard (Read-Only):**
  - Registration metadata (`registration_code`, `status`, `institution_type`, `institution_name`, masked/own `srm_registration_number`, `college_id_uploaded` status flag, `email_verified_at`, `created_at`).
  - Event & schedule info (`title`, `slug`, `venue`, `starts_at`, `ends_at`).
  - Payment summary (`amount_paise`, `currency`, `status`, `razorpay_order_id`, timestamps—never secret/webhook internals).
  - Pass details (`qr_token` rendered as QR code, `checked_in`, `checked_in_at`).
- **Non-SRM College ID Privacy:** Raw private Storage files in `college_id_path` remain accessible only to authorized verification staff per the addendum; the dashboard displays upload/verification status rather than exposing public file URLs.

---

### 4.4 Event-Day QR Pass & Check-in Flow

```mermaid
flowchart LR
    S["Authorized Staff\n(/admin/check-in)"] -->|"Scan QR or Manual Lookup\n(registration_code / email)"| EF["Edge Function:\ncheck-in-participant"]
    EF --> AUTH{"Valid Staff Session &\nAuthorized Role?"}
    AUTH -->|No| ERR1["403 Forbidden"]
    AUTH -->|Yes| LOOKUP["Lookup participant_passes by\nopaque qr_token (or manual code)"]
    LOOKUP --> VAL{"Exists, Registration=CONFIRMED,\nPayment=CAPTURED, Event matches?"}
    VAL -->|No| ERR2["Reject: Invalid / Unpaid /\nCancelled / Wrong Event"]
    VAL -->|Yes| DUP{"checked_in == false?"}
    DUP -->|No| ERR3["Reject: Already Checked In\n(show timestamp & staff;\nauthorized override only if configured)"]
    DUP -->|Yes| ATOMIC["Atomic DB Update:\nchecked_in = true,\nchecked_in_at = NOW(),\nchecked_in_by = staff_profile_id"]
    ATOMIC --> LOG["Write audit_logs entry"]
    LOG --> OK["Display Participant & Event Pass Details"]
```

- **Privacy in QR Code:** `qr_token` is a cryptographically random, opaque string—scanning it with a generic camera app reveals **no PII** and **no sequential IDs**.

---

### 4.5 Admin Dashboard & Role-Based Access Control (RBAC)

No public admin sign-up exists. A `Super Admin` provisions staff accounts in Supabase Auth and assigns roles in `profiles`. Permissions are enforced in **PostgreSQL RLS policies** and **Edge Functions**, never solely by hiding UI elements.

| Role | Permitted Capabilities | Restricted Capabilities |
| :--- | :--- | :--- |
| **Super Admin** | Full access: site settings, team/role management, content, registrations, payments, refunds, audit logs | — |
| **Admin** | Events, content, sponsors, announcements, enquiries, general registration management | No unrestricted finance/refund actions by default |
| **Registration Team** | Participant lookup, registration support, institution/ID verification support, QR check-in | No payment secrets, no refund authority |
| **Finance Team** | Payment records, reconciliation, explicitly granted refund workflows | No general content/team-role admin |
| **Marketing Team** | Sponsors, sponsor placements, advertisement banners, announcements, public content | No participant PII/IDs, no payment/refund actions |

#### Addendum-Specific Admin Requirements
- Filter registrations by `institution_type` (`SRM` / `NON_SRM`) and email verification status (`email_verified_at`).
- View `institution_name` and `srm_registration_number` where applicable.
- **Private College ID Preview:** Only explicitly authorized staff can request short-lived signed URLs (via Edge Function) to preview `college_id_path` images; access/verification actions are logged in `audit_logs`.
- **CSV Exports:** Include `institution_type` and `institution_name`; exclude sensitive College ID links unless explicitly authorized and securely handled.

---

## 5. Data Architecture & Schema Relationships

All tables use **UUID primary keys**, **UTC timestamps**, **foreign keys**, **check/unique constraints**, **indexes**, and **Row Level Security (RLS)**. All monetary amounts are stored as **integer `paise`**.

```mermaid
erDiagram
    events ||--o{ event_schedule : "has schedule slots"
    events ||--o{ registrations : "receives"
    registrations ||--o{ payments : "has payment attempts"
    registrations ||--o| participant_passes : "issues one pass"
    profiles ||--o{ participant_passes : "checked_in_by"
    profiles ||--o{ audit_logs : "performs action"
    sponsors ||--o{ sponsor_placements : "placed in slots"

    events {
        uuid id PK
        text title
        text slug UK
        text category
        int fee_paise
        int capacity
        boolean registration_open
        boolean is_featured
        int display_order
    }

    event_schedule {
        uuid id PK
        uuid event_id FK
        text venue
        timestamptz starts_at
        timestamptz ends_at
    }

    registrations {
        uuid id PK
        text registration_code UK
        uuid participant_user_id FK
        uuid event_id FK
        text full_name
        text email
        text phone
        text institution_type
        text institution_name
        text srm_registration_number
        text college_id_path
        timestamptz email_verified_at
        int amount_paise
        text status
        timestamptz created_at
    }

    email_otps {
        uuid id PK
        text email
        text otp_hash
        timestamptz expires_at
        int attempt_count
        timestamptz verified_at
        timestamptz created_at
    }

    payments {
        uuid id PK
        uuid registration_id FK
        text razorpay_order_id UK
        text razorpay_payment_id UK
        int amount_paise
        text currency
        text status
        jsonb verification_meta
    }

    participant_passes {
        uuid id PK
        uuid registration_id FK, UK
        text qr_token UK
        boolean checked_in
        timestamptz checked_in_at
        uuid checked_in_by FK
    }

    webhook_events {
        uuid id PK
        text provider_event_id UK
        text event_type
        text processing_status
        timestamptz processed_at
    }

    profiles {
        uuid id PK
        text full_name
        text email
        text role
        timestamptz created_at
    }

    audit_logs {
        uuid id PK
        uuid actor_profile_id FK
        text action
        text entity_type
        uuid entity_id
        jsonb metadata
        timestamptz created_at
    }

    sponsors {
        uuid id PK
        text name
        text logo_path
        text website_url
        text tier
        boolean is_active
    }

    sponsor_placements {
        uuid id PK
        uuid sponsor_id FK
        text placement
        int display_order
    }

    announcements {
        uuid id PK
        text title
        text content
        boolean published
        timestamptz published_at
    }

    contact_enquiries {
        uuid id PK
        text name
        text email
        text enquiry_type
        text status
        timestamptz created_at
    }

    site_settings {
        uuid id PK
        text fest_name
        text tagline
        timestamptz event_date
        text venue
        boolean registration_open
        jsonb social_links
    }
```

### Key Schema & Consistency Notes
- **Institution Constraints:** Database `CHECK` constraints enforce `institution_type IN ('SRM', 'NON_SRM')` and ensure `srm_registration_number` (when `SRM`, once format is finalized) or `college_id_path` (when `NON_SRM`) is present as required.
- **Duplicate & Capacity Policy:** Add unique/partial index on `(event_id, lower(email))` if one registration per email per event is confirmed; use transactional/RPC capacity reservation rather than trusting a plain mutable counter.
- **Naming Note:** The source blueprint's schema table mentions `conference_name` inside `site_settings`—during implementation, align this to `fest_name` (or keep clearly documented) to match the cultural fest domain.

---

## 6. Proposed Repository & Edge Function Layout

```text
college-fest/
├── public/
│   ├── images/
│   ├── fonts/
│   ├── icons/
│   └── robots.txt
├── src/
│   ├── assets/                 # local media & visual assets
│   ├── animations/             # Anime.js scoped timelines & reduced-motion helpers
│   ├── components/
│   │   ├── common/             # Navbar, Footer, Button, Loader, Modal
│   │   ├── layout/             # MainLayout, ParticipantLayout, AdminLayout
│   │   ├── home/               # Hero, Countdown, EventPreview, Sponsors
│   │   ├── events/             # EventCard, EventDetails
│   │   ├── registration/       # InstitutionBranchForm, OtpGate, Summary, PaymentStatus
│   │   ├── dashboard/          # ParticipantDashboard views (format finalized in Milestone 2)
│   │   └── admin/              # Sidebar, tables, stats, QR scanner, ID preview
│   ├── pages/
│   │   ├── public/             # Home, About, Events, EventDetails, Schedule, Sponsors, Register, Payment, Confirmation, Contact, FAQ
│   │   ├── participant/        # Login (Email OTP), Dashboard
│   │   └── admin/              # Login, Dashboard, Registrations, Payments, Events, Sponsors, Ads, Announcements, Enquiries, CheckIn, Team, Settings, AuditLogs
│   ├── hooks/                  # useAuth, useEvents, useRegistration
│   ├── services/               # Supabase client & typed API/function callers
│   ├── types/                  # Database & domain TypeScript interfaces
│   ├── lib/                    # Configurable validation rules, paise formatting, constants
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── supabase/
│   ├── migrations/             # PostgreSQL schema, constraints, triggers, RLS policies
│   ├── functions/
│   │   ├── send-email-otp/     # Generate, hash, rate-limit, persist & email 6-digit OTP
│   │   ├── verify-email-otp/   # Validate OTP hash, attempts, expiry; set email_verified_at
│   │   ├── validate-registration/ # Enforce SRM/Non-SRM rules & configurable reg-no format
│   │   ├── create-registration/# Atomic capacity check, duplicate check, pending record
│   │   ├── create-payment-order/  # Require email_verified_at, read DB fee_paise, call Razorpay
│   │   ├── verify-payment/     # Verify Checkout signature & call shared confirmation routine
│   │   ├── razorpay-webhook/   # Verify raw-body webhook signature, deduplicate, confirm
│   │   ├── send-confirmation/  # Dispatch receipt + QR pass email once
│   │   └── check-in-participant/  # Staff-only single-use QR / manual pass check-in
│   └── config.toml
├── .env.example
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## 7. Open Decisions & Configuration Dependencies

### Deferred Development Decisions (Addendum §8 — Pending Organizer Confirmation)
1. **SRM Registration-Number Convention:** Official length, allowed characters, prefixes, and campus-specific variations must be confirmed before hardcoding validation (must be built as a **configurable rule**, not assumed to be 15 characters).
2. **Institution Selection & SRM Campus List:** Confirm which SRM campuses/institutions qualify as `SRM`, and whether `NON_SRM` institution input should be free text, searchable selection, or a maintained list.

### Additional Organizer Inputs Required Before Launch (§2 & §17)
- **Participant Dashboard Display Format (Deferred to Milestone 2 UI Phase):** Exact layout, card/table presentation, and which optional fields to emphasize on `/dashboard`.
- Fest name, edition/year, branding assets, dates, opening/closing times, and venue address.
- Final event catalog, descriptions, rules, categories, fees (INR), and capacities.
- Registration & check-in granularity: per-event vs. all-access pass; whether one participant can register for multiple events; whether check-in is per-fest or per-event.
- Pending registration expiry window and whether capacity is reserved during checkout.
- Razorpay merchant KYC, settlement account, and official refund/cancellation policy.
- Sponsor tiers, approved assets, ad slots/dates, contact details, staff role assignments, email sender domain/provider, and privacy/data retention policy.

---

## 8. Milestone Implementation Sequence

1. **Foundation:** Vite + React + TypeScript + Tailwind setup, routing shell (including `/login` & `/dashboard`), design tokens, Git repo.
2. **Public & Participant UI:** All public pages + Participant Dashboard UI (display format finalized here) + Anime.js motion system (accessible, `prefers-reduced-motion` compliant).
3. **Backend Foundation:** Supabase project, SQL migrations, RLS policies (public, participant self-service, and staff RBAC), Auth, public/private Storage buckets.
4. **Registration:** Dynamic SRM/Non-SRM form, private ID upload, Email OTP Edge Functions, participant identity linking, capacity & duplicate enforcement.
5. **Payments:** Razorpay order creation, Checkout, `verify-payment` + `razorpay-webhook` idempotency, confirmation email, opaque QR pass.
6. **Admin Dashboard:** Analytics, SRM/Non-SRM filters, private ID preview, CSV export, event/sponsor/ad/announcement CRUD, RBAC, QR check-in, audit logs.
7. **Production Launch:** RLS & security audit, backup/restore test, Cloudflare Pages deployment, live Razorpay switch-over, monitoring.
