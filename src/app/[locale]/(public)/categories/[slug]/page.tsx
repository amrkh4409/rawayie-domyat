import { Suspense } from "react";
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { ArrowLeft, ChevronRight } from "lucide-react";

import { ArticleGrid } from "@/features/articles/components/article-grid";
import { Pagination } from "@/components/shared/pagination";
import { getArticles } from "@/lib/api/articles";
import { getCategoryBySlug } from "@/lib/api/categories";
import { ApiError } from "@/lib/api/errors";
import { routing } from "@/i18n/routing";
import type { Locale } from "@/types/api/enums";
import { Link } from "@/i18n/navigation";
import { FadeInUp, StaggerContainer } from "@/components/shared/gsap-animations";

interface CategoryPageProps {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<{ page?: string }>;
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
      languages: { ar: `/categories/${slug}`, en: `/en/categories/${slug}` },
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

  const result = await getArticles({
    categoryId: category.id,
    page: sp.page ? Number(sp.page) : 1,
    limit: 12,
    locale: apiLocale,
  });

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8 py-10">
      {/* Breadcrumbs */}
      <FadeInUp>
        <nav className="flex items-center gap-2 text-sm text-muted-foreground mb-8">
          <Link href="/" className="hover:text-primary transition-colors">
            {navT("home")}
          </Link>
          <ChevronRight size={14} className="rtl:rotate-180" />
          <Link href="/articles" className="hover:text-primary transition-colors">
            {navT("articles")}
          </Link>
          <ChevronRight size={14} className="rtl:rotate-180" />
          <span className="text-foreground font-medium">{category.name}</span>
        </nav>
      </FadeInUp>

      {/* Ghost Back Button */}
      <FadeInUp delay={0.05}>
        <Link
          href="/articles"
          className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground h-9 px-4 py-2 mb-6 -ms-4 gap-2 text-muted-foreground hover:text-primary ps-2 pe-4"
        >
          <ArrowLeft size={16} className="rtl:rotate-180" />
          <span>{t("categories.backToCategories")}</span>
        </Link>
      </FadeInUp>

      {/* Header section with ArticlesHero style */}
      <FadeInUp delay={0.1}>
        <div className="flex flex-col mb-12 sm:mb-16 items-center md:items-start text-center md:text-start border-b border-border pb-8">
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight mb-4 text-lamp pb-2.5 font-heading">
            {category.name}
          </h1>
          {category.description && (
            <p className="text-base sm:text-lg text-muted-foreground max-w-3xl leading-relaxed">
              {category.description}
            </p>
          )}
        </div>
      </FadeInUp>

      <StaggerContainer delay={0.15} selector=".group">
        <ArticleGrid
          articles={result.items}
          emptyTitle={t("articles.empty.title")}
          headingLevel="h2"
        />
      </StaggerContainer>

      {result.totalPages !== undefined && result.totalPages > 1 && (
        <FadeInUp delay={0.25}>
          <Suspense fallback={null}>
            <Pagination page={result.page} totalPages={result.totalPages} />
          </Suspense>
        </FadeInUp>
      )}
    </div>
  );
}