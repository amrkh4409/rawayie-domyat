"use client";

import { useState } from "react";
import { Share2 } from "lucide-react";
import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";
import { ArticleShareDialog } from "./article-share-dialog";

export interface ArticleQuickShareProps {
  article: {
    title: string;
    excerpt?: string | null;
    slug: string;
    authorName?: string;
    categoryName?: string;
  };
  variant?: "header" | "floating";
  className?: string;
}

export function ArticleQuickShare({
  article,
  variant = "header",
  className,
}: ArticleQuickShareProps) {
  const [open, setOpen] = useState(false);
  const t = useTranslations("articles.detail.share");

  if (variant === "floating") {
    return (
      <>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={cn(
            "lg:hidden fixed bottom-6 end-6 z-40 flex items-center gap-2 px-4 py-2.5 rounded-full bg-primary text-primary-foreground font-bold text-xs border border-primary/40 hover:opacity-95 active:scale-95 transition-all cursor-pointer",
            className
          )}
          aria-label={t("quickShareTooltip")}
        >
          <Share2 className="size-4" />
          <span>{t("floatingShare")}</span>
        </button>

        <ArticleShareDialog
          open={open}
          onOpenChange={setOpen}
          article={article}
        />
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "size-9 sm:size-10 rounded-full border border-border/70 bg-card hover:border-primary/50 hover:bg-primary/5 text-muted-foreground hover:text-primary flex items-center justify-center transition-all cursor-pointer",
          className
        )}
        title={t("quickShareTooltip")}
        aria-label={t("quickShareTooltip")}
      >
        <Share2 className="size-4" />
      </button>

      <ArticleShareDialog
        open={open}
        onOpenChange={setOpen}
        article={article}
      />
    </>
  );
}

