"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { submitArticle } from "@/lib/api/articles";
import { isApiError } from "@/lib/api/errors";
import { useRouter } from "@/i18n/navigation";
import type { ArticleStatus } from "@/types/api/enums";

/**
 * Author-scoped workflow strip (§2.2 cross-reference). Only the transitions the
 * backend actually exposes for THIS role+status render — no button means no
 * affordance, so invalid transitions can't even be attempted (no reliance on a
 * post-hoc 409). Authors own exactly one transition: DRAFT → submit. There is
 * deliberately no resubmit/withdraw button — the backend has no such endpoint.
 */
export function WorkflowStatusStepper({
  articleId,
  status,
}: {
  articleId: string;
  status: ArticleStatus;
}) {
  const t = useTranslations("studio.editor");
  const tWorkflow = useTranslations("studio.workflow");
  const tError = useTranslations("common.errors");
  const queryClient = useQueryClient();
  const router = useRouter();

  const submitMutation = useMutation({
    mutationFn: () => submitArticle(articleId),
    onSuccess: () => {
      toast.success(t("submitted"));
      queryClient.invalidateQueries({
        queryKey: ["articles", "mine", articleId],
      });
      router.refresh();
    },
    onError: (error) => {
      // 409 ≠ broken UI — it's the documented invalid-transition surface (§2.2).
      // §27: surface the backend's own copy verbatim, don't rewrite it.
      if (isApiError(error)) {
        toast.error(error.message);
      } else {
        toast.error(tError("generic"));
      }
    },
  });

  return (
    <div className="flex items-center gap-3 rounded-md border border-border bg-card p-4">
      <StatusBadge status={status} domain="article" />
      <span className="text-sm text-muted-foreground">
        {status === "DRAFT" && tWorkflow("canSubmit")}
        {status === "PENDING_REVIEW" && tWorkflow("pendingReview")}
        {status === "REJECTED" && tWorkflow("rejected")}
        {status === "PUBLISHED" && tWorkflow("published")}
        {status === "ARCHIVED" && tWorkflow("archived")}
      </span>
      {status === "DRAFT" && (
        <Button
          size="sm"
          className="ms-auto"
          onClick={() => {
            if (confirm(t("submitConfirm"))) submitMutation.mutate();
          }}
          disabled={submitMutation.isPending}
        >
          {t("submit")}
        </Button>
      )}
    </div>
  );
}