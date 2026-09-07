import { z } from "zod";

/**
 * Documented backend constraints encoded at the boundary (§10.2) so invalid
 * requests never hit the network — while server validation errors still
 * surface verbatim when they occur.
 * Reused by react-hook-form resolvers in M4+ features.
 */

export const registerSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(8),
});

export const loginSchema = z.object({
  email: z.string().email(),
  /** Backend enforces min 8 even for login attempts (§10.2). */
  password: z.string().min(8),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(8),
    newPassword: z.string().min(8),
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: "New password must differ from current password",
    path: ["newPassword"],
  });

export const verifyEmailSchema = z.object({ token: z.string().min(1) });
export const forgotPasswordSchema = z.object({ email: z.string().email() });
export const resetPasswordSchema = z.object({
  token: z.string().min(1),
  newPassword: z.string().min(8),
});

/**
 * Content: the plan (§24) originally documented "1–2000 chars", but the
 * backend DTO imposes NO content cap — enforcing 2000 would reject articles
 * the backend accepts. Aligned with the feature articleFormSchema: min(1),
 * no max.
 */
const translationInput = z.object({
  locale: z.enum(["AR", "EN"]),
  title: z.string().min(1).max(200),
  excerpt: z.string().max(500).optional(),
  content: z.string().min(1),
  readingTimeMinutes: z.number().int().positive().optional(),
});

export const createArticleSchema = z.object({
  categoryId: z.string().optional(),
  coverImageId: z.string().optional(),
  /** max 10 (backend validation) */
  tagIds: z.array(z.string()).max(10).optional(),
  isFeatured: z.boolean().optional(),
  translations: z.array(translationInput).min(1),
});

export const updateProfileSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  bio: z.string().max(500).nullable().optional(),
  avatarUrl: z.string().url().max(2048).nullable().optional(),
});

/** Comment content shares the documented 1–2000 constraint. */
export const createCommentSchema = z.object({
  content: z.string().min(1).max(2000),
  parentId: z.string().optional(),
});

export const updateCommentSchema = z.object({
  content: z.string().min(1).max(2000),
});

/** Required by backend validation but never persisted (§39.3). */
export const rejectArticleSchema = z.object({
  reason: z.string().min(1).max(500),
});

/**
 * `slug` is accepted by backend validation on create but IGNORED — the service
 * always derives it from the EN name (§10.4). Kept optional so callers who
 * pass it don't break; PATCH is the only way to set/change slugs.
 */
export const createCategorySchema = z.object({
  slug: z
    .string()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .optional(),
  parentId: z.string().nullable().optional(),
  order: z.number().int().min(0).max(100_000).optional(),
  translations: z
    .array(
      z.object({
        locale: z.enum(["AR", "EN"]),
        name: z.string().min(1).max(100),
        description: z.string().max(500).optional(),
      }),
    )
    .min(1),
});

/** No slug in the body — derived server-side from the name. */
export const createTagSchema = z.object({
  translations: z
    .array(
      z.object({ locale: z.enum(["AR", "EN"]), name: z.string().min(1).max(100) }),
    )
    .min(1),
});

/**
 * §39.13 — /media parses page/limit leniently and can 500 on garbage;
 * always coerce/validate integers here, never pass raw user input through.
 * Backend whitelist for this route is page/limit ONLY.
 */
export const mediaListParamsSchema = z.object({
  page: z.coerce.number().int().min(1).catch(1),
  limit: z.coerce.number().int().min(1).max(100).catch(20),
});

/**
 * §39.13 — /dashboard/audit-log parses page/limit the same lenient way and
 * 400s on garbage, so coerce before the network (same guard as /media).
 * Server caps limit at 50 (QueryAuditLogDto); entityType/actorId/from/to
 * pass through as optional strings.
 */
export const auditLogParamsSchema = z.object({
  page: z.coerce.number().int().min(1).catch(1),
  limit: z.coerce.number().int().min(1).max(50).catch(20),
  entityType: z.string().optional(),
  actorId: z.string().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
});
