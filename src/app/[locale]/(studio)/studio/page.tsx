import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getTranslations } from "next-intl/server";
import { StudioShell } from "@/features/studio/components/studio-shell";
import { StudioDashboardOverview } from "@/features/studio/components/studio-dashboard-overview";
import { getMyArticles } from "@/lib/api/articles";
import { getMyMedia } from "@/lib/api/media";
import type { ArticleFlatView } from "@/types/api/article";
import type { MediaResponseDto } from "@/types/api/media";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("studio.nav");
  return { title: t("overview") };
}

/**
 * /studio — Author Control Room & Mini Dashboard.
 * Displays KPI statistics, recent articles and drafts, recent uploaded media,
 * and quick access to writing and publishing tools.
 */
export default async function StudioHubPage() {
  const cookieStore = await cookies();
  const serverHeaders = { cookie: cookieStore.toString() };

  let articles: ArticleFlatView[] = [];
  let totalArticles = 0;
  let mediaItems: MediaResponseDto[] = [];
  let totalMedia = 0;

  try {
    const articlesRes = await getMyArticles({ limit: 50 }, serverHeaders);
    articles = articlesRes.items || [];
    totalArticles = articlesRes.total || articles.length;
  } catch {
    // Graceful fallback if backend session or network blip occurs
  }

  try {
    const mediaRes = await getMyMedia({ limit: 12 }, serverHeaders);
    mediaItems = mediaRes.items || [];
    totalMedia = mediaRes.total || mediaItems.length;
  } catch {
    // Graceful fallback
  }

  return (
    <StudioShell>
      <StudioDashboardOverview
        articles={articles}
        totalArticles={totalArticles}
        mediaItems={mediaItems}
        totalMedia={totalMedia}
      />
    </StudioShell>
  );
}