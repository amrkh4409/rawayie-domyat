"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createCommunityGroup,
  deleteCommunityGroup,
  deleteSocialLink,
  getAdminSettings,
  getPublicSettings,
  updateAdminSettings,
  updateCommunityGroup,
  upsertSocialLinks,
} from "@/lib/api/settings";
import type {
  CreateCommunityGroupInput,
  UpdateCommunityGroupInput,
  UpdateSettingsInput,
  UpsertSocialLinksInput,
} from "@/types/api/settings";

export const SETTINGS_QUERY_KEYS = {
  public: ["public-settings"] as const,
  admin: ["admin-settings"] as const,
};

export function usePublicSettings() {
  return useQuery({
    queryKey: SETTINGS_QUERY_KEYS.public,
    queryFn: () => getPublicSettings(),
    staleTime: 5 * 60 * 1000,
  });
}

export function useAdminSettings() {
  return useQuery({
    queryKey: SETTINGS_QUERY_KEYS.admin,
    queryFn: () => getAdminSettings(),
  });
}

export function useUpdateAdminSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateSettingsInput) => updateAdminSettings(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: SETTINGS_QUERY_KEYS.admin });
      queryClient.invalidateQueries({ queryKey: SETTINGS_QUERY_KEYS.public });
    },
  });
}

export function useCreateCommunityGroup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateCommunityGroupInput) => createCommunityGroup(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: SETTINGS_QUERY_KEYS.admin });
      queryClient.invalidateQueries({ queryKey: SETTINGS_QUERY_KEYS.public });
    },
  });
}

export function useUpdateCommunityGroup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateCommunityGroupInput }) =>
      updateCommunityGroup(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: SETTINGS_QUERY_KEYS.admin });
      queryClient.invalidateQueries({ queryKey: SETTINGS_QUERY_KEYS.public });
    },
  });
}

export function useDeleteCommunityGroup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteCommunityGroup(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: SETTINGS_QUERY_KEYS.admin });
      queryClient.invalidateQueries({ queryKey: SETTINGS_QUERY_KEYS.public });
    },
  });
}

export function useUpsertSocialLinks() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpsertSocialLinksInput) => upsertSocialLinks(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: SETTINGS_QUERY_KEYS.admin });
      queryClient.invalidateQueries({ queryKey: SETTINGS_QUERY_KEYS.public });
    },
  });
}

export function useDeleteSocialLink() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteSocialLink(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: SETTINGS_QUERY_KEYS.admin });
      queryClient.invalidateQueries({ queryKey: SETTINGS_QUERY_KEYS.public });
    },
  });
}

