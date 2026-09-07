import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { StudioShell } from "@/features/studio/components/studio-shell";
import { StudioMediaLibrary } from "@/features/media/components/studio-media-library";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("studio.nav");
  return { title: t("media") };
}

/**
 * /studio/media — Author Media Studio.
 * Scoped to author's uploads (GET /media/mine) with drag-and-drop uploader,
 * real-time upload progress, search, lightbox inspector, and delete dialog.
 */
export default function StudioMediaPage() {
  return (
    <StudioShell>
      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
        <Suspense fallback={null}>
          <StudioMediaLibrary />
        </Suspense>
      </div>
    </StudioShell>
  );
}