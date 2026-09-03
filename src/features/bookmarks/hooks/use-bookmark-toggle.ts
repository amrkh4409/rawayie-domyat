"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { addBookmark, removeBookmark } from "@/lib/api/bookmarks";
import { useBookmarkSet } from "./use-bookmark-set";
import { ApiError } from "@/lib/api/errors";
import { toast } from "sonner";
import type { BookmarkView } from "@/types/api/bookmark";

const BOOKMARKS_SET_KEY = ["bookmarks", "set"] as const;

type BookmarkSetShape = { items: BookmarkView[] };

type BookmarkUpdater = (old: BookmarkSetShape | undefined) => BookmarkSetShape;

function optimisticAdd(articleId: string, now: Date): BookmarkUpdater {
  return (old: BookmarkSetShape | undefined): BookmarkSetShape => ({
    items: [
      ...(old?.items ?? []),
      {
        id: "optimistic",
        articleId,
        createdAt: now.toISOString(),
        article: { id: articleId, slug: "", title: null },
      },
    ],
  });
}

function optimisticRemove(articleId: string): BookmarkUpdater {
  return (old: BookmarkSetShape | undefined): BookmarkSetShape => ({
    items: (old?.items ?? []).filter((b) => b.articleId !== articleId),
  });
}

/**
 * Optimistic bookmark toggle shared by the card-level BookmarkButton and the
 * article detail's interaction save button. Per §22: safe because the worst
 * case on failure is a revert + error toast. A 409 "already bookmarked" is a
 * success no-op (the desired end state is already true).
 */
export function useBookmarkToggle(articleId: string) {
  const t = useTranslations("bookmarks");
  const bookmarkSet = useBookmarkSet();
  const queryClient = useQueryClient();

  const bookmarkId = bookmarkSet.get(articleId);
  const isBookmarked = !!bookmarkId;

  const addMutation = useMutation({
    mutationFn: () => addBookmark(articleId),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: BOOKMARKS_SET_KEY });
      const previous = queryClient.getQueryData<BookmarkSetShape>([
        "bookmarks",
        "set",
      ]);
      queryClient.setQueryData<BookmarkSetShape>(
        ["bookmarks", "set"],
        optimisticAdd(articleId, new Date()),
      );
      return { previous };
    },
    onError: (err, _vars, context) => {
      // §22 — a 409 "already bookmarked" is treated as a success no-op.
      if (err instanceof ApiError && err.statusCode === 409) return;
      queryClient.setQueryData<BookmarkSetShape>(
        ["bookmarks", "set"],
        context?.previous,
      );
      toast.error(t("add"));
    },
    onSuccess: () => toast.success(t("added")),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: BOOKMARKS_SET_KEY }),
  });

  const removeMutation = useMutation({
    mutationFn: () => removeBookmark(bookmarkId!),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: BOOKMARKS_SET_KEY });
      const previous = queryClient.getQueryData<BookmarkSetShape>([
        "bookmarks",
        "set",
      ]);
      queryClient.setQueryData<BookmarkSetShape>(
        ["bookmarks", "set"],
        optimisticRemove(articleId),
      );
      return { previous };
    },
    onError: (_err, _vars, context) => {
      queryClient.setQueryData<BookmarkSetShape>(
        ["bookmarks", "set"],
        context?.previous,
      );
      toast.error(t("remove"));
    },
    onSuccess: () => toast.success(t("removed")),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: BOOKMARKS_SET_KEY }),
  });

  const isPending = addMutation.isPending || removeMutation.isPending;

  function toggle() {
    if (isBookmarked) removeMutation.mutate();
    else addMutation.mutate();
  }

  return { isBookmarked, isPending, toggle };
}
