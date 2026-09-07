import { Suspense } from "react";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Search, Sparkles } from "lucide-react";

import { ArticleGrid } from "@/features/articles/components/article-grid";
import { Pagination } from "@/components/shared/pagination";
import { getArticles } from "@/lib/api/articles";
import { getCategories } from "@/lib/api/categories";
import { routing } from "@/i18n/routing";
import type { Locale } from "@/types/api/enums";
import { SearchForm } from "@/features/search/components/search-form";
import { EmptyState } from "@/components/shared/empty-state";
import { FadeInUp, StaggerContainer } from "@/components/shared/gsap-animations";
import { Link } from "@/i18n/navigation";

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
  const t = await getTranslations();
  const apiLocale = locale.toUpperCase() as Locale;
  const searchQuery = sp.q?.trim() ?? "";

  const [result, categoriesResult] = await Promise.all([
    searchQuery
      ? getArticles({
          search: searchQuery,
          page: sp.page ? Number(sp.page) : 1,
          limit: 12,
          locale: apiLocale,
        })
      : null,
    getCategories({ locale: apiLocale, limit: 50 }),
  ]);

  const suggestedTopics =
    locale === "ar"
      ? ["طابية عرابي", "رأس البر", "صناعة الأثاث", "الحلويات الدمياطية", "اللسان"]
      : ["Ras El Bar", "Furniture", "Sweets", "Heritage"];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8" dir="rtl">
      {/* Simple Editorial Hero Header */}
      <FadeInUp>
        <div className="flex flex-col gap-3 border-b border-border/70 pb-8">
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold font-heading text-foreground tracking-tight">
            {t("search.title")}
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground max-w-3xl leading-relaxed">
            {t("search.noResultsDescription")}
          </p>
        </div>
      </FadeInUp>

      <FadeInUp delay={0.06}>
        <div className="flex flex-col gap-3">
          <div className="flex justify-center sm:justify-start">
            <SearchForm />
          </div>

          {/* Quick Suggested Keywords */}
          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
            <span className="text-muted-foreground flex items-center gap-1">
              <Sparkles className="size-3 text-primary" />
              <span>{t("articles.empty.suggestedTopics")}</span>
            </span>
            {suggestedTopics.map((term) => (
              <Link
                key={term}
                href={`/search?q=${encodeURIComponent(term)}`}
                className="rounded-full border border-border/70 bg-card/60 px-3 py-1 font-medium text-foreground hover:bg-accent hover:border-primary/40 transition-colors"
              >
                {term}
              </Link>
            ))}
          </div>
        </div>
      </FadeInUp>

      {searchQuery ? (
        <div className="space-y-6 pt-4">
          <FadeInUp delay={0.1}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-3">
              <h2 className="text-lg sm:text-xl font-bold font-heading text-foreground">
                {t("search.resultsFor", { query: searchQuery })}
              </h2>
              {result?.total !== undefined && (
                <span className="text-xs font-semibold text-muted-foreground">
                  {t("articles.filters.resultsCount", { count: result.total })}
                </span>
              )}
            </div>
          </FadeInUp>

          {result && result.items.length > 0 ? (
            <>
              <StaggerContainer delay={0.15} selector=".group">
                <ArticleGrid
                  articles={result.items}
                  categories={categoriesResult.items}
                  emptyTitle={t("search.noResults")}
                  headingLevel="h3"
                />
              </StaggerContainer>

              {result.totalPages && result.totalPages > 1 && (
                <FadeInUp delay={0.2}>
                  <Suspense fallback={null}>
                    <Pagination
                      page={result.page ?? 1}
                      totalPages={result.totalPages}
                      total={result.total}
                      pageSize={12}
                    />
                  </Suspense>
                </FadeInUp>
              )}
            </>
          ) : (
            <FadeInUp delay={0.15}>
              <EmptyState
                icon={Search}
                title={t("search.noResults")}
                description={t("articles.empty.noSearchDesc")}
              />
            </FadeInUp>
          )}
        </div>
      ) : (
        <FadeInUp delay={0.15}>
          <EmptyState
            icon={Search}
            title={t("search.startSearching")}
            description={t("search.noResultsDescription")}
          />
        </FadeInUp>
      )}
    </div>
  );
}