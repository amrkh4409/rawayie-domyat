/**
 * §9 — the csrf_token cookie is the only readable one (HttpOnly for the
 * token cookies). Read fresh on EVERY mutating call; never cache beyond a
 * single request because login/register/refresh rotate it.
 */
export function getCsrfToken(): string | undefined {
  if (typeof document === "undefined") return undefined;

  const match = document.cookie.match(/(?:^|;\s*)csrf_token=([^;]*)/);

  return match?.[1] ? decodeURIComponent(match[1]) : undefined;
}

/**
 * Endpoints that must NOT receive X-CSRF-Token: they run before any
 * csrf_token cookie exists (first-ever visit) and must not error when it's
 * absent (§9 exempt list).
 */
const CSRF_EXEMPT_PATHS = new Set([
  "/auth/register",
  "/auth/login",
  "/auth/refresh",
  "/auth/verify-email",
  "/auth/forgot-password",
  "/auth/reset-password",
]);

export function isCsrfExempt(path: string): boolean {
  return CSRF_EXEMPT_PATHS.has(path);
}

/** 403 from a stale/rotated token in another tab — retry once (§9). */
export function isCsrfMismatch(statusCode: number, message: string): boolean {
  return statusCode === 403 && /csrf/i.test(message);
}
