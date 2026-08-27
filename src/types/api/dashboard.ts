import type { ArticleStatus, UserRole } from "./enums";

export interface DashboardOverview {
  articlesByStatus: { status: ArticleStatus; _count: number }[];
  pendingComments: number;
  totalUsers: number;
}

export interface TopArticleItem {
  id: string;
  slug: string;
  viewCount: number;
  bookmarkCount: number;
  title: string | null;
}

export interface UserStats {
  registrations: { day: string; count: number }[];
  activeAuthors: number;
}

export interface AuditLogEntry {
  id: string;
  actorId: string | null;
  action: string;
  entityType: string;
  entityId: string;
  metadata: Record<string, unknown> | null;
  ip: string | null;
  createdAt: string;
  actor: { id: string; name: string; email: string; role: UserRole } | null;
}

/** limit caps at 50 server-side; range defaults to 'all'. */
export interface TopArticlesParams {
  limit?: number;
  sortBy?: "views" | "bookmarks";
  range?: "week" | "month" | "all";
}

/** month = rolling 30 days (not calendar month). */
export interface UserStatsParams {
  range?: "week" | "month" | "year";
}

export interface AuditLogParams {
  page?: number;
  /** Server cap: 50. */
  limit?: number;
  entityType?: string;
  actorId?: string;
  from?: string;
  to?: string;
}
