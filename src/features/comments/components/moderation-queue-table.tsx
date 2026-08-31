"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Check, CheckCircle2, MessageSquare, Newspaper, ShieldAlert, User, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/shared/empty-state";
import { TableSkeleton } from "@/components/shared/skeletons";
import { Link } from "@/i18n/navigation";
import { approveComment, getModerationQueue, rejectComment } from "@/lib/api/comments";
import { ApiError } from "@/lib/api/errors";

export function ModerationQueueTable() {
  const t = useTranslations("admin.comments");
  const queryClient = useQueryClient();
  const [rejectTarget, setRejectTarget] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [markSpam, setMarkSpam] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "moderation-queue"],
    queryFn: () => getModerationQueue({ limit: 20 }),
  });

  function handleError(err: unknown) {
    if (err instanceof ApiError) toast.error(err.message);
  }

  const approveMutation = useMutation({
    mutationFn: approveComment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "moderation-queue"] });
      toast.success("تمت الموافقة على التعليق ونشره بنجاح");
    },
    onError: handleError,
  });

  const rejectMutation = useMutation({
    mutationFn: (id: string) =>
      rejectComment(id, { reason: reason || undefined, markAsSpam: markSpam }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "moderation-queue"] });
      toast.success(markSpam ? "تم تصنيف التعليق كسبام" : "تم رفض التعليق");
      setRejectTarget(null);
      setReason("");
      setMarkSpam(false);
    },
    onError: handleError,
  });

  if (isLoading) return <TableSkeleton rows={4} columns={4} />;

  if (!data || data.items.length === 0) {
    return (
      <EmptyState
        icon={CheckCircle2}
        title={t("queueEmpty")}
        description="لا توجد أي تعليقات معلقة تتطلب المراجعة في الوقت الحالي."
      />
    );
  }

  return (
    <div className="rounded-3xl border border-border/60 bg-card p-5 sm:p-7 shadow-xs space-y-4">
      <div className="flex items-center justify-between pb-3 border-b border-border/60">
        <div className="flex items-center gap-2 text-sm font-bold text-foreground">
          <MessageSquare className="size-4 text-primary" />
          <span>التعليقات المعلقة ({data.items.length})</span>
        </div>
        <span className="text-xs text-muted-foreground">
          اختر قبول للنشر الفوري أو رفض لإخفاء التعليق
        </span>
      </div>

      <div className="rounded-2xl border border-border/50 overflow-hidden">
        <Table>
          <TableHeader className="bg-muted/40">
            <TableRow>
              <TableHead className="font-bold text-foreground w-[40%]">{t("comment")}</TableHead>
              <TableHead className="font-bold text-foreground w-[30%]">{t("article")}</TableHead>
              <TableHead className="font-bold text-foreground w-[15%]">{t("author")}</TableHead>
              <TableHead className="text-end font-bold text-foreground w-[15%]">الإجراء</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.items.map((item) => (
              <TableRow key={item.id} className="hover:bg-accent/40 transition-colors">
                <TableCell className="align-top">
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-foreground max-w-md line-clamp-3 leading-relaxed">
                      {item.content}
                    </p>
                    <span className="text-[11px] text-muted-foreground block">
                      المعرف: #{item.id}
                    </span>
                  </div>
                </TableCell>

                <TableCell className="align-top">
                  <Link
                    href={`/articles/${item.article.slug}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline group line-clamp-2"
                  >
                    <Newspaper className="size-3.5 shrink-0 group-hover:scale-110 transition-transform" />
                    <span>{item.article.title}</span>
                  </Link>
                </TableCell>

                <TableCell className="align-top">
                  <div className="flex items-center gap-2">
                    <div className="size-7 flex items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-bold shrink-0">
                      {item.author.name ? item.author.name[0] : <User className="size-3.5" />}
                    </div>
                    <span className="text-xs font-bold text-foreground truncate">
                      {item.author.name}
                    </span>
                  </div>
                </TableCell>

                <TableCell className="text-end align-top">
                  <div className="flex items-center justify-end gap-2">
                    <Button
                      size="sm"
                      onClick={() => approveMutation.mutate(item.id)}
                      disabled={approveMutation.isPending}
                      className="rounded-xl font-bold border border-emerald-600/70 bg-emerald-600 hover:bg-emerald-700 text-white gap-1 h-8 px-3 text-xs transition-colors"
                    >
                      <Check className="size-3.5" />
                      <span>{t("approve")}</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => setRejectTarget(item.id)}
                      className="rounded-xl font-bold border border-destructive/70 gap-1 h-8 px-3 text-xs transition-colors"
                    >
                      <X className="size-3.5" />
                      <span>{t("reject")}</span>
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog
        open={!!rejectTarget}
        onOpenChange={(open) => !open && setRejectTarget(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive font-heading">
              <ShieldAlert className="size-5" />
              <span>{t("reject")}</span>
            </DialogTitle>
            <DialogDescription>
              يرجى توضيح سبب الرفض أو تصنيف التعليق كمحتوى مزعج (سبام).
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <Textarea
              placeholder={t("reasonOptional")}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              rows={3}
              className="rounded-xl resize-none text-sm"
            />
            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-border/60 bg-muted/30 p-3 text-xs font-semibold text-foreground transition-colors hover:bg-accent">
              <Checkbox
                checked={markSpam}
                onCheckedChange={(value) => setMarkSpam(!!value)}
              />
              <span className="select-none">{t("markSpam")}</span>
            </label>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="destructive"
              onClick={() => rejectTarget && rejectMutation.mutate(rejectTarget)}
              disabled={rejectMutation.isPending}
              className="rounded-xl font-bold gap-1.5"
            >
              <X className="size-4" />
              <span>{t("reject")}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
