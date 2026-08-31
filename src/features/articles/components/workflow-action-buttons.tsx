"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { StatusBadge } from "@/components/shared/status-badge";
import { archiveArticle, publishArticle, rejectArticle, updateArticle } from "@/lib/api/articles";
import { ApiError } from "@/lib/api/errors";
import type { ArticleStatus } from "@/types/api/enums";

export function WorkflowActionButtons({
  articleId,
  status,
  isFeatured,
}: {
  articleId: string;
  status: ArticleStatus;
  isFeatured: boolean;
}) {
  const t = useTranslations("admin.articles");
  const queryClient = useQueryClient();
  const [rejectReason, setRejectReason] = useState("");
  const [rejectOpen, setRejectOpen] = useState(false);

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: ["admin", "articles"] });
  }

  function handleError(err: unknown) {
    if (err instanceof ApiError) toast.error(err.message);
  }

  const publishMutation = useMutation({
    mutationFn: () => publishArticle(articleId),
    onSuccess: invalidate,
    onError: handleError,
  });

  const archiveMutation = useMutation({
    mutationFn: () => archiveArticle(articleId),
    onSuccess: invalidate,
    onError: handleError,
  });

  const rejectMutation = useMutation({
    mutationFn: () => rejectArticle(articleId, rejectReason),
    onSuccess: () => {
      invalidate();
      setRejectOpen(false);
      setRejectReason("");
    },
    onError: handleError,
  });

  const featuredMutation = useMutation({
    mutationFn: (next: boolean) => updateArticle(articleId, { isFeatured: next }),
    onSuccess: invalidate,
    onError: handleError,
  });

  return (
    <div className="flex flex-wrap items-center gap-3">
      <StatusBadge status={status} domain="article" />

      {(status === "PENDING_REVIEW" || status === "SCHEDULED") && (
        <Button
          size="sm"
          variant="outline"
          onClick={() => publishMutation.mutate()}
          disabled={publishMutation.isPending}
          className="h-8 rounded-xl border-emerald-500/30 bg-emerald-500/10 px-3 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20"
        >
          {t("publish")}
        </Button>
      )}

      {status === "PENDING_REVIEW" && (
        <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
          <DialogTrigger asChild>
            <Button
              size="sm"
              variant="outline"
              className="h-8 rounded-xl bg-transparent px-2.5 text-xs font-medium text-muted-foreground/75 hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400"
            >
              {t("reject")}
            </Button>
          </DialogTrigger>
          <DialogContent className="rounded-2xl border border-border/60">
            <DialogHeader>
              <DialogTitle>{t("rejectConfirm")}</DialogTitle>
            </DialogHeader>
            <div className="space-y-2">
              <Label htmlFor="reject-reason" className="text-xs font-bold">{t("rejectReason")}</Label>
              <Textarea
                id="reject-reason"
                value={rejectReason}
                onChange={(event) => setRejectReason(event.target.value)}
                rows={3}
                className="rounded-xl"
              />
              <p className="text-xs text-muted-foreground">{t("rejectPrivateNote")}</p>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => rejectMutation.mutate()}
                disabled={!rejectReason || rejectMutation.isPending}
                className="h-9 rounded-xl border-rose-500/30 bg-rose-500/10 text-rose-600 hover:bg-rose-500/20"
              >
                {t("reject")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {(status === "PUBLISHED" || status === "SCHEDULED") && (
        <Button
          size="sm"
          variant="ghost"
          onClick={() => archiveMutation.mutate()}
          disabled={archiveMutation.isPending}
          className="h-8 rounded-xl bg-transparent px-2.5 text-xs font-medium text-muted-foreground/75 hover:bg-muted/40 hover:text-foreground"
        >
          {t("archive")}
        </Button>
      )}

      <label className="ms-auto flex items-center gap-2 text-sm font-medium">
        <Switch
          checked={isFeatured}
          onCheckedChange={(next) => featuredMutation.mutate(next)}
        />
        {t("featured")}
      </label>
    </div>
  );
}