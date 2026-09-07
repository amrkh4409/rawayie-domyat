import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";

import { AdminDashboardHero } from "@/features/dashboard/components/admin-dashboard-hero";
import { AdminQuickActions } from "@/features/dashboard/components/admin-quick-actions";
import { OverviewCards } from "@/features/dashboard/components/overview-cards";
import { TopArticlesTable } from "@/features/dashboard/components/top-articles-table";
import { RegistrationsChart } from "@/features/dashboard/components/registrations-chart";
import { LatestUsersWidget } from "@/features/dashboard/components/latest-users-widget";
import { LatestAuditLogWidget } from "@/features/dashboard/components/latest-audit-log-widget";
import { MediaStatusWidget } from "@/features/dashboard/components/media-status-widget";
import { Skeleton } from "@/components/ui/skeleton";
import { requireMinRole } from "@/lib/auth/require-role";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin.nav");
  return { title: t("dashboard") };
}

export default async function AdminDashboardPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  // Re-checks on the page because the chart widget needs the caller's role:
  // an EDITOR has no /dashboard/users/stats access (§25) — ADMIN+ only.
  const user = await requireMinRole(
    "EDITOR",
    locale === "en" ? "/en/admin/dashboard" : "/admin/dashboard",
    locale,
  );
  const t = await getTranslations("admin.dashboard");
  const isAdminPlus = user.role === "ADMIN" || user.role === "SUPER_ADMIN";
  const isSuperAdmin = user.role === "SUPER_ADMIN";

  let serverHeaders: Record<string, string> | undefined;
  try {
    const { cookies } = await import("next/headers");
    const cookieStore = await cookies();
    serverHeaders = { cookie: cookieStore.toString() };
  } catch {
    // Outside request scope or unit tests
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-8 sm:space-y-10">
      {/* Retained for accessibility & test backward compatibility */}
      <h1 className="sr-only">{t("title")}</h1>

      {/* 1. Hero & Welcome Command Header */}
      <AdminDashboardHero
        userName={user.name || ""}
        userRole={user.role}
      />

      {/* 2. Core Editorial Metrics (4-column KPI Grid) */}
      <section className="space-y-3">
        <Suspense
          fallback={
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-28 rounded-2xl" />
              ))}
            </div>
          }
        >
          <OverviewCards serverHeaders={serverHeaders} />
        </Suspense>
      </section>

      {/* 3. Community & Growth Analytics (Full Row at the Top for ADMIN+ per §11/§25) */}
      {isAdminPlus && (
        <section className="w-full">
          <RegistrationsChart />
        </section>
      )}

      {/* 4. Quick Management Tools (Prominent Full-Width Multi-Card Grid) */}
      <AdminQuickActions userRole={user.role} />

      {/* 5. Core Editorial & System Intelligence 4-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 sm:gap-8 items-start">
        {/* Top 5 Articles (2 Cols on desktop) */}
        <section className="space-y-3 lg:col-span-2">
          <Suspense
            fallback={
              <div className="rounded-2xl border border-border/70 p-6 space-y-4">
                <Skeleton className="h-8 w-48" />
                <Skeleton className="h-64 w-full" />
              </div>
            }
          >
            <TopArticlesTable serverHeaders={serverHeaders} />
          </Suspense>
        </section>

        {/* Latest Registered Users (2 Cols, next to Top Articles, for ADMIN+) */}
        {isAdminPlus ? (
          <section className="space-y-3 lg:col-span-2">
            <LatestUsersWidget />
          </section>
        ) : (
          <section className="space-y-3 lg:col-span-2">
            <MediaStatusWidget />
          </section>
        )}

        {/* Media Library Overview (1 Col on desktop for ADMIN+) */}
        {isAdminPlus && (
          <section
            className={cn(
              "space-y-3",
              isSuperAdmin ? "lg:col-span-1" : "lg:col-span-4",
            )}
          >
            <MediaStatusWidget />
          </section>
        )}

        {/* Latest System Audit Log Transactions (3 Cols on desktop, SUPER_ADMIN only per §39.13) */}
        {isSuperAdmin && (
          <section className="space-y-3 lg:col-span-3">
            <LatestAuditLogWidget />
          </section>
        )}
      </div>
    </div>
  );
}