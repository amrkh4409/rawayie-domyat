import type { Metadata } from "next";
import { cache } from "react";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";

import { ArticleGrid } from "@/features/articles/components/article-grid";
import { getArticleBySlug, getArticles } from "@/lib/api/articles";
import { ApiError } from "@/lib/api/errors";
import { formatDate } from "@/lib/utils/format-date";
import type { ArticleDetailView } from "@/types/api/article";
import type { Locale } from "@/types/api/enums";

interface ArticleDetailPageProps {
  params: Promise<{ locale: string; slug: string }>;
}

async function fetchArticle(
  slug: string,
  apiLocale: Locale,
): Promise<ArticleDetailView | null> {
  try {
    return await getArticleBySlug(slug, apiLocale);
  } catch (err) {
    if (err instanceof ApiError && err.statusCode === 404) return null;
    throw err;
  }
}

/**
 * React cache() dedupes across generateMetadata + the page render within one
 * request — otherwise the view-count-incrementing GET (§39.7) would fire
 * twice per page view.
 */
const getArticle = cache((slug: string, locale: Locale) =>
  fetchArticle(slug, locale),
);

export async function generateMetadata({
  params,
}: ArticleDetailPageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  const article = await getArticle(slug, locale.toUpperCase() as Locale);
  if (!article) return {};

  return {
    title: article.title ?? undefined,
    description: article.excerpt ?? undefined,
    alternates: {
      languages: { ar: `/articles/${slug}`, en: `/en/articles/${slug}` },
    },
    openGraph: {
      type: "article",
      title: article.title ?? undefined,
      description: article.excerpt ?? undefined,
      publishedTime: article.publishedAt ?? undefined,
      images: ["/images/article-fallback.webp"],
    },
  };
}

export default async function ArticleDetailPage({
  params,
}: ArticleDetailPageProps) {
  const { locale, slug } = await params;
  const apiLocale = locale.toUpperCase() as Locale;
  const t = await getTranslations("articles.detail");

  const article = await getArticle(slug, apiLocale);
  if (!article) notFound();

  // "More in this category" — NOT "related": it's the same category filter,
  // excluding the current article (plan §19). Never labeled "related".
  const moreInCategory = article.categoryId
    ? (
        await getArticles({
          categoryId: article.categoryId,
          limit: 5,
          locale: apiLocale,
        })
      ).items
        .filter((a) => a.id !== article.id)
        .slice(0, 4)
    : [];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    datePublished: article.publishedAt,
    author: { "@type": "Person", name: article.author.name },
  };

  return (
    <article className="mx-auto max-w-2xl py-8">
      {/* title/summary pass through user-authored data — escape any "<" so the
          JSON can never break out of its script tag */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <h1 className="text-3xl font-bold sm:text-4xl">{article.title}</h1>
      <div className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
        <span>{article.author.name}</span>
        {article.publishedAt && (
          <>
            <span aria-hidden>·</span>
            <span>
              {t("publishedOn", {
                date: formatDate(article.publishedAt, locale as "ar" | "en"),
              })}
            </span>
          </>
        )}
        {article.readingTimeMinutes && (
          <>
            <span aria-hidden>·</span>
            <span>
              {t("readingTime", { minutes: article.readingTimeMinutes })}
            </span>
          </>
        )}
      </div>

      {/* Backend sanitizes content on write (§35); rendered through a
          controlled prose wrapper regardless — no raw children */}
      <div
        className="prose prose-neutral mt-8 max-w-none dark:prose-invert"
        dangerouslySetInnerHTML={{ __html: article.content ?? "" }}
      />

      {moreInCategory.length > 0 && (
        <section className="mt-16">
          <div className="heading mb-6">
            <h2>{t("moreInCategory")}</h2>
          </div>
          <ArticleGrid articles={moreInCategory} emptyTitle="" />
        </section>
      )}
    </article>
  );
}