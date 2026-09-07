import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { AdminMediaManager } from "@/features/media/components/admin-media-manager";
import { ArticleCardSkeletonGrid } from "@/components/shared/skeletons";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin.nav");
  return { title: t("media") };
}

export default function AdminMediaPage() {
  return (
    <Suspense fallback={<ArticleCardSkeletonGrid count={8} />}>
      <AdminMediaManager />
    </Suspense>
  );
}
