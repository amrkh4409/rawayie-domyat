import type { MetadataRoute } from "next";

import { getArticles } from "@/lib/api/articles";
import { getCategories } from "@/lib/api/categories";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://rawayadomyat.com";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [
    { url: SITE_URL, alternates: { languages: { en: `${SITE_URL}/en` } } },
  ];

  // Page through the whole public catalog; a missing totalPages (backend may
  // omit it) short-circuits after the first page instead of looping forever.
  let page = 1;
  while (true) {
    const { items, totalPages } = await getArticles({
      page,
      limit: 100,
      sort: "newest",
    });
    for (const article of items) {
      entries.push({
        url: `${SITE_URL}/articles/${article.slug}`,
        lastModified: article.publishedAt ?? undefined,
        alternates: {
          languages: { en: `${SITE_URL}/en/articles/${article.slug}` },
        },
      });
    }
    if (!totalPages || page >= totalPages) break;
    page++;
  }

  const categories = await getCategories({ limit: 100 });
  for (const c of categories.items) {
    entries.push({
      url: `${SITE_URL}/categories/${c.slug}`,
      alternates: {
        languages: { en: `${SITE_URL}/en/categories/${c.slug}` },
      },
    });
  }

  return entries;
}