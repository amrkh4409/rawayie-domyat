import { getTranslations } from "next-intl/server";
import {
  Clock,
  FileCheck2,
  FileText,
  MessageSquare,
  Newspaper,
  Users,
} from "lucide-react";

import { getDashboardOverview } from "@/lib/api/dashboard";
import { StatCard } from "./stat-card";
import type { DashboardOverview } from "@/types/api/dashboard";

export async function OverviewCards({
  serverHeaders,
}: {
  serverHeaders?: Record<string, string>;
} = {}) {
  const t = await getTranslations("admin.dashboard");

  let headers = serverHeaders;
  if (!headers) {
    try {
      const { cookies } = await import("next/headers");
      const cookieStore = await cookies();
      headers = { cookie: cookieStore.toString() };
    } catch {
      // Outside request scope or unit tests
    }
  }

  let overview: DashboardOverview | null = null;
  try {
    overview = await getDashboardOverview(headers);
  } catch {
    // Fallback if session expired or network error occurs
  }

  const articlesByStatus = overview?.articlesByStatus ?? [];
  const publishedCount =
    articlesByStatus.find((s) => s.status === "PUBLISHED")?._count ?? 0;
  const draftCount =
    articlesByStatus.find((s) => s.status === "DRAFT")?._count ?? 0;
  const pendingCount =
    articlesByStatus.find((s) => s.status === "PENDING_REVIEW")?._count ?? 0;
  const pendingComments = overview?.pendingComments ?? 0;
  const totalUsers = overview?.totalUsers ?? 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
      {/* 1. Ratio of Published vs Drafts (Maintains contract + rich visual) */}
      <StatCard
        label={t("byStatus")}
        value={`${publishedCount} / ${draftCount}`}
        subtitle={`${publishedCount} ${t("publishedArticles")} · ${draftCount} ${t("draftArticles")}`}
        icon={Newspaper}
        iconColor="text-emerald-600 dark:text-emerald-400"
        iconBg="bg-emerald-500/10 dark:bg-emerald-500/20"
        href="/admin/articles"
        badge={{
          text: t("overview"),
          variant: "success",
        }}
      />

      {/* 2. Pending Articles Review Queue */}
      <StatCard
        label={t("pendingReview")}
        value={pendingCount}
        subtitle={
          pendingCount > 0
            ? t("articlesPendingApproval", { count: pendingCount })
            : t("allReviewed")
        }
        icon={FileCheck2}
        iconColor="text-primary"
        iconBg="bg-primary/10"
        href="/admin/articles?status=PENDING_REVIEW"
        badge={
          pendingCount > 0
            ? { text: t("actionRequired"), variant: "warning" }
            : { text: t("allReviewed"), variant: "success" }
        }
      />

      {/* 3. Pending Comments Moderation Queue */}
      <StatCard
        label={t("pendingComments")}
        value={pendingComments}
        subtitle={
          pendingComments > 0
            ? t("commentsAwaitingApproval", { count: pendingComments })
            : t("allReviewed")
        }
        icon={MessageSquare}
        iconColor="text-sky-600 dark:text-sky-400"
        iconBg="bg-sky-500/10 dark:bg-sky-500/20"
        href="/admin/comments"
        badge={
          pendingComments > 0
            ? { text: t("actionRequired"), variant: "danger" }
            : { text: t("allReviewed"), variant: "success" }
        }
      />

      {/* 4. Total Community Users */}
      <StatCard
        label={t("totalUsers")}
        value={totalUsers}
        subtitle={t("totalUsersSubtitle")}
        icon={Users}
        iconColor="text-indigo-600 dark:text-indigo-400"
        iconBg="bg-indigo-500/10 dark:bg-indigo-500/20"
        href="/admin/users"
        badge={{
          text: t("communityBadge"),
          variant: "primary",
        }}
      />
    </div>
  );
}