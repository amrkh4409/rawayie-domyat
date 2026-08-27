/** Wire envelopes from backend contract §3 — plan §12. */

export interface ApiSuccessEnvelope<T> {
  success: true;
  data: T;
  timestamp: string;
}

export interface ApiErrorBody {
  statusCode: number;
  message: string;
  error: string;
  path: string;
  timestamp: string;
}

/** Style A — `{ data, meta }` (e.g. GET /articles). */
export interface PaginatedStyleA<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    unreadCount?: number;
  };
}

/** Style B — flat `{ items, total, ... }`. */
export interface PaginatedStyleB<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/**
 * Normalized shape every list-rendering component consumes — resource modules
 * map Style A/B/bare-array onto this so callers never branch on the style.
 * Bare-array endpoints (comment thread, audit log) leave total/totalPages
 * undefined since the backend provides no meta.
 */
export interface NormalizedList<T> {
  items: T[];
  page: number;
  limit: number;
  total?: number;
  totalPages?: number;
  unreadCount?: number;
}
