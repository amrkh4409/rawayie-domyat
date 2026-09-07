"use client";

import { useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  CornerDownLeft,
  Info,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { formatDate } from "@/lib/utils/format-date";
import { updateComment, deleteComment } from "@/lib/api/comments";
import { canEditComment, canDeleteComment } from "../utils/edit-window";
import { useSession } from "@/providers/session-provider";
import { CommentForm } from "./comment-form";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import type { CommentNode as CommentNodeType } from "@/types/api/comment";

function getInitial(name?: string | null): string {
  if (!name) return "؟";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0] ?? name.trim();
  return (first.charAt(0) || "؟").toLocaleUpperCase();
}

function countAll(nodes: CommentNodeType[]): number {
  return nodes.reduce(
    (sum, n) => sum + 1 + countAll(n.replies ?? []),
    0,
  );
}

export function CommentNode({
  comment,
  articleId,
  depth = 0,
}: {
  comment: CommentNodeType;
  articleId: string;
  depth?: number;
}) {
  const t = useTranslations("comments");
  const locale = useLocale() as "ar" | "en";
  const { user } = useSession();
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);
  const [isReplying, setIsReplying] = useState(false);
  const [showReplies, setShowReplies] = useState(true);
  const [editContent, setEditContent] = useState(comment.content);

  const editMutation = useMutation({
    mutationFn: () => updateComment(comment.id, { content: editContent }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["comments", articleId] });
      setIsEditing(false);
    },
    onError: () => toast.error(t("editWindowExpired")),
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteComment(comment.id),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["comments", articleId] }),
  });

  const repliesCount = countAll(comment.replies ?? []);

  // Deleted-with-live-replies renders as a placeholder, not removed from the
  // tree — its children must still render underneath it, per §21.
  if (comment.deletedAt) {
    return (
      <div
        id={`comment-${comment.id}`}
        className={cn(
          "relative transition-all scroll-mt-24 target:ring-2 target:ring-primary/60 target:rounded-xl",
          depth > 0 && "mt-2.5"
        )}
      >
        <div className="flex items-center justify-between gap-2 rounded-xl border border-dashed border-border/70 bg-muted/20 px-3.5 py-2.5 text-xs text-muted-foreground italic">
          <div className="flex items-center gap-2">
            <Info className="size-3.5 text-muted-foreground/60 shrink-0" />
            <span>{t("deleted")}</span>
          </div>
          {comment.replies && comment.replies.length > 0 && (
            <button
              type="button"
              onClick={() => setShowReplies((v) => !v)}
              className="flex items-center gap-1 text-[11px] text-primary not-italic hover:underline cursor-pointer font-medium"
            >
              {showReplies ? (
                <>
                  <ChevronUp className="size-3" />
                  <span>{t("hideReplies", { count: repliesCount })}</span>
                </>
              ) : (
                <>
                  <ChevronDown className="size-3" />
                  <span>{t("showReplies", { count: repliesCount })}</span>
                </>
              )}
            </button>
          )}
        </div>
        {comment.replies && comment.replies.length > 0 && showReplies && (
          <div className="mt-2.5 space-y-2.5 relative ps-3 sm:ps-5 border-s-2 border-primary/20">
            {comment.replies.map((reply) => (
              <CommentNode
                key={reply.id}
                comment={reply}
                articleId={articleId}
                depth={depth + 1}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  const editable = canEditComment(comment, user?.id);
  const deletable = canDeleteComment(comment, user?.id, user?.role);

  return (
    <div
      id={`comment-${comment.id}`}
      className={cn(
        "relative transition-all scroll-mt-24 target:ring-2 target:ring-primary/60 target:rounded-xl",
        depth > 0 && "mt-2.5"
      )}
    >
      <div
        className={cn(
          "relative rounded-xl border transition-colors duration-200",
          depth === 0
            ? "border-border/70 bg-card p-3.5 sm:p-4 hover:border-border"
            : "border-border/50 bg-card/60 p-3 sm:p-3.5"
        )}
      >
        {/* Comment Header */}
        <div className="flex items-center justify-between gap-3 mb-1.5">
          <div className="flex items-center gap-2.5">
            <Avatar size="sm" className="size-7 ring-1 ring-primary/20">
              {comment.author.avatarUrl && (
                <AvatarImage src={comment.author.avatarUrl} alt={comment.author.name} />
              )}
              <AvatarFallback className="bg-primary/10 text-primary font-bold text-[11px]">
                {getInitial(comment.author.name)}
              </AvatarFallback>
            </Avatar>

            <div className="flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-2">
              <span className="font-bold text-xs sm:text-sm text-foreground">
                {comment.author.name}
              </span>
              <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <span className="hidden sm:inline text-muted-foreground/40">•</span>
                <time
                  dateTime={comment.createdAt}
                  className="flex items-center gap-1 text-muted-foreground/80"
                >
                  <Clock className="size-2.5 text-primary/60" />
                  <span>{formatDate(comment.createdAt, locale)}</span>
                </time>
              </div>
            </div>
          </div>
        </div>

        {/* Comment Content */}
        {isEditing ? (
          <div className="mt-2.5 space-y-2.5 rounded-lg border border-border/70 bg-background/80 p-2.5">
            <Textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              rows={2}
              maxLength={2000}
              className="border-0 shadow-none focus-visible:ring-0 p-0 text-sm resize-none bg-transparent"
            />
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/30">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setIsEditing(false)}
                className="rounded-lg text-xs h-7 px-2 text-muted-foreground hover:text-foreground"
              >
                <X className="size-3" />
                <span>{t("cancel")}</span>
              </Button>
              <Button
                size="sm"
                onClick={() => editMutation.mutate()}
                disabled={editMutation.isPending}
                className="rounded-lg text-xs h-7 px-3 font-semibold gap-1.5"
              >
                <Check className="size-3" />
                <span>{t("save")}</span>
              </Button>
            </div>
          </div>
        ) : (
          <p className="mt-1.5 text-sm sm:text-base text-foreground/90 leading-relaxed whitespace-pre-wrap break-words">
            {comment.content}
          </p>
        )}

        {/* Action Buttons */}
        <div className="mt-2.5 flex items-center justify-between gap-2 pt-2 border-t border-border/30">
          <div className="flex items-center gap-1">
            {user && (
              <Button
                variant="ghost"
                size="xs"
                onClick={() => setIsReplying((v) => !v)}
                className="h-7 px-2 text-xs text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-lg gap-1 font-medium transition-colors cursor-pointer"
              >
                <CornerDownLeft className="size-3 rtl:rotate-180" />
                <span>{t("reply")}</span>
              </Button>
            )}

            {editable && !isEditing && (
              <Button
                variant="ghost"
                size="xs"
                onClick={() => setIsEditing(true)}
                className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg gap-1 font-medium transition-colors cursor-pointer"
              >
                <Pencil className="size-3" />
                <span>{t("edit")}</span>
              </Button>
            )}

            {deletable && (
              <Dialog>
                <DialogTrigger asChild>
                  <Button
                    variant="ghost"
                    size="xs"
                    className="h-7 px-2 text-xs text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg gap-1 font-medium transition-colors cursor-pointer"
                  >
                    <Trash2 className="size-3" />
                    <span>{t("delete")}</span>
                  </Button>
                </DialogTrigger>
                <DialogContent className="rounded-xl border-border/70 max-w-md">
                  <DialogHeader>
                    <DialogTitle className="font-heading font-bold text-lg">
                      {t("deleteConfirm")}
                    </DialogTitle>
                  </DialogHeader>
                  <DialogFooter className="gap-2 sm:gap-0 mt-4">
                    <Button
                      variant="destructive"
                      onClick={() => deleteMutation.mutate()}
                      disabled={deleteMutation.isPending}
                      className="rounded-lg font-semibold gap-1.5"
                    >
                      <Trash2 className="size-3.5" />
                      <span>{t("delete")}</span>
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )}
          </div>

          {/* Toggle Replies Button */}
          {comment.replies && comment.replies.length > 0 && (
            <Button
              variant="ghost"
              size="xs"
              onClick={() => setShowReplies((v) => !v)}
              className="h-7 px-2 text-xs text-primary font-medium hover:bg-primary/10 rounded-lg gap-1 transition-colors cursor-pointer"
              aria-expanded={showReplies}
            >
              {showReplies ? (
                <>
                  <ChevronUp className="size-3" />
                  <span>{t("hideReplies", { count: repliesCount })}</span>
                </>
              ) : (
                <>
                  <ChevronDown className="size-3" />
                  <span>{t("showReplies", { count: repliesCount })}</span>
                </>
              )}
            </Button>
          )}
        </div>

        {/* Nested Reply Form */}
        {isReplying && (
          <div className="mt-2.5 pt-2.5 border-t border-border/40">
            <CommentForm
              articleId={articleId}
              parentId={comment.id}
              onDone={() => setIsReplying(false)}
            />
          </div>
        )}
      </div>

      {/* Child replies */}
      {comment.replies && comment.replies.length > 0 && showReplies && (
        <div className="mt-2.5 space-y-2.5 relative ps-3 sm:ps-5 border-s-2 border-primary/20 dark:border-primary/15">
          {comment.replies.map((reply) => (
            <CommentNode
              key={reply.id}
              comment={reply}
              articleId={articleId}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}

