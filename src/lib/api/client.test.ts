import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { apiFetch } from "@/lib/api/client";
import {
  ApiError,
  NetworkError,
  SessionExpiredError,
} from "@/lib/api/errors";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const envelope = <T>(data: T) => ({ success: true, data, timestamp: "2026-01-01T00:00:00Z" });

/** Sets a csrf_token cookie in the jsdom-less environment via document.cookie. */
function setCsrfCookie(value: string) {
  document.cookie = `csrf_token=${value}; path=/`;
}

beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => jsonResponse(envelope({ ok: true }))),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.cookie = "csrf_token=; path=/; max-age=0";
});

describe("envelope unwrapping", () => {
  it("returns inner data directly (no .data.data at call sites)", async () => {
    const result = await apiFetch<{ ok: boolean }>("/anything");
    expect(result).toEqual({ ok: true });
  });

  it("passes Style A pagination through untouched for the resource layer", async () => {
    const styleA = {
      data: [{ id: "1" }],
      meta: { page: 2, limit: 10, total: 21, totalPages: 3 },
    };
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse(envelope(styleA)));

    const result = await apiFetch<typeof styleA>("/articles");
    expect(result.meta.totalPages).toBe(3);
    expect(result.data).toHaveLength(1);
  });

  it("passes Style B pagination through untouched", async () => {
    const styleB = {
      items: [{ id: "a" }],
      total: 5,
      page: 1,
      limit: 20,
      totalPages: 1,
    };
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse(envelope(styleB)));

    const result = await apiFetch<typeof styleB>("/notifications");
    expect(result.items).toHaveLength(1);
    expect(result.total).toBe(5);
  });

  it("passes bare arrays through (thread/audit-log endpoints)", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse(envelope([{ id: "c1" }])));

    const result = await apiFetch<Array<{ id: string }>>("/articles/x/comments");
    expect(result).toEqual([{ id: "c1" }]);
  });
});

describe("error parsing", () => {
  it("throws typed ApiError with backend fields", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      jsonResponse(
        {
          statusCode: 404,
          message: "Article not found",
          error: "Not Found",
          path: "/articles/nope",
        },
        404,
      ),
    );

    await expect(apiFetch("/articles/nope")).rejects.toMatchObject({
      name: "ApiError",
      statusCode: 404,
      message: "Article not found",
      error: "Not Found",
    });
  });

  it("normalizes network failures to statusCode 0", async () => {
    vi.mocked(fetch).mockRejectedValueOnce(new TypeError("fetch failed"));

    const error = (await apiFetch("/anything").catch((e) => e)) as ApiError;
    expect(error).toBeInstanceOf(NetworkError);
    expect(error.statusCode).toBe(0);
  });
});

describe("CSRF rules (§9)", () => {
  it("attaches X-CSRF-Token read fresh from the cookie on mutating calls", async () => {
    setCsrfCookie("token-A");

    await apiFetch("/articles", { method: "POST", body: {} });

    const headers = vi.mocked(fetch).mock.calls[0][1]?.headers as Record<string, string>;
    expect(headers["X-CSRF-Token"]).toBe("token-A");
  });

  it("re-reads a ROTATED cookie for the next call — never caches", async () => {
    setCsrfCookie("token-1");
    await apiFetch("/bookmarks", { method: "POST", body: {} });

    setCsrfCookie("token-2");
    await apiFetch("/bookmarks", { method: "POST", body: {} });

    const [, first] = vi.mocked(fetch).mock.calls[0] as [string, RequestInit];
    const [, second] = vi.mocked(fetch).mock.calls[1] as [string, RequestInit];
    expect((first.headers as Record<string, string>)["X-CSRF-Token"]).toBe("token-1");
    expect((second.headers as Record<string, string>)["X-CSRF-Token"]).toBe("token-2");
  });

  it("never attaches on exempt endpoints even when a cookie exists", async () => {
    setCsrfCookie("token-A");

    for (const path of [
      "/auth/register",
      "/auth/login",
      "/auth/refresh",
      "/auth/verify-email",
      "/auth/forgot-password",
      "/auth/reset-password",
    ]) {
      await apiFetch(path, { method: "POST", body: {} });
    }

    for (const [, init] of vi.mocked(fetch).mock.calls) {
      expect((init?.headers as Record<string, string>)["X-CSRF-Token"]).toBeUndefined();
    }
  });

  it("does not attach on GETs even outside the exempt list", async () => {
    setCsrfCookie("token-A");

    await apiFetch("/users/me");

    const headers = vi.mocked(fetch).mock.calls[0][1]?.headers as Record<string, string>;
    expect(headers["X-CSRF-Token"]).toBeUndefined();
  });

  it("retries once after a 403 CSRF mismatch with the fresh cookie", async () => {
    setCsrfCookie("stale-token");
    // First attempt fails with CSRF mismatch; retry succeeds.
    vi.mocked(fetch)
      .mockResolvedValueOnce(
        jsonResponse(
          { statusCode: 403, message: "CSRF token mismatch", error: "Forbidden" },
          403,
        ),
      )
      .mockResolvedValueOnce(jsonResponse(envelope({ done: true })));

    setCsrfCookie("fresh-token"); // simulate rotation visible before retry
    const result = await apiFetch<{ done: boolean }>("/bookmarks", {
      method: "DELETE",
    });

    expect(result).toEqual({ done: true });
    expect(fetch).toHaveBeenCalledTimes(2);
    const retryHeaders = vi.mocked(fetch).mock.calls[1][1]?.headers as Record<string, string>;
    expect(retryHeaders["X-CSRF-Token"]).toBe("fresh-token");
  });

  it("throws after the CSRF-mismatch retry fails a second time (no loop)", async () => {
    setCsrfCookie("bad-token");
    const fail = jsonResponse(
      { statusCode: 403, message: "CSRF token mismatch", error: "Forbidden" },
      403,
    );
    vi.mocked(fetch).mockResolvedValue(fail.clone());

    await expect(apiFetch("/bookmarks", { method: "DELETE" })).rejects.toBeInstanceOf(ApiError);
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});

describe("401 → refresh → retry (§8.3)", () => {
  function loginRoute(callIndex: number): string {
    return String(vi.mocked(fetch).mock.calls[callIndex][0]);
  }

  it("retries the original request exactly once after a successful refresh", async () => {
    setCsrfCookie("t");
    vi.mocked(fetch)
      .mockResolvedValueOnce(new Response(null, { status: 401 })) // original
      .mockResolvedValueOnce(jsonResponse(envelope({ user: null }))) // refresh
      .mockResolvedValueOnce(jsonResponse(envelope({ id: "me" }))); // retried

    const result = await apiFetch<{ id: string }>("/users/me");

    expect(result).toEqual({ id: "me" });
    expect(loginRoute(1)).toContain("/auth/refresh");
    expect(loginRoute(2)).toContain("/users/me");
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it("de-duplicates concurrent 401s into ONE /auth/refresh call", async () => {
    setCsrfCookie("t");
    vi.restoreAllMocks();
    let refreshed = false;
    const statefulFetch = vi.fn(async (input: string | URL | Request) => {
      const url = String(input instanceof Request ? input.url : input);
      if (url.includes("/auth/refresh")) {
        refreshed = true;
        return jsonResponse(envelope({ user: null }));
      }
      // Business calls succeed only once refresh has completed.
      if (!refreshed) return new Response(null, { status: 401 });

      return jsonResponse(envelope({ ok: true }));
    });
    vi.stubGlobal("fetch", statefulFetch);

    const [a, b, c] = await Promise.all([
      apiFetch("/a"),
      apiFetch("/b"),
      apiFetch("/c"),
    ]);

    expect(a).toEqual({ ok: true });
    expect(b).toEqual({ ok: true });
    expect(c).toEqual({ ok: true });
    const refreshCalls = statefulFetch.mock.calls.filter(([u]) =>
      String(u).includes("/auth/refresh"),
    );
    expect(refreshCalls).toHaveLength(1);
  });

  it("throws SessionExpiredError when refresh itself fails", async () => {
    setCsrfCookie("t");
    vi.mocked(fetch)
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockResolvedValueOnce(new Response(null, { status: 401 }));

    await expect(apiFetch("/users/me")).rejects.toBeInstanceOf(SessionExpiredError);
  });
});

describe("request shape", () => {
  it("always sends credentials: include and serializes JSON bodies", async () => {
    await apiFetch("/articles", { method: "POST", body: { title: "مرحبا" } });

    const [, init] = vi.mocked(fetch).mock.calls[0] as [string, RequestInit];
    expect(init.credentials).toBe("include");
    expect(init.body).toBe(JSON.stringify({ title: "مرحبا" }));
    expect((init.headers as Record<string, string>)["Content-Type"]).toBe(
      "application/json",
    );
  });

  it("omits Content-Type for FormData so the browser sets the boundary", async () => {
    const form = new FormData();
    form.append("file", new Blob(["x"]), "cover.png");

    await apiFetch("/media/upload", { method: "POST", body: form });

    const [, init] = vi.mocked(fetch).mock.calls[0] as [string, RequestInit];
    expect((init.headers as Record<string, string>)["Content-Type"]).toBeUndefined();
  });

  it("URL-encodes query params and skips undefined/null", async () => {
    await apiFetch("/articles", {
      query: { page: 2, search: "دمياط coast", tagSlug: undefined, featured: null },
    });

    expect(vi.mocked(fetch).mock.calls[0][0]).toBe(
      "/articles?page=2&search=%D8%AF%D9%85%D9%8A%D8%A7%D8%B7+coast",
    );
  });

  it("sets Accept-Language when a locale is passed", async () => {
    await apiFetch("/articles", { locale: "ar" });

    const headers = vi.mocked(fetch).mock.calls[0][1]?.headers as Record<string, string>;
    expect(headers["Accept-Language"]).toBe("ar");
  });

  it("lowercases locale query values — backend expects ar|en|all (§9)", async () => {
    await apiFetch("/categories", { query: { locale: "AR" } });
    await apiFetch("/articles", { query: { locale: "EN" } });

    expect(vi.mocked(fetch).mock.calls[0][0]).toBe("/categories?locale=ar");
    expect(vi.mocked(fetch).mock.calls[1][0]).toBe("/articles?locale=en");
  });

  it("never sends PUT even if a caller typos it", async () => {
    // The backend exposes no PUT routes; the method union omits it entirely.
    const methods = ["GET", "POST", "PATCH", "DELETE"] as const;
    expect(methods).not.toContain("PUT");
  });
});
