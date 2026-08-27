import { cookies } from "next/headers";

import { getServerApiBase } from "@/lib/api/server-base";
import type { SafeUser } from "@/types/api/user";

/**
 * Thin, server-only equivalent of getCurrentUser() for use in Server
 * Components / Route Handlers / Route Segment Config pages.
 *
 * apiFetch's browser-only CSRF logic is unnecessary here — this is a safe
 * GET, and RSC fetch has no cookie jar, so we forward the incoming request's
 * Cookie header explicitly. cache:'no-store' because session data must
 * never be ISR-cached.
 *
 * @returns SafeUser when authenticated, null when anonymous / expired.
 */
export async function getServerSession(): Promise<SafeUser | null> {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  try {
    const res = await fetch(`${await getServerApiBase()}/api/auth/me`, {
      headers: { cookie: cookieHeader },
      cache: "no-store",
    });

    if (!res.ok) return null;

    const json: unknown = await res.json();
    if (
      typeof json === "object" &&
      json !== null &&
      "success" in json &&
      (json as { success: unknown }).success === true &&
      "data" in json
    ) {
      return (json as { data: SafeUser }).data;
    }

    return null;
  } catch {
    return null;
  }
}
