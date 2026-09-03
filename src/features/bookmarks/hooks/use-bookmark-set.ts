"use client";

import { useQuery } from "@tanstack/react-query";
import { getBookmarks } from "@/lib/api/bookmarks";
import { useSession } from "@/providers/session-provider";

/**
 * Fetch the user's bookmark id-set ONCE and cache it (§22). Card state is
 * derived from this Map (articleId -> bookmarkId) instead of a per-card
 * refetch; the map's value doubles as the bookmark id for DELETE.
 *
 * FLAG (§39-style scale stopgap): the limit: 100 ceiling means a user with
 * >100 bookmarks won't have every bookmark reflected in card state — the
 * map is a bounded snapshot. If large bookmark sets become a real issue,
 * a dedicated lightweight "is this article bookmarked" check endpoint is a
 * natural backend follow-up.
 */
export function useBookmarkSet() {
  const { user } = useSession();

  const { data } = useQuery({
    queryKey: ["bookmarks", "set"],
    queryFn: () => getBookmarks({ limit: 100 }),
    enabled: !!user,
    staleTime: 30_000,
  });

  const map = new Map(data?.items.map((b) => [b.articleId, b.id]) ?? []);
  return map; // articleId -> bookmarkId
}
