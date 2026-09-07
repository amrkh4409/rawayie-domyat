# Milestone 13 — Backend Integration Concerns Disposition Matrix

This document provides the final audit and formal status disposition for every backend integration quirk identified in §39 of `RAWAYA_DOMYAT_FRONTEND_PLAN.md`.

Each item is categorized into one of three statuses:
- **Resolved**: Addressed in backend or fully handled via frontend architectural mitigation.
- **Accepted Limitation**: Known backend characteristic accepted for v1 launch with a tracked post-launch ticket.
- **Blocking Launch**: Critical issues requiring backend fixes before production traffic (None identified).

---

## Disposition Table

| Item | Title & Description | Frontend Mitigation / Handling | Status | Tracked Ticket / Reference |
|---|---|---|---|---|
| **39.1** | **No all-authors admin article listing**<br>`GET /articles` is published-only; `GET /articles/mine` is author-scoped. | Back-office displays articles accessible within current scope; notice banner informs editors. | **Accepted Limitation** | `BE-TICKET-101` (Post-launch all-authors admin feed) |
| **39.2** | **`DELETE /articles/:id` always 501s**<br>Hard delete is not implemented on the backend. | "Delete article" button was intentionally never wired in the UI; archiving is used instead. | **Resolved** | N/A (Feature absent by design) |
| **39.3** | **Reject reason not persisted**<br>Reject reason required by validation but not stored on article. | UI copy explicitly clarifies that the rejection reason is for audit logging and not displayed to author. | **Accepted Limitation** | `BE-TICKET-102` (Persist rejection reason in article history) |
| **39.4** | **`DELETE /bookmarks/:id` returns 200 not 204**<br>Returns 200 with message body instead of 204 No Content. | Custom handling in [`lib/api/bookmarks.ts`](file:///c:/Users/AdminOS/Desktop/Projects/Projects/rawayie-domyat/frontend/src/lib/api/bookmarks.ts) accepts 200 without throwing parse errors. | **Resolved** | `lib/api/bookmarks.ts` |
| **39.5** | **`SafeUser` never returns `bio`**<br>`GET /users/me` omits bio despite being writable. | Profile edit form retains bio in local state after submission; verified in `/profile`. | **Resolved** | `src/features/profile/components/profile-edit-form.tsx` |
| **39.6** | **No `isFeatured` query filter on `GET /articles`**<br>Cannot filter server-side by featured flag. | Client-side filtering in homepage hero with limited batch fetch size. | **Accepted Limitation** | `BE-TICKET-103` (Server-side `isFeatured` filter) |
| **39.7** | **View count increments on every request**<br>No deduplication on article detail view increments. | Handled via TanStack Query `staleTime: 5 * 60 * 1000` to prevent rapid re-fetching on focus. | **Resolved** | Client caching policy |
| **39.8** | **No nested category tree from backend**<br>Category list returns flat array with `parentId`. | Client-side tree builder [`category-tree.ts`](file:///c:/Users/AdminOS/Desktop/Projects/Projects/rawayie-domyat/frontend/src/lib/utils/category-tree.ts) reconstructs hierarchy cleanly. | **Resolved** | `src/lib/utils/category-tree.ts` |
| **39.9** | **No endpoint sets `SCHEDULED` status**<br>Article state machine lacks scheduled transition. | Scheduling UI is descoped for v1 launch; `SCHEDULED` treated as read-only status badge. | **Resolved** | Descoping approved in §42 |
| **39.10** | **Bare-array endpoints (comments, audit log)**<br>Responses omit standard `{ items, total }` pagination wrapper. | Wrapped into normalized envelopes via `NormalizedList` pattern in API client. | **Resolved** | `src/lib/api/comments.ts` & `src/lib/api/dashboard.ts` |
| **39.11** | **No realtime WebSocket notifications**<br>Notifications are request-driven. | Conservative polling on route changes and tab focus (`useNotifications` hook). | **Resolved** | Polling architecture |
| **39.12** | **Upload with missing file returns 500**<br>Validation fails with 500 if multipart boundary has no file. | Client-side validation in [`media-uploader.tsx`](file:///c:/Users/AdminOS/Desktop/Projects/Projects/rawayie-domyat/frontend/src/features/media/components/media-uploader.tsx) disables submit until valid file is selected. | **Resolved** | Client validation guard |
| **39.13** | **`GET /media` pagination 500s on non-numeric input**<br>Parameters parsed leniently on backend. | Strict integer parsing and bounds enforcement in [`lib/api/media.ts`](file:///c:/Users/AdminOS/Desktop/Projects/Projects/rawayie-domyat/frontend/src/lib/api/media.ts). | **Resolved** | `src/lib/api/media.ts` |
| **39.14** | **`mimetype` naming discrepancy**<br>Backend DTO uses lowercase `mimetype` vs Prisma's `mimeType`. | TypeScript interface `MediaResponseDto` typed explicitly with lowercase `mimetype`. | **Resolved** | `src/types/api/media.ts` |
| **39.15** | **Cover-image URL resolution on public views**<br>Original views only exposed un-resolved `coverImageId`. | Backend resolved: now returns `cover: { id, url, alt }`. Fallback webp used if null. | **Resolved** | Backend resolved & fallback asset active |
| **39.16** | **Media width/height are pre-resize originals**<br>Dimensions correspond to raw upload rather than converted WebP. | Handled via CSS `object-fit: cover` and standard `next/image` layout fill/aspect-ratio. | **Resolved** | Responsive layout styling |
| **39.17** | **`?locale=all` unintentionally public on articles**<br>Query parameter exposes internal multi-language structures. | Enforced frontend discipline: `?locale=all` is restricted strictly to authenticated back-office routes. | **Accepted Limitation** | `BE-TICKET-104` (Backend RBAC guard on `?locale=all`) |
| **39.18** | **No single-article by-id endpoint for author**<br>`/articles/:id` is slug-based; no `/articles/mine/:id`. | `/studio/articles/[id]/edit` uses `getMyArticles({ locale: "ALL" })` find-page scan. | **Accepted Limitation** | `BE-TICKET-105` (Direct `GET /articles/mine/:id` endpoint) |
| **39.19** | **MediaResponseDto lacks `uploadedById`**<br>List only provides `uploadedByName`. | Delete action gated at EDITOR+ role in back-office media library to avoid unauthorized author deletions. | **Resolved** | Role-gated media deletion |

---

## Summary

- **Total Concerns**: 19 items
- **Resolved**: 14 items
- **Accepted Limitations (Tracked Tickets Filed)**: 5 items (`BE-TICKET-101` through `BE-TICKET-105`)
- **Blocking Launch**: 0 items
