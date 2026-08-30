import { describe, expect, it } from "vitest";
import { ZodError } from "zod";

import { articleDraftFormSchema, articleFormSchema, articleTranslationSchema } from "./schema";

const validTranslation = {
  locale: "AR",
  title: "دليل الشواطئ",
  excerpt: "أي الشواطئ تستحق الزيارة هذا الموسم.",
  content: "<p>دليل كامل للشواطئ الشمالية.</p>",
  readingTimeMinutes: 5,
} as const;

const validForm = {
  categoryId: "cmt-test-category",
  coverImageId: "cmt-test-cover",
  tagIds: ["t1", "t2"],
  translations: [validTranslation],
};

describe("articleFormSchema (article editor)", () => {
  it("accepts a complete AR form", () => {
    const parsed = articleFormSchema.parse(validForm);
    expect(parsed.translations).toHaveLength(1);
    expect(parsed.translations[0].locale).toBe("AR");
  });

  it("accepts both locales in a tabbed AR/EN form", () => {
    const parsed = articleFormSchema.parse({
      ...validForm,
      translations: [
        validTranslation,
        { ...validTranslation, locale: "EN", title: "Beach Guide" },
      ],
    });
    expect(parsed.translations).toHaveLength(2);
  });

  it("rejects 11 tags AND an empty translations array as distinct issues", () => {
    let thrown: ZodError | null = null;
    try {
      articleFormSchema.parse({
        tagIds: Array(11).fill("x"),
        translations: [],
      });
    } catch (error) {
      thrown = error as ZodError;
    }

    expect(thrown).toBeInstanceOf(ZodError);
    expect(thrown!.issues).toHaveLength(2);

    const messages = thrown!.issues.map((i) => i.message).sort();
    expect(messages).toContain("tooManyTags");
    expect(messages).toContain("atLeastOneTranslation");

    const tagPath = thrown!.issues.find((i) => i.message === "tooManyTags")!.path;
    const translationsPath = thrown!.issues.find(
      (i) => i.message === "atLeastOneTranslation",
    )!.path;
    expect(tagPath).toEqual(["tagIds"]);
    expect(translationsPath).toEqual(["translations"]);
  });

  it("accepts the exact 10-tag boundary", () => {
    expect(
      articleFormSchema.parse({
        ...validForm,
        tagIds: Array(10).fill("t"),
      }).tagIds,
    ).toHaveLength(10);
  });

  it("rejects duplicate locales (backend UniqueTranslationLocales)", () => {
    let thrown: ZodError | null = null;
    try {
      articleFormSchema.parse({
        ...validForm,
        translations: [validTranslation, { ...validTranslation, locale: "AR" }],
      });
    } catch (error) {
      thrown = error as ZodError;
    }
    expect(thrown).toBeInstanceOf(ZodError);
    expect(thrown!.issues.some((i) => i.message === "duplicateLocale")).toBe(true);
  });
});

describe("articleTranslationSchema", () => {
  it("rejects an empty title", () => {
    const result = articleTranslationSchema.safeParse({
      ...validTranslation,
      title: "",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toBe("titleRequired");
    }
  });

  it("rejects a >200-char title", () => {
    expect(
      articleTranslationSchema.safeParse({
        ...validTranslation,
        title: "أ".repeat(201),
      }).success,
    ).toBe(false);
  });

  it("rejects empty content", () => {
    const result = articleTranslationSchema.safeParse({
      ...validTranslation,
      content: "",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toBe("contentRequired");
    }
  });

  it("accepts long content (backend has no content cap)", () => {
    expect(
      articleTranslationSchema.safeParse({
        ...validTranslation,
        content: "<p>" + "x".repeat(10_000) + "</p>",
      }).success,
    ).toBe(true);
  });

  it("rejects an excerpt over 500 chars, accepts 500 exactly", () => {
    expect(
      articleTranslationSchema.safeParse({
        ...validTranslation,
        excerpt: "e".repeat(501),
      }).success,
    ).toBe(false);
    expect(
      articleTranslationSchema.safeParse({
        ...validTranslation,
        excerpt: "e".repeat(500),
      }).success,
    ).toBe(true);
  });

  it("rejects non-integer or zero reading time", () => {
    expect(
      articleTranslationSchema.safeParse({
        ...validTranslation,
        readingTimeMinutes: 2.5,
      }).success,
    ).toBe(false);
    expect(
      articleTranslationSchema.safeParse({
        ...validTranslation,
        readingTimeMinutes: 0,
      }).success,
    ).toBe(false);
  });

  it("rejects a bad locale enum value", () => {
    expect(
      articleTranslationSchema.safeParse({
        ...validTranslation,
        locale: "FR",
      }).success,
    ).toBe(false);
  });
});

describe("articleDraftFormSchema (DRAFT saves don't over-block)", () => {
  it("accepts an empty EN title (warning-only case)", () => {
    expect(
      articleDraftFormSchema.safeParse({
        ...validForm,
        translations: [
          validTranslation,
          { ...validTranslation, locale: "EN", title: "" },
        ],
      }).success,
    ).toBe(true);
  });

  it("still enforces the title length ceiling", () => {
    expect(
      articleDraftFormSchema.safeParse({
        ...validForm,
        translations: [
          { ...validTranslation, title: "t".repeat(201) },
          { ...validTranslation, locale: "EN", title: "" },
        ],
      }).success,
    ).toBe(false);
  });

  it("still enforces the too-many-tags and duplicate-locale rules", () => {
    expect(
      articleDraftFormSchema.safeParse({
        ...validForm,
        tagIds: Array.from({ length: 11 }, (_, i) => `t${i}`),
      }).success,
    ).toBe(false);
    expect(
      articleDraftFormSchema.safeParse({
        ...validForm,
        translations: [validTranslation, validTranslation],
      }).success,
    ).toBe(false);
  });
});