import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { getArticles } from "@/lib/api/articles";
import { getCategories } from "@/lib/api/categories";
import { ArticleGrid } from "@/features/articles/components/article-grid";
import { ArticleListCompact } from "@/features/articles/components/article-list-compact";
import { CategoryPillRow } from "@/features/categories/components/category-pill-row";
import { HeroSection } from "@/features/articles/components/hero-section";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import type { Locale } from "@/types/api/enums";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const apiLocale = locale.toUpperCase() as Locale;
  const t = await getTranslations();

  // Parallel fetch — no artificial waterfall. §39.6 has no isFeatured filter,
  // so "hero = newest", and the rest of the page is one honest Latest grid
  // (see plan §18 correction for M5 — isFeatured isn't on ArticleFlatView).
  const [latest, popular, categories] = await Promise.all([
    getArticles({ sort: "newest", limit: 9, locale: apiLocale }),
    getArticles({ sort: "mostViewed", limit: 5, locale: apiLocale }),
    getCategories({ locale: apiLocale, limit: 8 }),
  ]);

  const [hero, ...rest] = latest.items;

  return (
    <div className="space-y-16 py-8">
      {hero && <HeroSection article={hero} />}

      <section>
        <h2 className="mb-6 text-2xl font-bold">{t("home.latest.title")}</h2>
        <ArticleGrid articles={rest} emptyTitle={t("articles.empty.title")} />
        <div className="mt-6 text-center">
          <Link href="/articles" className="text-primary hover:underline">
            {t("home.latest.seeAll")}
          </Link>
        </div>
      </section>

      <section>
        <h2 className="mb-6 text-2xl font-bold">{t("home.popular.title")}</h2>
        <ArticleListCompact articles={popular.items} />
      </section>

      <section>
        <h2 className="mb-6 text-2xl font-bold">{t("home.categories.title")}</h2>
        <CategoryPillRow categories={categories.items} />
      </section>
    </div>
  );
}