import { apiFetch } from "@/lib/api/client";
import { normalizeList } from "@/lib/api/normalize";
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

export function getDashboardOverview() {
  return apiFetch<DashboardOverview>("/dashboard/overview");
}

/** Bare array; titles can be null (no locale fallback on this route). */
export function getTopArticles(params: TopArticlesParams = {}) {
  return apiFetch<TopArticleItem[]>("/dashboard/articles/top", {
    query: params as Record<string, string | number | undefined>,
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
 */
export async function getAuditLog(
  params: AuditLogParams = {},
): Promise<NormalizedList<AuditLogEntry>> {
  const items = await apiFetch<AuditLogEntry[]>("/dashboard/audit-log", {
    query: params as Record<string, string | number | undefined>,
  });

  return normalizeList(items, params.limit ?? 20);
}
