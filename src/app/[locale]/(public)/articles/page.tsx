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
import { FadeInUp, StaggerContainer } from "@/components/shared/gsap-animations";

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
  const sort: "newest" | "oldest" | "mostViewed" = VALID_SORTS.has(sp.sort ?? "")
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
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8 py-10">
      {/* Clean Heading Header */}
      <FadeInUp>
        <div className="flex flex-col mb-12 sm:mb-16 items-center md:items-start text-center md:text-start border-b border-border pb-8">
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight mb-4 text-lamp pb-2.5 font-heading">
            {sp.search
              ? t("articles.listing.resultsFor", { query: sp.search })
              : t("articles.listing.title")}
          </h1>
          {!sp.search && (
            <p className="text-base sm:text-lg text-muted-foreground max-w-3xl leading-relaxed">
              {t("site.tagline")}
            </p>
          )}
        </div>
      </FadeInUp>

      {/* Filter Bar */}
      <FadeInUp delay={0.08}>
        <Suspense fallback={<div className="h-20 w-full animate-pulse rounded-3xl bg-muted" />}>
          <ArticleFilters categories={categories.items} />
        </Suspense>
      </FadeInUp>

      {/* Articles Grid */}
      <StaggerContainer delay={0.15} selector=".group">
        <ArticleGrid
          articles={result.items}
          emptyTitle={t("articles.empty.title")}
          headingLevel="h2"
        />
      </StaggerContainer>

      {/* Pagination */}
      {result.totalPages !== undefined && result.totalPages > 1 && (
        <FadeInUp delay={0.2}>
          <Suspense fallback={null}>
            <Pagination page={result.page} totalPages={result.totalPages} />
          </Suspense>
        </FadeInUp>
      )}
    </div>
  );
}