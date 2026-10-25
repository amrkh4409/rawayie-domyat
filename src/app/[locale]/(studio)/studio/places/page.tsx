import { Suspense } from "react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getTranslations } from "next-intl/server";

import { StudioShell } from "@/features/studio/components/studio-shell";
import { StudioPlacesManager } from "@/features/places/components/studio-places-manager";
import { getPlaces } from "@/lib/api/places";
import { getPlaceCategories } from "@/lib/api/place-categories";
import type { Locale } from "@/types/api/enums";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("studio.nav");
  return { title: t("places") };
}

export default async function StudioPlacesPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams?: Promise<{ category?: string }>;
}) {
  const { locale } = await params;
  const { category } = (await searchParams) || {};
  const cookieStore = await cookies();
  const apiLocale = locale.toUpperCase() as Locale;

  const [placesRes, categoriesRes] = await Promise.all([
    getPlaces(
      { limit: 100, locale: apiLocale },
      { cookie: cookieStore.toString() },
    ).catch(() => ({ items: [], page: 1, limit: 100 })),
    getPlaceCategories({ limit: 100, locale: apiLocale }).catch(() => ({
      items: [],
      page: 1,
      limit: 100,
    })),
  ]);

  return (
    <StudioShell>
      <Suspense fallback={<div className="p-8 text-center text-sm text-muted-foreground animate-pulse">جاري تحميل الأماكن...</div>}>
        <StudioPlacesManager
          initialPlaces={placesRes.items}
          categories={categoriesRes.items}
          initialCategory={category}
        />
      </Suspense>
    </StudioShell>
  );
}
