import { headers } from "next/headers";

/**
 * Returns the absolute base URL for API calls made from the SERVER.
 * /api is the browser-side proxy (NEXT_PUBLIC_API_URL) — but Node fetch in
 * Server Components/Route Handlers has no origin context, so a relative
 * `/api/...` would throw a NetworkError. Every server-side API fetch goes
 * through this proxy base instead, letting lib/api clients work unchanged
 * in both contexts (§34).
 */
export async function getServerApiBase(): Promise<string> {
  const h = await headers();
  const host = h.get("host") ?? "localhost:3000";
  const protocol = h.get("x-forwarded-proto") ?? "http";
  return `${protocol}://${host}`;
}