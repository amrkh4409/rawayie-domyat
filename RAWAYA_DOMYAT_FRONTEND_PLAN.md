# Rawaya Domyat — Frontend Implementation Plan

> **Status:** Planning document only. No application code, packages, or backend files were created or modified while producing this plan.
> **Source of truth used:** `RAWAYA_DOMYAT_BACKEND_API_DOCUMENTATION.md` (backend source-audit, verified against real behavior), `schema.prisma`, and `rawayie-domyat-backend-plan.md`, all supplied by the user on 2026‑08‑21.
> **Repository inspection note (updated 2026‑08‑24):** A real `globals.css` has since been supplied and shows a frontend scaffold already exists — Tailwind v4, shadcn/ui, `@radix-ui/themes`, `tw-animate-css`, `next-themes`-driven dark mode, and `--font-cairo` already wired as the sans font. This plan has been **revised from "greenfield" to "reconcile with existing scaffold."** The design tokens in §13 now mirror the supplied `globals.css` exactly instead of the earlier invented Damietta palette. No `package.json`, `tsconfig.json`, route files, or components beyond this stylesheet have been supplied yet, so the architecture/structure/routing sections (§4–§12, §14 onward) still describe target-state recommendations to be verified against the real repo before Phase 1 work starts.

---

## Table of Contents

1. [Repository Inspection Findings](#1-repository-inspection-findings)
2. [Backend Understanding Summary](#2-backend-understanding-summary)
3. [Frontend Feature Map](#3-frontend-feature-map)
4. [Next.js Architecture](#4-nextjs-architecture)
5. [Project Structure](#5-project-structure)
6. [Routes](#6-routes)
7. [Role-Based Access](#7-role-based-access)
8. [Authentication Architecture](#8-authentication-architecture)
9. [CSRF Handling](#9-csrf-handling)
10. [API Client Layer](#10-api-client-layer)
11. [Endpoint → Frontend Mapping](#11-endpoint--frontend-mapping)
12. [TypeScript Type System](#12-typescript-type-system)
13. [Design System](#13-design-system)
14. [shadcn/ui Component Usage](#14-shadcnui-component-usage)
15. [Typography](#15-typography)
16. [RTL & Localization Strategy](#16-rtl--localization-i18n-strategy)
17. [Animation Plan](#17-animation-plan)
18. [Homepage Plan](#18-homepage-plan)
19. [Article Experience](#19-article-experience)
20. [Article Authoring](#20-article-authoring)
21. [Comments](#21-comments)
22. [Bookmarks](#22-bookmarks)
23. [Notifications](#23-notifications)
24. [Media](#24-media)
25. [Admin Dashboard](#25-admin-dashboard)
26. [Forms Architecture](#26-forms-architecture)
27. [Error Handling Strategy](#27-error-handling-strategy)
28. [Loading / Empty / Error States](#28-loading--empty--error-states)
29. [Responsive Design](#29-responsive-design)
30. [SEO](#30-seo)
31. [Performance](#31-performance)
32. [Accessibility](#32-accessibility)
33. [State Management](#33-state-management)
34. [Data Fetching Strategy](#34-data-fetching-strategy)
35. [Page-by-Page Plan](#35-page-by-page-plan)
36. [Component Architecture](#36-component-architecture)
37. [Implementation Phases](#37-implementation-phases)
38. [Testing Plan](#38-testing-plan)
39. [Backend Integration Concerns](#39-backend-integration-concerns)
40. [Architecture Diagrams](#40-architecture-diagrams)
41. [Final Check](#41-final-check)
42. [Milestones](#42-milestones)

---

## 1. Repository Inspection Findings

| Item | Finding |
|---|---|
| Backend directory | NestJS 11 backend, present (per `package.json` and API doc). Not modified. |
| Frontend directory | Partially confirmed: a real `src/app/globals.css` exists (supplied 2026‑08‑24). No other frontend files supplied yet — treat everything except the color/theme tokens as still-to-verify against the real repo. |
| `globals.css` | **Present — used as the actual design-token source of truth for §13**, superseding the earlier invented palette. Confirms: Tailwind v4 (`@import "tailwindcss"`), shadcn/ui (`@import "shadcn/tailwind.css"`), `@radix-ui/themes` also imported (worth flagging — see note below), `tw-animate-css`, a `next-themes`-style `.dark` class strategy, `--font-cairo` already mapped to `--font-sans`, and RTL already assumed at the CSS level (`[contenteditable] blockquote` uses `border-right`/`padding-right`, not logical properties — see §16 note). |
| API documentation | `RAWAYA_DOMYAT_BACKEND_API_DOCUMENTATION.md` — present, 935 lines, verified against source (per its own header). Used as primary reference. |
| Prisma schema | `schema.prisma` — present, Prisma ORM 7, PostgreSQL/Supabase, driver-adapter pattern (`@prisma/adapter-pg`). Used to cross-check the API doc's data shapes. |
| Backend plan doc | `rawayie-domyat-backend-plan.md` — present; confirms intended frontend stack: **Next.js, TypeScript, Tailwind, shadcn/ui**, and that the backend expects **HttpOnly cookie auth exclusively** for the browser client (no `localStorage` tokens). |
| package.json (frontend) | Not yet supplied — dependencies (React/Next version, `next-themes`, `@radix-ui/themes`, animation library) still unconfirmed. `@radix-ui/themes` importing its own `styles.css` alongside shadcn/ui (which is itself built on bare Radix primitives, not `@radix-ui/themes`) is worth double-checking at Phase 1 — the two can visually conflict since `@radix-ui/themes` ships its own component styling layer. |
| tsconfig / Next config / shadcn config (`components.json`) | Not yet supplied. |
| Existing components/pages/layouts | Not yet supplied. |
| Existing assets/fonts | `--font-cairo` is referenced as a CSS variable but its `next/font/local`/`next/font/google` loader declaration was not supplied — confirm at Phase 1 that it's actually loaded somewhere (e.g. `app/layout.tsx`) with Arabic + Latin subsets per §15. |
| Existing auth frontend code | Not yet supplied. |
| Existing API client/hooks/state mgmt | Not yet supplied. |

**Animation library resolution (per task instructions):** the supplied `globals.css` shows decorative CSS-only keyframe animations (`lamp-flicker`, `lamp-glow`, `lamp-shine`) but nothing that confirms or rules out GSAP at the dependency level. Still **recommend GSAP** per the brief for orchestrated/scroll-driven work (§17); keep the existing CSS-keyframe approach for simple, self-contained decorative effects like the lamp text treatment rather than porting those into GSAP unnecessarily.

**Action before implementation begins:** supply/inspect `package.json`, `app/layout.tsx`, and `components.json` directly from the repo to close the remaining gaps in the table above before Phase 1 starts (see Milestone M0 in §42).

---

## 2. Backend Understanding Summary

This section distills the API documentation into what the frontend must respect. Full endpoint-level detail lives in §11; this is the cross-cutting contract.

### 2.1 Core facts every frontend layer must encode

- **No global API prefix** — routes are mounted at root (`/auth`, `/articles`, …). Only `GET /` and `GET /health` sit outside a feature module.
- **Success envelope:** `{ success: true, data, timestamp }`. Lists nest a second envelope inside `data` — **two shapes coexist**: `{ data: [...], meta: {...} }` (Style A: articles, comments-moderation-queue, bookmarks, notifications) and `{ items: [...], total, page, limit, totalPages }` (Style B: categories, tags, users). Two endpoints break both patterns and return **bare arrays**: `GET /dashboard/audit-log` and `GET /articles/:articleId/comments`.
- **Error envelope:** `{ statusCode, message: string, error, path, timestamp }`. `message` is always a string (multi-errors joined with `", "`).
- **IDs are cuid strings** matching `/^c[0-9a-z]{24}$/` on path params — an invalid shape returns `400` before the route logic runs, so client-side route guards can pre-validate cuid-shaped params to avoid needless requests.
- **Auth is 100% HttpOnly-cookie-based for the browser.** `access_token`, `refresh_token` are HttpOnly; `csrf_token` is **not** HttpOnly (JS-readable) specifically so it can be echoed back as `X-CSRF-Token`. **The frontend must never attempt to read or store the access/refresh tokens itself** — there is nothing to read, and trying would be wasted code.
- **CSRF** applies only to cookie-authenticated mutating requests (POST/PATCH/DELETE), is exempt for `Authorization: Bearer` calls and for the public auth mutations (register/login/refresh/verify-email/forgot-password/reset-password).
- **Role hierarchy:** `USER(0) < AUTHOR(1) < EDITOR(2) < ADMIN(3) < SUPER_ADMIN(4)`, enforced with `@MinRole` (hierarchical) or `@Roles` (exact-match, and `@Roles` wins if both are present on a route).
- **Locale model:** every content entity is translated (`AR`/`EN`); default responses are **flattened** to the resolved locale + `isFallbackLocale`; `?locale=all` returns the **admin shape** (`translations[]` + `isComplete`) and, importantly, is **not access-controlled** on the public article routes — treat that as a backend quirk to route around client-side (§39), not a feature to expose in the public UI.
- **Only `GET/POST/PATCH/DELETE` exist.** No `PUT`. No routes require multi-step wizards beyond what's documented.
- **Media URLs are always server-provided** (`url` field) — the frontend must never construct upload paths itself, because storage mode (local vs S3/R2) changes the shape.

### 2.2 Domain workflow the UI must mirror exactly

```
DRAFT ──submit──▶ PENDING_REVIEW ──publish──▶ PUBLISHED ──archive──▶ ARCHIVED
                        │                          ▲
                        └──reject──▶ REJECTED       └── (SCHEDULED → PUBLISHED also valid)
```

- `submit`: owner only, no editor bypass.
- `publish`: `EDITOR+`, valid from `PENDING_REVIEW` or `SCHEDULED`.
- `reject`: `EDITOR+`, valid from `PENDING_REVIEW` only; requires a `reason` **that the backend accepts but never stores** — the UI must still collect it (for the moderator's own workflow/comms) but must not promise the author will ever see it anywhere, because no endpoint surfaces it back.
- `archive`: `EDITOR+`, valid from `PUBLISHED` or `SCHEDULED`.
- **There is no "revise rejected article" or "withdraw from review" action available via the API**, even though the backend's internal state machine allows those transitions. **The frontend must not build UI for these** (no "resubmit," no "withdraw" button) — build only what the documented endpoints support (§39 covers the UX implication).
- **`DELETE /articles/:id` always 501s.** Do not build a delete-article button; if the design calls for removing an article from the public feed, the only real lever is `archive`.

### 2.3 Comment workflow

```
(create) ──▶ PENDING ──approve──▶ APPROVED
                 └──reject──▶ REJECTED | SPAM (via markAsSpam)
```

- EDITOR+ authored comments skip PENDING and are created APPROVED immediately.
- Edits: PENDING stays PENDING; APPROVED is only editable within 15 minutes **of creation** (not approval) and editing resets it to PENDING; REJECTED/SPAM cannot be edited at all (must delete + repost).
- Deletion is soft (`deletedAt`); deleted parents with live replies render as `[deleted]` placeholders — the UI must render that placeholder state, not hide the node.

### 2.4 Roles matrix (verbatim from backend doc §5.3)

| Action | USER | AUTHOR | EDITOR | ADMIN | SUPER_ADMIN |
|---|---|---|---|---|---|
| Read public content, comment, bookmark, get notifications | ✅ | ✅ | ✅ | ✅ | ✅ |
| Create articles / tags / upload media | ❌ | ✅ | ✅ | ✅ | ✅ |
| Edit/delete own article, submit for review | owner | owner | owner | owner | owner |
| Publish / reject / archive articles, moderate comments, manage categories, delete tags/media of others | ❌ | ❌ | ✅ | ✅ | ✅ |
| List users, view any profile, assign roles ≤ EDITOR, ban users | ❌ | ❌ | ❌ | ✅ | ✅ |
| Assign ADMIN/SUPER_ADMIN roles, ban SUPER_ADMINs, delete users | ❌ | ❌ | ❌ | ❌ | ✅ |
| View audit log | ❌ | ❌ | ❌ | ❌ | ✅ |

---

## 3. Frontend Feature Map

```
Public Website (Guest)
├── Homepage
├── Article Listing (by category / tag / search / sort)
├── Article Detail
├── Category Pages
├── Search
├── Login / Register
├── Forgot / Reset Password
└── Email Verification landing

Authenticated (USER+)
├── Profile (view/edit own — name, bio*, avatarUrl)
│     *bio is write-only through this surface (§39 quirk #19)
├── Bookmarks (list, add, remove)
├── Notifications (list, unread count, mark read/read-all)
├── Comment posting/editing on articles (subject to role/ownership/edit-window rules)
└── Change password / logout / logout-all

Author (AUTHOR+)
├── My Articles (all statuses)
├── Create Article (DRAFT)
├── Edit Article
├── Submit for Review
└── Upload media (own uploads, cover images)

Editor (EDITOR+)
├── Moderation Queue (comments)
├── Approve / Reject / Mark-as-spam comments
├── Publish / Reject / Archive articles (any author)
├── Manage Categories (create/edit/delete)
├── Manage Tags (create/delete)
├── Delete others' media
└── Dashboard: Overview, Top Articles

Admin (ADMIN+)
├── User list & detail
├── Assign roles (≤ EDITOR only for ADMIN; unrestricted for SUPER_ADMIN)
├── Ban / unban users
└── Dashboard: User stats

Super Admin (SUPER_ADMIN only)
├── Delete users
├── Assign ADMIN / SUPER_ADMIN roles
├── Ban other SUPER_ADMINs
└── Audit Log
```

No feature above was invented beyond what an endpoint in §11 supports — every leaf node maps to at least one documented route.

---

## 4. Next.js Architecture

**App Router**, TypeScript, React Server Components by default, Client Components only where interactivity/browser APIs are required.

### 4.1 High-level layout

```
app/
├── layout.tsx                 # Minimal root layout: fonts, top-level providers only (no <html dir/lang> here — see §16.1)
├── globals.css
├── middleware.ts               # next-intl locale middleware composed with the auth pre-check (§8.3, §16.1)
├── [locale]/                  # 'ar' (default, unprefixed) | 'en' (prefixed /en) — see §16.1
│   ├── layout.tsx               # Sets <html lang={locale} dir={...}>, loads messages, session bootstrap
│   ├── (public)/                # Route group: public marketing/content site
│   │   ├── layout.tsx             # Public header/footer
│   │   ├── page.tsx                # Homepage
│   │   ├── articles/
│   │   │   ├── page.tsx            # Listing
│   │   │   └── [slug]/page.tsx     # Detail
│   │   ├── categories/[slug]/page.tsx
│   │   ├── search/page.tsx
│   │   ├── verify-email/page.tsx
│   │   └── reset-password/page.tsx
│   ├── (auth)/                  # Route group: auth screens, minimal chrome
│   │   ├── layout.tsx
│   │   ├── login/page.tsx
│   │   ├── register/page.tsx
│   │   └── forgot-password/page.tsx
│   ├── (account)/               # Route group: authenticated user area
│   │   ├── layout.tsx              # Requires session (server-side check)
│   │   ├── profile/page.tsx
│   │   ├── bookmarks/page.tsx
│   │   └── notifications/page.tsx
│   ├── (studio)/                # Route group: author authoring area
│   │   ├── layout.tsx               # Requires AUTHOR+
│   │   ├── articles/page.tsx        # "My Articles"
│   │   ├── articles/new/page.tsx
│   │   └── articles/[id]/edit/page.tsx
│   ├── (admin)/                 # Route group: dashboard/back-office
│   │   ├── layout.tsx               # Requires EDITOR+ (finer per-page checks inside)
│   │   ├── dashboard/page.tsx
│   │   ├── articles/page.tsx
│   │   ├── comments/page.tsx
│   │   ├── categories/page.tsx
│   │   ├── tags/page.tsx
│   │   ├── media/page.tsx
│   │   ├── users/page.tsx           # ADMIN+
│   │   ├── users/[id]/page.tsx      # ADMIN+
│   │   └── audit-log/page.tsx       # SUPER_ADMIN only
│   ├── loading.tsx
│   ├── error.tsx
│   └── not-found.tsx
└── api/                        # Only if a same-origin proxy/BFF route is needed (see §8.4)
```

Every route from §6 now resolves under both `/` (Arabic, unprefixed) and `/en` (English) — e.g. `/articles/my-slug` and `/en/articles/my-slug` — via the single `[locale]` segment; no route is duplicated in code.

Each route group gets its own `layout.tsx`, `loading.tsx`, and `error.tsx` where behavior diverges (e.g., the admin shell needs a sidebar; the public site doesn't).

### 4.2 Server vs Client Components

**Server Components (default) for:**
- Article listing/detail pages, category pages, homepage sections — all read-only, SEO-relevant, benefit from streaming and don't need interactivity beyond links.
- Dashboard read-only tables (users list, audit log, top articles) — initial render; pagination/filter controls inside them are client islands.
- Layouts that only check session/role for gating (session read happens server-side against the `access_token`/`refresh_token` cookies forwarded by Next's server fetch).

**Client Components (`"use client"`) required for:**
- Anything with local state or browser events: forms (login, register, article editor, comment box, profile edit), filters/sort dropdowns, pagination controls, modals/dialogs/sheets, the bookmark toggle button, notification bell + dropdown, comment moderation actions, GSAP-driven animated sections, the rich text editor, file upload widgets, toast triggers.
- Anywhere `window`, `document.cookie` (to read `csrf_token`), or event handlers are needed.

**Rule:** do not mark a whole page `"use client"` just because one widget on it is interactive — carve out the interactive part as a leaf Client Component and keep the page/layout itself a Server Component that renders it.

### 4.3 Providers

A single `app/providers.tsx` (Client Component) wraps:
- **Query client provider** (TanStack Query) for client-side data (dashboards, notification polling, infinite lists).
- **Auth/session context** — hydrated from a server-fetched `SafeUser | null`, exposed to client islands that need to conditionally render (e.g., "Bookmark" button only for logged-in users).
- **Toast provider** (shadcn `Toaster`).
- **Theme/locale provider** if a UI-language toggle (AR/EN interface, not just content locale) is in scope — see §16.

---

## 5. Project Structure

```
src/
├── app/                      # Routes only (see §4.1) — no business logic lives here beyond
│                              # composing components and calling data-fetching functions.
├── components/
│   ├── ui/                   # shadcn/ui primitives (generated, lightly themed) — Button, Input, etc.
│   ├── layout/                # Header, Footer, Sidebar, MobileNav, Breadcrumbs
│   └── shared/                 # Cross-feature building blocks: ArticleCard, CategoryPill,
│                                 EmptyState, ErrorState, Pagination, StatusBadge, RoleGate
├── features/                 # One folder per domain, owns its own components/hooks/schemas
│   ├── auth/                  # LoginForm, RegisterForm, session hooks
│   ├── articles/               # ArticleList, ArticleEditor, WorkflowActions, ArticleFilters
│   ├── categories/
│   ├── tags/
│   ├── comments/               # CommentThread, CommentForm, ModerationQueue
│   ├── bookmarks/
│   ├── notifications/
│   ├── media/                  # Uploader, MediaLibraryGrid, MediaPicker
│   ├── users/                  # Admin user table, RoleAssignDialog, BanDialog
│   └── dashboard/               # Overview cards, charts, AuditLogTable
├── lib/
│   ├── api/                    # Centralized API client (see §10) — one file per resource
│   │   ├── client.ts            # fetch wrapper: base URL, credentials, CSRF, error parsing
│   │   ├── auth.ts
│   │   ├── articles.ts
│   │   ├── categories.ts
│   │   ├── tags.ts
│   │   ├── comments.ts
│   │   ├── bookmarks.ts
│   │   ├── notifications.ts
│   │   ├── media.ts
│   │   ├── users.ts
│   │   └── dashboard.ts
│   ├── auth/                    # session helpers: getServerSession(), requireRole()
│   ├── locale/                   # locale resolution helpers, RTL utilities
│   └── utils/                     # cn(), formatDate(), slugify (display only), readingTime display
├── hooks/                    # useSession, useCsrfToken, useBookmark, useNotifications, useDebouncedSearch
├── types/
│   ├── api/                    # Types mirroring §12 exactly, generated or hand-written from the doc
│   └── ui/                       # Component prop types not tied to the API
├── providers/                 # QueryProvider, SessionProvider, ToastProvider (composed in app/providers.tsx)
├── config/                    # site.config.ts (nav, roles enum, route access table), env.ts (typed env)
└── styles/                    # globals.css, fonts.css, tailwind design tokens
```

### 5.1 Directory responsibilities

| Directory | Purpose | Belongs here | Does NOT belong here |
|---|---|---|---|
| `app/` | Routing, layouts, route-level data composition | `page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`, thin server actions | Reusable UI, business/validation logic, API fetch implementations |
| `components/ui/` | shadcn primitives | Generated component files, minimal Tailwind theme overrides | Feature-specific logic, API calls |
| `components/shared/` | App-wide, feature-agnostic composites | `ArticleCard`, `Pagination`, `EmptyState` | Anything that only makes sense inside one feature |
| `features/<name>/` | Vertical slice per domain | Components, hooks, Zod schemas, local types for that domain | Cross-feature primitives (promote to `components/shared` if reused) |
| `lib/api/` | Server/client-safe fetch functions, typed request/response | One function per endpoint, error normalization | React state, JSX |
| `hooks/` | Reusable stateful logic bridging `lib/api` and components | `useBookmark`, `useSession` | One-off component state (`useState` inline is fine) |
| `types/api/` | Contracts mirroring backend responses | Interfaces from §12 | UI-only prop types |
| `config/` | Static, non-secret configuration | Role enum, nav structure, per-route min-role map | Secrets, runtime env values (use `lib/utils/env.ts` for those) |

---

## 6. Routes

Legend: 🔓 Public · 🔒 Any authenticated user · Author = AUTHOR+ · Editor = EDITOR+ · Admin = ADMIN+ · SuperAdmin = SUPER_ADMIN only.

**Locale prefix (§16.1):** every route below is shown unprefixed (Arabic, default) — the same route also exists at `/en/...` for English (e.g. `/articles` ⇄ `/en/articles`), served by the same `app/[locale]/...` files, not duplicated code.

| Route | Access | Purpose | Main API |
|---|---|---|---|
| `/` | 🔓 | Homepage: hero, featured/latest/popular articles, categories | `GET /articles`, `GET /categories` |
| `/articles` | 🔓 | Article listing with filters/search/sort/pagination | `GET /articles` |
| `/articles/[slug]` | 🔓 | Article detail + comments + related | `GET /articles/:slug`, `GET /articles/:articleId/comments` |
| `/categories/[slug]` | 🔓 | Category landing + its articles | `GET /categories/:slug`, `GET /articles?categoryId=` |
| `/search` | 🔓 | Search results across articles | `GET /articles?search=` |
| `/login` | 🔓 | Login | `POST /auth/login` |
| `/register` | 🔓 | Registration | `POST /auth/register` |
| `/forgot-password` | 🔓 | Request reset email | `POST /auth/forgot-password` |
| `/reset-password` | 🔓 | Consume reset token from email link | `POST /auth/reset-password` |
| `/verify-email` | 🔓 | Consume verify token from email link | `POST /auth/verify-email` |
| `/profile` | 🔒 | View/edit own profile, change password | `GET/PATCH /users/me`, `PATCH /auth/change-password` |
| `/bookmarks` | 🔒 | Own bookmarks | `GET/POST/DELETE /bookmarks` |
| `/notifications` | 🔒 | Notification list | `GET /notifications`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all` |
| `/studio/articles` | Author | "My Articles" (any status) | `GET /articles/mine` |
| `/studio/articles/new` | Author | Create article (DRAFT) | `POST /articles` |
| `/studio/articles/[id]/edit` | Author (owner) | Edit + submit + view own workflow state | `PATCH /articles/:id`, `PATCH /articles/:id/submit` |
| `/admin/dashboard` | Editor | Overview + top articles | `GET /dashboard/overview`, `GET /dashboard/articles/top` |
| `/admin/articles` | Editor | All articles, publish/reject/archive | `GET /articles/mine`-equivalent admin listing*, workflow endpoints |
| `/admin/articles/[id]` | Editor (or owner) | Full editorial detail + actions | `PATCH /articles/:id`, workflow endpoints |
| `/admin/comments` | Editor | Moderation queue | `GET /comments/moderation-queue`, approve/reject |
| `/admin/categories` | Editor | Manage categories | `GET/POST/PATCH /categories`, `DELETE /categories/:id` (Admin) |
| `/admin/tags` | Author-create / Editor-delete | Manage tags | `GET/POST /tags`, `DELETE /tags/:id` |
| `/admin/media` | 🔓 read / Author+ upload / Editor+ delete-others | Media library | `GET /media`, `POST /media/upload`, `DELETE /media/:id` |
| `/admin/users` | Admin | User list | `GET /users` |
| `/admin/users/[id]` | Admin | User detail, role assign, ban | `GET /users/:id`, `PATCH /users/:id/role`, `PATCH /users/:id/ban` |
| `/admin/audit-log` | SuperAdmin | Audit trail | `GET /dashboard/audit-log` |

\* There is no single "all articles regardless of author" admin listing endpoint documented — see §39.1 for the gap and the recommended workaround.

---

## 7. Role-Based Access

### 7.1 Frontend role matrix

| Feature | Guest | USER | AUTHOR | EDITOR | ADMIN | SUPER_ADMIN |
|---|---:|---:|---:|---:|---:|---:|
| Browse/read published articles | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Comment, bookmark, notifications | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Create/edit own article, submit | ❌ | ❌ | ✅ | ✅ | ✅ | ✅ |
| Upload media | ❌ | ❌ | ✅ | ✅ | ✅ | ✅ |
| Create tags | ❌ | ❌ | ✅ | ✅ | ✅ | ✅ |
| Publish/reject/archive any article | ❌ | ❌ | ❌ | ✅ | ✅ | ✅ |
| Moderate comments | ❌ | ❌ | ❌ | ✅ | ✅ | ✅ |
| Manage categories (create/edit) | ❌ | ❌ | ❌ | ✅ | ✅ | ✅ |
| Delete category | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ |
| Delete tag / delete others' media | ❌ | ❌ | ❌ | ✅ | ✅ | ✅ |
| Dashboard overview / top articles | ❌ | ❌ | ❌ | ✅ | ✅ | ✅ |
| User list/detail, assign role ≤EDITOR, ban | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ |
| Assign ADMIN/SUPER_ADMIN, ban SUPER_ADMIN, delete user | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |
| Audit log | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |
| User stats dashboard | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ |

### 7.2 Enforcement layers

1. **Server-side route protection** (real gate): each protected route group's `layout.tsx` calls a server helper (`requireRole(minRole)` / `requireAnyRole([...])`) that reads the session via a server-side call to `GET /auth/me` (forwarding cookies). Unauthorized → redirect to `/login?next=...` (no session) or a `403` page (wrong role). This runs before any page content streams.
2. **Middleware (`middleware.ts`)** — a lightweight, coarse pre-check (e.g., "no `access_token`/`refresh_token` cookie at all → redirect to login for known-protected path prefixes") purely to avoid a flash of protected UI; it is a UX optimization, not the security boundary, since middleware can't safely verify a JWT's role claims without hitting the backend (and shouldn't duplicate backend auth logic).
3. **UI conditional rendering** — nav items, buttons, and actions are hidden/shown based on the session's `role`, purely for a clean UX (a USER never sees a "Publish" button).
4. **Permission checks before mutation calls** — client code checks role before even attempting a call that would 403, to avoid a round trip and to show a clear "you don't have access" state instead of a generic error toast.

**Why frontend checks are UX only, not security:** every one of the above can be bypassed by a technically-inclined user (disabling JS, calling the API directly with curl, editing client state). The **actual** authorization boundary is entirely server-side: NestJS's `RolesGuard`, `OwnershipGuard`, and `OwnerOrRolesGuard` (§5.2 of the API doc) are what actually prevent a USER from publishing an article — the frontend hiding the button just prevents confusion and wasted requests. This must be stated explicitly to the team building this: **never treat a hidden button as a security control**, and always handle the `403`/`404` the backend can still legitimately return even after a client-side check.

---

## 8. Authentication Architecture

### 8.1 Token model recap (from backend doc §4.1)

| Token | Cookie | Lifetime | Notes |
|---|---|---|---|
| Access | `access_token` (HttpOnly) | 15 min | Also accepted via `Authorization: Bearer` for non-browser clients — **not used by this Next.js browser app** |
| Refresh | `refresh_token` (HttpOnly) | 30 days | Rotates on every use; reuse triggers family-wide revocation |
| CSRF | `csrf_token` (readable) | rotates with the above | Read by JS, echoed as `X-CSRF-Token` |

The frontend **never stores any token itself** — cookies are the only storage, set entirely by the backend.

### 8.2 Session flow

```
Application starts (SSR request or client hydration)
↓
Server Component calls GET /auth/me, forwarding incoming cookies
↓
Authenticated?
├── YES → SafeUser hydrated into SessionProvider (id, name, email, role, avatarUrl)
└── NO  → anonymous state; public UI renders; protected route groups redirect
```

```
Any client-side mutating request
↓
fetch via lib/api/client.ts (credentials: 'include', X-CSRF-Token attached)
↓
Response 401?
├── NO  → resolve normally
└── YES → call POST /auth/refresh (credentials included)
           ↓
           Success (200, new cookies + fresh csrf_token set)?
           ├── YES → re-read csrf_token, retry the ORIGINAL request once
           └── NO  → clear client session state, redirect to /login?next=<current path>
```

### 8.3 Concrete plan

- **Login (`/login`):** client form → `POST /auth/login` → on `200`, refetch/set session from returned `SafeUser`, redirect to `next` query param or `/`.
- **Register (`/register`):** client form → `POST /auth/register` → on `201`, session set (auto-logged-in), show "check your email to verify" banner (non-blocking — unverified users **can** still use the app per §4.3 of the API doc).
- **Logout:** `POST /auth/logout` (needs CSRF header since it's cookie-mutating) → clear client session state → redirect to `/`.
- **Logout-all (in Profile → Security):** `POST /auth/logout-all`.
- **Refresh:** implemented once, centrally, inside the API client's response interceptor (see §10) — every consumer of `lib/api` gets automatic 401→refresh→retry for free; components never call `/auth/refresh` directly except the client-side session bootstrap edge case below.
- **Session bootstrap on the client** (for client-only pages/components that need the session without a server parent providing it): a small `useSession()` hook backed by TanStack Query calling `GET /auth/me` once per navigation, with `staleTime` tuned to avoid hammering it, and invalidated on login/logout/refresh.
- **Failed refresh anywhere** → treat as a full logout: clear session, redirect with the current path preserved as `?next=`.
- **Concurrent 401s:** the client must **de-duplicate simultaneous refresh calls** (a single in-flight refresh promise shared by all callers) — several parallel requests hitting `401` at once must not fire `/auth/refresh` multiple times, since the backend rotates the refresh token on every use and a second concurrent call would look like reuse.
- **Account states:** a `403 Account is banned` / `403 Account is deactivated` from `/auth/login` (or from any authenticated call, if a session goes stale mid-session) must show a dedicated message, not the generic error toast, and should force logout state.

### 8.4 Does this need a Next.js BFF/API route layer?

Because the backend already issues HttpOnly cookies scoped correctly (assuming the Next.js app's origin is in `CORS_ORIGIN` and cookies are configured for that domain), **client components can call the NestJS API directly** with `credentials: 'include'` — no same-origin proxy is strictly required. A thin `app/api/*` proxy is only justified if:
- The frontend and backend end up on different top-level domains where `SameSite=Lax` cookies would not be sent cross-site on top-level navigations (verify this with the deployment topology before ruling it out), or
- The team wants to hide the backend origin from the browser entirely.

**Recommendation:** ship without a proxy first (same-site deployment, e.g. `app.rawayadomyat.com` calling `api.rawayadomyat.com` with proper `SameSite=Lax` + same registrable domain), and only add a proxy layer if the actual deployment topology requires it. Document this as an open infrastructure decision, not a frontend code decision.

---

## 9. CSRF Handling

- **Read:** a small utility `getCsrfToken()` in `lib/auth/csrf.ts` reads `csrf_token` from `document.cookie` (client-only; SSR requests don't need it since safe methods are exempt and any SSR mutation would be unusual).
- **Attach:** the central API client (§10) automatically adds `X-CSRF-Token: <value>` to every `POST`/`PATCH`/`DELETE` call that is cookie-authenticated (i.e., every call this app makes, since it never uses the Bearer flow).
- **Exempt calls:** `register`, `login`, `refresh`, `verify-email`, `forgot-password`, `reset-password` — the client must **not** try to attach a CSRF header on these (there may be no `csrf_token` cookie yet on first-ever visit), and must not error if the cookie is absent for these specific calls.
- **Rotation:** after `login`, `register`, or a `refresh`, **re-read** `csrf_token` before the next mutating call — never cache the header value beyond a single request. Simplest implementation: read it fresh from `document.cookie` inside the client wrapper on every call rather than storing it in memory/state.
- **Failure mode:** a `403 CSRF token mismatch` should be treated as a signal to re-read the cookie and retry once (covers the edge case where a login/refresh in another tab rotated the cookie); if it still fails, surface a generic "please refresh and try again" error rather than looping.

---

## 10. API Client Layer

### 10.1 Responsibilities of `lib/api/client.ts`

A single low-level `apiFetch<T>(path, options)` function, used by every resource module (`lib/api/articles.ts`, etc.), responsible for:

- **Base URL** — from a typed env var (`NEXT_PUBLIC_API_URL`), resolved once.
- **Credentials** — always `credentials: 'include'`.
- **Headers** — `Content-Type: application/json` for JSON bodies; omitted (let the browser set the multipart boundary) for `FormData` bodies (media upload); `X-CSRF-Token` attached per §9 rules; `Accept-Language` optionally set to support server-side locale resolution as a fallback to explicit `?locale=`.
- **Body handling** — JSON-serializes plain objects; passes `FormData` through untouched (media upload).
- **Envelope unwrapping** — every success response is `{ success, data, timestamp }`; the client returns `data` directly to callers so resource modules never repeat `.data.data` unwrapping. Callers still receive the **inner** pagination envelope (Style A/B, or a bare array) exactly as the backend returns it — normalizing *that* is the resource module's job (§10.2), since the two styles map to different call sites' needs.
- **Error parsing** — non-2xx responses are parsed into a typed `ApiError { statusCode, message, error, path }` and thrown, so callers can `try/catch` and pattern-match on `statusCode`.
- **401 → refresh → retry** — exactly one automatic retry per original request, using the de-duplicated in-flight refresh promise from §8.3. If refresh also fails, throw a distinguishable `SessionExpiredError` so calling code (or a top-level query error boundary) can redirect to login instead of showing an inline error.
- **Network errors** (fetch throws, no response at all) — normalized into an `ApiError` with a synthetic `statusCode: 0` and a generic "network" message, so UI code has one shape to branch on.

### 10.2 Responsibilities of per-resource modules (`lib/api/articles.ts`, etc.)

- One typed function per endpoint (e.g., `getArticles(params)`, `getArticleBySlug(slug, locale?)`, `createArticle(body)`, `submitArticle(id)`, `publishArticle(id)`…), each returning a precisely typed shape from §12.
- **Normalizing the two pagination styles** into one internal shape used by list-rendering components, e.g. `{ items: T[]; page: number; limit: number; total: number; totalPages: number; unreadCount?: number }`, so `ArticleList`/`Pagination` components don't need to know which backend style fed them.
- **Handling the two bare-array endpoints** (`GET /articles/:articleId/comments`, `GET /dashboard/audit-log`) by wrapping them into the same normalized shape client-side (computing `total`/`totalPages` as unavailable/`undefined` where the backend gives no meta) rather than leaking the inconsistency into components.
- Encoding documented constraints as TypeScript types/Zod schemas at the boundary (e.g., `tagIds` max 10, `content` 1–2000 chars) so invalid requests are caught before hitting the network, while still surfacing server-side validation errors verbatim when they occur (never assume client validation makes server errors impossible).

### 10.3 What NOT to build here

- No retry/backoff beyond the single 401 refresh-retry — don't silently retry `429`s or `500`s; surface them (§27).
- No client-side caching logic inside `lib/api/*` itself — caching/staleness is TanStack Query's job (§33/§34), keeping the API layer a pure, framework-agnostic fetch layer that Server Components can also import directly.

---

## 11. Endpoint → Frontend Mapping

Every documented endpoint is listed. "Internal only" marks routes the frontend never calls directly from a page but that still matter operationally.

| Backend Endpoint | Frontend Feature | Page/Component | Auth | Role | Usage |
|---|---|---|---|---|---|
| `GET /` | — | none | 🔓 | — | Not consumed by the frontend (liveness placeholder) |
| `GET /health` | — | none | 🔓 | — | Ops/monitoring only, not consumed by the frontend UI |
| `POST /auth/register` | Registration | `/register` `RegisterForm` | 🔓 | — | Create account |
| `POST /auth/login` | Login | `/login` `LoginForm` | 🔓 | — | Establish session |
| `POST /auth/refresh` | Session refresh | `lib/api/client.ts` interceptor | 🔓 | — | Internal — never called directly from a page |
| `POST /auth/logout` | Logout | Header/Profile "Log out" | 🔒 | any | Clear session |
| `POST /auth/logout-all` | Logout everywhere | Profile → Security | 🔒 | any | Revoke all sessions |
| `GET /auth/me` | Session bootstrap | Root layout / `useSession` | 🔒 | any | Determine current user |
| `PATCH /auth/change-password` | Change password | Profile → Security form | 🔒 | any | Update password |
| `POST /auth/verify-email` | Email verification | `/verify-email?token=` page | 🔓 | — | Consume emailed token |
| `POST /auth/forgot-password` | Request reset | `/forgot-password` form | 🔓 | — | Trigger reset email |
| `POST /auth/reset-password` | Reset password | `/reset-password?token=` page | 🔓 | — | Consume emailed token |
| `GET /users/me` | Profile view | `/profile` | 🔒 | any | Load own profile |
| `PATCH /users/me` | Profile edit | `/profile` `ProfileForm` | 🔒 | any | Update name/bio/avatar |
| `GET /users` | Admin user list | `/admin/users` | 🔒 | Admin+ | Table + search/filter |
| `GET /users/:id` | Admin user detail | `/admin/users/[id]` | 🔒 | Admin+ | Full profile view |
| `PATCH /users/:id/role` | Role assignment | `/admin/users/[id]` `RoleAssignDialog` | 🔒 | Admin+ (ceiling enforced server-side) | Change a user's role |
| `PATCH /users/:id/ban` | Ban/unban | `/admin/users/[id]` `BanToggle` | 🔒 | Admin+ | Ban or unban |
| `DELETE /users/:id` | Delete user | `/admin/users/[id]` `DeleteUserDialog` | 🔒 | SuperAdmin | Anonymize + soft-delete |
| `GET /categories` | Category browsing | Homepage, nav, `/categories/[slug]` sidebar | 🔓 | — | List, build tree client-side from `parentId` |
| `GET /categories/:slug` | Category landing | `/categories/[slug]` | 🔓 | — | Detail + `articleCount` |
| `POST /categories` | Create category | `/admin/categories` `CategoryForm` | 🔒 | Editor+ | New category |
| `PATCH /categories/:id` | Edit category | `/admin/categories` `CategoryForm` | 🔒 | Editor+ | Update translations/parent/order/slug |
| `DELETE /categories/:id` | Delete category | `/admin/categories` `DeleteCategoryDialog` | 🔒 | Admin+ | Hard delete |
| `GET /tags` | Tag browsing/autocomplete | Article editor tag-picker, `/admin/tags` | 🔓 | — | List/search tags |
| `POST /tags` | Create tag | Tag-picker "create new" / `/admin/tags` | 🔒 | Author+ | Create-or-return-existing |
| `DELETE /tags/:id` | Delete tag | `/admin/tags` | 🔒 | Editor+ | Hard delete |
| `GET /articles` | Public listing | `/`, `/articles`, `/categories/[slug]`, `/search` | 🔓 | — | Published feed, filters |
| `GET /articles/mine` | Author's own articles | `/studio/articles` | 🔒 | Author+ | Any status, own only |
| `GET /articles/:slug` | Article detail | `/articles/[slug]` | 🔓 | — | Public detail, increments views |
| `POST /articles` | Create article | `/studio/articles/new` | 🔒 | Author+ | New DRAFT |
| `PATCH /articles/:id` | Edit article | `/studio/articles/[id]/edit`, `/admin/articles/[id]` | 🔒 | owner or Editor+ | Update content/meta |
| `DELETE /articles/:id` | — | not built (§39.2) | 🔒 | owner or Editor+ | **Do not wire up — always 501** |
| `PATCH /articles/:id/submit` | Submit for review | `/studio/articles/[id]/edit` "Submit" button | 🔒 | owner only | DRAFT → PENDING_REVIEW |
| `PATCH /articles/:id/publish` | Publish | `/admin/articles/[id]` "Publish" button | 🔒 | Editor+ | → PUBLISHED |
| `PATCH /articles/:id/reject` | Reject | `/admin/articles/[id]` "Reject" dialog | 🔒 | Editor+ | → REJECTED (+ reason, not persisted — §39.3) |
| `PATCH /articles/:id/archive` | Archive | `/admin/articles/[id]` "Archive" button | 🔒 | Editor+ | → ARCHIVED |
| `GET /articles/:articleId/comments` | Comment thread | `/articles/[slug]` `CommentThread` | 🔓 | — | Approved thread tree |
| `POST /articles/:articleId/comments` | Post comment | `/articles/[slug]` `CommentForm` | 🔒 | USER+ | Root or reply |
| `PATCH /comments/:id` | Edit comment | `CommentThread` inline edit | 🔒 | owner | Within edit window |
| `DELETE /comments/:id` | Delete comment | `CommentThread` delete action | 🔒 | owner or Editor+ | Soft delete |
| `GET /comments/moderation-queue` | Moderation queue | `/admin/comments` | 🔒 | Editor+ | PENDING comments |
| `PATCH /comments/:id/approve` | Approve comment | `/admin/comments` row action | 🔒 | Editor+ | → APPROVED |
| `PATCH /comments/:id/reject` | Reject/spam comment | `/admin/comments` row action | 🔒 | Editor+ | → REJECTED/SPAM |
| `POST /bookmarks` | Add bookmark | `BookmarkButton` (article card/detail) | 🔒 | any | Toggle on |
| `GET /bookmarks` | List bookmarks | `/bookmarks` | 🔒 | any | Own list |
| `DELETE /bookmarks/:id` | Remove bookmark | `BookmarkButton`, `/bookmarks` row | 🔒 | owner | Toggle off (note: `200`, not `204` — §39.4) |
| `GET /notifications` | Notification list | `/notifications` | 🔒 | any | Paginated list |
| `GET /notifications/unread-count` | Unread badge | Header bell icon | 🔒 | any | Poll or refetch-on-focus |
| `PATCH /notifications/read-all` | Mark all read | `/notifications` "Mark all read" | 🔒 | any | Bulk mark |
| `PATCH /notifications/:id/read` | Mark one read | `/notifications` row click | 🔒 | owner | Single mark |
| `POST /media/upload` | Upload media | `MediaUploader` (article editor cover, media library) | 🔒 | Author+ | Cover images, library assets |
| `GET /media` | Media library | `/admin/media`, `MediaPicker` | 🔓 | — | Browse/search assets |
| `GET /media/:id` | Media detail | `MediaPicker` preview | 🔓 | — | Single asset |
| `DELETE /media/:id` | Delete media | `/admin/media` row action | 🔒 | uploader or Editor+ | Remove asset |
| `GET /dashboard/overview` | Dashboard cards | `/admin/dashboard` | 🔒 | Editor+ | Status counts, pending comments, total users |
| `GET /dashboard/articles/top` | Top articles widget | `/admin/dashboard` | 🔒 | Editor+ | Ranked list |
| `GET /dashboard/users/stats` | User stats widget | `/admin/dashboard` (Admin+ section) | 🔒 | Admin+ | Registrations chart, active authors |
| `GET /dashboard/audit-log` | Audit log | `/admin/audit-log` | 🔒 | SuperAdmin | Append-only trail |

**Coverage check:** every endpoint in §10 of the API doc appears above, either mapped to a concrete UI surface or explicitly marked as internal/not-built. No endpoint is unaccounted for.

---

## 12. TypeScript Type System

All types live under `types/api/` and mirror §11 of the backend doc exactly — no speculative fields. Enums are shared constants, not per-feature duplicated unions.

```ts
// types/api/enums.ts
export type Locale = 'AR' | 'EN';
export type Role = 'USER' | 'AUTHOR' | 'EDITOR' | 'ADMIN' | 'SUPER_ADMIN';
export type ArticleStatus =
  | 'DRAFT' | 'PENDING_REVIEW' | 'PUBLISHED' | 'SCHEDULED' | 'ARCHIVED' | 'REJECTED';
export type CommentStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'SPAM';
export type NotificationType =
  | 'COMMENT_REPLY' | 'ARTICLE_PUBLISHED' | 'COMMENT_MODERATED' | 'ARTICLE_APPROVED' | 'SYSTEM';

// types/api/envelopes.ts
export interface ApiSuccessEnvelope<T> { success: true; data: T; timestamp: string }
export interface ApiErrorBody {
  statusCode: number; message: string; error: string; path: string; timestamp: string;
}
export interface PaginatedStyleA<T> {
  data: T[]; meta: { page: number; limit: number; total: number; totalPages: number; unreadCount?: number };
}
export interface PaginatedStyleB<T> {
  items: T[]; total: number; page: number; limit: number; totalPages: number;
}
// Normalized shape used everywhere in components (see §10.2):
export interface NormalizedList<T> {
  items: T[]; page: number; limit: number; total?: number; totalPages?: number; unreadCount?: number;
}

// types/api/user.ts
export interface SafeUser {
  id: string; name: string; email: string; role: Role; avatarUrl: string | null;
} // exactly these 5 fields — no bio, no timestamps (see §39.5)

export interface AdminUserListItem extends SafeUser {
  isActive: boolean; isBanned: boolean; createdAt: string;
}
export interface AdminUserDetail extends AdminUserListItem {
  bio: string | null; emailVerifiedAt: string | null; updatedAt: string;
}

// types/api/category.ts
export interface CategoryView {
  id: string; slug: string; parentId: string | null; order: number;
  name: string; description: string | null; isFallbackLocale: boolean;
}
export interface CategoryDetailView extends CategoryView { articleCount: number }
export interface CategoryTranslationInput { locale: Locale; name: string; description?: string }
export interface CategoryAdminView {
  id: string; slug: string; parentId: string | null; order: number;
  translations: { locale: Locale; name: string; description: string | null }[];
  isComplete: boolean;
}

// types/api/tag.ts
export interface TagView { id: string; slug: string; name: string; isFallbackLocale: boolean }
export interface TagAdminView {
  id: string; slug: string; translations: { locale: Locale; name: string }[]; isComplete: boolean;
}

// types/api/article.ts
export interface ArticleFlatView {
  id: string; slug: string; status: ArticleStatus;
  author: { id: string; name: string };
  categoryId: string | null;
  title: string | null; excerpt: string | null;
  publishedAt: string | null; scheduledAt: string | null;
  viewCount: number; isFallbackLocale: boolean;
}
export interface ArticleDetailView extends ArticleFlatView {
  content: string | null; readingTimeMinutes: number | null;
}
export interface ArticleTranslationInput {
  locale: Locale; title: string; excerpt?: string; content: string; readingTimeMinutes?: number;
}
export interface ArticleAdminView {
  id: string; slug: string; status: ArticleStatus;
  authorId: string; categoryId: string | null; coverImageId: string | null;
  translations: { locale: Locale; title: string; excerpt: string | null; content: string; readingTimeMinutes: number | null }[];
  tagIds: string[]; isComplete: boolean;
  publishedAt: string | null; scheduledAt: string | null; isFeatured: boolean;
}
export interface CreateArticleBody {
  categoryId?: string; coverImageId?: string; tagIds?: string[]; // max 10
  isFeatured?: boolean; translations: ArticleTranslationInput[];
}
export type UpdateArticleBody = Partial<CreateArticleBody>;

// types/api/comment.ts
export interface CommentAuthorRef { id: string; name: string; avatarUrl: string | null }
export interface CommentNode {
  id: string; content: string; status: CommentStatus;
  author: CommentAuthorRef; articleId: string; parentId: string | null;
  createdAt: string; updatedAt: string; deletedAt: string | null;
  replies?: CommentNode[]; // only present on thread endpoint
}
export interface ModerationQueueItem extends CommentNode {
  moderatedById: string | null; moderatedAt: string | null;
  article: { id: string; slug: string; title: string | null };
}

// types/api/bookmark.ts
export interface BookmarkView {
  id: string; articleId: string; createdAt: string;
  article: { id: string; slug: string; title: string | null };
}

// types/api/notification.ts
export interface NotificationView {
  id: string; type: NotificationType; isRead: boolean;
  payload: Record<string, unknown>; createdAt: string;
}

// types/api/media.ts
export interface MediaResponseDto {
  id: string; url: string; mimetype: string; size: number;
  width: number | null; height: number | null; alt?: string;
  uploadedByName: string; createdAt: string;
}

// types/api/dashboard.ts
export interface DashboardOverview {
  articlesByStatus: { status: ArticleStatus; _count: number }[];
  pendingComments: number; totalUsers: number;
}
export interface TopArticleItem {
  id: string; slug: string; viewCount: number; bookmarkCount: number; title: string | null;
}
export interface UserStats {
  registrations: { day: string; count: number }[]; activeAuthors: number;
}
export interface AuditLogEntry {
  id: string; actorId: string | null; action: string;
  entityType: string; entityId: string; metadata: Record<string, unknown> | null;
  ip: string | null; createdAt: string;
  actor: { id: string; name: string; email: string; role: Role } | null;
}
```

**Auth request/response types** (`types/api/auth.ts`): `RegisterBody { name; email; password }`, `LoginBody { email; password }`, `ChangePasswordBody { currentPassword; newPassword }`, `VerifyEmailBody { token }`, `ForgotPasswordBody { email }`, `ResetPasswordBody { token; newPassword }`, all auth-session responses typed as `{ user: SafeUser }`.

---

## 13. Design System

> **Superseded 2026‑08‑24:** the palette below now mirrors the real `src/app/globals.css` supplied by the team, replacing the earlier proposed Damietta palette. This is a **token audit and application plan** for the existing file, not a proposal to redesign it — treat §13.1's colors as fixed inputs and build everything else (badges, charts, RTL rules) on top of them.

### 13.1 Actual tokens (from `globals.css`)

**Light mode (`:root`):**

| Token | Value | Role |
|---|---|---|
| `--background` | `#F8F9FD` | Page background — cool, near-white |
| `--foreground` | `#1e1e2e` | Body/heading text |
| `--card` / `--popover` | `#ffffff` | Elevated surfaces |
| `--primary` | `#0075FF` | Primary actions, links, active states — a saturated blue, not the earlier teal proposal |
| `--secondary` | `#66CDAA` (medium aquamarine) | Secondary accent/success-adjacent tone |
| `--muted` | `#f1f3f9` / `--muted-foreground` `#6b7280` | De-emphasized backgrounds/text |
| `--accent` | `#eef2ff` | Subtle highlight backgrounds (hover states, selected rows) |
| `--destructive` | `oklch(0.577 0.245 27.325)` (a saturated red) | Errors, destructive actions, `REJECTED`/banned states |
| `--border` / `--input` | `#e2e8f0` | Hairlines, form borders |
| `--ring` | `#93c5fd` | Focus rings |
| `--chart-1..5` | `oklch(...)` categorical palette | Dashboard charts (§25, registrations chart, top-articles) |
| `--sidebar*` | Mirrors `background`/`primary`/`accent` | Admin sidebar theming |

**Dark mode (`.dark`)** swaps to a near-black `#0f1117` background, `#e8eaf0` foreground, a brighter `#3d9bff` primary (kept accessible against the dark surface), and `oklch(1 0 0 / …%)` alpha-based borders/inputs so they scale correctly with Tailwind's opacity modifiers. Dark mode is switched via a `.dark` class on `<html>`, implying **`next-themes`** (or an equivalent class-toggling approach) is the intended mechanism — confirm this dependency exists once `package.json` is available (§1).

**Radius scale:** a single `--radius: 0.625rem` base, with `sm`/`md`/`lg`/`xl`/`2xl`/`3xl`/`4xl` all derived from it via `calc()` in `@theme inline` — components should reach for the semantic Tailwind radius utility (`rounded-md`, `rounded-lg`, …) rather than hardcoding a pixel value, so the whole app's roundedness stays tunable from one variable.

### 13.2 Frontend-plan implications

- **Drop the Damietta-specific hex tokens (`--ink`/`--paper`/`--nile`/`--damietta-clay`/`--reed`/`--stone`) from every earlier section that referenced them.** Wherever this plan (§18 Homepage, §25 Admin Dashboard, `StatusBadge`, chart components) mentioned those names, read them as the equivalent real token instead: `--foreground`/`--background` for ink/paper, `--primary` for the old `--nile` accent, `--secondary` for the old `--reed`, `--destructive` for the old brick-red, `--muted-foreground` for `--stone`.
- **Status colors (`StatusBadge`, referenced in §14/§19/§20/§25):** map semantically onto the existing palette rather than inventing new hexes —
  - `PUBLISHED` / `APPROVED` → `--secondary` (aquamarine reads as a calm "good" state)
  - `PENDING_REVIEW` / `PENDING` → `--primary` at reduced opacity or `--accent` background with `--primary` text (needs an "in progress," not alarming, treatment)
  - `REJECTED` / `SPAM` / banned/deactivated → `--destructive`
  - `DRAFT` / `ARCHIVED` → `--muted-foreground` on `--muted` background
  - `SCHEDULED` → `--primary` (kept distinct from `PUBLISHED` via an outline/border variant rather than a new color, so the palette doesn't grow past what's already defined)
- **Editorial identity is carried by typography and layout, not a bespoke palette** — since the color system is a standard shadcn/Radix-derived set (blue primary, aquamarine secondary) rather than the earlier Damietta-specific proposal, lean more heavily on §15 (Cairo typography), generous editorial spacing, and restrained card usage to keep the site from reading as a generic dashboard template — the "premium/editorial" feel now has to come from layout and type discipline, since the color palette itself is fairly conventional.
- **`--title-color`** is a bespoke token (not part of shadcn's standard set) used specifically by the `.heading` utility (gradient `h2` + bold `p` pattern already defined in `@layer base`). Reuse this exact `.heading` class for section headers across the public site (homepage section titles, category page headers) instead of hand-rolling new heading treatments, so the gradient-heading motif stays consistent and doesn't multiply into several competing "hero text" styles.
- **`text-lamp` / `text-lamp-glow` utilities** (existing decorative text-shadow/shine animations) are a good fit for a single hero moment (e.g., the homepage hero headline or a "Featured" label) per §17/§18 — use sparingly (one instance per page) exactly as the corniche-rule concept intended, not as a repeated decorative motif.
- **`@radix-ui/themes` import alongside shadcn/ui:** flag this explicitly for Phase 1 (§37/§42 M0) — shadcn/ui components are built directly on Radix primitives with Tailwind classes, while `@radix-ui/themes` is a separate, fully-styled component library with its own CSS custom properties and visual defaults. Importing both risks specificity conflicts (e.g., `@radix-ui/themes`'s own button/card styles competing with shadcn's). Confirm with whoever set this up whether `@radix-ui/themes` components are actually being used anywhere, or whether this import is leftover/unused and safe to remove — don't silently build new UI against both systems.

### 13.3 RTL note carried from the existing CSS

The supplied `[contenteditable] blockquote`/`ul`/`ol` rules already use `border-right`/`padding-right` (physical, not logical properties) — consistent with an RTL-first assumption, but **not** using the logical-property approach recommended in §16 for the rest of the app. Leave these specific rules as-is (they're scoped to the rich-text editor and already correct for RTL), but do not copy this physical-property pattern into new components going forward — new code should use `ps-*`/`pe-*`/`border-inline-end` etc. so the app doesn't silently break if an LTR (English UI chrome) mode is ever added per the open question in §16.

---

## 14. shadcn/ui Component Usage

| Component | Where used |
|---|---|
| `Button` | Everywhere: primary/secondary/ghost/destructive variants for CTAs, workflow actions, form submits |
| `Input` / `Textarea` | Auth forms, profile form, comment form, article title/excerpt fields |
| `Form` (react-hook-form integration) | All forms (§26) |
| `Select` | Role filter (admin users), sort dropdown (articles), category picker |
| `Dialog` | Confirm-destructive actions (ban user, delete category/tag/media, reject article/comment with reason input), role-assign dialog |
| `Sheet` | Mobile nav drawer, admin sidebar on small screens, notification panel on mobile |
| `DropdownMenu` | User account menu (header), row actions in admin tables |
| `Tabs` | Article editor (AR/EN translation tabs), profile (Profile/Security tabs), dashboard sections |
| `Card` | Featured article hero blocks, dashboard stat cards, category cards |
| `Table` | Admin users, moderation queue, media library (table view toggle), audit log |
| `Badge` | `StatusBadge` (article/comment status), role badges, "Featured" tag, category pills |
| `Alert` | Inline form-level errors, "email not verified" banner, account-banned notice |
| `Toast` (`Toaster`/`useToast`) | Success/error feedback for all mutations (publish succeeded, bookmark added, etc.) |
| `Skeleton` | Loading states for lists, cards, tables (§28) |
| `Pagination` (custom on top of shadcn primitives, since shadcn doesn't ship one out of the box) | Article listing, admin tables, notifications, bookmarks |
| `Command` | Tag picker (search-as-you-type against `GET /tags`), media picker search |
| `Popover` | Date/range pickers for dashboard filters, tag picker trigger |
| `Calendar` | Audit-log `from`/`to` date filters, dashboard `range` custom-date option if added later |

Rule: reach for a shadcn primitive first; only build a custom component when the interaction genuinely isn't covered (e.g., the threaded `CommentThread`, the `WorkflowStatusStepper`, `MediaUploader` drop-zone).

---

## 15. Typography

- **Font loading:** self-host Cairo via `next/font/local` (weights 400/500/600/700, Arabic + Latin subsets) to avoid a FOUC and external request; expose as a CSS variable (`--font-cairo`) consumed by Tailwind's `fontFamily.sans`. Load the Latin fallback (IBM Plex Sans/Inter) the same way, exposed as `--font-latin`, and apply it via `:lang(en)` / a `.font-latin` utility for English-heavy admin/dashboard zones rather than globally overriding Cairo everywhere.
- **Arabic typography specifics:** slightly increased `line-height` (1.7–1.8 for body copy) versus typical Latin defaults, since Arabic script benefits from more vertical breathing room; `letter-spacing: normal` (never apply Latin-style tracking to Arabic — it breaks ligature/joining rendering); numerals default to **Western Arabic numerals (0–9)** for consistency with the backend's data (dates, counts) unless a specific decision is made to localize digits — call this out as a product decision, not a default assumption.
- **Headings:** Cairo SemiBold/Bold, a clear modular scale (e.g., `text-4xl`/`3xl`/`2xl`/`xl` mapped to H1–H4), tightened `line-height` (1.2–1.3) at large sizes only.
- **Body:** Cairo Regular for AR, `--font-latin` Regular for EN-heavy zones, base `text-base`/`text-lg` for article body copy (reading comfort prioritized over density).
- **Metadata/labels** (timestamps, author bylines, category pills, table headers): Cairo Medium, smaller size, `--stone` color, often `uppercase tracking-wide` **only** for short English labels in the admin UI (avoid uppercase-tracking on Arabic — it doesn't have the same effect and can hurt legibility).
- **Responsive type:** fluid scale via `clamp()` for hero/H1 sizes so the homepage hero doesn't force horizontal scroll or awkward wrapping on narrow RTL layouts; fixed-step scale for body/UI text (fluid body text hurts predictability in dense admin tables).

---

## 16. RTL & Localization (i18n) Strategy

> **Resolved 2026‑08‑24:** the open question in the earlier draft of this section ("Arabic-only chrome vs. fully bilingual chrome") is settled — **the UI chrome itself must be localized** (AR/EN), not just the content. This section replaces the earlier "flag as a product decision" framing with a concrete plan, and the corresponding open item has been removed from §42.

### 16.1 Library and routing

- **Library: [`next-intl`](https://next-intl.dev/).** It's the standard App-Router-native i18n solution (unlike `next-i18next`, which targets the Pages Router), supports locale-prefixed routing via middleware, server- and client-side message access, and — critically for this project — ICU MessageFormat, which handles **Arabic's plural rules correctly** (`zero`/`one`/`two`/`few`/`many`/`other`, not just singular/plural like English). This matters for real strings in this app: comment counts, "X minutes ago," "N articles in this category," etc.
- **Routing structure:** wrap the entire route tree from §4.1 in a `[locale]` dynamic segment:

```
app/
├── [locale]/                  # 'ar' | 'en'
│   ├── layout.tsx              # reads `locale`, sets <html lang dir>, loads messages
│   ├── (public)/…
│   ├── (auth)/…
│   ├── (account)/…
│   ├── (studio)/…
│   └── (admin)/…
├── layout.tsx                  # minimal root layout (fonts, top-level providers only)
└── middleware.ts                # next-intl locale middleware, composed with the auth pre-check (§8.3)
```

- **Locale prefix strategy:** `localePrefix: 'as-needed'` with **`ar` as the default, unprefixed locale** and `en` requiring an explicit `/en` prefix — i.e. `/articles/my-slug` serves Arabic, `/en/articles/my-slug` serves English. This matches "RTL-first Arabic interface" from the original brief while still giving English a real, crawlable, bookmarkable URL rather than a client-only toggle.
- **`middleware.ts` composition:** `next-intl`'s middleware handles locale detection (cookie-persisted preference → `Accept-Language` fallback → default `ar`) and redirects/rewrites to the prefixed path. Because Next.js only supports a single `middleware.ts`, the existing coarse auth pre-check from §8.3 (checking for the presence of the auth cookie on protected path prefixes) must be **composed into the same file**, run after locale resolution so redirect targets (`/login`, `/en/login`) are already locale-correct.

### 16.2 UI locale vs. content locale — how they relate

- **Public site:** the UI locale (from the `[locale]` route segment) **drives** the content locale sent to the backend (`?locale=` on `GET /articles`, `/categories`, `/tags`) — a reader on `/en/articles/my-slug` sees the English UI chrome *and* requests the English article translation by default. This is the natural behavior for a public reader and needs no extra UI.
- **Author/Editor/Admin surfaces:** UI locale and content locale are **decoupled**. An editor whose own interface is set to Arabic still needs to review/edit an article's English translation without switching their entire back-office language. The article editor's existing AR/EN `Tabs` (§20) remain independent of the admin's UI locale — the tabs are a content-locale selector, not a UI-language switcher, and this must be visually distinct in the editor (e.g., the UI-locale switcher lives in the account menu; the AR/EN tabs live inside the article form).
- **Locale switcher component:** a single shared `LocaleSwitcher` (header, and account menu) that swaps only the `[locale]` segment of the current path (via `next-intl`'s `useRouter`/`usePathname`, which are locale-aware), preserving the rest of the route (e.g., switching from `/en/articles/my-slug` to `/articles/my-slug`, not back to the homepage).

### 16.3 Message catalogs

- `messages/ar.json` and `messages/en.json`, structured by feature to mirror `features/<name>/` (`auth.*`, `articles.*`, `comments.*`, `dashboard.*`, `common.*` for shared strings like button labels/status names). Keep **backend-driven content** (article titles, category names — already translated server-side per §2.1) entirely separate from **UI-string catalogs** — never duplicate backend content translation logic on the frontend.
- `StatusBadge` and other enum-driven labels (`ArticleStatus`, `CommentStatus`, `Role`) resolve their display text from `common.status.*`/`common.role.*` message keys, not hardcoded strings, so both language versions of "Pending Review"/"قيد المراجعة" etc. stay in one place.
- Pluralization/interpolation via ICU syntax (e.g., `"commentCount": "{count, plural, zero {لا تعليقات} one {تعليق واحد} two {تعليقان} few {# تعليقات} many {# تعليقًا} other {# تعليق}}"` for Arabic, with a simpler English equivalent) — translators need to be briefed that Arabic requires all six ICU plural categories, not just one/other.
- **Translation ownership:** UI-string catalogs are static JSON maintained by the frontend team/translators as part of the codebase (versioned, reviewed in PRs) — this is different from the backend's per-entity `translations[]` content, which is authored through the article/category/tag editors at runtime. Don't conflate the two workflows.

### 16.4 `dir`/`lang` now derived from locale, not hardcoded

- The `[locale]/layout.tsx` sets `<html lang={locale} dir={locale === 'ar' ? 'rtl' : 'ltr'}>` — **dynamic**, not the earlier hardcoded `dir="rtl"`. Every other rule in this section (logical properties, icon mirroring, breadcrumb order, table column order) now needs to work correctly in **both** directions, not just RTL, since `/en/*` genuinely renders LTR.
- **Logical CSS properties throughout:** `margin-inline-start/end`, `padding-inline-start/end`, `inset-inline-start/end`, `text-align: start/end` instead of hardcoded `left`/`right`/`ml-`/`mr-` Tailwind utilities. Tailwind's logical-property utilities (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`) are used exclusively in shared components; a lint rule (`eslint-plugin-tailwindcss` config or a custom rule) should flag any `ml-`/`mr-`/`left-`/`right-` usage in `components/`/`features/` — this check now matters even more, since it's the only thing that makes the `/en/*` tree render correctly without a second, duplicated set of LTR-specific styles.
- **Icons:** directional icons (arrows, chevrons for "next/back," breadcrumb separators) must be mirrored based on the resolved `dir`, not a fixed assumption (`transform: scaleX(-1)` conditionally via a small `DirectionalIcon` wrapper reading `dir` from context) — non-directional icons (bell, heart/bookmark, trash) are left as-is in both directions.
- **Breadcrumbs/navigation:** rendered with logical order (first crumb = "start") — build with `flex-row` and let the ambient `dir` handle the visual flip naturally in both languages, rather than manually reversing arrays or branching layout code per locale.
- **Forms:** label/input alignment follows `text-align: start`; validation icons/error text sit at the logical "end" — verified in both `/ar/*` and `/en/*` during QA (§38 adds an explicit bilingual pass).
- **Tables (admin):** column order follows document order (don't manually reverse column arrays); numeric columns (counts, views) are typically kept LTR-aligned internally for scanability in both directions — a common, acceptable exception, applied consistently regardless of UI locale.
- **Numbers/dates:** render dates via `Intl.DateTimeFormat(locale === 'ar' ? 'ar-EG' : 'en-US', ...)`, driven by the resolved `[locale]` segment — centralize in a single `formatDate()` util that takes the active locale as a parameter (via `next-intl`'s `useLocale()`/`getLocale()`) so the choice is never hardcoded per component.

### 16.5 Admin/back-office scope decision

Confirm explicitly (recommended default: **yes**) whether the admin/back-office (`(admin)`, `(studio)`) gets the same full `[locale]` treatment as the public site, or ships Arabic-only chrome first with English added later. Given the brief's "RTL-first Arabic interface" framing was about the *public-facing* product, it's reasonable to sequence **public site bilingual first (Milestone M5), admin bilingual as a fast-follow (folded into M11)** rather than blocking the whole rebuild on translating every back-office string on day one — see §42.

---

## 17. Animation Plan

Library: **GSAP** (per brief; confirm against actual `package.json` at implementation time — §1). Load via the standard `gsap` package plus `@gsap/react`'s `useGSAP()` hook for correct cleanup in React.

| Area | Animation | Notes |
|---|---|---|
| Hero (homepage) | Staggered fade/slide-up of headline, subhead, and featured-article card on load | One orchestrated entrance, not per-element competing animations |
| Page transitions | Subtle fade/cross-fade between route changes (App Router `template.tsx` + GSAP) | Keep under ~200ms; never block interaction |
| Article cards | Scroll-triggered reveal (fade + slight translate-Y) as the listing grid scrolls into view, using `ScrollTrigger` | Batch via `ScrollTrigger.batch` for list performance, not one trigger per card |
| Scroll reveal (article body) | Optional subtle reveal for pull-quotes/section breaks in long-form articles | Restrained — this is editorial content, not a landing page |
| Image reveal | Cover images clip/scale-in on first paint of article detail/hero | One-time, not looping |
| Navigation | Mobile `Sheet` drawer slide-in (can lean on shadcn/Radix's built-in transition; GSAP only if finer control is needed) | Don't duplicate Radix's own animation system unnecessarily |
| Dashboard | Number count-up on stat cards (`GET /dashboard/overview` totals) on first render | Small, purposeful; skip on subsequent re-fetches/polling to avoid distracting counters |
| Modals | Rely on shadcn/Radix `Dialog`/`Sheet` transitions; GSAP not needed here | Avoid animating two systems on the same element |
| Tables | No animation on row-level data (distracting in a data-dense admin context); row insert/remove can get a brief height/opacity transition via CSS, not GSAP | |
| Hover interactions | CSS transitions (`transition-colors`, `transition-transform` at `scale-[1.02]`) for card/button hover — GSAP reserved for orchestrated/scroll-driven work, not micro hovers | Keeps bundle usage of GSAP proportional to what it's actually needed for |

**Reduced motion:** every GSAP timeline checks `window.matchMedia('(prefers-reduced-motion: reduce)')` (centralize in a `usePrefersReducedMotion()` hook) and either skips straight to the end state or reduces duration/distance dramatically — never fully silent-fails to a broken/invisible state. CSS transitions use the `motion-reduce:` Tailwind variant to disable transforms.

**Performance:** GSAP timelines are created inside `useGSAP()` with proper `contextSafe`/cleanup on unmount; scroll-triggered work is batched; nothing animates `layout`-affecting properties (width/height) — stick to `transform`/`opacity`.

---

## 18. Homepage Plan

| Section | Purpose | Data source / Endpoint | Component | Loading | Empty | Error | Responsive | Animation |
|---|---|---|---|---|---|---|---|---|
| Hero | Orient + surface the single most important story | `GET /articles?sort=newest&limit=1` (or `isFeatured` client-filtered from a slightly larger fetch, since there's no `isFeatured` query filter documented — see §39.6) | `HeroSection` (Server Component fetch, Client wrapper for animation) | Skeleton hero block | Falls back to latest published article; if none published at all, hero renders a neutral "new here" state instead of erroring | Render nothing/collapse section rather than a broken hero | Full-width on mobile, split image/text on desktop | Staggered entrance (§17) |
| Featured articles | Editorial picks | `GET /articles?sort=newest&limit=6` filtered client-side on `isFeatured` (no dedicated query param exists — §39.6) | `ArticleGrid` | Skeleton cards ×6 | "No featured articles yet" `EmptyState` | `ErrorState` with retry | 1 col mobile → 3 col desktop | Scroll reveal |
| Latest articles | Freshness | `GET /articles?sort=newest&page=1&limit=8` | `ArticleGrid` + "See all" link to `/articles` | Skeleton cards | `EmptyState` | `ErrorState` | 2 col mobile → 4 col desktop | Scroll reveal |
| Popular articles | Social proof / discovery | `GET /articles?sort=mostViewed&limit=5` | `ArticleList` (compact rows, ranked) | Skeleton rows | `EmptyState` | `ErrorState` | Stacked list all breakpoints | None (dense list, avoid motion overload) |
| Categories | Browse entry points | `GET /categories?limit=8` (ordered by `order`) | `CategoryPillRow` | Skeleton pills | Section hidden if zero categories | `ErrorState` inline, non-blocking | Horizontal scroll on mobile, wrap on desktop | Subtle stagger fade |
| CTA (join/newsletter or "become a contributor") | Convert guests | Static content — no backend endpoint (do not invent a newsletter/subscription endpoint that doesn't exist) | `CtaBanner` | — | — | — | Full width, stacked on mobile | Fade-in on scroll |
| Footer | Nav + legal + corniche signature rule | Static + `GET /categories` for footer nav | `Footer` | — | — | — | Multi-column desktop → stacked mobile | None |

All sections use only data confirmed available from the backend; no "trending searches," "newsletter signup," or "social feed" widgets are planned, since no such endpoints exist.

> **M5 scoping correction (verified against the live backend):** the public article shapes (`ArticleFlatView` / `ArticleDetailView`, §39.15) expose **no `isFeatured` field at all** — it exists only on the admin `ArticleAdminView`, and `GET /articles` has no filter/sort for it (§39.6). M5 therefore **does not fake a "Featured" band**: the homepage ships the Hero (= newest published article) plus **one merged "Latest Articles" grid** feeding both hero and the §18 "Latest" section, alongside Popular and Categories. The separate "Featured articles" row is deferred until the backend exposes `isFeatured` publicly on read; the `isFeatured` admin toggle (§941) is an M11 back-office concern. Do not reintroduce a featured band as a client-side filter game on a public shape that cannot observe it.

---

## 19. Article Experience

| Feature | Endpoint(s) | Notes |
|---|---|---|
| Listing | `GET /articles` | Filters: `categoryId`, `tagId`, `search`, `sort` (`newest`/`oldest`/`mostViewed`), `locale`, `page`, `limit` |
| Detail | `GET /articles/:slug` | Increments view count on every request (§39.7 — design around this, don't refetch on tab focus) |
| Search | `GET /articles?search=` | Debounced input (≈400ms), full-text (Postgres tsvector) — surface as a dedicated `/search` page and an inline typeahead in the header is optional (no dedicated typeahead endpoint beyond the same search param) |
| Filtering | `categoryId`, `tagId` query params | Category filter drives `/categories/[slug]`; tag filter drives a `?tagId=` state on `/articles` |
| Pagination | `page`/`limit` in Style A envelope | Standard `Pagination` component, URL-state-driven (`?page=`) so it's shareable/back-button-safe |
| Categories | `GET /categories` | Sidebar/filter facet, tree built client-side from `parentId` (§39.8) |
| Tags | `GET /tags` | Chip list on article detail, clickable to filtered listing |
| Related articles | No dedicated endpoint | Derive client-side: fetch `GET /articles?categoryId=<current>&limit=4` excluding the current article — label internally as "more in this category," not "related" (accuracy of what's actually being shown) |
| Bookmarks | `POST/DELETE /bookmarks`, `GET /bookmarks` | See §22 |
| Comments | `GET/POST /articles/:articleId/comments`, `PATCH/DELETE /comments/:id` | See §21 |
| Author information | `article.author: { id, name }` on the article view | Byline only — no public author profile page exists in the API (no `GET /users/:id` for non-admins), so do **not** build a public "author page" route; render the byline as plain text, not a link, unless/until such an endpoint exists |

---

## 20. Article Authoring

| Action | Endpoint | Notes |
|---|---|---|
| Create | `POST /articles` | Always lands in DRAFT; redirect to the edit screen on success |
| Draft (autosave) | `PATCH /articles/:id` | No dedicated autosave endpoint — implement as a debounced `PATCH` (e.g., every 20–30s of inactivity or on blur), not a true realtime autosave; show a "saved" indicator tied to the PATCH response, not optimistic |
| Edit | `PATCH /articles/:id` | Owner or Editor+; translation entries upsert per locale — the editor UI is tabbed AR/EN (§14), each tab's fields map to one `translations[]` entry |
| Submit | `PATCH /articles/:id/submit` | Owner only, DRAFT → PENDING_REVIEW; disable the button once already submitted (status-driven) |
| Publish | `PATCH /articles/:id/publish` | Editor+ only surface (`/admin/articles/[id]`), from PENDING_REVIEW or SCHEDULED |
| Schedule | **Not a distinct action** — `SCHEDULED` exists as a status and `scheduledAt` as a field, but no documented endpoint transitions an article *into* `SCHEDULED`; it only appears as a valid *source* status for `publish`. **Do not build a "Schedule" button that calls a nonexistent endpoint** — surface `scheduledAt` as a **read-only** field if ever set by another means, and flag this gap explicitly to the backend team (§39.9) rather than faking a schedule picker that silently does nothing |
| Reject | `PATCH /articles/:id/reject` | Editor+, requires `reason` in the form (validated 1–500 chars) even though it isn't persisted — collect it for the moderator's own record/toast confirmation, and be explicit in the UI copy that the author will not see this reason anywhere (§39.3), rather than implying it's communicated |
| Archive | `PATCH /articles/:id/archive` | Editor+, from PUBLISHED or SCHEDULED |
| Feature (isFeatured) | `PATCH /articles/:id` with `isFeatured: true/false` | Toggle in the editor (Editor+ only, since it affects homepage curation — enforce this as a UI-level permission even though the endpoint itself is owner-or-editor for general edits) |
| Categories/Tags | `categoryId`, `tagIds` in create/update body | Single-select category dropdown; multi-select tag picker (max 10) with create-new-tag inline (`POST /tags`) |
| Cover image | `coverImageId` in create/update body | Upload via `POST /media/upload` first, then attach the returned `id`; show the `MediaPicker` to reuse an existing library asset as an alternative to a fresh upload |
| Translations | `translations[]` | AR and EN tabs; `isComplete` (admin view) drives a "missing EN/AR translation" warning badge in the editor and in `/studio/articles` list |

**Workflow UI:** a `WorkflowStatusStepper`/badge component renders the current status and only shows the buttons valid for that status + the viewer's role (cross-referencing §2.2's transition diagram), rather than showing all buttons and relying on the backend's `409` to disable them after the fact.

---

## 21. Comments

| Action | Endpoint | Notes |
|---|---|---|
| List | `GET /articles/:articleId/comments` | Bare array, not paginated (§39.10) — render the full approved tree at once; if threads get large, consider client-side "show more replies" collapsing rather than requesting server pagination that doesn't exist |
| Create | `POST /articles/:articleId/comments` | Root or reply (`parentId`); rate-limited 5/min — surface a friendly "you're commenting too fast, try again shortly" on `429`, not a generic error |
| Reply | Same endpoint with `parentId` | Reply composer nested under the parent, collapsible |
| Edit | `PATCH /comments/:id` | Only show the "edit" affordance when: viewer is the author AND (status is PENDING, OR status is APPROVED and `createdAt` is within 15 minutes) — compute this client-side for UX but always handle the server's `409`/`403` gracefully since clocks can drift |
| Delete | `DELETE /comments/:id` | Owner or Editor+; confirm via `Dialog`; render the resulting `[deleted]` placeholder immediately (optimistic-safe since it's a terminal state) rather than removing the node from the tree |
| Moderation | `GET /comments/moderation-queue` | Editor+ only, `/admin/comments`, paginated Style A, shows `article: {id, slug, title}` context per row |
| Approve | `PATCH /comments/:id/approve` | Row action, optimistic status update with rollback on error |
| Reject | `PATCH /comments/:id/reject` | Dialog collecting optional `reason` + `markAsSpam` checkbox |

**Auto-approval UX note:** when the logged-in user is EDITOR+, their own comment posts should show as immediately APPROVED in the UI (no "pending moderation" toast) since the backend auto-approves them — branch the success-state copy on the viewer's role.

---

## 22. Bookmarks

| Action | Endpoint | Notes |
|---|---|---|
| Add | `POST /bookmarks` `{ articleId }` | From `BookmarkButton` on article cards and detail page |
| Remove | `DELETE /bookmarks/:id` | Note: response is `200`, not `204` (§39.4) — the API client must not assume an empty-body `204` here; parse it like any other success envelope even though `data` will be empty |
| List | `GET /bookmarks` | `/bookmarks` page, Style A pagination |
| Button state | Derived from whether the current article's id is in the user's bookmark set | Fetch the user's bookmark id-set once (e.g., via `GET /bookmarks?limit=100` or a dedicated lightweight check) and cache in TanStack Query, invalidated on add/remove — do not require a full-list re-fetch per card |
| Loading | Button shows a spinner/disabled state during the in-flight request | |
| Error | Toast + revert optimistic state | |
| Optimistic update | **Yes, safe here** — bookmarking is idempotent-ish from a UX perspective (worst case on failure: revert the toggle + toast an error); the `409 Already bookmarked` case is treated as a success no-op client-side (the desired end state — "bookmarked" — is already true) |

**Title caveat:** `article.title` on `BookmarkView` is the article's first-created translation, not locale-resolved (§39 quirk) — if the viewer's UI locale differs, the bookmarked title may appear in the "wrong" language. Document this as expected, not a bug, in code comments near the bookmarks list component.

---

## 23. Notifications

| Action | Endpoint | Notes |
|---|---|---|
| List | `GET /notifications` | `/notifications` page; filters `type`, `isRead`; Style A with `meta.unreadCount` |
| Unread badge | `GET /notifications/unread-count` | Header bell — refetch on window focus and after any mark-read action; **do not** poll aggressively (no realtime/WebSocket support exists per the backend — §39.11) — a focus-triggered refetch plus a conservative interval (e.g., 60s) via TanStack Query's `refetchInterval` is the ceiling |
| Mark one read | `PATCH /notifications/:id/read` | On click-through to the related article/comment |
| Mark all read | `PATCH /notifications/read-all` | Header dropdown action |
| Types → navigation | `ARTICLE_PUBLISHED` → article detail (`payload.slug`); `COMMENT_MODERATED`/`COMMENT_REPLY` → article detail anchored to the comment (`payload.articleId`, `payload.commentId`) | `ARTICLE_APPROVED` and `SYSTEM` are documented as never emitted today — build the type-switch to handle them gracefully (generic fallback render) rather than crashing on an unmapped type, but don't invest UI design effort assuming they'll appear soon |

**Explicitly not built:** any realtime/WebSocket notification delivery, push notifications, or email-notification preference screen — none of these are backed by a documented endpoint.

---

## 24. Media

| Action | Endpoint | Notes |
|---|---|---|
| Upload | `POST /media/upload` | Author+; `multipart/form-data`, field `file`, optional `?alt=`; enforce client-side pre-checks (JPEG/PNG/WebP only, ≤5MB) to give instant feedback, while still handling the server's `415`/`413`/`400` (malformed multipart → `400`, no `file` part → `500` per §39.12 — treat any 5xx from this endpoint as "upload failed, check your file" rather than a generic server-error page) |
| Media library | `GET /media` | Public read; `/admin/media` grid/table view with search-by-nothing (no `search` param documented for media — pagination only); handle `page`/`limit` client-side validation carefully since the backend parses them leniently and can 500 on non-numeric input (§39.13) — never send anything but validated integers |
| Preview | Rendered inline from `url` | Always use the `url` field verbatim — never construct `/uploads/<key>` manually (§2's explicit warning) |
| Delete | `DELETE /media/:id` | Uploader or Editor+; confirm dialog, especially since deleting an in-use cover image will `SetNull` the article's `coverImageId` (silently drop the article's cover) — warn the user in the confirm dialog copy |
| Alt text | Set via `?alt=` query param on upload; **no separate "edit alt text" endpoint exists** — if a wrong/missing alt needs correcting after upload, the only path is delete + re-upload; note this limitation in the media library UI (e.g., disable an "edit alt" affordance rather than building one that can't call anything) |
| MIME type / dimensions / size | Rendered from `mimetype`, `width`, `height`, `size` on `MediaResponseDto` | Field is `mimetype` (no capital T) — type carefully (§39.14) |
| WebP behavior | All uploads are re-encoded to WebP server-side | Don't show the original filename/format anywhere as if it's preserved — the UI should reflect that the stored asset is WebP |
| Error handling | 413/415/400/500 per above | Distinct, specific toast copy per case rather than one generic "upload failed" |

---

## 25. Admin Dashboard

### 25.1 Shell

- **Sidebar:** collapsible, role-aware (a EDITOR sees Articles/Comments/Categories/Tags/Media/Dashboard; ADMIN also sees Users; SUPER_ADMIN also sees Audit Log) — built by filtering a single static nav config (`config/site.config.ts`) against the session role, not by hand-duplicating menus.
- **Header:** breadcrumbs, current user menu, notification bell (shared with the public-site header component).

### 25.2 Sections

| Section | Route | API endpoint | Table/card | Filters | Search | Pagination | Loading | Empty | Error | Permissions |
|---|---|---|---|---|---|---|---|---|---|---|
| Overview | `/admin/dashboard` | `GET /dashboard/overview`, `GET /dashboard/articles/top` | Stat cards + ranked list | `range`/`sortBy`/`limit` on top-articles | — | — (top-N only) | Skeleton cards | N/A (always has counts, even if 0) | `ErrorState` | Editor+ |
| Articles | `/admin/articles` | `GET /articles/mine` (own) — see §39.1 for the "all authors" gap | Table | status, category | title (client-side over fetched page, or via listing's own search if reused) | Style A | Skeleton rows | `EmptyState` "no articles" | `ErrorState` | Editor+ (with the gap noted) |
| Comments | `/admin/comments` | `GET /comments/moderation-queue` | Table with article context | — | — | Style A | Skeleton rows | "Queue is empty — nice work" | `ErrorState` | Editor+ |
| Categories | `/admin/categories` | `GET/POST/PATCH/DELETE /categories` | Tree/table (built from `parentId`) | — | — | Style B | Skeleton rows | `EmptyState` | `ErrorState` | Editor+ (delete: Admin+) |
| Tags | `/admin/tags` | `GET/POST/DELETE /tags` | Table | — | name `search` | Style B | Skeleton rows | `EmptyState` | `ErrorState` | Author+ create, Editor+ delete |
| Media | `/admin/media` | `GET/POST/DELETE /media` | Grid | — | — (none documented) | Style A | Skeleton grid | `EmptyState` | `ErrorState` | 🔓 read, Author+ upload, Editor+ delete-others |
| Users | `/admin/users` | `GET /users`, detail/role/ban/delete | Table | `role` | name/email `search` | Style B | Skeleton rows | `EmptyState` | `ErrorState` | Admin+ (delete: SuperAdmin) |
| Audit Log | `/admin/audit-log` | `GET /dashboard/audit-log` | Table (bare array — client paginates via repeated `page` param requests, since there's no `meta.totalPages`; show a simple "load more" rather than numbered pages, since total count isn't returned) | `entityType`, `actorId`, `from`/`to` | — | Manual (bare array, §39.10) | Skeleton rows | `EmptyState` | `ErrorState` | SuperAdmin |

---

## 26. Forms Architecture

- **React Hook Form** for all form state/validation orchestration; **Zod** schemas colocated per feature (`features/<name>/schema.ts`) mirroring the backend's documented constraints exactly (string lengths, required-ness, enum values, `tagIds` max 10, cuid shape for id-like fields) so invalid input is caught before a network round trip.
- **Backend validation is still authoritative** — every form submit handler catches `ApiError` and maps `400` validation messages back onto the relevant field where possible (e.g., match `"property X should not exist"` or field-name substrings), falling back to a form-level `Alert` for errors that can't be mapped to a specific field.
- **Field errors** render inline under the field (shadcn `FormMessage`); **API errors** that aren't field-specific render as a `Alert variant="destructive"` at the top of the form.
- **Loading/submit states:** submit button shows a spinner and is disabled during the request; forms with side effects that revoke sessions (`change-password`, role changes on self — blocked anyway) show a clear "you'll be logged out" notice before submit where applicable.
- **Unsaved changes:** the article editor (the one place with a meaningfully long editing session) warns on navigation-away if `formState.isDirty` and no recent successful autosave — implemented via a route-change guard, not a raw `beforeunload` alone (App Router navigations don't trigger `beforeunload`).
- **Never add a library beyond React Hook Form + Zod for this** — no justification found in the API surface for anything heavier (no complex multi-step wizards beyond the article editor's tabbed AR/EN fields, which RHF's nested field arrays handle natively).

---

## 27. Error Handling Strategy

| Status | Meaning here | Frontend treatment |
|---|---|---|
| 400 | Validation error | Inline field errors (mapped where possible) + form-level `Alert` fallback |
| 401 | Not authenticated / bad credentials / invalid token | Auth forms: inline "Invalid email or password." Elsewhere: handled transparently by the refresh-retry flow (§8); if refresh also fails, redirect to `/login` |
| 403 | Forbidden (role/ownership/CSRF/banned) | Distinct copy per known message: banned/deactivated → dedicated full-page notice with support contact; CSRF mismatch → silent retry once (§9) then generic toast; role/ownership → toast "you don't have permission to do this" (shouldn't normally be reachable given UI gating — treat as a signal the client-side gate had a bug) |
| 404 | Not found (or hidden) | Page-level 404 UI (`not-found.tsx`) for route params that resolve to nothing; toast for action-triggered 404s (e.g., deleting an already-deleted bookmark) |
| 409 | Conflict (duplicate/workflow/edit-window) | Toast with the backend's own message (they're already user-readable, e.g., "Cannot publish an article in DRAFT status") — don't rewrite these, just surface them |
| 413 | File too large | Upload-specific toast: "File is larger than 5MB" |
| 415 | Unsupported media type | Upload-specific toast: "Only JPEG, PNG, or WebP images are supported" |
| 429 | Rate limited | Toast: "Too many attempts — try again in a minute," disable the triggering button briefly (e.g., 60s) rather than letting immediate retries compound |
| 500 / 501 / unhandled | Server error | Generic toast "Something went wrong, please try again" + logged (client-side error reporting, e.g., Sentry, out of scope for this plan but recommended) — `501` specifically should never be user-triggerable since no delete-article button is built (§39.2) |
| 503 (health only) | Not user-facing | N/A — `/health` isn't consumed by end-user UI |
| Network failure | No response | Distinct "check your connection" state, distinguishable from a 500, with a retry button |

A single `handleApiError(error, options)` utility centralizes this mapping so every mutation call site doesn't reimplement status-code branching; feature code calls it inside `onError` handlers (TanStack Query mutations) and it decides toast vs. inline vs. redirect.

---

## 28. Loading / Empty / Error States

Every data-bearing page/component gets all four states as explicit render branches (never an implicit blank screen):

| State | Pattern |
|---|---|
| Loading | shadcn `Skeleton` shaped to match the eventual content (card skeletons for grids, row skeletons for tables) — never a generic spinner for list content; a spinner is acceptable only for button-level in-flight states |
| Success | Normal content render |
| Empty | Dedicated `EmptyState` component (icon + short message + optional CTA, e.g., "No articles yet — [Create your first article]" for an author with zero articles) — copy varies per context, component is shared |
| Error | Dedicated `ErrorState` component (short message + "Try again" button that re-triggers the query) — never a raw stack trace or the API's internal error string shown as-is beyond §27's mapped message |

Server Components use `loading.tsx`/Suspense boundaries for the initial-load case; client-side refetches (pagination, filters) use local skeleton/error branches inside the component itself so the whole page doesn't re-suspend on every interaction.

---

## 29. Responsive Design

| Breakpoint | Navbar | Sidebar (admin) | Tables | Cards | Forms | Dialogs | Article pages | Media |
|---|---|---|---|---|---|---|---|---|
| Mobile (<640px) | Hamburger → `Sheet` drawer | Hidden, `Sheet` drawer trigger in header | Convert to stacked "card list" pattern (each row → a small card) for admin tables | Single column | Full-width fields, stacked labels | Full-screen `Sheet`/`Dialog` | Single column, larger touch targets on workflow buttons | Single-column grid |
| Tablet (640–1024px) | Condensed inline nav or still hamburger depending on item count | Collapsible icon-only sidebar | Horizontal scroll with sticky first column for wide tables | 2 columns | 2-column field grid for short fields (e.g., name/email) | Centered `Dialog` at reduced width | 2 columns for listings | 2–3 column grid |
| Desktop (1024–1440px) | Full inline nav | Full sidebar, expanded | Full table | 3 columns | 2–3 column field grid | Centered `Dialog` | 3 columns for listings, single-column reading width for article body | 3–4 column grid |
| Large desktop (>1440px) | Full inline nav, max-width container (avoid full-bleed nav on ultra-wide) | Full sidebar | Full table, content max-width capped (avoid absurdly wide tables) | 4 columns | Same as desktop, capped container | Same | 4 columns for listings, article body width capped (~65–75ch equivalent tuned for Arabic) | 4–5 column grid |

All breakpoints designed mobile-first in Tailwind (`sm:`/`md:`/`lg:`/`xl:` progressive enhancement), and mirrored correctly under `dir="rtl"` (§16) at every breakpoint — test RTL specifically at the mobile breakpoint where logical-property bugs are most visible (drawers sliding from the wrong edge, etc.).

---

## 30. SEO

- **Metadata:** Next.js `generateMetadata()` per route. Article detail: `title` from the resolved translation, `description` from `excerpt`, `og:image` from `article.cover.url` (resolved directly, no N+1 — see §39.15, now resolved), falling back to a site-default OG image when `cover` is `null`.
- **Open Graph / Twitter cards:** `og:type=article`, `og:locale` set from the resolved content locale, `article:published_time` from `publishedAt`.
- **Canonical:** `<link rel="canonical">` per article/category page using the slug-based URL (slugs are stable/locale-independent per §8 of the API doc, which makes this straightforward).
- **Sitemap:** `app/sitemap.ts` generated by paginating `GET /articles` (published only, which is the public default) and `GET /categories` at build/revalidate time, emitting **both** the `/` (ar) and `/en` entries for every URL — respect the documented `limit` cap of 100 per page and page through fully rather than truncating.
- **robots.txt:** `app/robots.ts` — allow public routes under both locale prefixes, disallow `/studio/*`, `/admin/*`, `/profile`, `/bookmarks`, `/notifications` (and their `/en/` equivalents) — all authenticated-only, no SEO value, and shouldn't be crawlable.
- **Structured data:** `NewsArticle`/`Article` JSON-LD on article detail pages (headline, datePublished, author name, articleBody excerpt) — only fields actually available from `ArticleDetailView` are used; no fabricated fields (e.g., no `aggregateRating`, since there's no rating system in this backend).
- **hreflang:** **resolved by the §16 routing plan** — since content pages now live at genuinely distinct, crawlable URLs per UI locale (`/articles/[slug]` for Arabic, `/en/articles/[slug]` for English, both driven by the same stable slug per §8 of the API doc), `generateMetadata()` emits `<link rel="alternate" hreflang="ar">`/`hreflang="en"` pairs pointing at each locale's URL for the same slug, plus an `x-default` pointing at the Arabic (default) URL.

---

## 31. Performance

- **Server Components by default** for all read-heavy public pages (§4.2) — ships less JS, lets data fetching happen close to render.
- **Streaming:** wrap slower dashboard sections (e.g., `top-articles`, `user-stats`) in `<Suspense>` boundaries with their own `loading.tsx`-equivalent fallback so the shell (nav, cards with cheap data) paints first.
- **Image optimization:** `next/image` for all media (`MediaResponseDto.url`), with `width`/`height` sourced directly from the API's reported dimensions to avoid layout shift — note these are the **original** (pre-resize) dimensions (§39.16), so cap the rendered `sizes` appropriately rather than assuming the served asset matches those exact pixel dimensions.
- **Lazy loading:** below-the-fold homepage sections and admin secondary widgets via dynamic `import()` where they pull in heavy client-only code (e.g., a charting library for `user-stats`).
- **Dynamic imports:** GSAP-heavy components, the rich text editor, and any charting library are all client-only and code-split, not bundled into the initial page JS for routes that don't need them.
- **API caching / request deduplication:** TanStack Query handles client-side caching/dedup (§33); for Server Component fetches, use Next's `fetch` cache options deliberately — public article/category data can use a short `revalidate` (e.g., 60s ISR-style) since it's not truly real-time-critical, while anything session-dependent (`GET /auth/me`, dashboards) is fetched with `cache: 'no-store'`.
- **Prefetching:** `<Link>` prefetch (default Next.js behavior) for article listing → detail navigation; explicit `router.prefetch()` for likely next steps in the authoring flow (e.g., prefetch the edit page right after create succeeds).
- **Pagination over infinite scroll** as the default pattern (simpler, works with the backend's `page`/`limit` model directly, better for admin tables); infinite scroll is acceptable as a UX enhancement on the public article listing/homepage only, implemented via TanStack Query's `useInfiniteQuery` on top of the same paginated endpoint (not a separate backend feature).
- **Animation performance:** covered in §17 (transform/opacity only, batched ScrollTrigger, reduced-motion respected).

---

## 32. Accessibility

- **Semantic HTML:** `<nav>`, `<main>`, `<article>`, `<time datetime="...">` for dates, proper heading hierarchy (one `<h1>` per page) — especially important on article detail pages and the admin dashboard's section headers.
- **Keyboard navigation:** all interactive elements (cards acting as links, dropdown menus, tabs, workflow action buttons) reachable and operable via keyboard; shadcn/Radix primitives provide this by default for `Dialog`/`DropdownMenu`/`Tabs`/`Select` — custom components (`ArticleCard`, `BookmarkButton`, `CommentThread` reply toggles) must be built with the same care (real `<button>`/`<a>` elements, not `<div onClick>`).
- **Focus management:** `Dialog`/`Sheet` open → focus moves to the dialog, trapped, returns to the trigger on close (Radix default — verify it isn't broken by custom styling); route changes in the App Router should move focus to the new page's `<h1>` for screen-reader users (a small `useFocusOnRouteChange` hook).
- **ARIA:** `aria-live="polite"` region for toast notifications and for the comment-post success/error; `aria-current="page"` on active nav links; `aria-label` on icon-only buttons (bookmark toggle, notification bell, admin row action icon buttons).
- **Contrast:** the `--ink`/`--paper` and status-color choices in §13 must be checked against WCAG AA (4.5:1 body text, 3:1 large text/UI) before finalizing hex values — flag `--damietta-clay` and `--reed` specifically for a contrast pass since muted/earthy tones can under-perform against light backgrounds.
- **Screen readers:** article status changes (publish/reject/archive) and comment moderation actions announce via `aria-live` toast regions, not just a visual badge color change (color alone must never be the only signal — pair every `StatusBadge` with text, already planned in §13's semantic-badge approach).
- **Reduced motion:** covered in §17.
- **Accessible forms:** every input has a associated `<label>` (via shadcn `FormLabel`/`htmlFor`), error messages linked via `aria-describedby`, required fields marked both visually and with `aria-required`.
- **Accessible tables:** proper `<th scope="col">`, sortable-column buttons expose `aria-sort`.
- **Accessible dialogs:** covered under focus management above; destructive-action dialogs (ban, delete) require an explicit confirm click, never a single accidental keypress.

---

## 33. State Management

| Need | Solution | Why |
|---|---|---|
| Server state (articles, categories, users, comments, media, dashboard data) | **TanStack Query** | Handles caching, refetch-on-focus/interval (notifications), dedup, optimistic updates (bookmarks, comment approve/reject) — matches this API's shape well since almost everything here is "fetch from REST, mutate, invalidate" |
| Session/auth state | **React Context** (`SessionProvider`) seeded server-side, kept in sync via a TanStack Query for `GET /auth/me` on the client | Small, infrequently-changing, needs to be read by many unrelated components (nav, gates, buttons) — Context is the right size tool, no need for a heavier global store |
| Local component state (form fields, toggle open/closed, tab selection) | `useState`/`useReducer` via React Hook Form where applicable | No reason to lift into global state |
| URL state (page, filters, sort, search query, locale query param) | Next.js `useSearchParams`/`router.push` with shallow updates | Makes listing state shareable/bookmarkable/back-button-safe, and naturally maps onto the backend's query-param-driven pagination/filtering — avoids duplicating the same state in both the URL and a client store |
| Global UI state (theme if added later, sidebar collapsed/expanded) | Small Context or a minimal store (e.g., `zustand`) **only if** Context re-render cost becomes a measured problem | Not justified upfront — start with Context, escalate only with evidence |

**Explicitly avoided:** Redux or any heavy global-store library — nothing in this API's shape (no complex client-only derived state, no offline-first requirements) justifies the overhead.

---

## 34. Data Fetching Strategy

- **Server Components** fetch directly via `lib/api/*` functions (which work in both server and client contexts since they're plain `fetch` wrappers) for all initial page loads of read-heavy, SEO-relevant, or session-gated content: homepage sections, article listing/detail, category pages, admin table initial renders, layout-level session checks.
- **Client Components + TanStack Query** for anything that needs to refetch/mutate after the initial load without a full page reload: pagination/filter changes on listings (avoids a full navigation for every filter tweak), the notification bell, bookmark toggles, comment posting/moderation, the article editor's autosave, dashboard widgets that auto-refresh.
- **`fetch` directly** (no Query) for one-shot server-side reads that never need client-side refetching (e.g., `generateMetadata`, `sitemap.ts`).
- **TanStack Query justified because:** the app has many independent, frequently-invalidated resources (bookmarks affecting article cards across multiple pages, notifications needing background refresh, moderation actions needing optimistic UI) — plain `fetch`-in-`useEffect` would mean hand-rolling cache invalidation across features, which Query does correctly out of the box.
- **URL search params** drive all list-view server-rendered pages' initial query (`?page=&categoryId=&search=&sort=`), read via `searchParams` in the Server Component and passed to the initial `lib/api` call — client-side filter changes update the URL (via `router.push` with `scroll: false`) which the Server Component then re-renders from, keeping a single source of truth instead of the URL and a client cache disagreeing.

---

## 35. Page-by-Page Plan

> Full detail for every route in §6; the pattern below is shown for the highest-complexity representative pages. Every remaining route follows the same template (Route / Access / Purpose / Layout / Components / API / Data / Loading / Empty / Error / Responsive / Animation / SEO) and should be filled in during Phase 1 planning docs per-feature before that feature's implementation phase begins.

### `/articles/[slug]` — Article Detail
- **Access:** Public (🔓)
- **Purpose:** Read a published article, view/post comments, bookmark, discover related content
- **Layout:** `(public)` layout (header/footer), single-column reading width
- **Components:** `ArticleHeader` (title, byline, date, status—published only so no badge needed publicly), `ArticleBody` (sanitized HTML render — safe since backend sanitizes on write, but still render via a controlled component, not raw `dangerouslySetInnerHTML` without a final client-side allow-list sanity pass if defense-in-depth is desired), `TagList`, `BookmarkButton`, `CommentThread`, `CommentForm`, `RelatedArticles`
- **API endpoints:** `GET /articles/:slug`, `GET /articles/:articleId/comments`, `POST /articles/:articleId/comments`, `POST/DELETE /bookmarks`
- **Data required:** article detail, comment tree, viewer's bookmark state (if authenticated)
- **Loading:** Server Component Suspense fallback = skeleton article shell; comment thread has its own nested skeleton
- **Empty:** comment thread empty → "Be the first to comment"
- **Error:** article not found → `not-found.tsx`; comment load failure → inline `ErrorState` (doesn't block reading the article)
- **Responsive:** single column all breakpoints, reading-width capped on large desktop (§29)
- **Animations:** cover image reveal, scroll-reveal for pull-quotes if present (§17)
- **SEO:** full metadata + JSON-LD per §30

### `/studio/articles/[id]/edit` — Article Editor
- **Access:** Author+ (owner)
- **Purpose:** Edit a DRAFT/REJECTED/PENDING_REVIEW article's content and metadata, submit for review
- **Layout:** `(studio)` layout, wide editor canvas
- **Components:** `ArticleEditorForm` (AR/EN `Tabs`), `WorkflowStatusStepper`, `CategoryPicker`, `TagPicker` (`Command`), `CoverImagePicker` (`MediaPicker` + `MediaUploader`), `SubmitButton` (status-gated)
- **API endpoints:** `PATCH /articles/:id`, `PATCH /articles/:id/submit`, `POST /media/upload`, `GET /categories`, `GET /tags`
- **Data required:** `ArticleAdminView` for this id (owner-scoped — no dedicated "get by id" for authors is separately documented beyond the update response and `articles/mine`; fetch via `GET /articles/mine` client-side filtered to the id, or rely on the id being passed with initial state from a server-side owner-scoped fetch — flag as an implementation detail to confirm there's a direct single-article-by-id read path; if not, `articles/mine` + client find is the fallback)
- **Loading:** full-page skeleton form
- **Empty:** N/A (always has a record, or 404s)
- **Error:** `404` → not-found; `403` (not owner) → redirect to `/studio/articles` with a toast
- **Responsive:** stacked single-column on mobile, two-pane (form + live preview) optional on desktop
- **Animations:** minimal — this is a work surface, not a marketing page
- **SEO:** `noindex` (authenticated tool page)

### `/admin/users/[id]` — Admin User Detail
- **Access:** Admin+ (role assignment ceiling enforced server-side; delete is SuperAdmin-only)
- **Purpose:** View a user's full profile, change role, ban/unban, delete (SuperAdmin)
- **Layout:** `(admin)` layout
- **Components:** `UserDetailCard`, `RoleAssignDialog` (role `Select` capped client-side to what this viewer is allowed to assign, mirroring §5.3, though the server is the real enforcer), `BanToggleDialog`, `DeleteUserDialog` (SuperAdmin only, double-confirm copy since it's irreversible-in-effect)
- **API endpoints:** `GET /users/:id`, `PATCH /users/:id/role`, `PATCH /users/:id/ban`, `DELETE /users/:id`
- **Data required:** `AdminUserDetail`
- **Loading:** skeleton detail card
- **Empty:** N/A
- **Error:** `404 User not found` → not-found
- **Responsive:** single column mobile, two-column detail+actions on desktop
- **Animations:** none
- **SEO:** `noindex`

---

## 36. Component Architecture

```
Global components (components/layout, components/shared)
├── Header, Footer, MobileNav, Breadcrumbs         — used on every page
├── ArticleCard, ArticleList, ArticleGrid            — reused across homepage, listing, category, related
├── Pagination, EmptyState, ErrorState, Skeleton*    — reused everywhere data is fetched
├── StatusBadge, RoleBadge                           — reused across article/comment/user surfaces
└── ConfirmDialog (generic wrapper over shadcn Dialog) — reused for every destructive action

Feature components (features/<name>/components)
├── auth/         LoginForm, RegisterForm, ForgotPasswordForm, ResetPasswordForm, VerifyEmailHandler
├── articles/      ArticleEditorForm, WorkflowStatusStepper, WorkflowActionButtons, ArticleFilters
├── categories/    CategoryTree, CategoryForm
├── tags/          TagPicker, TagAdminTable
├── comments/      CommentThread, CommentNode, CommentForm, ModerationQueueTable
├── bookmarks/     BookmarkButton, BookmarkList
├── notifications/ NotificationBell, NotificationList, NotificationItem
├── media/         MediaUploader, MediaLibraryGrid, MediaPicker
├── users/         UserTable, RoleAssignDialog, BanToggleDialog, DeleteUserDialog
└── dashboard/      StatCard, TopArticlesTable, RegistrationsChart, AuditLogTable

Page components (app/**/page.tsx)
└── Compose the above; contain route-level data fetching orchestration only

Admin components (features/dashboard, features/users, plus components/layout's AdminSidebar)
└── Anything only meaningful inside the back-office shell

Form components (built on components/ui/form.tsx + react-hook-form)
└── Shared field wrappers: TranslationTabsField (AR/EN pattern reused by articles/categories/tags),
    FileDropzoneField (media upload)

UI primitives (components/ui)
└── Generated shadcn components + minimal theme wiring — no business logic ever lives here
```

**Reusable vs feature-specific:** a component graduates from `features/<name>/components` to `components/shared` the moment a second, unrelated feature needs it (e.g., `StatusBadge` starts in `articles/` conceptually but is shared immediately since comments also have a status enum — build it shared from day one rather than duplicating).

---

## 37. Implementation Phases

| Phase | Tasks | Dependencies | Expected result | Files/folders eventually created | What to test |
|---|---|---|---|---|---|
| 1 — Project foundation | Re-run repo inspection inside the real project; scaffold Next.js (App Router, TS); configure Tailwind, shadcn/ui, ESLint/Prettier, path aliases; add GSAP (or confirm existing lib per §1); set up `env.ts` typed env access | None | Runnable empty Next.js app matching §5 structure | `app/layout.tsx`, `tailwind.config.ts`, `components.json`, `lib/utils/env.ts` | Build passes, lints clean, dev server boots |
| 2 — Design system | Implement §13 tokens, load Cairo + Latin fallback fonts (§15), base `components/ui` primitives via shadcn CLI, `EmptyState`/`ErrorState`/`Skeleton`/`StatusBadge`/`Pagination` shared components | Phase 1 | A themed, empty shell that already "feels" like Rawaya Domyat | `styles/globals.css`, `styles/fonts.css`, `components/ui/*`, `components/shared/*` | Visual QA against §13 tokens; contrast check (§32) |
| 3 — API client | Build `lib/api/client.ts` + one resource module at a time as needed by later phases; build `types/api/*` from §12 | Phase 1 | Typed, tested fetch layer with 401/refresh/CSRF handling | `lib/api/*`, `types/api/*` | Unit tests for envelope unwrapping, error parsing, refresh-retry logic, CSRF header attach/exempt rules |
| 4 — Authentication | Login/Register/Forgot/Reset/Verify pages, `SessionProvider`, route-group gating, logout/logout-all | Phase 3 | Full auth loop working end-to-end against the real backend | `app/(auth)/*`, `lib/auth/*`, `providers/SessionProvider.tsx` | Login/logout/refresh/banned-account/CSRF-mismatch flows; role-gate redirects |
| 5 — Public website | Homepage, article listing, article detail, category pages, search | Phases 2–4 | Fully browsable public site, no auth required | `app/(public)/*`, `features/articles/*` (read parts) | SEO metadata present; RTL layout correct; pagination/filter URL-state round-trips |
| 6 — Articles (author + editor workflows) | Studio create/edit/submit, admin publish/reject/archive, `WorkflowStatusStepper` | Phase 5 | Full article lifecycle operable by the right roles | `app/(studio)/*`, `app/(admin)/articles/*` | Every transition in §2.2's diagram, and that invalid transitions surface the backend's `409` cleanly; delete-article button absence verified |
| 7 — Comments & bookmarks | Comment thread + form + moderation queue; bookmark button + list | Phase 5 | Readers can engage; editors can moderate | `features/comments/*`, `features/bookmarks/*`, `app/(admin)/comments/*` | Edit-window logic, `[deleted]` placeholder rendering, bookmark 200-not-204 handling |
| 8 — Media | Uploader, library, picker, delete | Phase 3 (parallel with 6/7) | Cover images and library assets usable across articles | `features/media/*`, `app/(admin)/media/*` | File-type/size validation, upload error mapping, cover-image delete-cascade warning |
| 9 — Categories & tags admin | Category tree CRUD, tag CRUD | Phase 5 (parallel with 6) | Editors/Admins can manage taxonomy | `app/(admin)/categories/*`, `app/(admin)/tags/*`, `features/categories/*`, `features/tags/*` | Hard-delete confirmations, slug-ignored-on-create UX (don't expose a slug field on create), parent-cycle validation surfaced |
| 10 — Notifications | Bell, list, mark read/all | Phase 4 | Users are informed of relevant events | `features/notifications/*`, `app/(account)/notifications/*` | Unread-count refresh cadence, type-switch fallback rendering |
| 11 — Admin dashboard & users | Overview, top articles, user stats, users CRUD-ish, audit log | Phases 4, 6 | Full back-office operable end-to-end | `app/(admin)/dashboard/*`, `app/(admin)/users/*`, `app/(admin)/audit-log/*`, `features/dashboard/*`, `features/users/*` | Role-ceiling enforcement on role-assign UI, self-action-blocked cases, audit-log manual pagination |
| 12 — SEO & performance | Sitemap, robots, JSON-LD, image optimization pass, streaming/Suspense pass, bundle analysis | Phases 5–11 substantially done | Production-ready performance/SEO posture | `app/sitemap.ts`, `app/robots.ts` | Lighthouse pass, sitemap validity, OG image fallback behavior |
| 13 — Testing & accessibility hardening | Fill remaining gaps in §38, full a11y pass (§32), reduced-motion audit | All prior phases | Ship-ready app | test suites per §38 | See §38 |

---

## 38. Testing Plan

| Layer | What to test | Notes |
|---|---|---|
| Unit | `lib/api/*` functions (mocked fetch): correct URL/params/body, error parsing, envelope unwrapping for both pagination styles and the two bare-array endpoints | Highest ROI given the API's inconsistencies (§39) — these are exactly the places a regression would silently break |
| Unit | Zod schemas match documented constraints (lengths, required fields, max tag count) | Prevents drift between backend doc updates and frontend validation |
| Component | `ArticleCard`, `StatusBadge`, `CommentNode`, `Pagination`, `EmptyState`/`ErrorState` render correctly across their documented states | React Testing Library |
| Component | RTL rendering — snapshot/visual test at least the header, article card, and a form under `dir="rtl"` | Catches logical-property regressions early |
| API integration | Against a real/staging backend (or a contract-test double built from the API doc's exact shapes): full auth loop (register→verify optional→login→refresh→logout), article lifecycle, comment lifecycle | Use a dedicated test account/tenant, never production data |
| Authentication tests | Login success/failure, banned/deactivated account messaging, refresh-retry on 401, refresh failure → forced logout, concurrent-401 de-duplication | |
| Authorization tests | Each role matrix cell in §7.1 — attempt an action as a too-low role and confirm the UI either doesn't show the affordance or handles the resulting 403 gracefully | Pair with backend's own authorization tests; frontend tests confirm *presentation*, not the security boundary itself |
| CSRF tests | Mutating request without a valid `csrf_token` is rejected and recovered from (§9's retry-once behavior); exempt endpoints work without one | |
| E2E | Critical user journeys via Playwright: guest reads + comments (login-gated) an article; author creates→submits an article; editor publishes it; reader bookmarks it; admin bans a user | Cover the "golden path" through the whole system, not just isolated features |
| Responsive tests | Each breakpoint in §29 for: homepage, article detail, admin table, article editor, mobile nav drawer | |
| Accessibility tests | Automated (axe-core in CI) + manual keyboard-only pass on: article detail, comment posting, article editor, all destructive-action dialogs | |

---

## 39. Backend Integration Concerns

Every quirk from the API doc's §14, translated into concrete frontend impact.

| # | Backend behavior | Frontend impact | Workaround | Backend change needed? |
|---|---|---|---|---|
| 39.1 | No documented "all articles across all authors" admin listing endpoint — only `GET /articles` (published-only, public) and `GET /articles/mine` (own, any status) | `/admin/articles` (an editor wanting to see *everyone's* pending/draft articles) has no direct data source | Editors can use `GET /articles?locale=all&status=...`-style public feed only for PUBLISHED content, which doesn't cover PENDING_REVIEW visibility; realistically, editors currently only see what needs action via the workflow itself (there's no documented endpoint returning all PENDING_REVIEW articles across authors either). **Build `/admin/articles` scoped to "articles I can act on" using whatever is actually reachable, and clearly label the gap in the UI** rather than pretending completeness | **Yes** — recommend the backend team add a `GET /articles/admin` (or extend `/articles/mine` with role-aware scope) for Editor+ to list all articles regardless of author/status |
| 39.2 | `DELETE /articles/:id` always 501s | A "delete article" button would always error | Don't build it; archive is the closest available action | No (working as currently implemented; only needed if the product genuinely wants delete) |
| 39.3 | `reject` reason is required by validation but never persisted anywhere | A UI that implies "the author will see why their article was rejected" would be misleading | Collect the reason for the moderator's own audit trail/toast only; be explicit in copy that it isn't stored/shown elsewhere | Recommend backend persist `rejectionReason` on the article or in the audit log metadata |
| 39.4 | `DELETE /bookmarks/:id` returns `200` not `204`, inconsistent with every other delete | A generic "expect empty 204" delete handler would mishandle this one | Special-case in `lib/api/bookmarks.ts`, documented inline | Cosmetic — recommend aligning to `204` for consistency, not blocking |
| 39.5 | `SafeUser`/`/users/me` never returns `bio` even though it's writable | A profile page showing "your bio" after saving would need to hold onto the just-submitted value client-side rather than re-fetching it | Keep the submitted `bio` in local/form state as the source of truth for display immediately after save; don't expect `GET /users/me` to ever echo it back | Recommend backend include `bio` in `SafeUser`/`/users/me` response |
| 39.6 | No `isFeatured` query filter on `GET /articles` | Can't ask the backend for "just the featured ones" | Over-fetch a reasonable page and filter `isFeatured` client-side for the homepage hero/featured section; acceptable at current expected content volume, but note as a scaling concern | Recommend adding `isFeatured` as a filterable/sortable query param |
| 39.7 | View count increments on every detail request, no dedup | Refetching the article (e.g., on tab refocus, or after an unrelated mutation invalidates the query) would inflate view counts | Cache the article detail aggressively client-side (long `staleTime`) and avoid unnecessary refetches of the detail endpoint specifically; never call it "for free" (e.g., don't pre-fetch article detail just to check something) | Recommend backend dedupe by session/IP+time-window if accurate analytics matter |
| 39.8 | Category list doesn't return nested children despite a `buildTree` helper existing server-side | Client must build the tree itself from flat `parentId` data | Implement a small `buildCategoryTree()` client utility; fine at current expected category volume | Low priority — exposing a tree endpoint would simplify this but isn't blocking |
| 39.9 | No endpoint transitions an article into `SCHEDULED` | A "Schedule for later" feature implied by the status enum can't actually be built | Do not build a schedule picker; treat `SCHEDULED` as a read-only status if it's ever set by another means (e.g., a future admin tool or seed data) | **Yes, if scheduling is a real product requirement** — flag to backend team explicitly |
| 39.10 | Two endpoints return bare arrays with no pagination meta (`comment thread`, `audit log`) | Standard `Pagination` component can't be reused as-is | Comment thread: render in full (§21). Audit log: "load more" pattern incrementing `page` blindly since `totalPages` is unknown, disable "load more" once a fetch returns fewer than `limit` items | Recommend wrapping both in the standard pagination envelope for consistency |
| 39.11 | No realtime/WebSocket notification delivery | Can't build a live "toast pops up the instant something happens" experience | Poll conservatively (§23) — focus-refetch + a modest interval, not aggressive polling | Only needed if realtime is a hard product requirement — not assumed here |
| 39.12 | Upload with no `file` part returns `500` instead of `400` | A malformed upload request could surface as a generic server-error rather than a clean validation message | Prevent this class of error entirely client-side (never submit the upload form without a file attached — disable submit until a file is selected) so the bad request is never actually sent | Recommend backend fix to return `400` |
| 39.13 | `GET /media` `page`/`limit` parsed leniently, can `500` on non-numeric input | A buggy client could 500 the endpoint by sending garbage pagination params | Always construct these params from validated integers in `lib/api/media.ts`, never pass through raw user input unvalidated | Recommend backend adopt the same DTO validation used elsewhere |
| 39.14 | `MediaResponseDto.mimetype` (lowercase t) vs Prisma's `mimeType` column name | A naive type/DTO mismatch would silently produce `undefined` | Type exactly as documented (§12) — `mimetype`, not `mimeType`, in the frontend's `MediaResponseDto` interface | None — just a naming inconsistency to encode correctly on the frontend |
| 39.15 | `ArticleFlatView`/`ArticleDetailView` expose no resolved cover-image URL (only `ArticleAdminView` has `coverImageId`, and even that isn't a resolved URL) | Public article cards/detail pages/OG images can't show a cover image from the public endpoints without an extra lookup | **RESOLVED** — backend now includes `cover: { id, url, alt } | null` on `ArticleFlatView`/`ArticleDetailView`/`ArticleAdminView` (§11.6 backend; see backend `articles.service.ts` + spec coverage). Frontend renders `cover.url` verbatim in `article-card`/`hero-section`/article detail and falls back to `/images/article-fallback.webp` when `null`. Do not build an extra `GET /media/:id` call per article card (N+1) as a workaround. | **Yes** — done: resolved cover object (`{ id, url, alt }`) added to the views; kept `coverImageId` on admin for backward compat |
| 39.16 | Media `width`/`height` are original (pre-resize) dimensions, not the served WebP's actual dimensions | `next/image` layout-shift prevention using these dimensions could be slightly inaccurate for images that were resized down from originals wider than 2000px | Treat as "aspect-ratio hint," and let `next/image` handle final sizing rather than assuming pixel-perfect intrinsic dimensions | Recommend backend report the final stored dimensions instead of/in addition to original |
| 39.17 | `?locale=all` is unintentionally public on article routes, exposing admin-shaped data to anonymous callers | The public frontend must simply **never send** `?locale=all` from any public-facing code path — doing so would leak unpublished-adjacent structural data (all translations at once) that the public UI has no reason to show | Enforce this as a code-review rule: `?locale=all` usage is grep-able and restricted to `features/*/admin` modules only | **Yes** — recommend backend access-control this properly; frontend discipline is a mitigation, not a fix |
| 39.18 | No **single-article by-id** read endpoint for an owner. Verified live: `GET /articles/mine/:id` → 404 (route doesn't exist); `GET /articles/:id` → 404 for ids in every status including the owner's own PUBLISHED (`Article not found` — the route is slug-based and serves PUBLISHED only); `GET /admin/articles` and `GET /admin/articles/:id` → 404 "Cannot GET" for AUTHOR, EDITOR, and SUPER_ADMIN (unregistered). **The full admin read DOES exist, but only as `GET /articles/mine?locale=all`** (lowercase enum value; uppercase/mixed variants are rejected) — `findMine` maps the owner's own rows through `toAdminView` (translations with content, tagIds, coverImageId, isComplete, isFeatured), which is the intended author-dashboard view | `/studio/articles/[id]/edit` must fetch the owner's whole list in admin view (`?locale=all`) and `find` the id (§35 fallback). Never send `?locale=all` from public code paths (§39.17); `/studio` is AUTHOR+-gated so it's studio-safe | Page reads `getMyArticles({ locale: "ALL" })`, `find`s the id, and feeds `ArticleEditorForm` directly. `PATCH /articles/:id` **replaces** the `translations` array wholesale (verified), so saves must always carry the full current translations array — the editor does (AR+EN tabs both submit). The `limit: 100` find-page caps the list scan | **Yes** — recommend a dedicated `GET /articles/mine/:id` (admin view) to drop the list-scan; frontend works today without it |
| 39.19 | `MediaResponseDto` / `GET /media` exposes no `uploadedById` (only `uploadedByName`), so the frontend cannot determine per-item ownership from the list response | The media library `/admin/media` can't show "delete" only for items the current user uploaded vs. admin deleting anything — the delete affordance can't be scoped to "own uploads," and the cover-in-use check (whether a file is an article's cover before deletion) has no backend signal either | Per §7.1, delete-others is Editor+; AUTHOR uploaders can only delete their own. Without `uploadedById` the frontend cannot verify "own" per item, so M9 gates the delete affordance at Editor+ on `/admin/media` (safe — the `(admin)` layout already requires EDITOR+, so no AUTHOR reaches the surface at all, and no delete is ever over- or under-granted). The §24 cover-cascade warning is bound to the delete path itself (`OnDelete: SetNull`) and shown generically, not by querying usage it can't query | **Yes** — recommend adding `uploadedById` to `MediaResponseDto` so future per-uploader scoping (and an accurate "this is used as a cover" warning) becomes possible; frontend works today without it |

---

## 40. Architecture Diagrams

### 40.1 Frontend architecture

```mermaid
flowchart TD
    subgraph Browser
        A[Next.js App Router UI]
    end
    subgraph "Next.js Server (RSC + Route Handlers)"
        B[Server Components]
        C["middleware.ts (coarse auth check)"]
    end
    subgraph "lib/api layer"
        D[apiFetch client.ts]
        E["Resource modules (articles.ts, users.ts, ...)"]
    end
    subgraph Backend
        F["NestJS API (cookies: access_token, refresh_token, csrf_token)"]
    end

    A -->|"navigation"| C --> B
    B --> E --> D
    A -->|"client mutations (TanStack Query)"| E
    D -->|"credentials: include + X-CSRF-Token"| F
    F -->|"Set-Cookie"| A
```

### 40.2 Authentication flow

```mermaid
sequenceDiagram
    participant U as Browser
    participant N as Next.js Server
    participant B as NestJS API

    U->>N: Request page
    N->>B: GET /auth/me (forward cookies)
    alt Authenticated
        B-->>N: 200 SafeUser
        N-->>U: Render with session
    else Not authenticated
        B-->>N: 401
        N-->>U: Render anonymous / redirect if protected
    end

    U->>B: Mutating request (access_token expired)
    B-->>U: 401
    U->>B: POST /auth/refresh (refresh_token cookie)
    alt Refresh succeeds
        B-->>U: 200 new cookies (access/refresh/csrf)
        U->>B: Retry original request (fresh X-CSRF-Token)
        B-->>U: 200
    else Refresh fails
        B-->>U: 401
        U->>U: Clear session, redirect to /login?next=...
    end
```

### 40.3 API request flow (CSRF)

```mermaid
flowchart LR
    A[Client mutation call] --> B{Method safe? GET/HEAD}
    B -- yes --> F[Send, no CSRF header]
    B -- no --> C{Using Bearer auth?}
    C -- yes --> F
    C -- no --> D{Public auth mutation? login/register/refresh/verify/forgot/reset}
    D -- yes --> F
    D -- no --> E["Read csrf_token cookie, attach X-CSRF-Token"] --> F
    F --> G[fetch backend]
    G -->|"403 CSRF mismatch"| H["Re-read cookie, retry once"] --> G
    G -->|"other result"| I[Return to caller]
```

### 40.4 Role-based access

```mermaid
flowchart TD
    A[Route requested] --> B{Route group requires role?}
    B -- no, public --> Z[Render]
    B -- yes --> C["Server layout: GET /auth/me"]
    C --> D{Session valid?}
    D -- no --> E["Redirect /login?next="]
    D -- yes --> F{"role >= required MinRole\nor role in required exact Roles"}
    F -- no --> G[Render 403 page]
    F -- yes --> H["Render; UI still conditionally\nhides actions beyond this role"]
    H --> I["Every mutation still validated\nserver-side by NestJS guards"]
```

### 40.5 Article workflow feature architecture

```mermaid
stateDiagram-v2
    [*] --> DRAFT: POST /articles
    DRAFT --> PENDING_REVIEW: PATCH /:id/submit (owner)
    PENDING_REVIEW --> PUBLISHED: PATCH /:id/publish (Editor+)
    PENDING_REVIEW --> REJECTED: PATCH /:id/reject (Editor+)
    SCHEDULED --> PUBLISHED: PATCH /:id/publish (Editor+)
    PUBLISHED --> ARCHIVED: PATCH /:id/archive (Editor+)
    SCHEDULED --> ARCHIVED: PATCH /:id/archive (Editor+)
    REJECTED --> [*]: no endpoint transitions out (frontend gap, §39.9-adjacent)
    ARCHIVED --> [*]
```

---

## 41. Final Check

- [x] Every backend endpoint considered — see §11's complete mapping table.
- [x] Every backend role considered — §7.1 matrix, §2.4 recap.
- [x] Authentication fully planned — §8.
- [x] CSRF fully planned — §9.
- [x] Refresh flow fully planned — §8.2–8.3, §40.2.
- [x] Articles fully planned — §19, §20, §39 workflow gaps flagged.
- [x] Categories fully planned — §11, §25.
- [x] Tags fully planned — §11, §25.
- [x] Comments fully planned — §21.
- [x] Bookmarks fully planned — §22.
- [x] Notifications fully planned — §23.
- [x] Media fully planned — §24.
- [x] Admin dashboard fully planned — §25.
- [x] Responsive design planned — §29.
- [x] RTL planned — §16.
- [x] Cairo planned — §15.
- [x] shadcn/ui planned — §14.
- [x] GSAP animations planned — §17 (pending confirmation against real `package.json` per §1).
- [x] SEO planned — §30.
- [x] Accessibility planned — §32.
- [x] Error handling planned — §27.
- [x] Loading states planned — §28.
- [x] API endpoint coverage complete — §11, cross-checked against API doc §10 in full.

### Final safety verification

| Check | Result |
|---|---|
| Application code modified | NO |
| Backend modified | NO |
| Database modified | NO |
| Dependencies modified/installed | NO |
| Configuration modified | NO |
| Files created | **Only** `RAWAYA_DOMYAT_FRONTEND_PLAN.md` |

---

## 42. Milestones

A trackable, sequential milestone list to actually execute this plan — each one is a checkpoint with a clear Definition of Done, not just a phase label. Maps onto §37's phases but adds concrete exit criteria and the open decisions that must close before the milestone can be marked done. Check items off as they land; don't start a milestone's implementation work until its **Depends on** column is satisfied.

| # | Milestone | Depends on | Deliverables | Definition of Done |
|---|---|---|---|---|
| M0 | **Close remaining discovery gaps** | — | Confirm `package.json` (Next/React versions, `next-themes`, `@radix-ui/themes` usage, animation lib), `app/layout.tsx` (Cairo font loader), `components.json`, resolve the `@radix-ui/themes` + shadcn overlap question (§13.2) | All rows in §1's inspection table read "confirmed," not "not yet supplied"; §13.2's Radix conflict question has a written answer |
| M1 | **Foundation, design tokens & localization scaffolding** | M0 | Next.js App Router scaffold with the `[locale]` segment (§4.1, §16.1) and `middleware.ts` (next-intl + auth pre-check composed), Tailwind v4 + shadcn wired to the **existing** `globals.css` unchanged, Cairo + Latin fallback fonts loaded per §15, `messages/ar.json`/`messages/en.json` scaffolded with `common.*` keys, path aliases, ESLint/Prettier | `pnpm build`/`npm run build` succeeds; `/` (ar) and `/en` both resolve with correct `dir`/`lang` on `<html>`; a blank page renders in both light/dark theme and both locales using only the existing tokens; Cairo visibly applied to Arabic text |
| M2 | **Shared UI kit** | M1 | `components/ui/*` via shadcn CLI, `components/shared/*` (`EmptyState`, `ErrorState`, `Skeleton`-based loaders, `StatusBadge` mapped per §13.2, `Pagination`) | Each shared component has a quick visual check (Storybook, a `/dev/components` route, or equivalent) in both themes; `StatusBadge` covers every `ArticleStatus`/`CommentStatus` value from §12 |
| M3 | **API client & types** | M1 | `lib/api/client.ts` (401/refresh/CSRF per §8–§10), one resource module per domain, `types/api/*` per §12 | Unit tests green for envelope unwrapping (both pagination styles + the two bare-array endpoints), CSRF attach/exempt rules, and refresh-retry/de-dup logic (§38) |
| M4 | **Authentication** | M3 | Login/Register/Forgot/Reset/Verify pages, `SessionProvider`, route-group gating, logout/logout-all | Full auth loop works against the real backend, including banned-account messaging and forced-logout-on-refresh-failure |
| M5 | **Public site (read-only), bilingual** | M2, M4 | Homepage, article listing, article detail, category pages, search — fully localized UI chrome (§16.3) at both `/` and `/en`, `LocaleSwitcher` in the header | All public routes render with real backend data, correct `dir`/layout in **both** locales, `generateMetadata` + `hreflang` per §30; Lighthouse SEO/accessibility pass ≥ 90 on both `/` and `/en` |
| M6 | **Author workflow** | M3, M4 | Studio create/edit/submit, `WorkflowStatusStepper`, tag/category pickers, cover-image upload | An AUTHOR can create → edit → submit an article end-to-end; every invalid transition surfaces the backend's `409` cleanly instead of a broken UI state |
| M7 | **Editorial workflow** | M6 | Admin publish/reject/archive, moderation queue, categories/tags CRUD | An EDITOR can publish/reject/archive any article and moderate comments end-to-end; delete-article button confirmed absent (§39.2) |
| M8 | **Reader engagement** | M5 | Comment thread + form, bookmark button + `/bookmarks` page | Edit-window logic correct, `[deleted]` placeholder renders correctly, bookmark `200`-not-`204` handled (§39.4) |
| M9 | **Media library** | M3 | Uploader, library grid, picker, delete-with-cascade-warning | Upload validates type/size client-side before submit (closing the 500-on-missing-file gap, §39.12); deleting an in-use cover image shows the warranted warning |
| M10 | **Notifications** | M4 | Bell + unread badge, `/notifications` list, mark read/all | Unread badge updates on focus and after actions without aggressive polling (§23) |
| M11 | **Admin dashboard & users, bilingual back-office** | M7 | Overview/top-articles/user-stats widgets, users table + role/ban/delete, audit log; back-office chrome (`(admin)`, `(studio)`) localized per §16.5's fast-follow sequencing | Role-ceiling enforcement verified for both ADMIN and SUPER_ADMIN viewers; audit log accessible to SUPER_ADMIN only; admin UI usable end-to-end in both `/` and `/en` |
| M12 | **Polish: SEO, performance, a11y** | M5–M11 substantially complete | Sitemap/robots, JSON-LD, image optimization pass, Suspense/streaming pass, full axe-core + keyboard-only accessibility pass | Lighthouse Performance/SEO/Accessibility all ≥ 90 on homepage, article detail, and one admin page; no `ml-`/`mr-`/physical-property RTL regressions found in a manual sweep |
| M13 | **Launch readiness** | M12 | E2E test suite green (§38's golden-path journeys), staging sign-off, `RAWAYA_DOMYAT_FRONTEND_PLAN.md` gaps in §39 either resolved or explicitly accepted as known limitations | Product/eng sign-off recorded; every "recommend backend change" item in §39 has a tracked follow-up ticket, even if not resolved before launch |

**Open decisions blocking full closure (track alongside M0):**
1. `@radix-ui/themes` vs. shadcn/ui overlap (§13.2) — keep, remove, or scope its usage.
2. Whether scheduling (`SCHEDULED` status) is a real near-term requirement, since no backend endpoint currently sets it (§39.9) — affects whether M6/M7 need a "Schedule" UI stub at all.
3. Whether `GET /articles/admin` (or equivalent all-authors listing) will be added before M7, since `/admin/articles` currently has no complete data source (§39.1).

~~UI-chrome language vs. content-locale split~~ — **resolved 2026‑08‑24**: full bilingual UI chrome is required. See §16 for the `next-intl` + `[locale]`-segment plan.

*End of plan.*
