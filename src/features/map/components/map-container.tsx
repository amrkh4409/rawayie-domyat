"use client";
import { Suspense, useCallback, useMemo } from "react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { Compass } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { usePathname, useRouter } from "@/i18n/navigation";
import type { Locale } from "@/types/api/enums";
import { usePlaces } from "@/features/places/hooks/use-places";
import { usePlaceCategories } from "@/features/places/hooks/use-place-categories";
import type { MapShowcaseCommand } from "./map-view";

const MapViewClient = dynamic(() => import("./map-view"), {
  ssr: false,
  loading: () => <MapSkeleton />,
});

export function MapSkeleton() {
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

export interface MapContainerProps {
  className?: string;
  showcaseMode?: boolean;
  externalCommand?: MapShowcaseCommand | null;
  onUserInteraction?: (type: "pan" | "zoom" | "marker" | "filter" | "search" | "style") => void;
  overrideCategoryId?: string;
  onSelectCategoryOverride?: (categoryId?: string) => void;
}

function MapContainerInner({
  className,
  showcaseMode = false,
  externalCommand,
  onUserInteraction,
  overrideCategoryId,
  onSelectCategoryOverride,
}: MapContainerProps) {
  const uiLocale = useLocale();
  const locale = uiLocale.toUpperCase() as Locale;

  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const categoryParam = overrideCategoryId !== undefined
    ? overrideCategoryId
    : (searchParams.get("category")?.trim() || undefined);

  // Fetch categories
  const { data: categoriesData } = usePlaceCategories(locale);
  const categories = useMemo(() => categoriesData?.items || [], [categoriesData?.items]);

  // Match category by slug or id
  const matchedCategory = useMemo(() => {
    if (!categoryParam) return undefined;
    return categories.find(
      (cat) => cat.slug === categoryParam || cat.id === categoryParam,
    );
  }, [categories, categoryParam]);

  // Compute grand total places from categories
  const grandTotalPlaces = useMemo(
    () => categories.reduce((sum, cat) => sum + (cat.placeCount || 0), 0),
    [categories],
  );

  // If a category is specified, use its id (if matched) or the param directly
  const queryCategoryId = matchedCategory?.id || categoryParam;

  // Fetch places
  const queryParams = useMemo(
    () => ({
      locale,
      categoryId: queryCategoryId,
      limit: 100,
    }),
    [locale, queryCategoryId],
  );

  const { data: placesData } = usePlaces(queryParams);
  const places = placesData?.items || [];
  const totalCount = grandTotalPlaces > 0 ? grandTotalPlaces : (placesData?.total || places.length);

  const handleSelectCategory = useCallback(
    (slugOrId?: string) => {
      if (onSelectCategoryOverride) {
        onSelectCategoryOverride(slugOrId);
        return;
      }
      const params = new URLSearchParams(searchParams.toString());
      if (slugOrId) {
        const target = categories.find(
          (c) => c.id === slugOrId || c.slug === slugOrId,
        );
        params.set("category", target?.slug || slugOrId);
      } else {
        params.delete("category");
      }
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [categories, pathname, router, searchParams, onSelectCategoryOverride],
  );

  return (
    <div className={`relative size-full ${className || ""}`}>
      <MapViewClient
        places={places}
        categories={categories}
        selectedCategoryId={matchedCategory?.slug || matchedCategory?.id || categoryParam}
        onSelectCategory={handleSelectCategory}
        totalCount={totalCount}
        showcaseMode={showcaseMode}
        externalCommand={externalCommand}
        onUserInteraction={onUserInteraction}
      />
    </div>
  );
}

export function MapContainer(props: MapContainerProps) {
  return (
    <Suspense fallback={<MapSkeleton />}>
      <MapContainerInner {...props} />
    </Suspense>
  );
}
