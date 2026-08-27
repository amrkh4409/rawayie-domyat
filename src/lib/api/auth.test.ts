import { afterEach, describe, expect, it, vi } from "vitest";
import { changePassword, getCurrentUser, login } from "@/lib/api/auth";

function mockFetch(handler: (url: string) => Response | Promise<Response>) {
  return vi
    .spyOn(globalThis, "fetch")
    .mockImplementation((input) =>
      Promise.resolve(handler(String(input))) as Promise<Response>,
    );
}

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const SAFE_USER = {
  id: "c".padEnd(25, "0"),
  name: "Omar",
  email: "omar@test.com",
  role: "USER",
  avatarUrl: null,
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("auth resource module", () => {
  it("getCurrentUser returns the SafeUser when authenticated", async () => {
    mockFetch((url) =>
      url.includes("/auth/me")
        ? json({ success: true, data: SAFE_USER, timestamp: "now" }, 200)
        : Promise.reject(new Error(`unexpected call: ${url}`)),
    );

    await expect(getCurrentUser()).resolves.toEqual(SAFE_USER);
  });

  it("getCurrentUser returns null for an anonymous visitor — and does NOT loop refresh on a dead session", async () => {
    const fetchMock = mockFetch((url) => {
      if (url.includes("/auth/me")) {
        return json(
          {
            statusCode: 401,
            message: "Unauthorized",
            error: "Unauthorized",
            path: "/auth/me",
            timestamp: "now",
          },
          401,
        );
      }
      if (url.includes("/auth/refresh")) {
        return json(
          {
            statusCode: 401,
            message: "Missing refresh token",
            error: "Unauthorized",
            path: "/auth/refresh",
            timestamp: "now",
          },
          401,
        );
      }
      return Promise.reject(new Error(`unexpected call: ${url}`));
    });

    await expect(getCurrentUser()).resolves.toBeNull();
    // Exactly one /auth/me attempt + one refresh attempt — no infinite loop.
    const urls = fetchMock.mock.calls.map((c) => String(c[0]));
    expect(urls.filter((u) => u.includes("/auth/me"))).toHaveLength(1);
    expect(urls.filter((u) => u.includes("/auth/refresh"))).toHaveLength(1);
  });

  it("login unwraps the { user } session envelope", async () => {
    mockFetch(() =>
      json({ success: true, data: { user: SAFE_USER }, timestamp: "now" }, 200),
    );

    await expect(
      login({ email: "omar@test.com", password: "password1" }),
    ).resolves.toEqual({ user: SAFE_USER });
  });

  it("changePassword PATCHes the documented body shape", async () => {
    const fetchMock = mockFetch(() =>
      new Response(null, { status: 204 }),
    );

    await expect(
      changePassword({ currentPassword: "password1", newPassword: "password2" }),
    ).resolves.toBeUndefined();

    const [, init] = fetchMock.mock.calls[0];
    expect(init?.method).toBe("PATCH");
    expect(JSON.parse(String(init?.body))).toEqual({
      currentPassword: "password1",
      newPassword: "password2",
    });
  });
});
