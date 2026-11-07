import type { Metadata } from "next";
import { cache } from "react";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ArrowLeft, Eye, Calendar, User as UserIcon, ChevronRight } from "lucide-react";
import Image from "next/image";

import { ArticleGrid } from "@/features/articles/components/article-grid";
import { getArticleBySlug, getArticles } from "@/lib/api/articles";
import { getCategories } from "@/lib/api/categories";
import { ApiError } from "@/lib/api/errors";
import { formatDate } from "@/lib/utils/format-date";
import type { ArticleDetailView } from "@/types/api/article";
import type { Locale } from "@/types/api/enums";
import { Link } from "@/i18n/navigation";
import { FadeInUp, StaggerContainer } from "@/components/shared/gsap-animations";
import { AuthorCard, AdCard, SocialShareCard, LatestArticlesCard, ArticleInteractionCard } from "./components";
import { CommentThread } from "@/features/comments/components/comment-thread";
import { BookmarkButton } from "@/components/shared/bookmark-button";
import { ArticleQuickShare } from "@/features/articles/components/article-quick-share";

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
      canonical: locale === "en" ? `/en/articles/${slug}` : `/articles/${slug}`,
      languages: {
        ar: `/articles/${slug}`,
        en: `/en/articles/${slug}`,
        "x-default": `/articles/${slug}`,
      },
    },
    openGraph: {
      type: "article",
      title: article.title ?? undefined,
      description: article.excerpt ?? undefined,
      url: locale === "en" ? `/en/articles/${slug}` : `/articles/${slug}`,
      siteName: locale === "en" ? "Rawaya Domyat" : "روائع دمياط",
      publishedTime: article.publishedAt ?? undefined,
      images: [
        {
          url: article.cover?.url ?? "/images/article-fallback.webp",
          width: 1200,
          height: 630,
          alt: article.title ?? "روائع دمياط",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: article.title ?? undefined,
      description: article.excerpt ?? undefined,
      images: [article.cover?.url ?? "/images/article-fallback.webp"],
    },
  };
}

export default async function ArticleDetailPage({
  params,
}: ArticleDetailPageProps) {
  const { locale, slug } = await params;
  const apiLocale = locale.toUpperCase() as Locale;
  const t = await getTranslations("articles.detail");
  const commonT = await getTranslations("common");
  const siteT = await getTranslations("site");

  const article = await getArticle(slug, apiLocale);
  if (!article) notFound();

  // Fetch category list to display correct category name/slug
  const categoriesList = article.categoryId
    ? await getCategories({ locale: apiLocale, limit: 100 })
    : null;
  const category = categoriesList?.items.find((c) => c.id === article.categoryId) ?? null;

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
    description: article.excerpt ?? undefined,
    image: article.cover?.url ?? "/images/article-fallback.webp",
    datePublished: article.publishedAt,
    author: { "@type": "Person", name: article.author.name },
    publisher: {
      "@type": "Organization",
      name: siteT("name"),
    },
  };

  const backText = t("backToAllIn", {
    categoryName: category ? category.name : t("genericCategory"),
  });

  const shareArticle = {
    title: article.title ?? "",
    excerpt: article.excerpt,
    slug: article.slug,
    authorName: article.author.name,
    categoryName: category?.name,
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      
      {/* Breadcrumbs */}
      <FadeInUp>
        <nav className="flex items-center gap-2 text-sm text-muted-foreground mb-8">
          <Link href="/" className="hover:text-primary transition-colors">
            {commonT("nav.home")}
          </Link>
          <ChevronRight size={14} className="rtl:rotate-180" />
          <Link href="/articles" className="hover:text-primary transition-colors">
            {commonT("nav.articles")}
          </Link>
          {category && (
            <>
              <ChevronRight size={14} className="rtl:rotate-180" />
              <Link href={`/categories/${category.slug}`} className="hover:text-primary transition-colors">
                {category.name}
              </Link>
            </>
          )}
          <ChevronRight size={14} className="rtl:rotate-180" />
          <span className="text-foreground font-medium truncate max-w-[200px]">{article.title}</span>
        </nav>
      </FadeInUp>

      {/* Main Grid Layout for Article + Aside */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 mt-8">
        
        {/* Main Content Area (Left side in LTR, Right side in RTL) */}
        <div className="lg:col-span-8">
          <article className="space-y-6">
            <header className="article-header">
              {/* Category Badge & Reading Time */}
              <FadeInUp delay={0.05}>
                <div className="flex items-center gap-3 text-primary font-bold mb-6 text-xs tracking-widest">
                  {category && (
                    <Link
                      href={`/categories/${category.slug}`}
                      className="bg-primary/10 px-4 py-1.5 rounded-full uppercase hover:bg-primary/20 transition-colors"
                    >
                      {category.name}
                    </Link>
                  )}
                  {article.readingTimeMinutes && (
                    <>
                      <span className="text-muted-foreground/30">•</span>
                      <span className="text-muted-foreground">
                        {t("readingTime", { minutes: article.readingTimeMinutes })}
                      </span>
                    </>
                  )}
                </div>
              </FadeInUp>

              {/* Title */}
              <FadeInUp delay={0.1}>
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight mb-8 leading-tight text-lamp pb-2.5 font-heading">
                  {article.title}
                </h1>
              </FadeInUp>

              {/* Author Meta */}
              <FadeInUp delay={0.15}>
                <div className="flex items-center justify-between gap-4 py-6 border-y border-border/40">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
                      <UserIcon size={18} />
                    </div>
                    <div>
                      <div className="font-bold text-sm text-foreground">{article.author.name}</div>
                      {article.publishedAt && (
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-0.5">
                          <Calendar size={12} />
                          <time role="time" dateTime={article.publishedAt}>
                            {formatDate(article.publishedAt, locale as "ar" | "en")}
                          </time>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <div className="flex items-center gap-1.5 opacity-90" title={t("viewsLabel")}>
                      <Eye className="size-4 text-primary/60" />
                      <span className="font-medium text-foreground">{article.viewCount}</span>
                    </div>
                    <BookmarkButton articleId={article.id} />
                    <ArticleQuickShare article={shareArticle} variant="header" />
                  </div>
                </div>
              </FadeInUp>
            </header>

            {/* Featured Image */}
            <FadeInUp delay={0.2}>
              <div className="featured-image-container relative aspect-video w-full bg-accent/20 rounded-3xl mb-12 overflow-hidden border border-border/40">
                <Image
                  src={article.cover?.url ?? "/images/article-fallback.webp"}
                  alt={article.cover?.alt ?? article.title ?? ""}
                  fill
                  className="object-cover"
                  priority
                />
              </div>
            </FadeInUp>

            {/* Article content */}
            <FadeInUp delay={0.25}>
              <div
                className="prose prose-lg dark:prose-invert max-w-none prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-strong:text-foreground prose-blockquote:border-r-primary prose-blockquote:border-r-4 transition-all duration-300 mt-8"
                dangerouslySetInnerHTML={{ __html: article.content ?? "" }}
              />
            </FadeInUp>
          </article>

          {/* Comments section Scrolling target */}
          <div id="comments-section" className="scroll-mt-24" />

          <FadeInUp delay={0.3}>
            <CommentThread articleId={article.id} />
          </FadeInUp>

          {/* Suggested articles list (Desktop bottom content or compact representation) */}
          {moreInCategory.length > 0 && (
            <FadeInUp delay={0.35}>
              <section className="mt-16 border-t border-border pt-10 lg:hidden">
                <div className="heading mb-8">
                  <h2 className="text-2xl font-bold font-heading">
                    {t("moreInCategory")}
                  </h2>
                </div>
                <StaggerContainer delay={0.1} selector=".group">
                  <ArticleGrid articles={moreInCategory} emptyTitle="" />
                </StaggerContainer>
              </section>
            </FadeInUp>
          )}

          {/* Bottom Back Button */}
          <FadeInUp delay={0.35}>
            <div className="mt-20 pt-12 border-t border-border/50">
              <Link
                href={category ? `/categories/${category.slug}` : "/articles"}
                className="inline-flex items-center justify-center rounded-full border border-border bg-background hover:bg-accent/40 text-muted-foreground hover:text-primary transition-all h-11 px-8 text-sm font-medium gap-2 group"
              >
                <ArrowLeft size={16} className="me-2 rtl:rotate-180 group-hover:-translate-x-1 transition-transform" />
                <span>{backText}</span>
              </Link>
            </div>
          </FadeInUp>
        </div>

        {/* Aside Sidebar Area (Right side in LTR, Left side in RTL) */}
        <aside className="lg:col-span-4 flex flex-col gap-6 lg:gap-8">
          <ArticleInteractionCard views={article.viewCount} articleId={article.id} />

          <AuthorCard 
            name={article.author.name}
            bio={t("authorBioDefault")}
            location={t("authorLocation")}
            articlesCount={12}
          />

          <AdCard label={t("sidebar.furnitureAd")} />

          {moreInCategory.length > 0 && (
            <LatestArticlesCard 
              title={t("moreInCategory")}
              articles={moreInCategory.map((a) => ({
                title: a.title ?? "",
                date: a.publishedAt ? formatDate(a.publishedAt, locale as "ar" | "en") : "",
                href: `/articles/${a.slug}`,
                views: a.viewCount
              }))}
              viewAllHref={category ? `/categories/${category.slug}` : "/articles"}
            />
          )}

          <SocialShareCard article={shareArticle} />

          <AdCard label={t("sidebar.promoAd")} />
        </aside>

      </div>

      {/* Mobile Floating Quick Share */}
      <ArticleQuickShare article={shareArticle} variant="floating" />
    </div>
  );
}