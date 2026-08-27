import { Suspense } from "react";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { ArticleGrid } from "@/features/articles/components/article-grid";
import { Pagination } from "@/components/shared/pagination";
import { getArticles } from "@/lib/api/articles";
import { routing } from "@/i18n/routing";
import type { Locale } from "@/types/api/enums";

interface SearchPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string; page?: string }>;
}

export default async function SearchPage({
  params,
  searchParams,
}: SearchPageProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const sp = await searchParams;
  const t = await getTranslations("articles");
  const apiLocale = locale.toUpperCase() as Locale;

  // No query yet — just the prompt, no grid to stare at.
  const result = sp.q
    ? await getArticles({
        search: sp.q,
        page: sp.page ? Number(sp.page) : 1,
        limit: 12,
        locale: apiLocale,
      })
    : null;

  return (
    <div className="space-y-6 py-8">
      <h1 className="text-2xl font-bold">
        {sp.q ? t("listing.resultsFor", { query: sp.q }) : t("listing.title")}
      </h1>
      {result && (
        <>
          <ArticleGrid
            articles={result.items}
            emptyTitle={t("empty.title")}
            headingLevel="h2"
          />
          {result.totalPages && result.totalPages > 1 && (
            <Suspense fallback={null}>
              <Pagination page={result.page} totalPages={result.totalPages} />
            </Suspense>
          )}
        </>
      )}
    </div>
  );
}