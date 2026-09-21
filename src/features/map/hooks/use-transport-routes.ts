"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createTransportRoute,
  deleteTransportRoute,
  getHubRoutes,
  getTransportRoute,
  getTransportRoutes,
  updateRouteStops,
  updateTransportRoute,
} from "@/lib/api/transport";
import type {
  CreateTransportRouteBody,
  QueryTransportRoutesParams,
  RouteStopInput,
  UpdateTransportRouteBody,
} from "@/types/api/transport";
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

export function useCreateTransportRoute() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateTransportRouteBody) => createTransportRoute(body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transport"] });
    },
  });
}

export function useUpdateTransportRoute() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: UpdateTransportRouteBody }) =>
      updateTransportRoute(id, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transport"] });
    },
  });
}

export function useDeleteTransportRoute() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteTransportRoute(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transport"] });
    },
  });
}

export function useUpdateRouteStops() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, stops }: { id: string; stops: RouteStopInput[] }) =>
      updateRouteStops(id, stops),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transport"] });
    },
  });
}

