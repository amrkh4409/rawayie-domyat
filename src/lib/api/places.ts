import { apiFetch } from "@/lib/api/client";
import { normalizeList } from "@/lib/api/normalize";
import type {
  CreatePlaceBody,
  PlaceDetailView,
  PlaceFlatView,
  PlaceMediaInput,
  PlaceMediaView,
  PublicPlaceListParams,
  UpdatePlaceBody,
} from "@/types/api/place";
import type { Locale } from "@/types/api/enums";
import type {
  NormalizedList,
  PaginatedStyleA,
} from "@/types/api/envelopes";

/**
 * Public discovery feed for places. Supports spatial bounding box,
 * proximity distance ("near"), category filter, and text search.
 */
export async function getPlaces(
  params: PublicPlaceListParams = {},
  serverHeaders?: Record<string, string>,
): Promise<NormalizedList<PlaceFlatView>> {
  const page = await apiFetch<PaginatedStyleA<PlaceFlatView>>("/places", {
    query: params as Record<string, string | number | boolean | undefined>,
    headers: serverHeaders,
  });

  return normalizeList(page);
}

/**
 * Single place details with media gallery and structured opening hours.
 */
export function getPlaceBySlug(
  slug: string,
  locale?: Locale,
  serverHeaders?: Record<string, string>,
): Promise<PlaceDetailView> {
  return apiFetch<PlaceDetailView>(`/places/${slug}`, {
    query: locale ? { locale } : undefined,
    headers: serverHeaders,
  });
}

/**
 * Admin view of place with all translations.
 */
export function getAdminPlace(id: string): Promise<any> {
  return apiFetch<any>(`/places/admin/${id}`);
}

/**
 * Create a new place (EDITOR+).
 */
export function createPlace(body: CreatePlaceBody): Promise<any> {
  return apiFetch<any>("/places", {
    method: "POST",
    body,
  });
}

/**
 * Update an existing place (EDITOR+).
 */
export function updatePlace(id: string, body: UpdatePlaceBody): Promise<any> {
  return apiFetch<any>(`/places/${id}`, {
    method: "PATCH",
    body,
  });
}

/**
 * Soft delete a place (EDITOR+).
 */
export function deletePlace(id: string): Promise<void> {
  return apiFetch<void>(`/places/${id}`, {
    method: "DELETE",
  });
}

/**
 * Attach media to a place.
 */
export function addPlaceMedia(
  placeId: string,
  body: PlaceMediaInput,
): Promise<PlaceMediaView> {
  return apiFetch<PlaceMediaView>(`/places/${placeId}/media`, {
    method: "POST",
    body,
  });
}

/**
 * Remove media from a place.
 */
export function deletePlaceMedia(
  placeId: string,
  mediaId: string,
): Promise<void> {
  return apiFetch<void>(`/places/${placeId}/media/${mediaId}`, {
    method: "DELETE",
  });
}

/**
 * Reorder place media gallery items sequentially.
 */
export function reorderPlaceMedia(
  placeId: string,
  mediaIds: string[],
): Promise<{ success: boolean }> {
  return apiFetch<{ success: boolean }>(`/places/${placeId}/media/reorder`, {
    method: "PATCH",
    body: { mediaIds },
  });
}
