import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  assignUserRole,
  deleteUser,
  getUsers,
  toggleUserBan,
} from "@/lib/api/users";

function fetchCalls() {
  return (global.fetch as ReturnType<typeof vi.fn>).mock.calls;
}

const USER_DETAIL = {
  id: "u1",
  name: "Mahmoud",
  email: "m@example.com",
  role: "EDITOR",
  isBanned: false,
};

function mockResponse(status = 200, body: unknown = null) {
  global.fetch = vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: async () => (status === 204 ? undefined : body),
    clone: function () {
      return this;
    },
  }) as unknown as typeof fetch;
}

describe("assignUserRole (§10.3 { role } body)", () => {
  beforeEach(() => {
    mockResponse(200, { success: true, data: { ...USER_DETAIL, role: "ADMIN" }, timestamp: "now" });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("PATCHes /users/:id/role with exactly { role }", async () => {
    await assignUserRole("u1", "ADMIN");

    const [url, init] = fetchCalls()[0];
    expect(url).toContain("/users/u1/role");
    expect(init.method).toBe("PATCH");
    expect(JSON.parse(init.body)).toEqual({ role: "ADMIN" });
  });
});

describe("toggleUserBan ({ isBanned } body — BanUserDto confirmed)", () => {
  beforeEach(() => {
    mockResponse(200, { success: true, data: USER_DETAIL, timestamp: "now" });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("PATCHes /users/:id/ban with isBanned=true to ban", async () => {
    await toggleUserBan("u1", true);

    const [url, init] = fetchCalls()[0];
    expect(url).toContain("/users/u1/ban");
    expect(init.method).toBe("PATCH");
    expect(JSON.parse(init.body)).toEqual({ isBanned: true });
  });

  it("PATCHes isBanned=false to lift a ban", async () => {
    await toggleUserBan("u1", false);

    const [, init] = fetchCalls()[0];
    expect(JSON.parse(init.body)).toEqual({ isBanned: false });
  });
});

describe("deleteUser (SUPER_ADMIN, 204)", () => {
  beforeEach(() => {
    mockResponse(204);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("DELETEs /users/:id and resolves with undefined on 204", async () => {
    const result = await deleteUser("u1");

    const [url, init] = fetchCalls()[0];
    expect(url).toContain("/users/u1");
    expect(init.method).toBe("DELETE");
    expect(result).toBeUndefined();
  });
});

describe("getUsers — Style B normalized (M11 users table)", () => {
  beforeEach(() => {
    mockResponse(200, {
      success: true,
      data: {
        items: [{ ...USER_DETAIL, role: "READER" }],
        page: 1,
        limit: 10,
        total: 1,
        totalPages: 1,
      },
      timestamp: "now",
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("passes role/status filters through as query params", async () => {
    await getUsers({ role: "USER", search: "mah", page: 2, limit: 25 });

    const [url] = fetchCalls()[0];
    expect(url).toContain("role=USER");
    expect(url).toContain("search=mah");
    expect(url).toContain("page=2");
    expect(url).toContain("limit=25");
  });

  it("normalizes the Style B page into a NormalizedList", async () => {
    const result = await getUsers({});

    expect(result.items).toHaveLength(1);
    expect(result.page).toBe(1);
    expect(result.limit).toBe(10);
    expect(result.total).toBe(1);
    expect(result.totalPages).toBe(1);
  });
});