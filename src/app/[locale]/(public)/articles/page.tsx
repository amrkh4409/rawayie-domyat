import { Suspense } from "react";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { ArticleFilters } from "@/features/articles/components/article-filters";
import { ArticleGrid } from "@/features/articles/components/article-grid";
import { Pagination } from "@/components/shared/pagination";
import { getArticles } from "@/lib/api/articles";
import { getCategories } from "@/lib/api/categories";
import { routing } from "@/i18n/routing";
import type { Locale } from "@/types/api/enums";

const VALID_SORTS = new Set(["newest", "oldest", "mostViewed"]);

interface ArticlesPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{
    page?: string;
    categoryId?: string;
    sort?: string;
    search?: string;
  }>;
}

export default async function ArticlesListingPage({
  params,
  searchParams,
}: ArticlesPageProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const sp = await searchParams;
  // URL is user-editable — never forward an arbitrary "sort" value upstream.
  const sort: "newest" | "oldest" | "mostViewed" = VALID_SORTS.has(
    sp.sort ?? "",
  )
    ? (sp.sort as "newest" | "oldest" | "mostViewed")
    : "newest";

  const apiLocale = locale.toUpperCase() as Locale;
  const t = await getTranslations();

  const [result, categories] = await Promise.all([
    getArticles({
      page: sp.page ? Number(sp.page) : 1,
      categoryId: sp.categoryId,
      sort,
      search: sp.search,
      locale: apiLocale,
      limit: 12,
    }),
    getCategories({ locale: apiLocale, limit: 50 }),
  ]);

  return (
    <div className="space-y-6 py-8">
      <h1 className="text-2xl font-bold">
        {sp.search
          ? t("articles.listing.resultsFor", { query: sp.search })
          : t("articles.listing.title")}
      </h1>

      <Suspense fallback={null}>
        <ArticleFilters categories={categories.items} />
      </Suspense>

      <ArticleGrid
        articles={result.items}
        emptyTitle={t("articles.empty.title")}
        headingLevel="h2"
      />

      {result.totalPages !== undefined && result.totalPages > 1 && (
        <Suspense fallback={null}>
          <Pagination page={result.page} totalPages={result.totalPages} />
        </Suspense>
      )}
    </div>
  );
}