import { getCsrfToken, isCsrfExempt, isCsrfMismatch } from "@/lib/auth/csrf";
import { ApiError, NetworkError, SessionExpiredError } from "@/lib/api/errors";
import type { ApiErrorBody } from "@/types/api/envelopes";
import { env } from "@/lib/utils/env";

/**
 * §10.1 — the single low-level fetch every resource module goes through.
 * Pure fetch layer: no caching (TanStack Query's job), no retries beyond the
 * single 401 refresh-retry and the CSRF-mismatch retry (§10.3/§9).
 */

/**
 * Browser: the /api proxy base (relative — same origin). Server: the
 * absolute backend base (env.serverApiUrl). Env vars split at BUILD time, so
 * this is a plain module const — no runtime context sniffing, and both
 * bundles stay free of server-only imports (§10.1 / §34).
 */
const API_URL = env.serverApiUrl ?? env.apiUrl;

// Mutating HTTP methods that require CSRF protection
const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

interface ApiFetchOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  /**
   * Query params; values are URL-encoded, undefined/null skipped.
   * `locale` values are lowercased automatically (`AR`→`ar`) — the backend
   * expects lowercase locale query params (§9) while our types use uppercase.
   */
  query?: Record<string, string | number | boolean | undefined | null>;
  /** Sets Accept-Language (server-side locale fallback to ?locale=). */
  locale?: "ar" | "en";
  /**
   * Extra headers merged last (highest precedence). Required for Server
   * Components, which must forward the incoming request's Cookie header —
   * fetch() on the server has no cookie jar and credentials:'include' is a
   * browser-only concept.
   */
  headers?: Record<string, string>;
  signal?: AbortSignal;
}

function buildUrl(path: string, query?: ApiFetchOptions["query"]): string {
  const base = `${API_URL}${path}`;

  if (!query) return base;

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null) {
      params.set(key, key === "locale" ? String(value).toLowerCase() : String(value));
    }
  }
  const qs = params.toString();

  return qs ? `${base}?${qs}` : base;
}

async function parseErrorBody(response: Response): Promise<ApiError> {
  let message = response.statusText || `HTTP ${response.status}`;
  let error: string | undefined;
  let path: string | undefined;

  try {
    const body: unknown = await response.json();
    if (
      typeof body === "object" &&
      body !== null &&
      "message" in body
    ) {
      const candidate = body as Partial<ApiErrorBody>;
      message = Array.isArray(candidate.message)
        ? candidate.message.join(", ")
        : (candidate.message ?? message);
      error = candidate.error;
      path = candidate.path;
    }
  } catch {
    // Non-JSON error body — keep statusText fallback.
  }

  return new ApiError({ statusCode: response.status, message, error, path });
}

/** Single shared in-flight refresh so concurrent 401s fire /auth/refresh ONCE
 * (backend rotates the refresh token per use — a second concurrent call
 * would look like token reuse and nuke the family, §8.3). */
let refreshInFlight: Promise<void> | null = null;

async function refreshSession(): Promise<void> {
  if (typeof window === "undefined") {
    // Server Components cannot rotate sessions — credentials:'include' has no
    // cookie jar on the server, and Server Components cannot set cookies (§10.1 / §34).
    throw new SessionExpiredError();
  }

  refreshInFlight ??= (async () => {
    const response = await globalThis.fetch(`${API_URL}/auth/refresh`, {
      method: "POST",
      credentials: "include",
    });

    if (!response.ok) {
      // Rotation failed → session is gone everywhere (forced logout).
      throw new SessionExpiredError();
    }
  })().finally(() => {
    refreshInFlight = null;
  });

  return refreshInFlight;
}

export async function apiFetch<T>(
  path: string,
  options: ApiFetchOptions = {},
): Promise<T> {
  return rawFetch<T>(path, options, true);
}

async function rawFetch<T>(
  path: string,
  options: ApiFetchOptions,
  allowAuthRetry: boolean,
): Promise<T> {
  const { method = "GET", body, query, locale, headers, signal } = options;

  const finalHeaders: Record<string, string> = { ...headers };

  if (body !== undefined && !(body instanceof FormData)) {
    finalHeaders["Content-Type"] = "application/json";
  }

  // §9 — attach fresh on every cookie-mutating call except the exempt list.
  if (MUTATING_METHODS.has(method) && !isCsrfExempt(path)) {
    const csrfToken = getCsrfToken();
    if (csrfToken) {
      finalHeaders["X-CSRF-Token"] = csrfToken;
    }
  }

  if (locale) {
    finalHeaders["Accept-Language"] = locale;
  }

  let response: Response;
  try {
    response = await globalThis.fetch(buildUrl(path, query), {
      method,
      headers: finalHeaders,
      credentials: "include",
      body:
        body === undefined
          ? undefined
          : body instanceof FormData
            ? body
            : JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw error;

    // No response at all — one normalized shape for UI branching (§10.1).
    throw new NetworkError();
  }

  const isBrowser = typeof window !== "undefined";

  if (isBrowser && response.status === 401 && allowAuthRetry && !isCsrfExempt(path)) {
    await refreshSession();
    // Exactly ONE retry per original request (§8.2).
    return rawFetch<T>(path, options, false);
  }

  if (response.status === 403 && allowAuthRetry) {
    const probe = await parseErrorBody(response);
    if (isCsrfMismatch(probe.statusCode, probe.message)) {
      // Another tab rotated the cookie — re-read fresh and retry once (§9).
      return rawFetch<T>(path, options, false);
    }
    throw probe;
  }

  if (!response.ok) {
    throw await parseErrorBody(response);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  // Envelope unwrap: callers receive `data` directly, never `.data.data`.
  // (Bookmarks DELETE returns a plain 200 body without envelope? It still
  // goes through the standard interceptor per backend contract — §39.4 only
  // changes the STATUS CODE, not the envelope shape.)
  const payload: unknown = await response.json();

  if (
    typeof payload === "object" &&
    payload !== null &&
    "success" in payload &&
    (payload as { success: unknown }).success === true &&
    "data" in payload
  ) {
    return (payload as { data: T }).data;
  }

  throw new ApiError({
    statusCode: response.status,
    message: "Malformed success envelope",
  });
}
