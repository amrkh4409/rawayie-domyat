import { z } from "zod";

/**
 * M6 article editor — AR/EN tabbed form encoded as a translations array.
 * Constraints mirror the backend create/update DTOs (articles/dto/) exactly so
 * invalid submits die client-side before hitting the network (§10.2) while the
 * server stays authoritative:
 *
 *   locale  ─ IsEnum(Locale)                ─ AR | EN
 *   title   ─ MinLength(1) MaxLength(200)   ─ required
 *   excerpt ─ IsOptional MaxLength(500)     ─ optional
 *   content ─ MinLength(1), no max          ─ required (rich text)
 *   readingTimeMinutes ─ IsInt Min(1)       ─ optional
 *   categoryId/coverImageId ─ IsOptional    ─ optional
 *   tagIds  ─ IsArray ArrayMaxSize(10)      ─ max 10
 *   translations ─ ArrayMinSize(1) + unique locales
 *
 * NOTE: the plan (§24) documented content as "1–2000 chars" and the M3
 * boundary schema (lib/api/schemas.ts) encodes max(2000), but the backend DTO
 * imposes NO content length cap — so enforcing 2000 here would reject
 * articles the backend accepts. Content is therefore min(1) only.
 */
export const articleTranslationSchema = z.object({
  locale: z.enum(["AR", "EN"]),
  title: z.string().min(1, "titleRequired").max(200, "titleTooLong"),
  excerpt: z.string().max(500, "excerptTooLong").optional(),
  content: z.string().min(1, "contentRequired"),
  readingTimeMinutes: z.number().int().positive().optional(),
});

export const articleFormSchema = z
  .object({
    categoryId: z.string().optional(),
    coverImageId: z.string().optional(),
    /** max 10 — backend ArrayMaxSize(10) */
    tagIds: z.array(z.string()).max(10, "tooManyTags"),
    /** at least one translation — backend ArrayMinSize(1) */
    translations: z
      .array(articleTranslationSchema)
      .min(1, "atLeastOneTranslation"),
  })
  .refine(
    (data) =>
      new Set(data.translations.map((t) => t.locale)).size ===
      data.translations.length,
    {
      message: "duplicateLocale",
      path: ["translations"],
    },
  );

export type ArticleFormInput = z.infer<typeof articleFormSchema>;

/**
 * DRAFT-save variant of the editor schema. The strict schema requires every
 * translation's title (min 1), which is correct for SUBMIT — but it would also
 * block saving an in-progress DRAFT that happens to be missing an EN title,
 * which the plan explicitly forbids ("don't over-block client-side beyond the
 * warning"). The missing-EN-title case is surfaced as the missingTranslation
 * banner, and completeness is enforced server-side at submit time. So the
 * draft schema relaxes ONLY the per-translation title (length check stays);
 * everything else (excerpt/content/too-many-tags/duplicate locales) is wired
 * to the backend DTOs exactly as the strict schema is.
 */
export const articleDraftTranslationSchema = z.object({
  locale: z.enum(["AR", "EN"]),
  title: z.string().max(200, "titleTooLong"),
  excerpt: z.string().max(500, "excerptTooLong").optional(),
  content: z.string().min(1, "contentRequired"),
  readingTimeMinutes: z.number().int().positive().optional(),
});

export const articleDraftFormSchema = z
  .object({
    categoryId: z.string().optional(),
    coverImageId: z.string().optional(),
    /** max 10 — backend ArrayMaxSize(10) */
    tagIds: z.array(z.string()).max(10, "tooManyTags"),
    /** at least one translation — backend ArrayMinSize(1) */
    translations: z
      .array(articleDraftTranslationSchema)
      .min(1, "atLeastOneTranslation"),
  })
  .refine(
    (data) =>
      new Set(data.translations.map((t) => t.locale)).size ===
      data.translations.length,
    {
      message: "duplicateLocale",
      path: ["translations"],
    },
  );

export type ArticleDraftFormInput = z.infer<typeof articleDraftFormSchema>;