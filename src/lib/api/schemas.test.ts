import { describe, expect, it } from "vitest";

import {
  getCsrfToken,
  isCsrfExempt,
  isCsrfMismatch,
} from "@/lib/auth/csrf";
import { normalizeList } from "@/lib/api/normalize";
import {
  auditLogParamsSchema,
  createArticleSchema,
  createCommentSchema,
  loginSchema,
  mediaListParamsSchema,
  registerSchema,
} from "@/lib/api/schemas";

describe("csrf util", () => {
  it("parses the csrf_token cookie value", () => {
    document.cookie = "other=1; path=/";
    document.cookie = "csrf_token=abc-123; path=/";

    expect(getCsrfToken()).toBe("abc-123");
  });

  it("returns undefined when the cookie is absent (first-ever visit)", () => {
    document.cookie = "csrf_token=; path=/; max-age=0";

    expect(getCsrfToken()).toBeUndefined();
  });

  it("exempts exactly the six documented endpoints", () => {
    for (const path of [
      "/auth/register",
      "/auth/login",
      "/auth/refresh",
      "/auth/verify-email",
      "/auth/forgot-password",
      "/auth/reset-password",
    ]) {
      expect(isCsrfExempt(path)).toBe(true);
    }

    expect(isCsrfExempt("/auth/logout")).toBe(false);
    expect(isCsrfExempt("/articles")).toBe(false);
  });

  it("detects CSRF mismatch as a 403 with csrf in the message", () => {
    expect(isCsrfMismatch(403, "CSRF token mismatch")).toBe(true);
    expect(isCsrfMismatch(403, "Forbidden resource")).toBe(false);
    expect(isCsrfMismatch(401, "CSRF token mismatch")).toBe(false);
  });
});

describe("normalizeList — both pagination styles + bare arrays (§10.2)", () => {
  const styleA = {
    data: [{ id: "1" }, { id: "2" }],
    meta: { page: 2, limit: 10, total: 21, totalPages: 3, unreadCount: 4 },
  };
  const styleB = {
    items: [{ id: "3" }],
    total: 7,
    page: 1,
    limit: 5,
    totalPages: 2,
  };

  it("maps Style A { data, meta }", () => {
    expect(normalizeList(styleA)).toEqual({
      items: [{ id: "1" }, { id: "2" }],
      page: 2,
      limit: 10,
      total: 21,
      totalPages: 3,
      unreadCount: 4,
    });
  });

  it("maps Style B flat shape", () => {
    expect(normalizeList(styleB)).toEqual({
      items: [{ id: "3" }],
      page: 1,
      limit: 5,
      total: 7,
      totalPages: 2,
      unreadCount: undefined,
    });
  });

  it("maps bare arrays with undefined meta (comment thread / audit log)", () => {
    const result = normalizeList([{ id: "c" }], 20);

    expect(result.items).toEqual([{ id: "c" }]);
    expect(result.total).toBeUndefined();
    expect(result.totalPages).toBeUndefined();
    expect(result.page).toBe(1);
    expect(result.limit).toBe(20);
  });

  it("throws on an unrecognized shape instead of rendering empty", () => {
    // @ts-expect-error deliberately wrong shape
    expect(() => normalizeList({ nope: true })).toThrow();
  });
});

describe("boundary schemas encode documented constraints", () => {
  it("rejects more than 10 tagIds", () => {
    const body = {
      translations: [
        { locale: "AR", title: "t", content: "c" },
      ],
      tagIds: Array.from({ length: 11 }, (_, i) => String(i)),
    };

    expect(createArticleSchema.safeParse(body).success).toBe(false);
    expect(
      createArticleSchema.safeParse({ ...body, tagIds: body.tagIds.slice(0, 10) })
        .success,
    ).toBe(true);
  });

  it("enforces the 1–2000 char content constraint", () => {
    const base = { locale: "AR", title: "t" };
    expect(createCommentSchema.safeParse({ content: "" }).success).toBe(false);
    expect(createCommentSchema.safeParse({ content: "x".repeat(2001) }).success).toBe(
      false,
    );
    expect(createCommentSchema.safeParse({ content: "سلام" }).success).toBe(true);
    void base;
  });

  it("coerces media page/limit to safe integers (§39.13)", () => {
    const parsed = mediaListParamsSchema.parse({
      page: "3",
      limit: "50",
    });
    expect(parsed).toEqual({ page: 3, limit: 50 });

    // §39.13 — invalid pagination is coerced to the safe default (never
    // forwarded to the backend), not rejected, so list calls always resolve.
    expect(mediaListParamsSchema.parse({ page: "garbage" })).toEqual({ page: 1, limit: 20 });
    expect(mediaListParamsSchema.parse({ limit: 1000 })).toEqual({ page: 1, limit: 20 });
    expect(mediaListParamsSchema.parse({ page: -1 })).toEqual({ page: 1, limit: 20 });
    expect(mediaListParamsSchema.parse({ page: NaN })).toEqual({ page: 1, limit: 20 });
  });

  it("coerces audit-log page/limit; out-of-range limit falls back to the default like /media (§39.13)", () => {
    expect(auditLogParamsSchema.parse({ page: 2, limit: 35 })).toEqual({ page: 2, limit: 35 });

    // page:-5 → 1 before any network call (M11 audit-log requirement).
    expect(auditLogParamsSchema.parse({ page: -5 })).toMatchObject({ page: 1, limit: 20 });
    expect(auditLogParamsSchema.parse({ page: "garbage" })).toMatchObject({ page: 1 });
    // Over the server cap (50) is garbage → replaced with the default, never
    // forwarded (identical to mediaListParamsSchema's >100 handling).
    expect(auditLogParamsSchema.parse({ limit: 1000 })).toMatchObject({ page: 1, limit: 20 });

    // Filters pass through untouched when present, absent otherwise.
    const withFilters = auditLogParamsSchema.parse({
      page: 1,
      entityType: "Comment",
      actorId: "user-1",
      from: "2026-01-01T00:00:00.000Z",
      to: "2026-01-31T00:00:00.000Z",
    });
    expect(withFilters).toEqual({
      page: 1,
      limit: 20,
      entityType: "Comment",
      actorId: "user-1",
      from: "2026-01-01T00:00:00.000Z",
      to: "2026-01-31T00:00:00.000Z",
    });
    expect(auditLogParamsSchema.parse({}).entityType).toBeUndefined();
  });

  it("register rejects bad input with three DISTINCT field errors before any network call (M4 §26)", () => {
    const result = registerSchema.safeParse({
      name: "a",
      email: "not-an-email",
      password: "123",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const fields = result.error.issues.map((issue) => issue.path[0]);
      expect(fields).toEqual(["name", "email", "password"]);
    }
  });

  it("login requires min-8 passwords — backend validates length even on login (§10.2)", () => {
    // Deliberately stricter than the generic M4 step sheet's min(1): a short
    // password can never succeed server-side, so fail fast client-side.
    expect(loginSchema.safeParse({ email: "a@b.com", password: "short" }).success).toBe(
      false,
    );
    expect(loginSchema.safeParse({ email: "a@b.com", password: "longenough1" }).success)
      .toBe(true);
  });
});
