import { apiFetch } from "@/lib/api/client";
import type {
  AdminSettingsResponse,
  CommunityGroup,
  CreateCommunityGroupInput,
  PublicSettingsResponse,
  SocialLink,
  UpdateCommunityGroupInput,
  UpdateSettingsInput,
  UpsertSocialLinksInput,
} from "@/types/api/settings";

/**
 * Fetch public community groups, social links, and public settings
 */
export async function getPublicSettings(
  serverHeaders?: Record<string, string>,
): Promise<PublicSettingsResponse> {
  return apiFetch<PublicSettingsResponse>("/settings/public", {
    headers: serverHeaders,
  });
}

/**
 * Fetch all settings, community groups, and social links for Admin
 */
export async function getAdminSettings(): Promise<AdminSettingsResponse> {
  return apiFetch<AdminSettingsResponse>("/settings/admin");
}

/**
 * Update site settings map (e.g. registration modal toggle)
 */
export async function updateAdminSettings(
  input: UpdateSettingsInput,
): Promise<Record<string, any>> {
  return apiFetch<Record<string, any>>("/settings/admin", {
    method: "PATCH",
    body: input,
  });
}

/**
 * Create a new community group
 */
export async function createCommunityGroup(
  input: CreateCommunityGroupInput,
): Promise<CommunityGroup> {
  return apiFetch<CommunityGroup>("/settings/admin/community-groups", {
    method: "POST",
    body: input,
  });
}

/**
 * Update an existing community group
 */
export async function updateCommunityGroup(
  id: string,
  input: UpdateCommunityGroupInput,
): Promise<CommunityGroup> {
  return apiFetch<CommunityGroup>(`/settings/admin/community-groups/${id}`, {
    method: "PATCH",
    body: input,
  });
}

/**
 * Delete a community group
 */
export async function deleteCommunityGroup(
  id: string,
): Promise<{ success: boolean }> {
  return apiFetch<{ success: boolean }>(
    `/settings/admin/community-groups/${id}`,
    {
      method: "DELETE",
    },
  );
}

/**
 * Upsert social links batch
 */
export async function upsertSocialLinks(
  input: UpsertSocialLinksInput,
): Promise<SocialLink[]> {
  return apiFetch<SocialLink[]>("/settings/admin/social-links", {
    method: "PUT",
    body: input,
  });
}

/**
 * Delete a social link
 */
export async function deleteSocialLink(
  id: string,
): Promise<{ success: boolean }> {
  return apiFetch<{ success: boolean }>(`/settings/admin/social-links/${id}`, {
    method: "DELETE",
  });
}

