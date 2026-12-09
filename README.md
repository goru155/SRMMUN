# College Cultural Fest Website & Registration Platform

Official web platform for the College Cultural Fest—combining a responsive public website, dynamic **SRM / Non-SRM** registration with **Email OTP verification**, **Razorpay** payments, a **Participant Dashboard**, opaque **QR entry passes**, and a role-based **Admin Dashboard**.

> **Current Status:** Milestone 4 registration and contact flows are implemented and deployed. Supabase now has one published, open `SRMMUN` event with no seat limit. Its fee is intentionally unset until organizers decide it; payment checkout remains a later milestone. OTP emails require the Resend secrets listed in `supabase/BACKEND_SETUP.md`.

---

## Documentation

- [Design System](./resources/stitch-ui/extracted/srmmun_design_system.md) — Typography, brand palette, component conventions, and homepage card interaction standards.
- [Product Requirements Document (PRD)](./resources/PRD.md) — Milestone-by-milestone requirements, stepwise tasks, and acceptance checklists.
- [Flow Design & Technical Architecture](./resources/ARCHITECTURE_AND_FLOW_DESIGN.md) — System diagrams, user/payment/OTP/check-in flows, ER diagram, and security model.
- [Requirements Blueprint (.docx)](./College_Cultural_Fest_Website_Requirements_Blueprint_Final.docx) — Original project specification, Registration Workflow Addendum, and Animation Stack Decision.

---

## Technology Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19, Vite 8, TypeScript, Tailwind CSS v4, React Router v7 |
| **Animation** | Anime.js v5 (primary JS engine) + CSS/Tailwind transitions |
| **Backend** | Supabase (PostgreSQL + RLS, Auth, Public & Private Storage, Edge Functions) |
| **Payments** | Razorpay Standard Checkout + Webhooks |
| **Hosting** | Cloudflare Pages (`.pages.dev`) |

---

## Getting Started

### Prerequisites
- **Node.js** `>= 20` (tested on `v22.19.0`)
- **npm** `>= 10` (tested on `11.7.0`)

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local` and fill in your public keys:
```bash
cp .env.example .env.local
```

> **Security Rule:** Only put public `VITE_*` variables (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_RAZORPAY_KEY_ID`, `VITE_APP_NAME`, `VITE_APP_TIMEZONE`) in `.env.local` or Cloudflare Pages frontend settings. **Never** expose `SUPABASE_SERVICE_ROLE_KEY`, `RAZORPAY_KEY_SECRET`, or `RAZORPAY_WEBHOOK_SECRET` in frontend environment variables.

### 3. Available Scripts
| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Start the local Vite development server |
| `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm run build` | Typecheck (`tsc -b`) and build production bundle to `dist/` |
| `npm run preview` | Preview the production `dist/` build locally |

---

## Application Routes

- **Public Pages:** `/`, `/about`, `/events`, `/events/:slug`, `/schedule`, `/sponsors`, `/register`, `/payment`, `/confirmation`, `/contact`, `/faq`
- **Participant Portal:** `/login` (passwordless Email OTP), `/dashboard` (Participant Dashboard — visual layout finalized in Milestone 2)
- **Staff Admin Console:** `/admin/login`, `/admin`, `/admin/registrations`, `/admin/payments`, `/admin/events`, `/admin/sponsors`, `/admin/announcements`, `/admin/enquiries`, `/admin/check-in`, `/admin/team`, `/admin/settings`, `/admin/audit-logs`

---

## Repository Structure

```text
├── public/                 # Static assets (images, fonts, icons, robots.txt)
├── resources/              # PRD.md and ARCHITECTURE_AND_FLOW_DESIGN.md
├── src/
│   ├── animations/         # Scoped Anime.js helpers & reduced-motion utilities
│   ├── assets/             # Bundled media assets
│   ├── components/         # Reusable UI, layouts, and feature components
│   ├── hooks/              # Custom React hooks
│   ├── lib/                # Formatting, constants, configurable validation rules
│   ├── pages/              # Route pages (public, participant, admin)
│   ├── services/           # Env accessors & Supabase service wrappers
│   ├── types/              # TypeScript domain & schema types
│   ├── App.tsx             # Route definitions
│   ├── main.tsx            # Application entry point
│   └── index.css           # Tailwind v4 theme tokens & reduced-motion CSS
├── supabase/
│   ├── migrations/         # PostgreSQL schema, RLS, and registration migrations
│   ├── functions/          # Supabase Edge Functions (Milestones 4–6)
│   └── config.toml         # Local Supabase configuration
├── .env.example
├── index.html
├── package.json
└── vite.config.ts
```

---

## Build Milestones

1. **Milestone 1 — Foundation & Project Scaffolding** *(Complete)*
2. **Milestone 2 — Public & Participant UI + Anime.js Motion System** *(Next)*
3. **Milestone 3 — Backend Foundation (Supabase Schema, Auth, Storage & RLS)**
4. **Milestone 4 — Passwordless Registration, SRM/Non-SRM Branching & Email OTP**
5. **Milestone 5 — Razorpay Payments, Idempotent Confirmation & QR Pass Issuance**
6. **Milestone 6 — Admin Dashboard, RBAC & QR Check-in**
7. **Milestone 7 — Security Review, QA, Deployment & Production Launch**
