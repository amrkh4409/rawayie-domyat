import { apiFetch } from "@/lib/api/client";
import { normalizeList } from "@/lib/api/normalize";
import type { NormalizedList, PaginatedStyleA } from "@/types/api/envelopes";
import type { BookmarkView } from "@/types/api/bookmark";

export function addBookmark(articleId: string) {
  return apiFetch<BookmarkView>("/bookmarks", {
    method: "POST",
    body: { articleId },
  });
}

/**
 * Server Components must forward the incoming request's Cookie header —
 * fetch() on the server has no cookie jar (mirrors getMyArticles).
 */
export async function getBookmarks(
  params: { page?: number; limit?: number } = {},
  serverHeaders?: Record<string, string>,
): Promise<NormalizedList<BookmarkView>> {
  const page = await apiFetch<PaginatedStyleA<BookmarkView>>("/bookmarks", {
    query: params,
    headers: serverHeaders,
  });

  return normalizeList(page);
}

/**
 * §39.4 — this delete returns 200 WITH a body (not 204) unlike every other
 * delete; the envelope unwrap handles it, just don't expect emptiness.
 */
export function removeBookmark(id: string) {
  return apiFetch<unknown>(`/bookmarks/${id}`, { method: "DELETE" });
}
