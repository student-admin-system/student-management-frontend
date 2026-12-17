<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# student-management-frontend — Agent Guide

Next.js 16 (App Router) + React 19 + Tailwind CSS 4 Arabic RTL frontend and PWA for **طلّابي (Tollabi)**.

## Architecture & Conventions

- **Next.js 16 Config (`next.config.ts`, `proxy.ts`):** Uses `cacheComponents`, `partialPrefetching`, and `@tailwindcss/turbopack`. `proxy.ts` replaces `middleware.ts` (do not add `middleware.ts`) and checks the tenant `token` or separate `platformToken` cookie according to the requested route; parent pages and static assets remain public.
- **Client-Side Data & Auth:** Pages are `'use client'` components wrapped by `AuthProvider` (`lib/auth-context.tsx`) and `AuthGuard` (`components/AuthGuard.tsx`), with `useProtected(requireAdmin?)` (`lib/use-protected.ts`). `lib/api.ts` prefixes `/api` onto `NEXT_PUBLIC_API_URL` (`http://localhost:4000`), sends the JWT Bearer token from `localStorage`, and throws `ApiError`.
- **Arabic RTL, Western Digits & Zero Horizontal Scroll:** `app/layout.tsx` sets `lang="ar" dir="rtl"` with the `Cairo` Google font. `app/globals.css` enforces `font-variant-numeric: tabular-nums`, and `lib/format.ts` (`formatEGP`, `formatNumber`) formats numbers with `en-US` Western digits and `ج.م`. Pages use mobile-first layouts (`overflow-x-hidden`, `min-w-0`, `max-w-full`). Error codes/messages are mapped to Arabic in `lib/errors.ts`.

## App Router Pages (`app/`) & Key Workflows

- `/` (`app/page.tsx`) — Role-aware dashboard KPIs (active students, today's attendance, today's collections, total outstanding balance for Admin) and quick-action links.
- `/login` (`app/login/page.tsx`) — Public staff login form.
- `/parent/[slug]` (`app/parent/[slug]/page.tsx`) — **Public**, tenant-scoped parent inquiry portal; displays tenant business name and queries `POST /api/parent-inquiry/:slug` by phone and Cairo month. `/parent` redirects only when there is one active tenant and otherwise shows neutral instructions; neither public route requires staff authentication.
- `/` (`app/page.tsx`) — Dashboard includes open, copy, and share controls for the authenticated tenant's `/parent/[slug]` URL.
- `/students`, `/students/new`, `/students/[id]` — Student directory with search, subject/level/status/debt filters, pagination, and CSV export (`lib/csv.ts`); one student profile can contain multiple subject enrollments under the student's single level. Registration includes missing-phone/duplicate protection; profile includes info editing, status toggle, soft delete, attendance & exam tabs, subject-specific monthly billing method switching (`PATCH /billing/method`), charge waivers (`POST /charges/:id/waive`), and payment group voiding (`POST /payments/groups/:id/void`, Admin).
- `/attendance` (`app/attendance/page.tsx`) — Daily lesson attendance scoped by Cairo date, `subjectId`, and `levelId`; loads `/attendance/lesson` counts and paginated recorded/not-yet-attended student lists, with student names linking to profiles. Records attendance with confirmation and inline billing actions (`PAY_PER_LESSON`, `ATTEND_UNPAID`, `PAY_SUBSCRIPTION`, `DEFER_SUBSCRIPTION`), and supports confirmed cancellation (`POST /attendance/:id/void`).
- `/payments` (`app/payments/page.tsx`) — Two tabs: settling unpaid charges (`POST /payments`) and recording standalone monthly subscription payments (`POST /payments/subscription`), plus payment history and Admin payment group voiding.
- `/exams` (`app/exams/page.tsx`) — Filter exams by subject and `YYYY-MM` month, create exams (`POST /exams`), enter roster scores (`PUT /exams/:examId/results`, where empty scores persist as `null` / absent), and delete exams.
- `/subjects` (`app/subjects/page.tsx`) — Admin-only CRUD/activation for subjects and levels.
- `/fees` (`app/fees/page.tsx`) — Admin-only monthly fee configuration (`subscriptionFee`, `perLessonFee`) per level.
- `/reports/*`
  - `/reports/attendance` — Daily lesson attendance report (by level and Cairo date, present list + informational absent list + CSV export) and cumulative student attendance view.
    - Comprehensive student report filters lessons, present/absent totals, and records by enrolled subject; the profile overview remains unfiltered.
  - `/reports/collections` — Daily collections report by date with 20-item pagination and CSV export.
  - `/reports/debtors` — Paginated debtors report filtered by subject/level, with CSV export and charge waive actions.
  - `/reports/financial` — Admin-only monthly financial summary (charged, collected, waived, outstanding per subject/level) with CSV export; waived/outstanding metrics link to subject-filtered reports, and ambiguous legacy rows remain visible as unassigned.
  - `/reports/waived` — Waived-charge history filtered by subject, level, and month, with pagination and CSV export.
  - `/reports/statement` — Printable student financial statement with paginated charges and payments, charge waive support, and a link to the separate student attendance report. The backend currently still returns its attendance page in this response; the frontend does not display it.
- `/settings` (`app/settings/page.tsx`) — Admin-only teacher/business name setting (`PATCH /settings`), assistant user creation/activation/name editing/password reset (`/users`), and own password change (`POST /auth/change-password`).

## PWA & Branding Assets

- `app/layout.tsx` — Configures metadata (`title` / `applicationName`: `طلّابي`, `manifest: '/manifest.webmanifest'`, `appleWebApp`, `favicon.ico`, `/apple-touch-icon.png`) and `viewport` (`themeColor: '#1d4ed8'`).
- `app/manifest.ts` — Generates `/manifest.webmanifest` (`name`/`short_name`: `طلّابي`, `display: 'standalone'`, `lang: 'ar'`, `dir: 'rtl'`, `theme_color: '#1d4ed8'`, `background_color: '#f8fafc'`, referencing `/icon-192.png`, `/icon-512.png`, `/apple-touch-icon.png`).
- `public/` — Contains `Tollabi.png` (rendered in `components/Navbar.tsx`), `Tollabi_logo.jpg`, `icon-192.png`, `icon-512.png`, and `apple-touch-icon.png`; `app/favicon.ico` provides the browser icon.

## Verification Commands

Run from `student-management-frontend/`:

```bash
npm run dev                  # Start Next.js dev server on http://localhost:3000
npx tsc --noEmit             # TypeScript check
npm run build                # Production build + typecheck (next build)
npm run lint                 # ESLint (eslint.config.mjs)
npx playwright test          # E2E tests in e2e/critical-flows.spec.ts (requires backend & frontend running)
```

## Subject-Scoped UI

- Keep `subjectId` in URLs and API calls whenever a route is opened from a specific subject/level context; do not treat a level as if it belongs to one subject.
- Attendance and reports use `YYYY-MM-DD` / `YYYY-MM` in Cairo time. Paginated lists default to 20 per page and should preserve active search/filter parameters.
- Financial summary waived/outstanding totals are actionable links; avoid adding duplicate report buttons when the metric itself can carry the subject and level context.

## Platform Super Admin UI

- `/super-admin/login` and `/super-admin` use the independent `PlatformAuthProvider` and `platformToken` storage/cookie; never pass `PLATFORM_TENANT_CREATION_KEY` to the browser. Platform API requests use `/api/super-admin/*` with the platform JWT.
- `proxy.ts` and `AuthGuard.tsx` separate platform pages from tenant staff pages. Keep the public `/parent` routes available for either session. Tenant pages must not render for platform accounts and platform pages must not render for tenant accounts.
- Maintain Arabic RTL/mobile layouts. Tenant inspection is read-only and must never impersonate a teacher. Destructive tenant deletion requires typing the exact immutable slug before submitting.

