<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

# AGENTS.md

# Rawaya Domyat — Frontend Engineering Instructions

## 1. Project Overview

Rawaya Domyat is an Arabic-first editorial platform focused on Damietta (Domyat), Egypt.

The frontend is a production-oriented Next.js application that communicates with an existing NestJS backend.

The frontend must preserve the project's editorial, coastal-Egyptian identity and must NOT drift into a generic SaaS dashboard aesthetic.

The implementation must follow:

- `RAWAYA_DOMYAT_FRONTEND_PLAN.md`
- The existing backend API documentation
- The backend contract and documented endpoint behavior
- This `AGENTS.md`

When these documents define a behavior explicitly, follow them instead of inventing a different implementation.

---

# 2. Primary Rule

Before modifying the codebase:

1. Inspect the existing repository.
2. Read the relevant sections of `RAWAYA_DOMYAT_FRONTEND_PLAN.md`.
3. Inspect existing implementations before creating new ones.
4. Reuse existing utilities/components whenever possible.
5. Do not invent backend endpoints.
6. Do not modify backend code unless explicitly requested.
7. Do not modify the database schema unless explicitly requested.
8. Do not introduce architectural changes without a clear reason.
9. Keep changes scoped to the requested task.
10. Verify the result before considering the task complete.

Do NOT blindly rewrite existing files.

---

# 3. Source of Truth

The following hierarchy must be respected:

### Frontend architecture

`RAWAYA_DOMYAT_FRONTEND_PLAN.md`

### Backend API behavior

The provided backend API documentation and the actual backend implementation when available.

### Global visual system

`styles/globals.css` / `app/globals.css` depending on the actual repository structure.

### Existing components

The existing implementation takes precedence over creating duplicate components.

### This file

`AGENTS.md` defines engineering rules that apply across the project.

If something is unclear, inspect the repository and documentation before guessing.

---

# 4. Technology Stack

The planned frontend stack is:

- Next.js
- React
- TypeScript
- App Router
- Tailwind CSS
- shadcn/ui
- Cairo
- GSAP
- React Hook Form
- Zod
- TanStack Query where appropriate
- RTL-first layout
- NestJS backend integration

Do not introduce another framework or replace these technologies without explicit approval.

---

# 5. Repository Inspection

Before implementation, inspect:

```text
package.json
tsconfig.json
next.config.*
components.json
eslint.config.*
src/
app/
components/
features/
lib/
types/
styles/
public/

<!-- END:nextjs-agent-rules -->
```
