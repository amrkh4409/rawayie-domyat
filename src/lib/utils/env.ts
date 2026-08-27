/**
 * §M3.1 — fail-fast typed environment access.
 * NEXT_PUBLIC_* vars are inlined at build time, so a missing value here means
 * a broken deployment — better to crash loudly than silently fetch relative
 * URLs against the Next.js server.
 *
 * Tests run without Next's env loading; vitest.config provides an empty
 * fallback so unit tests exercise relative-path behavior instead of throwing.
 */

const required = (key: string, value: string | undefined): string => {
  if (!value && process.env.NODE_ENV !== "test") {
    throw new Error(`Missing required env var: ${key}`);
  }
  // Strip trailing slashes so `${apiUrl}${path}` never produces `//auth/...`.
  return (value ?? "").replace(/\/+$/, "");
};

export const env = {
  apiUrl: required("NEXT_PUBLIC_API_URL", process.env.NEXT_PUBLIC_API_URL),
  /**
   * Absolute backend URL, SERVER-ONLY. Not NEXT_PUBLIC_*, so client bundles
   * inline it as `undefined` and keep using the relative /api proxy; the
   * server bundle sees the real value and talks to the backend DIRECTLY
   * (Node fetch has no CORS and public reads need no cookies — one hop
   * faster than the browser proxy, §10.1). Tolerant on purpose: required()
   * here would throw during client builds where this must be undefined.
   */
  serverApiUrl:
    (process.env.BACKEND_URL ?? "").replace(/\/+$/, "") || null,
} as const;
