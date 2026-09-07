import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getAuditLog, getTopArticles, getUserStats } from "@/lib/api/dashboard";

function fetchCalls() {
  return (global.fetch as ReturnType<typeof vi.fn>).mock.calls;
}

function mockEnvelope(data: unknown, status = 200) {
  global.fetch = vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: async () => ({ success: true, data, timestamp: "now" }),
    clone: function () {
      return this;
    },
  }) as unknown as typeof fetch;
}

describe("getAuditLog — bare array + §39.13 page guard (M11)", () => {
  beforeEach(() => {
    mockEnvelope([
      { id: "1", entityType: "Article", action: "PUBLISHED" },
      { id: "2", entityType: "Comment", action: "DELETED" },
    ]);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("never forwards an invalid page — page:-5 becomes page=1 before the network call", async () => {
    await getAuditLog({ page: -5, limit: 35 });

    const [url] = fetchCalls()[0];
    expect(url).toContain("page=1");
    expect(url).toContain("limit=35");
  });

  it("replaces an out-of-range limit with the default instead of forwarding it", async () => {
    await getAuditLog({ limit: 1000 });

    const [url] = fetchCalls()[0];
    expect(url).toContain("limit=20");
  });

  it("passes entityType/actorId/from/to filters through untouched", async () => {
    await getAuditLog({
      page: 3,
      entityType: "Comment",
      actorId: "user-1",
      from: "2026-01-01T00:00:00.000Z",
      to: "2026-01-31T00:00:00.000Z",
    });

    const [url] = fetchCalls()[0];
    expect(url).toContain("page=3");
    expect(url).toContain("entityType=Comment");
    expect(url).toContain("actorId=user-1");
    expect(url).toContain("from=2026-01-01T00%3A00%3A00.000Z");
    expect(url).toContain("to=2026-01-31T00%3A00%3A00.000Z");
  });

  it("wraps the bare array with the load-more shape (§39.10)", async () => {
    const result = await getAuditLog({ limit: 20 });

    expect(result.items).toHaveLength(2);
    expect(result.items[0]).toMatchObject({ entityType: "Article" });
    expect(result.page).toBe(1);
    expect(result.limit).toBe(20);
    expect(result.total).toBeUndefined();
    expect(result.totalPages).toBeUndefined();
  });
});

describe("getTopArticles / getUserStats query shaping", () => {
  beforeEach(() => {
    mockEnvelope([
      { articleId: "a1", viewCount: 100, bookmarkCount: 5, title: "t", locale: "AR" },
    ]);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("passes sortBy/range/limit through for the top-articles route", async () => {
    await getTopArticles({ sortBy: "bookmarks", range: "month", limit: 5 });

    const [url] = fetchCalls()[0];
    expect(url).toContain("sortBy=bookmarks");
    expect(url).toContain("range=month");
    expect(url).toContain("limit=5");
  });

  it("passes range through for the user-stats route (ADMIN+ hidden behind role)", async () => {
    mockEnvelope({ totalUsers: 12, activeUsers: 9 });
    await getUserStats({ range: "year" });

    const [url] = fetchCalls()[0];
    expect(url).toContain("range=year");
  });
});