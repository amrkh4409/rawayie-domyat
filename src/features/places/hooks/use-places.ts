"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createPlace,
  deletePlace,
  getPlaceBySlug,
  getPlaces,
  updatePlace,
} from "@/lib/api/places";
import type {
  CreatePlaceBody,
  PublicPlaceListParams,
  UpdatePlaceBody,
} from "@/types/api/place";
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

export function useCreatePlace() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CreatePlaceBody) => createPlace(body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["places"] });
    },
  });
}

export function useUpdatePlace() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: UpdatePlaceBody }) =>
      updatePlace(id, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["places"] });
    },
  });
}

export function useDeletePlace() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deletePlace(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["places"] });
    },
  });
}

