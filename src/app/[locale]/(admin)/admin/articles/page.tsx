import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getTranslations } from "next-intl/server";
import { getAdminArticles } from "@/lib/api/articles";
import { AdminArticlesManager } from "@/features/articles/components/admin-articles-manager";

import { redirect } from "@/i18n/navigation";

const ADMIN_ARTICLES_FETCH_LIMIT = 100;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin.nav");
  return { title: t("articles") };
}

export default async function AdminArticlesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const next =
    locale === "en" ? "/en/admin/articles" : "/admin/articles";
  const cookieStore = await cookies();
  let result;
  try {
    result = await getAdminArticles(
      { limit: ADMIN_ARTICLES_FETCH_LIMIT, locale: "ALL" },
      { cookie: cookieStore.toString() },
    );
  } catch (err) {
    const isAuthError =
      (err && typeof err === "object" && "statusCode" in err && (err as { statusCode: number }).statusCode === 401) ||
      (err && typeof err === "object" && "name" in err && (err as { name: string }).name === "SessionExpiredError");
    if (isAuthError) {
      redirect({
        href: { pathname: "/login", query: { next } },
        locale,
      });
    }
    throw err;
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
      <AdminArticlesManager articles={result.items} />
    </div>
  );
}
