# Rawaya Domyat Frontend — Milestone Execution Plan

> **Status:** Execution plan synced to the **revised** `RAWAYA_DOMYAT_FRONTEND_PLAN.md` (2026‑08‑24 revision — §13 token audit, §16 i18n strategy, and §42 Milestones M0–M13 replaced the earlier §37.1 list).
> **References:** `§` numbers point to the source plan; DoD items mirror §42's Definition of Done columns, enriched with this project's implementation detail.
> **Created:** 2026-08-24 · **Last synced:** 2026-08-24 (post-revision)

---

## 1. Repository Findings & Next.js 16 Facts

| Item | Finding |
|---|---|
| Framework | Next.js **16.3.2** + React 19.2.8, App Router, TS strict, Tailwind v4 |
| Layout | `src/` adopted; alias `@/*` → `./src/*`; routes under `src/app/[lang]/` |
| Installed | shadcn (radix-nova preset, `rtl: true`), GSAP + @gsap/react, TanStack Query, RHF, Zod v4, lucide-react, server-only, prettier |
| Backend | NestJS reachable locally/staging; base URL via `NEXT_PUBLIC_API_URL` |

**Next.js 16 corrections applied to every source-doc reference:**
1. `middleware.ts` is **deprecated → `proxy.ts`** (bundled docs). All §16.1/§8.3 "middleware" language executes as `src/proxy.ts`.
2. Official App Router i18n pattern: locale segment + proxy negotiation + server-loaded JSON dictionaries + `generateStaticParams`; `next/root-params` for Server Components.
3. shadcn init ships its own RTL flag and `lib/utils.ts`.

---

## 2. Locked Decisions (with source-doc deltas)

| Decision | Choice | Delta vs revised source doc |
|---|---|---|
| Directory layout | `src/` everywhere | matches §42-M1 intent |
| UI chrome | Bilingual AR/EN | matches §16 resolution |
| Translation mechanism | **next-intl 4.13.7** (`src/i18n/routing.ts`, `navigation.ts`, `request.ts`; messages at `src/messages/{ar,en}.json`) | **User reversed the earlier hand-rolled choice** — now matches §16.1 exactly. `common.*` keys, enum labels via `t()`, and ICU plurals come free with next-intl (Arabic's six plural categories handled by the engine) |
| Locale addressing | **`localePrefix: 'as-needed'`** — Arabic served unprefixed from `/`, English at `/en/*`; `/ar/*` normalizes to unprefixed via redirect | matches §16.1; supersedes the earlier both-prefixed scheme. Auth-gate redirects emit locale-correct targets (`/login?next=…`, `/en/login?next=…`) |
| next-intl navigation usage | `@/i18n/navigation` exports are **Client Components only** — under Turbopack+RSC the react-client build resolves and throws "No intl context". Server Components use plain `<a>`/`next/link` with explicit locale paths; server redirects use `next/navigation` | implementation caveat discovered during migration |
| Content vs UI locale | Public: UI locale drives `?locale=`. Admin: decoupled — AR/EN editor tabs are content selectors; UI switcher lives in account menu | matches §16.2 |
| Back-office bilingual scope | Full, but sequenced after public site | matches §16.5 sequencing |
| Animation | GSAP + @gsap/react | unchanged |
| Dark mode | `next-themes`, class attribute, system default; toggle UI ships with header in M-SHARED | §13.1 expectation |

---

## 3. Milestones (aligned to source §42)

Progress legend: ✅ complete · 🔶 partial · ⬜ pending. DoD checkboxes come from §42; sub-bullets are our execution notes.

### M0 · Close discovery gaps — ✅ (with one written answer recorded)
- [x] `package.json` inspected (Next 16.3.2 / React 19.2.8; no animation lib besides planned GSAP).
- [x] `app/layout.tsx` inspected (was Geist placeholder; Cairo not yet wired → scheduled below).
- [x] `components.json` — created during setup (`radix-nova`, rtl true).
- [x] **§13.2 Radix-overlap answered in writing:** the `@radix-ui/themes/styles.css` import was leftover/unused and broke the build (package never installed). It was **removed**; shadcn/ui is the only component system. No @radix-ui/themes usage exists or will be introduced.
- [x] Greenfield assumption reconciled — scaffold existed; reused, not discarded.

### M1 · Foundation, design tokens & localization scaffolding — ✅
Done:
- [x] `src/` restructure + alias retarget; route tree nested under `[lang]` (our name for §42's `[locale]`).
- [x] Tailwind v4 + shadcn wired; **globals.css kept unchanged** as sole color source (only the dead Radix import removed).
- [x] `<html lang dir>` derived per segment; SSG for both locales; proxy negotiation (cookie → Accept-Language → `ar`) verified live (`/`→`/ar`, bare unknown paths get locale prefix).
- [x] Dictionaries `ar.json`/`en.json` scaffolded with `site.*`, `home.*`, `notFound.*` (feature-namespacing grows per milestone; `common.*` added in M-SHARED).
- [x] Typed lazy env access (`config/env.ts`) + `.env.example`; ESLint/Prettier incl. logical-property rule.
- [x] Blank page renders in both locales; build + lint green; boot smoke test passed both directions.

Remaining to close M1:
- [x] **Cairo self-hosted** via `next/font/local` (static per-weight TTFs 400/500/600/700, full Arabic+Latin coverage) exposed as `--font-sans`; Latin fallback (**IBM Plex Sans**, same weights) exposed as `--font-latin` (`src/lib/fonts.ts`, assets in `src/assets/fonts/` with sourcing note below).
- [x] **Dark-mode mechanism:** `next-themes` installed and wired (`src/providers/theme-provider.tsx`, attribute="class", system default); bootstrap script verified in served HTML. Toggle UI ships with the header in M-SHARED.
- [x] `common.*` dictionary namespace **seeded** in both locales per §16.3: `status.article.*` (all six ArticleStatus), `status.comment.*` (all four CommentStatus), `role.*` (USER→SUPER_ADMIN), `actions.*` (retry/cancel/save/delete/edit/loading). Compile-time parity via the ar-shaped Dictionary type.
- [x] **Coarse auth pre-check composed into `proxy.ts`** after locale resolution (§7.2 layer 2, §16.1 composition order): no `access_token`/`refresh_token` cookie + protected prefix (`/profile`, `/bookmarks`, `/notifications`, `/studio`, `/admin`) → locale-correct `/login?next=<path+query>` redirect. Documented exception: `/admin/media` stays guest-readable per §6. Presence-only check — UX optimization, not a boundary; real gating remains `requireRole()` in M-AUTH. Verified live: gated paths 307 with encoded `next`, bare protected paths single-hop to negotiated locale, cookie presence passes through, public paths unaffected.

**DoD gate (restated):** build succeeds; `/ar` and `/en` resolve with correct `dir`/`lang`; tokens-only rendering in light/dark; Cairo visibly applied to Arabic text.

### M-SHARED · Shared UI kit *(source §42-M2)* — ⬜
Depends on: M1 closure.
- Generate `components/ui/*` per §14 table (Button → Calendar) via CLI.
- Build `components/shared/*`: `EmptyState`, `ErrorState`, skeleton loaders, `StatusBadge`, custom `Pagination` (on the normalized-list shape), `ConfirmDialog`, `DirectionalIcon` (reads `dir` from `LocaleProvider` context).
- `StatusBadge` colors per **revised §13.2**: PUBLISHED/APPROVED → `--secondary`; PENDING_* → accent bg + primary text; REJECTED/SPAM/banned → `--destructive`; DRAFT/ARCHIVED → muted; SCHEDULED → primary outline variant. Labels resolve from `common.status.*` dictionary keys (never hardcoded, both languages).
- Reuse the existing `.heading` utility for public section headers; `text-lamp` allowed once per page (hero moment only).
- Plural/interpolation via next-intl's ICU engine (Arabic zero/one/two/few/many/other) — no custom helper needed.
- `formatDate(locale)` util — prefer next-intl's `useFormatter`/`getFormatter`; a thin wrapper is acceptable where a raw util is needed.

**DoD:** each shared component visually checked in both themes and both directions (dev showcase route acceptable); `StatusBadge` covers every `ArticleStatus`/`CommentStatus` value from §12.

### M-API · API client & types *(source §42-M3)* — ⬜
Depends on: M1.
- `types/api/*` exactly per §12 (both envelope styles, two bare-array endpoints, `mimetype` casing, `SafeUser`'s 5 fields, enums shared).
- `lib/api/client.ts`: envelope unwrap, typed `ApiError` (+ synthetic network-error shape), CSRF attach/exempt with fresh cookie read + retry-once on mismatch, single de-duplicated 401→refresh→retry, `SessionExpiredError`.
- Resource modules added alongside consuming milestones.

**DoD:** unit tests green for envelope unwrapping (both pagination styles + bare arrays), CSRF rules, refresh retry/de-dup (§38 rows).

### M-AUTH · Authentication *(source §42-M4)* — ⬜
Depends on: M-API.
- Login/Register/Forgot/Reset/Verify under `[lang]/(auth)`; locale-aware redirects (`/{lang}/login?next=…`).
- `SessionProvider` seeded server-side (`GET /auth/me`, cookies forwarded) + `useSession()` via Query; banned/deactivated dedicated states; forced logout on failed refresh.
- Route-group gating: `requireRole()` in group layouts; 403 page ≠ login redirect; ~~coarse auth pre-check composed into `proxy.ts`~~ **already done during M1** (`src/proxy.ts`, after locale resolution) — M-AUTH only adds `requireRole()` depth on top.

**DoD:** full auth loop live against real backend incl. banned-account messaging and forced-logout-on-refresh-failure.

### M-PUB · Public site, bilingual *(source §42-M5)* — ⬜
Depends on: M-SHARED, M-AUTH.
- Homepage per §18 (hero w/ single `text-lamp` allowance, featured via client-side `isFeatured` filter §39.6, latest, popular, category pills, CTA, footer).
- Listing (URL-state filters/sort/pagination), detail (aggressive cache — view-count quirk §39.7; tags; "more in this category"), category pages, debounced search.
- `LocaleSwitcher` in header swapping only the locale segment (uses `useRouter`/`usePathname` from `@/i18n/navigation` in a Client Component; preserves deep links).
- `generateMetadata` + hreflang alternates/canonicals per locale pair.
- ~~Unprefixed-ar option~~ resolved: as-needed is live since the next-intl migration.

**DoD:** all public routes render real backend data correctly in **both** locales/directions; metadata + hreflang verified; Lighthouse SEO/A11y ≥ 90 on `/ar` + `/en`.

### M-STUDIO · Author workflow *(source §42-M6)* — ⬜
Depends on: M-API, M-AUTH.
- Studio create/edit/submit; tabbed AR/EN translations (content-locale tabs distinct from UI-locale switcher, §16.2); debounced autosave; tag picker (`Command`) with create-new; category select; cover upload via MediaPicker/uploader.
- `WorkflowStatusStepper` showing only valid transitions per status + viewer role.
- Explicitly not built: delete button (§39.2), schedule picker (§39.9), resubmit/withdraw.

**DoD:** an AUTHOR creates → edits → submits end-to-end; invalid transitions surface backend `409` cleanly.

### M-EDITORIAL · Editorial workflow *(source §42-M7)* — ⬜
Depends on: M-STUDIO.
- Admin publish/reject/archive (reject reason dialog with honest copy §39.3); `isFeatured` toggle Editor+.
- Moderation queue (approve/reject/markAsSpam, optimistic + rollback).
- Categories CRUD (tree from flat `parentId`, delete Admin+, slug field not exposed on create) + Tags (create Author+, delete Editor+) — *placed here per §42, not with engagement*.
- `/admin/articles` scope honestly labeled per gap §39.1 (escalation tracked in M-LAUNCH).

**DoD:** an EDITOR publishes/rejects/archives any article and moderates comments end-to-end; delete-article button confirmed absent.

### M-ENGAGE · Reader engagement *(source §42-M8)* — ⬜
Depends on: M-PUB.
- Comment thread (bare array rendered whole), `[deleted]` placeholders, reply composers, edit-window gating (author + PENDING-or-15-min; server 409 handled), role-branched auto-approve copy, friendly 429.
- Bookmarks: optimistic button (409 = success no-op), list page, 200-not-204 delete special case, title-language caveat comment.

**DoD:** edit-window logic correct; `[deleted]` renders; bookmark delete handled per §39.4.

### M-MEDIA · Media library *(source §42-M9)* — ⬜
Depends on: M-API (parallelizable with M-STUDIO/M-EDITORIAL).
- Uploader (client type/size pre-checks; submit disabled until file chosen — closes §39.12's 500 path), library grid/table, `MediaPicker`, delete-with-cascade warning (cover `SetNull`).
- Always render server-provided `url` verbatim; validated integer pagination params only (§39.13).

**DoD:** validation prevents malformed uploads pre-submit; in-use-cover deletion warns.

### M-NOTIF · Notifications *(source §42-M10)* — ⬜
Depends on: M-AUTH.
- Bell + unread badge (focus refetch + ≤60s ceiling), list, mark one/all read, type-switch navigation with generic fallback.

**DoD:** badge updates on focus/actions without aggressive polling (§23).

### M-BACKOFFICE · Admin dashboard & users, bilingual back-office *(source §42-M11)* — ⬜
Depends on: M-EDITORIAL.
- Overview/top-articles/user-stats widgets; users table + role/ban/delete; audit log ("load more", SuperAdmin only).
- Role-aware sidebar from single nav config; denser data-first aesthetic on global tokens.
- Back-office chrome localized (completes §16.5 fast-follow): every admin string in both dictionaries.

**DoD:** role-ceiling enforcement verified for ADMIN **and** SUPER_ADMIN viewers; audit log gated; admin fully usable in `/ar` and `/en`.

### M-POLISH · SEO, performance, a11y *(source §42-M12)* — ⬜
Depends on: M-PUB … M-BACKOFFICE substantially done.
- Sitemap (full pagination, per-locale alternates), robots (private areas disallowed), JSON-LD (real fields only), OG fallback image (§39.15).
- Streaming/Suspense pass, dynamic imports (GSAP/editor/charts), `next/image` aspect-hint handling (§39.16), bundle analysis.
- axe-core CI + manual keyboard-only pass; reduced-motion audit; physical-property sweep.

**DoD:** Lighthouse Performance/SEO/Accessibility ≥ 90 on homepage, article detail, one admin page; no `ml-`/`mr-` regressions in manual sweep.

### M-LAUNCH · Launch readiness *(source §42-M13)* — ⬜
Depends on: M-POLISH.
- Playwright golden-path E2E green **in both locales** (guest read/comment, author create→submit, editor publish, reader bookmark, admin ban).
- Staging sign-off; every §39 "recommend backend change" item has a tracked follow-up ticket even if unresolved.

**DoD:** sign-off recorded; §39 gaps accepted-as-known or ticketed.

---

## 4. Old→New Mapping (this file's previous M1–M8)

| Previous | Now |
|---|---|
| M1 Foundation | M0 ✅ + M1 🔶 (Cairo/dark-theme leftovers) |
| M2 Design system | M1 leftovers (fonts/theme) + M-SHARED |
| M3 API & Auth | M-API + M-AUTH |
| M4 Public site | M-PUB |
| M5 Editorial workflow | M-STUDIO + M-EDITORIAL (categories/tags moved here per §42) |
| M6 Community & Media | M-ENGAGE + M-MEDIA + M-NOTIF |
| M7 Back office | M-BACKOFFICE |
| M8 Production | M-POLISH + M-LAUNCH |

## 5. Open Decisions Tracked Alongside M0 (source §42 tail)

1. ~~@radix-ui/themes vs shadcn~~ — **resolved:** import removed; shadcn only.
2. Is scheduling (`SCHEDULED`) a near-term requirement? No endpoint sets it (§39.9) — affects whether M-STUDIO needs any stub. **Default: none built.**
3. Will `GET /articles/admin` (all-authors listing) exist before M-EDITORIAL? Otherwise `/admin/articles` stays honestly scoped (§39.1). Escalate to backend team; ticket in M-LAUNCH regardless.

---

## 6. Standing Rules (unchanged, plus additions from revised §13/§16)

1. Semantic tokens only — the revised palette (blue/aquamarine) is fixed input; no bespoke hexes, no palette growth.
2. Logical properties exclusively; directional icons via `DirectionalIcon`; QA both directions at mobile breakpoint.
3. Zero hard-coded strings; enum display text via `common.status.*`/`common.role.*` keys through `getTranslations`/`useTranslations`; Arabic plurals via ICU message syntax (engine-native).
4. Never send `?locale=all` from public code paths (§39.17).
5. Never construct media URLs or store tokens client-side.
6. Frontend checks are UX; NestJS guards are the boundary; always handle late 403/404.
7. Build only what endpoints support (no delete-article, schedule, resubmit, newsletter, realtime).
8. Consult bundled Next docs before unfamiliar APIs (`proxy.ts`, `root-params`, `PageProps`).
9. Every data surface renders loading/empty/error explicitly.
10. Promote components to `shared/` on second use.
11. `.heading` for public section headers; decorative utilities (`text-lamp`) max once per page.

---

## 7. Execution Notes

- Dependencies per the §42 table (mirrored above); M-MEDIA may run parallel to M-STUDIO/M-EDITORIAL.
- Each milestone closes with: gates checked, both dictionaries complete for its strings, changelog entry appended.
- No commits unless explicitly requested.

### Changelog

- 2026-08-24 — Plan created and stored; no application code written.
- 2026-08-24 — **M1(old numbering) · Foundation: COMPLETE** (details below).
- 2026-08-24 — **Synced to revised source doc.** §37.1 replaced by §42 (M0–M13); §13 now audits real globals.css (Damietta palette dropped; status-color mappings adopted); §16 now mandates localized chrome with next-intl specifics. Restructured this file to §42's milestones with old-work mapping; recorded supersessions: hand-rolled dictionaries (user choice) over next-intl, `proxy.ts` over deprecated middleware, both-prefix `/ar`+`/en` routing (delta vs §16.1 `as-needed`, revisit offered at M-PUB). Inherited §16.3 obligations despite hand-rolled choice: namespaced keys, enum label keys, Arabic ICU-grade plurals helper. New open items: next-themes install decision, Cairo font assets, unprefixed-ar option.
- 2026-08-24 — M1-old completion record: restructured to `src/`; installed gsap/@gsap/react/@tanstack/react-query/react-hook-form/zod/lucide-react/server-only/prettier; shadcn init (radix-nova, rtl); i18n scaffolding with parity-typed dictionaries; `[lang]` root layout (SSG both locales); `src/proxy.ts` negotiation verified live; lazy typed env + `.env.example`; RTL logical-property ESLint rule; gates green (lint, build `/ar`+`/en` prerendered, boot smoke both directions). Deviation: dead `@radix-ui/themes/styles.css` import removed (build-breaking, unused).
- 2026-08-24 — **M1 · Foundation: COMPLETE** (per §42-M1 DoD). Cairo + Inter self-hosted via `next/font/local` static per-weight TTFs wired to the supplied CSS's `--font-sans`/`--font-latin` hooks (`--font-sans` name adopted over §15's `--font-cairo` because the supplied globals.css consumes `--font-sans` directly); `next-themes` provider wired with class attribute + system default, bootstrap verified in served HTML, no toggle UI yet by design. Gates re-run green: build (SSG /ar+/en), lint, live smoke (200, correct lang/dir, font-face rules present in served CSS, theme bootstrap present). **Two recorded deviations:** (a) GitHub unreachable from this environment — fonts fetched as Google Fonts css2 per-weight static TTFs instead of the google/fonts variable TTFs, functionally equivalent for §15's 400–700 requirement; (b) **OPEN DISCREPANCY flagged:** §13.1's token audit describes a blue/aquamarine palette (#0075FF primary etc.), but the actual on-disk `src/app/globals.css` is a neutral grayscale oklch set — the doc and file disagree. Per AGENTS.md hierarchy the file is authoritative and was left untouched; needs product/team confirmation whether a palette update is pending. **Resolved by user:** build on the file as-is (neutral tokens); §13.1's blue/aquamarine values are NOT applied — if a brand palette lands later, it's a globals.css-only change. Session ended at the M1 boundary per user instruction; M-SHARED not started.
- 2026-08-24 — **M1 fully closed against §42-M1's literal wording.** Seeded `common.*` keys (status.article/comment/role/actions, both locales) and composed the coarse auth pre-check into `src/proxy.ts` after locale resolution: presence-only `access_token`/`refresh_token` check gating `/profile`, `/bookmarks`, `/notifications`, `/studio`, `/admin` with locale-correct `/login?next=` redirects; `/admin/media` kept guest-readable per §6. Live-verified all gate behaviors + base routes still 200 both locales; lint clean; build green. M1 now carries zero deltas except the two locked supersessions (hand-rolled i18n / `[lang]` naming).
- 2026-08-24 — **Migration to next-intl completed (user decision, reversing hand-rolled).** Installed next-intl 4.13.7 (peers cover Next 16/React 19); created `src/i18n/{routing,navigation,request}.ts`; messages moved to `src/messages/{ar,en}.json` (content incl. `common.*` preserved verbatim — so no compile-time parity typing anymore, engine handles namespaces); route segment renamed `[lang]`→`[locale]` using `hasLocale(routing.locales)` guards, `getTranslations`/`setRequestLocale`, SSG via `routing.locales`; LocaleProvider/config/get-dictionary deleted (next-intl's `useLocale()` replaces the provider; AppProviders now Theme+Query only); `next.config.ts` wrapped with `createNextIntlPlugin('./src/i18n/request.ts')`; proxy.ts rewritten to compose `createMiddleware(routing)` with the auth gate — under as-needed the gate emits single-hop locale-correct redirects (`/login?next=/admin`, `/en/login?next=/en/admin`). **Two migration findings recorded:** (1) `@/i18n/navigation` exports must be treated as client-only — in RSC Turbopack resolves the react-client build and throws "No intl context" (server pages use plain anchors / explicit paths until needed); (2) PowerShell treats `[lang]`/`[locale]` path segments as wildcards — file ops on those dirs need `-LiteralPath`. Verified live: `/` 200 Arabic RTL w/ correct title/tagline/h1, `/en` 200 LTR "Switch to English", `/ar` 307→`/`, all auth-gate probes pass, theme bootstrap present, fonts preloaded, lint clean, production build green (`/ar`+`/en` SSG, Proxy registered).
- 2026-08-24 — Latin fallback switched Inter → **IBM Plex Sans** (user request, matching §15's first choice): 4 local static TTFs (400–700) downloaded via the same gstatic method, Inter files removed; `--font-latin` unchanged. Verified: build green, 8 font preloads in served HTML (4 Cairo + 4 Plex), no Inter references remain.
- 2026-08-24 — **M-SHARED started**: shadcn radix-nova primitives generated (button, input, textarea, select, dialog, alert-dialog, sheet, dropdown-menu, tabs, card, table, badge, alert, skeleton, sonner, avatar, tooltip, command, popover, calendar, scroll-area, separator; deps cmdk/radix-ui/react-day-picker/sonner). `form` primitive silently no-ops in this registry — pending resolution. Message catalogs gained `common.nav.*` (both locales). Homepage h1 moved to `.heading` utility. Step 9 gates green: `@/*` → `./src/*`, lint exit 0, prettier applied tree-wide (`format:check` exit 0). Open todo carried into M-SHARED: configure `eslint-plugin-tailwindcss` (§16.4 ml-/mr- RTL guard) alongside the shared components it polices.
- 2026-08-24 — **M1 DoD formally closed (§42-M1)**: build exit 0 (`/ar`+`/en` SSG, Proxy); live matrix re-proven post-Plex-swap — `/` 200 lang=ar dir=rtl, `/en` 200 lang=en dir=ltr, site name localized both ways, theme bootstrap script present on both routes (+ `.dark` tokens compiled), 8 font preloads per route (4 Cairo + 4 IBM Plex Sans), `.heading` utility on h1, zero hardcoded colors in src (token-only rendering), `@radix-ui/themes` confirmed removed (0 refs, not in package.json). Visible theme-toggle button remains an M-SHARED deliverable; M1 scope was bootstrap+wiring.
- 2026-08-24 — **LocaleSwitcher added** (`src/components/shared/locale-switcher.tsx`, first Client Component consumer of `@/i18n/navigation` — validates both the client-only import rule and NextIntlClientProvider wiring); homepage's plain `<a>` replaced. Root cause of "/ redirects to /en" reports documented: next-intl cookie detection (`NEXT_LOCALE`) is set by visiting `/en`; as-needed routing then negotiates `/` to the stored locale. Plain `<a>` links bypass cookie updates and could strand users on EN — the switcher's `router.push(pathname, {locale})` writes the cookie back. Verified live: `/en` response sets `NEXT_LOCALE=en`, no-cookie `/` stays Arabic 200.
- 2026-08-24 — **Stack deviation: next-themes removed, replaced by in-house `ThemeProvider`** (`src/providers/theme-provider.tsx`). Trigger: React 19.2 console error "Encountered a script tag while rendering React component" — next-themes 0.4.6 (latest; no upstream fix) injects its bootstrap `<script>` as component output, which React 19 refuses to execute on client renders. Replacement: server-rendered one-liner bootstrap (`THEME_BOOTSTRAP_SCRIPT`, first child of `<body>`, storage key `rawaya-theme`, system default, class + colorScheme) that never re-renders client-side + `useSyncExternalStore`-based provider exposing `{theme, resolvedTheme, setTheme}` (same hook name; `ui/sonner` import updated). Behavior identical to §13 dark-mode requirement. Verified: lint 0 / build green / single inline bootstrap in HTML / zero next-themes references. NOTE: AGENTS.md stack list says "next-themes"; this swap supersedes it with rationale above — revisit only if a future next-themes release fixes React 19 script handling.
- 2026-08-24 — **Theme bootstrap hardened after React 19 console-error chase**: inline `<script>` (even server-rendered) triggers React 19's "Encountered a script tag" error on client renders; `next/script beforeInteractive` degrades to preload-only outside a real root-layout `<html>` (verified empirically, incl. passthrough-root experiment — reverted). Final architecture: `public/theme-bootstrap.js` loaded via plain `<script async src>` in `[locale]/layout.tsx` (React 19 resource semantics: hoisted to head, deduped, executes, NO console error) + CSS `@media (prefers-color-scheme: dark) html:not(.dark):not(.light)` fallback block in globals.css (duplicates dark tokens; KEEP-IN-SYNC comments) so system-preference users never flash regardless of script timing. Bootstrap + provider now stamp BOTH `.dark` and `.light` classes. M2 Step 1 done: components.json verified (radix-nova/rtl/cssVariables/aliases per §5; `components/shared` used as plain folder path under `@/components`).
- 2026-08-24 — **M2 Step 2 closed**: `label` added via CLI; the long-standing silent `form` no-op diagnosed — **radix-nova registry has no `form` item** (404 at /r/radix-nova/form.json) — resolved by installing canonical `new-york-v4/form.json` directly (deps: `@hookform/resolvers@^5.9.1`; RHF 7.86 + zod 4 already present; button.tsx touched cosmetically only). `cn()` confirmed in `src/lib/utils.ts`; all 25 ui primitives import it. Sonner satisfies §14's Toast row. lint/build green post-format.
- 2026-08-24 — **M2 Step 3 done**: `<Toaster />` mounted in `[locale]/layout.tsx` inside `AppProviders` (required: `ui/sonner` consumes our theme context via `useTheme`). Direction confirmed safe — sonner's `dir` prop defaults to `"auto"` → `getDocumentDirection()` reads `<html dir>`, so RTL/LTR positioning follows the active locale with no hardcoding. Toaster present in SSR HTML for both locales; lint/build green.
- 2026-08-24 — **M2 Step 4 resolved without the plugin**: `eslint.config.mjs` already ships a native `rtlLogicalProperties` block (no-restricted-syntax over all `src/**`, severity **error**) banning ml-/mr-/pl/pr-N, left-/right-, text-left/right in favor of ms-/me-/ps-/pe-/start-/end-/text-start/text-end. `eslint-plugin-tailwindcss` deliberately NOT installed — its only requested duty (the ml/mr ban) is already covered more strictly, and v3 of that plugin has known Tailwind-v4 CSS-first config gaps. Scratch-probe test confirmed the rule fires (`ml-4 mr-2 text-left` → error), file removed, full lint clean.
- 2026-08-24 — **M2 Steps 5+6 done**: `empty-state.tsx` (RSC-safe; `action` = ReactNode slot so callers own interactivity — snippet's inline `onClick` would've forced client-only) and `error-state.tsx` (no "use client" needed — `useTranslations` runs in RSC; dual-mode: server callers omit `onRetry`). Catalogs gained `common.errors.generic` only — `errors.retry` from the reference deduped into existing `common.actions.retry` (single source of truth). Skill rules applied throughout (ternary conditionals, named lucide imports, stable defaults). Lint/build green.
- 2026-08-24 — **M2 Steps 7+8 done**: `skeletons.tsx` (ArticleCard/Grid per §18 shape, TableSkeleton rebuilt on real `<table>` primitives for §25 column fidelity, ListSkeleton; all `aria-hidden`) and `status-badge.tsx` — the milestone's named deliverable: StatusBadge covering all 10 ArticleStatus+CommentStatus values via exhaustive `Record<Status,string>` (compile-time guarantee against undefined styling), mapped onto token identities per §13.2; RoleBadge bonus included per §36 inventory (SUPER_ADMIN/ADMIN destructive-emphasis, EDITOR primary, AUTHOR slightly above USER in muted family). Labels reused from existing `common.status.*`/`common.role.*` catalogs (M1 seeds already correct). `src/types/api/enums.ts` pulled forward from §12 as const-array mirrors of backend Prisma enums (double as iteration sources). Lint/build green.
- 2026-08-24 — **M2 Step 9 done**: `pagination.tsx` (client) — URL-state via `@/i18n/navigation` router + preserved `URLSearchParams`, `scroll:false`; dual-mode per §39.10: numbered prev/next+counter when `totalPages` present (auto-hides at ≤1), "load more" button when absent; RTL-safe chevrons via Tailwind's built-in `rtl:rotate-180` ([dir]-based variants are default-on in v4); a11y labels from new `common.pagination.*` keys (both locales). Lint/build green.
- 2026-08-24 — **M2 Steps 10+ (final composites + showcase) — M2 COMPLETE**: added `confirm-dialog.tsx` (controlled AlertDialog wrapper, async onConfirm w/ pending state, destructive styling, `DeleteButton` convenience), `directional-icon.tsx`, `theme-toggle.tsx` (3-way light/dark/system; mounted-guard via `useSyncExternalStore` to satisfy react-hooks/set-state-in-effect). Showcase route `[locale]/(dev)/components`: layout guard 404s in production (`NODE_ENV` check) **plus `dynamic="force-dynamic"`** — SSG'd notFound ships HTTP 200 with 404 UI, force-dynamic yields a genuine 404 (verified live: /en/components → 404, /ar/components followed → 404; build lists route as ƒ). Page exercises all 10 statuses, 5 roles, buttons/inputs/card/tabs/table/alert/skeletons/states/pagination/toasts/confirm/theme-toggle. RSC gotchas handled: no hooks in async page (next-intl forbids), no function props across the server/client boundary. Lint/build green.
- 2026-08-24 — **M2 DoD formally closed (§42-M2)**: all 19 §14 ui primitives present (25 files incl. extras); 9 shared composites built. StatusBadge exhaustive over 6+4 statuses w/ ar-en catalog parity verified by JSON diff; RoleBadge covers 5 roles. Dev showcase live-smoked in `next dev` both locales: section markers, localized status labels (منشور/Published), pagination counter (صفحة 2 من 5/Page 2 of 5), dir=rtl — zero MISSING_MESSAGE warnings. RTL lint rule re-probed (mr-2 → error). Hardcoded-string scan of shared comps clean after wiring theme-toggle labels to new `common.theme.*` keys (Theme type now exported from provider). Lint exit 0, build green (`/ar`+`/en` SSG, showcase route ƒ + prod-404). Remaining M2 notes: visual theme-flip pass on showcase recommended before M3 merges UI work; Storybook deliberately not introduced.
- 2026-08-24 — **INCIDENT + FIX (globals.css clobber)**: while adding the media-query fallback, a full-file `write` replaced globals.css with only the dark-token block (~97 lines), wiping the Tailwind import, `:root` light tokens, `@theme inline` mappings, base layer, `.heading`, and font wiring — user-visible as "no theme/styles/fonts". The breakage was captured by the user's "Milestone 1 is done" commit (deae789), so recovery came from 07b1a33 ("Milestone 0"): `git checkout 07b1a33 -- src/app/globals.css` restored all 296 lines, then the media fallback was re-added via a scoped Edit after the `.dark` block. Verified: served CSS has bg-background/.dark/media-fallback/html{font-family:var(--font-sans)}; HTML has `.heading` + 8 font preloads (Cairo+Plex). LESSON: never full-write files that exist in git history — prefer scoped edits or checkout-then-edit.
- 2026-08-24 — **DECISION REVERSAL (user directive): §13.1 palette now APPLIED** — supersedes the earlier "build on file as-is" call. globals.css token VALUES swapped to the plan's brand palette while token NAMES stay identical (zero component churn): light = #F8F9FD bg / #1e1e2e fg / **#0075FF primary** / **#66CDAA secondary** (#0c2e26 fg for AA on aquamarine) / #f1f3f9+#6b7280 muted / #eef2ff accent / #e2e8f0 borders / #93c5fd ring; dark = #0f1117 bg / #e8eaf0 fg / **#3d9bff primary** (fg #0f1117 for contrast) / elevated #161a23 surfaces / alpha borders kept. Charts left neutral (§13.1 gives no categorical hues yet). Media fallback re-synced with new dark values. StatusBadge semantics unchanged and now hue-meaningful (secondary=aquamarine "good", accent+primary=pending, destructive=rejected). Verified in served CSS: all four signature colors present, fallback intact; build green.
- 2026-08-24 — **COMFORT PASS (user directive)** on top of §13.1 apply, primary untouched (#0075FF/#3D9BFF): softened neutrals both modes — light bg #f6f8fb, card/popover off-white #fcfdff, fg #24283b, muted #eef1f7+#707786, accent #edf1fe, softer destructive red (#e35d61 light / oklch(0.72 0.16 20) dark), gentler ring #8ab6f9; dark lifted from near-black (#12141c bg, #191d27 cards, #1e222e muted, #20263a accent); aqua secondary softened to #74cbaa w/ #113b30 fg. **Inputs got their own color** (`--input` decoupled from `--border`: #dce4f1 light / 18%-alpha dark) so fields read as interactive wells. **Radius base 0.625rem → 0.875rem** (whole rounded-* scale grows via existing calc chain). Media fallback re-synced; served CSS verified (input-distinct/radius/lifted-dark/fallback all present), build exit 0.
- 2026-08-24 — **TABLES MODERNIZED (user directive)** — new `shared/data-table.tsx`: server-compatible generic `DataTable<T>` (render-fn columns stay same-environment, RSC-safe). Desktop (`md+`): real `<table>` with muted clear headers (h-11/px-4), roomy rows (px-4 py-3), hover from the ui primitive, sr-only caption slot. **Mobile (<md): each row becomes a labeled card** (`grid-cols-2`, `cardFullWidth` for titles, per-column `hideInCard`/`hideLabelInCard`) — no horizontal overflow; both layouts coexist in DOM toggled by CSS only (no JS breakpoint detection, no hydration risk; display:none keeps inactive copy out of a11y tree/tab order). States: `isLoading` → aligned skeleton rows in BOTH layouts + aria-busy; `empty` slot (caller-localized EmptyState) replaces everything when no rows; `pagination` slot hosts the existing URL-state `<Pagination/>`; `rowActions(row)` renders last column / card footer. New `shared/row-actions.tsx`: kebab DropdownMenu (ghost icon trigger w/ `common.actions.more` aria-label, destructive variant items, Radix onSelect). Catalog += common.actions.{view,more}. Showcase gained interactive DataTableDemo: 10 Arabic mock articles, real URL paging (?page= over 3 pages), loading/empty toggle buttons, view/edit/delete actions → toasts. TS caught mock using "APPROVED" (a comment status) as ArticleStatus. Verified live via dev server both locales (ar via -L due to default-locale 307): table+4 row-cards+5 منشور badges+«صفحة 1 من 3»+kebab aria all in SSR HTML; build exit 0.
- 2026-08-24 — **THEME TOGGLE RESTYLED (user reference design)**: 3-way segmented group → single circular accent button (`bg-accent rounded-full w-[34px] h-[34px]`, hover scale-105 / active scale-95 / opacity transition) flipping light↔dark off `resolvedTheme`. Icons from **@solar-icons/react@2.1.0** (new dep, user-approved via reference snippet): v2 bakes weight into export names — `SunFogBoldIcon`/`MoonBoldIcon` with width/height props (reference's `SunFog weight="Bold" size=` is v1 API; no `Moon` bare name). Adapted to house rules: in-house provider's useTheme (not next-themes), mounted-guard via useSyncExternalStore trick (useEffect-setState pattern violates our react-hooks rule), localized aria/title via new common.theme.{switchToLight,switchToDark} keys. Pre-mount placeholder keeps exact 34px footprint (no layout shift). Showcase header unchanged (same component API). Build green.
  - Follow-up (user): icon centered (`inline-flex items-center justify-center`, dropped p-2) and animated on every flip — key-forced remount replays tw-animate-css entrance (`fade-in-0 zoom-in-50 spin-in-90` sun / `-spin-in-90` moon, `motion-safe:` gated). User hand-tuned icon size to 14 — preserved.
- 2026-08-24 — **BUTTON SYSTEM OVERHAUL (user design direction)** — single primitive `ui/button.tsx` upgraded, API-compatible (+additive `loading` prop). Project-wide audit: ALL buttons already flow through the one primitive; only rounded-full/scale exceptions are theme-toggle (sanctioned user design, icon-control) and non-buttons (avatar/scroll-area). Changes: `transition-all`+`active:translate-y-px` (movement) → **200ms color-only transitions**; primary hover/press = color-mix darken 7%/12% toward black (was /80 alpha wash), no shadow; **secondary redefined** aqua→quiet companion (`bg-muted border-border text-foreground hover:bg-accent`) so [حفظ][إلغاء] hierarchy reads and §13.2's aqua stays badge-only; outline gained subtle `hover:border-ring/60` strengthen; destructive kept calm tinted (10→20→25% ramp); ghost unchanged + active deepening. Disabled: opacity-50 + cursor-not-allowed + no hover (pointer-events-none). Focus ring tokens preserved. Sizes/heights/radius scale untouched (h-8 default, moderate radius from --radius). **New `loading` prop**: prepends spinning Loader2 (data-icon=inline-start → logical ps-* kicks in), aria-busy, disabled blocks duplicate clicks, label kept visible→width shift is one icon only; skipped when asChild. Showcase Buttons section + LoadingButtonDemo (save/cancel pair, 1.5s cycle). lint+build green.
- 2026-08-24 — **MAIA STYLE APPLIED (user directive)**: components.json style `radix-nova` → `radix-maia`; all 25 ui primitives re-pulled with --overwrite (globals.css guarded via temp backup — untouched ✅; token palette/fonts/radius chain intact, verified in served CSS). Maia identity = fully-rounded `rounded-4xl` + taller sizes (h-9 default/h-10 lg) + generous padding. **Post-pull repairs:** (1) maia's sonner re-imported next-themes → swapped back to `@/providers/theme-provider` and `npm uninstall next-themes` again; (2) button.tsx re-merged = maia geometry + our design-system rules (200ms color-only transitions, no translate-y press-jump, color-mix primary darken hovers, quiet muted secondary, calm destructive ramp, outline border-strengthen, disabled cursor, additive loading prop w/ Loader2+aria-busy+width stability). TooltipProvider exists in maia tooltip but standalone Tooltip still self-provider-compatible. form/label now maia versions. lint+build green; prod smoke: rounded-4xl in CSS, #0075ff/#3d9bff/cairo intact, showcase renders (heading/table/pagination). NOTE: maia rounding supersedes the previous turn's "moderate radius" button spec per user's later directive.
