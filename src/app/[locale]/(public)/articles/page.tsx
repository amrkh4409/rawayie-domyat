import { Suspense } from "react";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { BookOpen, FolderSearch, RotateCcw, Search, Sparkles } from "lucide-react";

import { ArticleFilters } from "@/features/articles/components/article-filters";
import { ArticleGrid } from "@/features/articles/components/article-grid";
import { Pagination } from "@/components/shared/pagination";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getArticles } from "@/lib/api/articles";
import { getCategories } from "@/lib/api/categories";
import { routing } from "@/i18n/routing";
import type { Locale } from "@/types/api/enums";
import { FadeInUp } from "@/components/shared/gsap-animations";

const VALID_SORTS = new Set(["newest", "oldest", "mostViewed"]);

interface ArticlesPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{
    page?: string;
    categoryId?: string;
    sort?: string;
    search?: string;
    q?: string;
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

  const searchQuery = (sp.search || sp.q || "").trim();
  const apiLocale = locale.toUpperCase() as Locale;
  const t = await getTranslations();

  const [result, categories] = await Promise.all([
    getArticles({
      page: sp.page ? Number(sp.page) : 1,
      categoryId: sp.categoryId,
      sort,
      search: searchQuery || undefined,
      locale: apiLocale,
      limit: 12,
    }),
    getCategories({ locale: apiLocale, limit: 50 }),
  ]);

  const activeCategory = sp.categoryId
    ? categories.items.find((c) => c.id === sp.categoryId)
    : undefined;

  const emptyTitle = searchQuery
    ? t("articles.empty.noSearchTitle", { query: searchQuery })
    : t("articles.empty.title");

  const emptyDescription = searchQuery
    ? activeCategory
      ? t("articles.empty.noSearchCategoryDesc", {
          query: searchQuery,
          category: activeCategory.name,
        })
      : t("articles.empty.noSearchDesc")
    : activeCategory
    ? t("categories.noArticles")
    : t("articles.empty.description");

  const emptyAction = (
    <div className="flex flex-col items-center gap-4">
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        {sp.categoryId && searchQuery && (
          <Button asChild variant="outline" size="sm" className="rounded-full">
            <Link href={`/articles?search=${encodeURIComponent(searchQuery)}`}>
              <FolderSearch className="size-3.5 me-1.5 text-primary" />
              <span>{t("articles.empty.searchAllCategories")}</span>
            </Link>
          </Button>
        )}
        <Button asChild variant="default" size="sm" className="rounded-full">
          <Link href="/articles">
            <RotateCcw className="size-3.5 me-1.5" />
            <span>{t("articles.empty.clearSearch")}</span>
          </Link>
        </Button>
      </div>

      {/* Suggested topics from real database content */}
      <div className="flex flex-wrap items-center justify-center gap-2 pt-2 text-xs">
        <span className="text-muted-foreground flex items-center gap-1">
          <Sparkles className="size-3 text-primary" />
          <span>{t("articles.empty.suggestedTopics")}</span>
        </span>
        {(locale === "ar"
          ? ["طابية عرابي", "دليل الشواطئ", "مطاعم البحر", "جولة التراث"]
          : ["Cuisine", "Budget", "Tour"]
        ).map((term) => (
          <Link
            key={term}
            href={`/articles?search=${encodeURIComponent(term)}`}
            className="rounded-full border border-border/70 bg-card/60 px-3 py-1 font-medium text-foreground hover:bg-accent hover:border-primary/40 transition-colors"
          >
            {term}
          </Link>
        ))}
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      {/* 1. Simple, Clean Editorial Hero Header */}
      <FadeInUp>
        <div className="flex flex-col gap-3 border-b border-border/70 pb-8">
          {/* Article Count Pill */}
          {result.total !== undefined && (
            <div className="inline-flex w-fit items-center gap-1.5 rounded-full border border-border/70 bg-muted/40 px-3 py-0.5 text-xs font-semibold text-muted-foreground">
              <BookOpen className="size-3 text-primary/70" />
              <span>{t("articles.listing.totalCount", { count: result.total })}</span>
            </div>
          )}

          {/* High-Contrast Crisp Title */}
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold font-heading text-foreground tracking-tight">
            {searchQuery
              ? t("articles.listing.resultsFor", { query: searchQuery })
              : activeCategory
              ? activeCategory.name
              : t("articles.listing.title")}
          </h1>

          {/* Description */}
          <p className="text-sm sm:text-base text-muted-foreground max-w-3xl leading-relaxed">
            {activeCategory?.description
              ? activeCategory.description
              : t("articles.listing.subtitle")}
          </p>
        </div>
      </FadeInUp>

      {/* 2. Interactive Filter & Quick Category Bar */}
      <FadeInUp delay={0.06}>
        <Suspense fallback={<div className="h-28 w-full animate-pulse rounded-2xl bg-muted" />}>
          <ArticleFilters categories={categories.items} />
        </Suspense>
      </FadeInUp>

      {/* 3. 3-Column Responsive Editorial Grid */}
      <FadeInUp delay={0.12}>
        <ArticleGrid
          articles={result.items}
          categories={categories.items}
          emptyTitle={emptyTitle}
          emptyDescription={emptyDescription}
          emptyAction={emptyAction}
          emptyIcon={searchQuery ? Search : undefined}
          headingLevel="h2"
        />
      </FadeInUp>

      {/* 4. Results Summary & Pagination */}
      {result.totalPages !== undefined && result.items.length > 0 && (
        <FadeInUp delay={0.16}>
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
    </div>
  );
}