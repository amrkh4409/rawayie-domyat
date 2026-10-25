import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { StudioShell } from "@/features/studio/components/studio-shell";
import { StudioPlaceCategoriesManager } from "@/features/places/components/studio-place-categories-manager";
import { getPlaceCategories } from "@/lib/api/place-categories";
import type { Locale } from "@/types/api/enums";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("studio.placeCategories");
  return { title: t("title") };
}

export default async function StudioPlaceCategoriesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const apiLocale = locale.toUpperCase() as Locale;

  const categoriesRes = await getPlaceCategories({
    locale: apiLocale,
    limit: 100,
  }).catch(() => ({
    items: [],
    page: 1,
    limit: 100,
  }));

  return (
    <StudioShell>
      <StudioPlaceCategoriesManager
        initialCategories={categoriesRes.items || []}
      />
    </StudioShell>
  );
}
