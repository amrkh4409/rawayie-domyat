"use client";

import { useQuery } from "@tanstack/react-query";
import { getPlaceBySlug, getPlaces } from "@/lib/api/places";
import type { PublicPlaceListParams } from "@/types/api/place";
import type { Locale } from "@/types/api/enums";

export function usePlaces(params: PublicPlaceListParams = {}) {
  return useQuery({
    queryKey: ["places", params],
    queryFn: () => getPlaces(params),
    staleTime: 60 * 1000,
  });
}

export function usePlace(slug: string, locale?: Locale) {
  return useQuery({
    queryKey: ["places", "detail", slug, locale],
    queryFn: () => getPlaceBySlug(slug, locale),
    enabled: Boolean(slug),
    staleTime: 60 * 1000,
  });
}
