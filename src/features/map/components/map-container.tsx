"use client";
import { Suspense, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { Compass } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import type { Locale } from "@/types/api/enums";
import { usePlaces } from "@/features/places/hooks/use-places";
import { usePlaceCategories } from "@/features/places/hooks/use-place-categories";

const MapViewClient = dynamic(() => import("./map-view"), {
  ssr: false,
  loading: () => <MapSkeleton />,
});

function MapSkeleton() {
  const t = useTranslations("map");

  return (
    <div className="relative flex size-full min-h-[500px] items-center justify-center bg-muted/40 overflow-hidden">
      {/* Shimmering pulse background */}
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-primary/5 to-transparent animate-pulse" />

      <div className="relative flex flex-col items-center gap-3 text-muted-foreground">
        <div className="flex size-14 items-center justify-center rounded-2xl bg-background/70 shadow-none backdrop-blur-xl border border-white/20 dark:border-white/10">
          <Compass className="size-7 text-primary animate-spin" />
        </div>
        <span className="text-xs font-bold text-foreground">{t("loadingMap")}</span>
      </div>
    </div>
  );
}

export function MapContainer({ className }: { className?: string }) {
  const uiLocale = useLocale();
  const locale = uiLocale.toUpperCase() as Locale;

  const [selectedCategoryId, setSelectedCategoryId] = useState<string | undefined>();

  // Fetch categories
  const { data: categoriesData } = usePlaceCategories(locale);
  const categories = categoriesData?.items || [];

  // Fetch places
  const queryParams = useMemo(
    () => ({
      locale,
      categoryId: selectedCategoryId,
      limit: 100,
    }),
    [locale, selectedCategoryId],
  );

  const { data: placesData } = usePlaces(queryParams);
  const places = placesData?.items || [];
  const totalCount = placesData?.total || places.length;

  return (
    <div className={`relative size-full ${className || ""}`}>
      <Suspense fallback={<MapSkeleton />}>
        <MapViewClient
          places={places}
          categories={categories}
          selectedCategoryId={selectedCategoryId}
          onSelectCategory={setSelectedCategoryId}
          totalCount={totalCount}
        />
      </Suspense>
    </div>
  );
}
