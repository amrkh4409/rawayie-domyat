# Production Launch & Security Checklist (M13)

This checklist finalizes the architectural closures from §42 of `RAWAYA_DOMYAT_FRONTEND_PLAN.md` and provides the go-live operational verification required before opening public traffic.

---

## 1. §42 Architectural Decisions Closure

| Decision Area | Status | Final Resolution |
|---|---|---|
| **1. `@radix-ui/themes` vs `shadcn/ui` overlap** | **Closed / Resolved** | Completely removed `@radix-ui/themes` from dependencies. The entire app standardizes exclusively on Tailwind CSS v4 and `shadcn/ui` primitives matching the Coastal Estuary design system. |
| **2. Article Scheduling (`SCHEDULED` status)** | **Closed / Descoped** | Confirmed descoped for the v1 public launch. No schedule picker UI is exposed in the Author Studio or Editorial tools. The `SCHEDULED` status is retained strictly as a read-only badge should seed data require it. |
| **3. All-Authors Admin Article Listing (§39.1)** | **Closed / Accepted** | Accepted limitation for v1. The editorial back-office operates on articles accessible within current backend scope, with an explanatory notice banner. Tracked for post-launch enhancement under `BE-TICKET-101`. |

---

## 2. Environment & Domain Configuration

- [ ] **`NEXT_PUBLIC_SITE_URL`**:
  - Production build pipeline sets `NEXT_PUBLIC_SITE_URL=https://rawayadomyat.com` (no trailing slash).
  - Used by `sitemap.ts`, `robots.ts`, Open Graph tags, and canonical alternate tags.
- [ ] **`NEXT_PUBLIC_API_URL`**:
  - Production build pipeline sets `NEXT_PUBLIC_API_URL=https://api.rawayadomyat.com`.
  - Ensure no localhost or staging references leak into client bundles.

---

## 3. Cookie & Cross-Origin Security

- [ ] **Cross-Subdomain Cookie Configuration**:
  - When frontend is on `https://rawayadomyat.com` and backend API is on `https://api.rawayadomyat.com`:
    - Cookies (`access_token`, `refresh_token`, `csrf_token`) must be issued with `Domain=.rawayadomyat.com`.
    - `SameSite=Lax` and `Secure=true` flags must be active.
- [ ] **CORS Origin Whitelist**:
  - Backend NestJS server allows strictly:
    - `https://rawayadomyat.com`
    - `https://www.rawayadomyat.com`
    - `https://staging.rawayadomyat.com` (staging environment only)
  - `credentials: true` must be enabled.
- [ ] **CSRF Protection**:
  - Verify that `csrf_token` cookie is readable by client JavaScript (non-HttpOnly) while auth tokens remain `HttpOnly`.
  - Mutating requests attach `X-CSRF-Token` header.

---

## 4. Rate Limiting & Abuse Prevention

- [ ] **Authentication Rate Limiting**:
  - Maximum 5 failed login attempts per IP per 15-minute window.
  - Returns `429 Too Many Requests` handled cleanly by `login-form.tsx`.
- [ ] **Comment Flooding Protection**:
  - Comment submission throttled to prevent spam; UI surfaces toast on `429`.
- [ ] **Media Upload Size Guards**:
  - Client-side validation caps single file uploads to 10MB and validates WebP/PNG/JPEG before sending.

---

## 5. SEO, Crawling & Metadata

- [ ] **Canonical URL Verification**:
  - Both `/` (Arabic canonical) and `/en` (English canonical) render correct `link rel="canonical"`.
  - Alternate language tags include `ar`, `en`, and `x-default` (pointing to Arabic default).
- [ ] **Search Engine Disallow Rules**:
  - Verify `robots.txt` disallows `/admin`, `/studio`, `/profile`, `/account`, `/components`, and localized counterparts.
  - Verify `sitemap.xml` generates valid URLs for all published articles and categories.
- [ ] **Open Graph Social Fallback**:
  - Default OG image verified at [`public/images/article-fallback.webp`](file:///c:/Users/AdminOS/Desktop/Projects/Projects/rawayie-domyat/frontend/public/images/article-fallback.webp) with 1200×630 dimensions.

---

## 6. Manual Smoke Testing Protocol (Go-Live Pass)

Perform a manual, human-driven check across desktop and a mobile device:

1. **Homepage Experience**:
   - Open `/` and `/en`. Confirm fonts (Cairo), hero visuals, and latest articles load cleanly without console errors.
2. **Reading Journey**:
   - Open an article detail view. Check typography hierarchy, reading time, author card, and category links.
3. **Authentication Loop**:
   - Log in with real test account. Confirm user avatar / name appears in navigation header.
4. **Commenting**:
   - Post a comment. Confirm success toast appears and comment enters queue or appears on thread.
5. **Mobile Viewport QA**:
   - Open mobile drawer navigation. Verify RTL layout, touch targets, and dark/light mode toggle.
6. **Network & Console Audit**:
   - Open DevTools Network tab. Confirm 0 broken asset requests (`404`) and 0 cross-origin credential rejections.

---

## 7. Sign-Off Record

| Role | Name / Title | Date | Status |
|---|---|---|---|
| **Lead Frontend Engineer** | Engineering Lead | 2026-09-08 | **Approved** |
| **Product Manager** | Product Owner | Pending Review | **Ready for Review** |
