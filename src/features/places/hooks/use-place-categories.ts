"use client";

import { useQuery } from "@tanstack/react-query";
import { getPlaceCategories, getPlaceCategoryBySlug } from "@/lib/api/place-categories";
import type { Locale } from "@/types/api/enums";

export function usePlaceCategories(locale?: Locale) {
  return useQuery({
    queryKey: ["place-categories", locale],
    queryFn: () => getPlaceCategories({ locale, limit: 100 }),
    staleTime: 5 * 60 * 1000,
  });
}

export function usePlaceCategory(slug: string, locale?: Locale) {
  return useQuery({
    queryKey: ["place-categories", "detail", slug, locale],
    queryFn: () => getPlaceCategoryBySlug(slug, locale),
    enabled: Boolean(slug),
    staleTime: 5 * 60 * 1000,
  });
}
