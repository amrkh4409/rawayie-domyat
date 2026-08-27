import { Suspense } from "react";
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { ArticleGrid } from "@/features/articles/components/article-grid";
import { Pagination } from "@/components/shared/pagination";
import { getArticles } from "@/lib/api/articles";
import { getCategoryBySlug } from "@/lib/api/categories";
import { ApiError } from "@/lib/api/errors";
import { routing } from "@/i18n/routing";
import type { Locale } from "@/types/api/enums";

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
  const t = await getTranslations("articles.empty");

  let category;
  try {
    category = await getCategoryBySlug(slug, apiLocale);
  } catch (err) {
    if (err instanceof ApiError && err.statusCode === 404) notFound();
    throw err;
  }

  // Sequential on purpose: a missing category must 404 before any article
  // fetch happens.
  const result = await getArticles({
    categoryId: category.id,
    page: sp.page ? Number(sp.page) : 1,
    limit: 12,
    locale: apiLocale,
  });

  return (
    <div className="space-y-6 py-8">
      <div>
        <h1 className="text-3xl font-bold">{category.name}</h1>
        {category.description && (
          <p className="mt-2 text-muted-foreground">{category.description}</p>
        )}
      </div>

      <ArticleGrid articles={result.items} emptyTitle={t("title")} headingLevel="h2" />

      {result.totalPages !== undefined && result.totalPages > 1 && (
        <Suspense fallback={null}>
          <Pagination page={result.page} totalPages={result.totalPages} />
        </Suspense>
      )}
    </div>
  );
}