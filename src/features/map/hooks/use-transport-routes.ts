"use client";

import { useQuery } from "@tanstack/react-query";
import { getHubRoutes, getTransportRoute, getTransportRoutes } from "@/lib/api/transport";
import type { QueryTransportRoutesParams } from "@/types/api/transport";
import type { Locale } from "@/types/api/enums";

export function useTransportRoutes(params: QueryTransportRoutesParams = {}) {
  return useQuery({
    queryKey: ["transport", "routes", params],
    queryFn: () => getTransportRoutes(params),
    staleTime: 60 * 1000,
  });
}

export function useHubRoutes(hubSlugOrId?: string | null, locale?: Locale | string) {
  return useQuery({
    queryKey: ["transport", "hub-routes", hubSlugOrId, locale],
    queryFn: () => getHubRoutes(hubSlugOrId!, locale),
    enabled: Boolean(hubSlugOrId),
    staleTime: 60 * 1000,
  });
}

export function useTransportRouteDetail(slugOrId?: string | null, locale?: Locale | string) {
  return useQuery({
    queryKey: ["transport", "route-detail", slugOrId, locale],
    queryFn: () => getTransportRoute(slugOrId!, locale),
    enabled: Boolean(slugOrId),
    staleTime: 60 * 1000,
  });
}
