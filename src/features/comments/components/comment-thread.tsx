"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { MessageSquareDashed, MessageSquare } from "lucide-react";
import { getArticleComments } from "@/lib/api/comments";
import { CommentNode } from "./comment-node";
import { CommentForm } from "./comment-form";
import { CommentThreadSkeleton } from "./comment-thread-skeleton";
import { ErrorState } from "@/components/shared/error-state";
import type { CommentNode as CommentNodeType } from "@/types/api/comment";

export function CommentThread({ articleId }: { articleId: string }) {
  const t = useTranslations("comments");

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["comments", articleId],
    queryFn: () => getArticleComments(articleId),
  });

  const totalCount = data ? countAll(data.items) : 0;

  return (
    <section className="mt-14 pt-8 border-t border-border/60">
      {/* Section Header */}
      <div className="flex items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-2.5">
          <span className="w-1.5 h-6 bg-primary rounded-full shrink-0" />
          <h2 className="text-xl sm:text-2xl font-bold font-heading text-foreground flex items-center gap-2.5">
            <span>
              {data ? t("count", { count: totalCount }) : t("title")}
            </span>
            {data && (
              <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-primary/10 text-primary border border-primary/20">
                {totalCount}
              </span>
            )}
          </h2>
        </div>

        <div className="hidden sm:flex items-center gap-1 text-muted-foreground/60 text-xs">
          <MessageSquare className="size-4" />
        </div>
      </div>

      {/* Form area */}
      <div className="mb-6">
        <CommentForm articleId={articleId} />
      </div>

      {/* Thread list */}
      <div className="space-y-3.5">
        {isLoading && <CommentThreadSkeleton />}
        {isError && <ErrorState onRetry={() => refetch()} />}
        {data && data.items.length === 0 && (
          <div className="border border-dashed border-border/70 bg-accent/15 dark:bg-accent/10 rounded-xl p-8 text-center flex flex-col items-center justify-center gap-2.5">
            <div className="w-11 h-11 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary mb-1">
              <MessageSquareDashed className="size-5" />
            </div>
            <p className="font-bold text-base text-foreground">{t("empty")}</p>
            <p className="text-xs text-muted-foreground max-w-sm leading-relaxed">
              {t("emptySubtitle")}
            </p>
          </div>
        )}
        {data?.items.map((comment) => (
          <CommentNode
            key={comment.id}
            comment={comment}
            articleId={articleId}
          />
        ))}
      </div>
    </section>
  );
}

// Root list from the API is already a tree (replies nested) — count every
// node including nested replies for an accurate total.
function countAll(nodes: CommentNodeType[]): number {
  return nodes.reduce(
    (sum, n) => sum + 1 + countAll(n.replies ?? []),
    0,
  );
}

