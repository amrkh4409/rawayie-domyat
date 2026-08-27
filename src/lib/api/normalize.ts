import type {
  NormalizedList,
  PaginatedStyleA,
  PaginatedStyleB,
} from "@/types/api/envelopes";

function isStyleA<T>(value: unknown): value is PaginatedStyleA<T> {
  return (
    typeof value === "object" &&
    value !== null &&
    "data" in value &&
    "meta" in value &&
    Array.isArray((value as PaginatedStyleA<T>).data)
  );
}

function isStyleB<T>(value: unknown): value is PaginatedStyleB<T> {
  return (
    typeof value === "object" &&
    value !== null &&
    "items" in value &&
    Array.isArray((value as PaginatedStyleB<T>).items) &&
    "totalPages" in value
  );
}

/**
 * Maps the backend's inconsistent list shapes onto one NormalizedList
 * (§10.2):
 * - Style A `{ data, meta }`
 * - Style B flat `{ items, total, ... }`
 * - Bare array (comment thread, audit log — §39.10): total/totalPages stay
 *   undefined so consumers fall back to load-more behavior.
 */
export function normalizeList<T>(
  payload: PaginatedStyleA<T> | PaginatedStyleB<T> | T[],
  fallbackLimit = 20,
): NormalizedList<T> {
  if (Array.isArray(payload)) {
    return {
      items: payload,
      page: 1,
      limit: fallbackLimit,
      total: undefined,
      totalPages: undefined,
    };
  }

  if (isStyleA<T>(payload)) {
    return {
      items: payload.data,
      page: payload.meta.page,
      limit: payload.meta.limit,
      total: payload.meta.total,
      totalPages: payload.meta.totalPages,
      unreadCount: payload.meta.unreadCount,
    };
  }

  if (isStyleB<T>(payload)) {
    return {
      items: payload.items,
      page: payload.page,
      limit: payload.limit,
      total: payload.total,
      totalPages: payload.totalPages,
    };
  }

  // Unknown shape — fail loud rather than rendering an empty list silently.
  throw new Error("normalizeList: unrecognized pagination envelope");
}
