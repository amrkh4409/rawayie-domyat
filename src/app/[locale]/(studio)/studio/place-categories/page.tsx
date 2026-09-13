"use client";

import { useQuery } from "@tanstack/react-query";
import { useLocale } from "next-intl";

import { StudioShell } from "@/features/studio/components/studio-shell";
import { StudioPlaceCategoriesManager } from "@/features/places/components/studio-place-categories-manager";
import { getPlaceCategories } from "@/lib/api/place-categories";
import type { Locale } from "@/types/api/enums";

export default function StudioPlaceCategoriesPage() {
  const locale = useLocale();
  const apiLocale = locale.toUpperCase() as Locale;

  const { data: categoriesData } = useQuery({
    queryKey: ["place-categories", apiLocale],
    queryFn: () => getPlaceCategories({ locale: apiLocale, limit: 100 }),
  });

  return (
    <StudioShell>
      <StudioPlaceCategoriesManager
        initialCategories={categoriesData?.items || []}
      />
    </StudioShell>
  );
}
