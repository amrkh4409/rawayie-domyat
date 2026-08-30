import { apiFetch } from "@/lib/api/client";
import { normalizeList } from "@/lib/api/normalize";
import type {
  NormalizedList,
  PaginatedStyleB,
} from "@/types/api/envelopes";
import type { CreateTagBody, TagAdminView, TagView } from "@/types/api/tag";
import type { Locale } from "@/types/api/enums";

/** Style-B envelope (categories/tags/users share it). */
export async function getTags(
  params: { search?: string; locale?: Locale; page?: number; limit?: number } = {},
): Promise<NormalizedList<TagView>> {
  const page = await apiFetch<PaginatedStyleB<TagView>>("/tags", {
    query: params as Record<string, string | number | undefined>,
  });

  return normalizeList(page);
}

/**
 * Create-or-return-existing per backend contract; slug is derived server-side,
 * so the body carries translations only. Always answers 201 (§14).
 */
export function createTag(body: CreateTagBody) {
  return apiFetch<TagAdminView>("/tags", { method: "POST", body });
}

export function deleteTag(id: string) {
  return apiFetch<void>(`/tags/${id}`, { method: "DELETE" });
}
