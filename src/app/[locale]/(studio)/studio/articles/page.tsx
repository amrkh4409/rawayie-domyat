import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getTranslations } from "next-intl/server";
import { StudioShell } from "@/features/studio/components/studio-shell";
import { StudioArticlesManager } from "@/features/studio/components/studio-articles-manager";
import { getMyArticles } from "@/lib/api/articles";
import type { ArticleFlatView } from "@/types/api/article";

const PAGE_SIZE = 24;

function resolvePage(raw: string | undefined): number {
  const n = Number(raw);
  return Number.isFinite(n) && n >= 1 ? Math.floor(n) : 1;
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("studio.nav");
  return { title: t("articles") };
}

/**
 * /studio/articles — Author Articles Management Dashboard.
 * Features search, status tabs, grid/table view modes, and quick actions.
 */
export default async function MyArticlesPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const sp = await searchParams;
  const cookieStore = await cookies();
  const page = resolvePage(sp.page);

  let articles: ArticleFlatView[] = [];
  let total = 0;
  let totalPages = 1;

  try {
    const result = await getMyArticles(
      { page, limit: PAGE_SIZE },
      { cookie: cookieStore.toString() },
    );
    articles = result.items || [];
    total = result.total || articles.length;
    totalPages = result.totalPages || 1;
  } catch {
    // Graceful fallback on auth / network issue
  }

  return (
    <StudioShell>
      <StudioArticlesManager
        articles={articles}
        total={total}
        page={page}
        totalPages={totalPages}
      />
    </StudioShell>
  );
}