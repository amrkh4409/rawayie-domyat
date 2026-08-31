import { getDashboardOverview, getTopArticles, getUserStats } from "@/lib/api/dashboard";
import { DashboardOverviewClient } from "@/features/dashboard/components/dashboard-overview";

export default async function AdminDashboardPage() {
  // Fetch overview stats in parallel safely
  const [overview, topArticles, userStats] = await Promise.all([
    getDashboardOverview().catch(() => null),
    getTopArticles({ limit: 5 }).catch(() => []),
    getUserStats({ range: "month" }).catch(() => null),
  ]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
      <DashboardOverviewClient
        overview={overview}
        topArticles={topArticles}
        userStats={userStats}
      />
    </div>
  );
}