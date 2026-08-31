import { cookies } from "next/headers";
import { getAdminArticles } from "@/lib/api/articles";
import { AdminArticlesManager } from "@/features/articles/components/admin-articles-manager";

const ADMIN_ARTICLES_FETCH_LIMIT = 100;

export default async function AdminArticlesPage() {
  const cookieStore = await cookies();
  const result = await getAdminArticles(
    { limit: ADMIN_ARTICLES_FETCH_LIMIT, locale: "ALL" },
    { cookie: cookieStore.toString() },
  );

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
      <AdminArticlesManager articles={result.items} />
    </div>
  );
}
