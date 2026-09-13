import { apiFetch } from "@/lib/api/client";
import { normalizeList } from "@/lib/api/normalize";
import type {
  CreatePlaceCategoryBody,
  PlaceCategoryAdminView,
  PlaceCategoryView,
  UpdatePlaceCategoryBody,
} from "@/types/api/place-category";
import type { Locale } from "@/types/api/enums";
import type {
  NormalizedList,
  PaginatedStyleA,
} from "@/types/api/envelopes";

export async function getPlaceCategories(
  params: { locale?: Locale; page?: number; limit?: number; parentId?: string } = {},
): Promise<NormalizedList<PlaceCategoryView>> {
  const page = await apiFetch<PaginatedStyleA<PlaceCategoryView>>(
    "/place-categories",
    {
      query: params as Record<string, string | number | undefined>,
    },
  );

  return normalizeList(page);
}

export function getPlaceCategoryBySlug(slug: string, locale?: Locale) {
  return apiFetch<PlaceCategoryView>(`/place-categories/${slug}`, {
    query: locale ? { locale } : undefined,
  });
}

export async function getAdminPlaceCategories(
  params: { page?: number; limit?: number } = {},
): Promise<NormalizedList<PlaceCategoryAdminView>> {
  const page = await apiFetch<PaginatedStyleA<PlaceCategoryAdminView>>(
    "/place-categories",
    {
      query: { ...params, locale: "ALL" },
    },
  );

  return normalizeList(page);
}

export function createPlaceCategory(body: CreatePlaceCategoryBody) {
  return apiFetch<PlaceCategoryAdminView>("/place-categories", {
    method: "POST",
    body,
  });
}

export function updatePlaceCategory(id: string, body: UpdatePlaceCategoryBody) {
  return apiFetch<PlaceCategoryAdminView>(`/place-categories/${id}`, {
    method: "PATCH",
    body,
  });
}

export function deletePlaceCategory(id: string) {
  return apiFetch<void>(`/place-categories/${id}`, { method: "DELETE" });
}
