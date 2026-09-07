import { Suspense } from "react";
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  ChevronRight,
  FolderTree,
} from "lucide-react";

import { ArticleGrid } from "@/features/articles/components/article-grid";
import { CategoryArticlesToolbar } from "@/features/categories/components/category-articles-toolbar";
import { Pagination } from "@/components/shared/pagination";
import { Button } from "@/components/ui/button";
import { getArticles } from "@/lib/api/articles";
import { getCategories, getCategoryBySlug } from "@/lib/api/categories";
import { ApiError } from "@/lib/api/errors";
import { routing } from "@/i18n/routing";
import type { Locale } from "@/types/api/enums";
import { Link } from "@/i18n/navigation";
import { FadeInUp } from "@/components/shared/gsap-animations";

const VALID_SORTS = new Set(["newest", "oldest", "mostViewed"]);

interface CategoryPageProps {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<{
    page?: string;
    sort?: string;
  }>;
}

export async function generateMetadata({
  params,
}: CategoryPageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const apiLocale = locale.toUpperCase() as Locale;

  let category;
  try {
    category = await getCategoryBySlug(slug, apiLocale);
  } catch (err) {
    if (err instanceof ApiError && err.statusCode === 404) return {};
    throw err;
  }

  return {
    title: category.name ?? undefined,
    description: category.description ?? undefined,
    alternates: {
      canonical: locale === "en" ? `/en/categories/${slug}` : `/categories/${slug}`,
      languages: {
        ar: `/categories/${slug}`,
        en: `/en/categories/${slug}`,
        "x-default": `/categories/${slug}`,
      },
    },
  };
}

export default async function CategoryPage({
  params,
  searchParams,
}: CategoryPageProps) {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const sp = await searchParams;
  const sort: "newest" | "oldest" | "mostViewed" = VALID_SORTS.has(sp.sort ?? "")
    ? (sp.sort as "newest" | "oldest" | "mostViewed")
    : "newest";

  const apiLocale = locale.toUpperCase() as Locale;
  const t = await getTranslations();
  const navT = await getTranslations("common.nav");

  let category;
  try {
    category = await getCategoryBySlug(slug, apiLocale);
  } catch (err) {
    if (err instanceof ApiError && err.statusCode === 404) notFound();
    throw err;
  }

  const [result, allCategoriesResult] = await Promise.all([
    getArticles({
      categoryId: category.id,
      page: sp.page ? Number(sp.page) : 1,
      sort,
      limit: 12,
      locale: apiLocale,
    }),
    getCategories({ locale: apiLocale, limit: 30 }),
  ]);

  const emptyTitle = t("categories.noArticles");
  const emptyDescription =
    category.description || t("categories.descriptionFallback");

  const emptyAction = (
    <div className="flex flex-wrap items-center justify-center gap-2.5">
      <Button asChild variant="default" size="sm" className="rounded-full">
        <Link href="/categories">
          <FolderTree className="size-3.5 me-1.5" />
          <span>{t("categories.backToCategories")}</span>
        </Link>
      </Button>

      <Button asChild variant="outline" size="sm" className="rounded-full">
        <Link href="/articles">
          <BookOpen className="size-3.5 me-1.5 text-primary" />
          <span>{t("categories.viewAllArticles")}</span>
        </Link>
      </Button>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      {/* 1. Clean Breadcrumb & Back Link */}
      <FadeInUp>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-2 text-xs sm:text-sm text-muted-foreground"
          >
            <Link
              href="/"
              className="hover:text-primary transition-colors font-medium"
            >
              {navT("home")}
            </Link>
            <ChevronRight size={13} className="rtl:rotate-180 text-muted-foreground/60" />
            <Link
              href="/categories"
              className="hover:text-primary transition-colors font-medium"
            >
              {t("categories.title")}
            </Link>
            <ChevronRight size={13} className="rtl:rotate-180 text-muted-foreground/60" />
            <span className="text-foreground font-semibold truncate max-w-[200px] sm:max-w-none">
              {category.name}
            </span>
          </nav>

          <Link
            href="/categories"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-primary transition-colors"
          >
            <ArrowLeft size={14} className="rtl:rotate-180" />
            <span>{t("categories.backToCategories")}</span>
          </Link>
        </div>
      </FadeInUp>

      {/* 2. Simple, Elegant Editorial Header */}
      <FadeInUp delay={0.05}>
        <div className="flex flex-col gap-3 border-b border-border/70 pb-8">
          {/* Article Count Pill */}
          {result.total !== undefined && (
            <div className="inline-flex w-fit items-center gap-1.5 rounded-full border border-border/70 bg-muted/40 px-3 py-0.5 text-xs font-semibold text-muted-foreground">
              <BookOpen className="size-3 text-primary/70" />
              <span>
                {t("articles.listing.totalCount", { count: result.total })}
              </span>
            </div>
          )}

          {/* Heading */}
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold font-heading text-foreground tracking-tight">
            {category.name}
          </h1>

          {/* Editorial Description */}
          {category.description && (
            <p className="text-sm sm:text-base text-muted-foreground max-w-3xl leading-relaxed">
              {category.description}
            </p>
          )}
        </div>
      </FadeInUp>

      {/* 3. Sort Toolbar */}
      {result.items.length > 0 && (
        <FadeInUp delay={0.08}>
          <Suspense fallback={null}>
            <CategoryArticlesToolbar />
          </Suspense>
        </FadeInUp>
      )}

      {/* 4. Responsive Article Grid */}
      <FadeInUp delay={0.12}>
        <ArticleGrid
          articles={result.items}
          categories={allCategoriesResult.items}
          emptyTitle={emptyTitle}
          emptyDescription={emptyDescription}
          emptyAction={emptyAction}
          headingLevel="h2"
        />
      </FadeInUp>

      {/* 5. Pagination */}
      {result.totalPages !== undefined && result.totalPages > 1 && (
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
    </div>
  );
}