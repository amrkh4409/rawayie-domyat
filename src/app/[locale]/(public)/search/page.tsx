import { Suspense } from "react";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Search } from "lucide-react";

import { ArticleGrid } from "@/features/articles/components/article-grid";
import { Pagination } from "@/components/shared/pagination";
import { getArticles } from "@/lib/api/articles";
import { routing } from "@/i18n/routing";
import type { Locale } from "@/types/api/enums";
import { SearchForm } from "@/features/search/components/search-form";
import { EmptyState } from "@/components/shared/empty-state";
import { FadeInUp, StaggerContainer } from "@/components/shared/gsap-animations";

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

  const result = sp.q
    ? await getArticles({
        search: sp.q,
        page: sp.page ? Number(sp.page) : 1,
        limit: 12,
        locale: apiLocale,
      })
    : null;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8 py-10" dir="rtl">
      {/* Clean Heading Header */}
      <FadeInUp>
        <div className="flex flex-col mb-12 sm:mb-16 items-center md:items-start text-center md:text-start border-b border-border pb-8">
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight mb-4 text-lamp pb-2.5 font-heading">
            {t("search.title")}
          </h1>
          <p className="text-base sm:text-lg text-muted-foreground max-w-3xl leading-relaxed">
            {t("site.tagline")}
          </p>
        </div>
      </FadeInUp>

      <FadeInUp delay={0.1}>
        <div className="flex justify-center">
          <SearchForm />
        </div>
      </FadeInUp>

      {sp.q ? (
        <div className="space-y-6 pt-6">
          <FadeInUp delay={0.15}>
            <h2 className="text-xl font-bold font-heading text-foreground">
              {t("search.resultsFor", { query: sp.q })}
            </h2>
          </FadeInUp>

          {result && result.items.length > 0 ? (
            <>
              <StaggerContainer delay={0.2} selector=".group">
                <ArticleGrid
                  articles={result.items}
                  emptyTitle={t("search.noResults")}
                  headingLevel="h3"
                />
              </StaggerContainer>

              {result.totalPages && result.totalPages > 1 && (
                <FadeInUp delay={0.3}>
                  <Suspense fallback={null}>
                    <Pagination page={result.page} totalPages={result.totalPages} />
                  </Suspense>
                </FadeInUp>
              )}
            </>
          ) : (
            <FadeInUp delay={0.2}>
              <EmptyState
                icon={Search}
                title={t("search.noResults")}
                description={t("search.noResultsDescription")}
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