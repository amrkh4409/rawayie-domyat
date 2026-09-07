import { apiFetch } from "@/lib/api/client";
import { normalizeList } from "@/lib/api/normalize";
import { auditLogParamsSchema } from "@/lib/api/schemas";
import type { NormalizedList } from "@/types/api/envelopes";
import type {
  AuditLogEntry,
  AuditLogParams,
  DashboardOverview,
  TopArticleItem,
  TopArticlesParams,
  UserStats,
  UserStatsParams,
} from "@/types/api/dashboard";

export function getDashboardOverview(serverHeaders?: Record<string, string>) {
  return apiFetch<DashboardOverview>("/dashboard/overview", {
    headers: serverHeaders,
  });
}

/** Bare array; titles can be null (no locale fallback on this route). */
export function getTopArticles(
  params: TopArticlesParams = {},
  serverHeaders?: Record<string, string>,
) {
  return apiFetch<TopArticleItem[]>("/dashboard/articles/top", {
    query: params as Record<string, string | number | undefined>,
    headers: serverHeaders,
  });
}

export function getUserStats(params: UserStatsParams = {}) {
  return apiFetch<UserStats>("/dashboard/users/stats", {
    query: params as Record<string, string | undefined>,
  });
}

/**
 * Bare array with no pagination meta (§39.10) — consumers use the load-more
 * pattern and stop when a page returns fewer than `limit` items.
 *
 * §39.13 — page/limit is pre-validated (never forwarded when invalid): a
 * `page: -5` becomes `page: 1` before the network call, and `limit` is
 * capped at the backend's 50. `entityType`/`actorId`/`from`/`to` pass
 * through untouched.
 */
export async function getAuditLog(
  params: AuditLogParams = {},
): Promise<NormalizedList<AuditLogEntry>> {
  const query = auditLogParamsSchema.parse(params);

  const items = await apiFetch<AuditLogEntry[]>("/dashboard/audit-log", {
    query,
  });

  return normalizeList(items, query.limit);
}
