"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { LogIn, MessageSquarePlus, Send } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Link } from "@/i18n/navigation";
import { createComment } from "@/lib/api/comments";
import { ApiError } from "@/lib/api/errors";
import { useSession } from "@/providers/session-provider";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

function getInitial(name?: string | null): string {
  if (!name) return "؟";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0] ?? name.trim();
  return (first.charAt(0) || "؟").toLocaleUpperCase();
}

export function CommentForm({
  articleId,
  parentId,
  onDone,
}: {
  articleId: string;
  parentId?: string;
  onDone?: () => void;
}) {
  const t = useTranslations("comments");
  const { user } = useSession();
  const queryClient = useQueryClient();
  const [content, setContent] = useState("");

  const mutation = useMutation({
    mutationFn: () => createComment(articleId, { content, parentId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["comments", articleId] });
      setContent("");
      onDone?.();
      // Branch success copy on role — EDITOR+ comments auto-approve (§21)
      const isEditorPlus =
        user && ["EDITOR", "ADMIN", "SUPER_ADMIN"].includes(user.role);
      toast.success(isEditorPlus ? t("approvedNotice") : t("pendingNotice"));
    },
    onError: (err) => {
      if (err instanceof ApiError && err.statusCode === 429) {
        toast.error(t("rateLimited"));
      } else if (err instanceof ApiError) {
        toast.error(err.message);
      }
    },
  });

  if (!user) {
    return (
      <div className="rounded-xl border border-dashed border-border/80 bg-accent/15 p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-start">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
              <MessageSquarePlus className="size-4" />
            </div>
            <div>
              <h4 className="font-bold text-sm text-foreground">
                {t("loginToComment")}
              </h4>
              <p className="text-xs text-muted-foreground mt-0.5">
                {t("loginPromptSubtitle")}
              </p>
            </div>
          </div>
          <Link href="/login" className="shrink-0 w-full sm:w-auto">
            <Button size="sm" className="w-full sm:w-auto rounded-lg px-3.5 font-semibold gap-1.5 cursor-pointer">
              <span>{t("loginAction")}</span>
              <LogIn className="size-3.5 rtl:rotate-180" />
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const isReply = Boolean(parentId);

  return (
    <div
      className={cn(
        "rounded-xl border transition-colors duration-200",
        isReply
          ? "border-border/60 bg-muted/20 p-3 focus-within:border-primary/60 focus-within:ring-1 focus-within:ring-primary/20"
          : "border-border/70 bg-card p-3.5 sm:p-4 focus-within:border-primary/60 focus-within:ring-1 focus-within:ring-primary/20"
      )}
    >
      {/* Author header indicator for root comments */}
      {!isReply && (
        <div className="flex items-center gap-2 mb-2.5 pb-2.5 border-b border-border/40">
          <Avatar size="sm" className="size-6">
            {user.avatarUrl && <AvatarImage src={user.avatarUrl} alt={user.name ?? ""} />}
            <AvatarFallback className="bg-primary/10 text-primary font-bold text-[10px]">
              {getInitial(user.name)}
            </AvatarFallback>
          </Avatar>
          <div className="flex items-center gap-1.5">
            {user.name && <span className="text-xs font-semibold text-foreground">{user.name}</span>}
            <span className="text-[10px] text-muted-foreground">•</span>
            <span className="text-[10px] text-muted-foreground">{t("placeholder")}</span>
          </div>
        </div>
      )}

      {/* Textarea */}
      <Textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder={isReply ? t("replyPlaceholder") : t("placeholder")}
        rows={isReply ? 2 : 3}
        maxLength={2000}
        className="border-0 shadow-none focus-visible:ring-0 p-0 text-sm resize-none bg-transparent placeholder:text-muted-foreground/60 min-h-[56px]"
      />

      {/* Toolbar / Actions */}
      <div className="flex items-center justify-between pt-2.5 mt-2 border-t border-border/30 gap-2">
        <div className="text-[10px] text-muted-foreground/70 select-none">
          {content.length > 0 && (
            <span className={cn(content.length > 1800 && "text-destructive font-medium")}>
              {content.length} / 2000
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {isReply && onDone && (
            <Button
              size="sm"
              variant="ghost"
              onClick={onDone}
              className="rounded-lg text-xs h-7 px-2.5 text-muted-foreground hover:text-foreground"
            >
              {t("cancel")}
            </Button>
          )}

          <Button
            size="sm"
            onClick={() => mutation.mutate()}
            disabled={!content.trim() || mutation.isPending}
            className="rounded-lg text-xs h-7 px-3.5 font-semibold gap-1.5 cursor-pointer"
          >
            <span>{isReply ? t("submitReply") : t("submit")}</span>
            <Send className="size-3 rtl:rotate-180" />
          </Button>
        </div>
      </div>
    </div>
  );
}

