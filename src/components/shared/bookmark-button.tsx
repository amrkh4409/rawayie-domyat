"use client";

import { Bookmark, BookmarkCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { useBookmarkToggle } from "@/features/bookmarks/hooks/use-bookmark-toggle";
import { useSession } from "@/providers/session-provider";

export function BookmarkButton({ articleId }: { articleId: string }) {
  const t = useTranslations("bookmarks");
  const { user } = useSession();
  const { isBookmarked, isPending, toggle } = useBookmarkToggle(articleId);

  if (!user) return null; // bookmarking requires a session — no button for guests

  return (
    <Button
      variant={isBookmarked ? "secondary" : "outline"}
      size="icon"
      aria-label={isBookmarked ? t("remove") : t("add")}
      onClick={toggle}
      disabled={isPending}
    >
      {isBookmarked ? (
        <BookmarkCheck className="size-4" />
      ) : (
        <Bookmark className="size-4" />
      )}
    </Button>
  );
}
