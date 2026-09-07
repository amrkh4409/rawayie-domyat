"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Loader2,
  ShieldAlert,
  Trash2,
  User,
} from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { deleteUser } from "@/lib/api/users";
import { ApiError } from "@/lib/api/errors";
import { canDelete } from "@/lib/auth/role-permissions";
import { useRouter } from "@/i18n/navigation";
import { toast } from "sonner";
import type { UserRole } from "@/types/api/enums";

interface DeleteUserDialogProps {
  userId: string;
  userName?: string;
  viewerRole: UserRole;
}

export function DeleteUserDialog({
  userId,
  userName,
  viewerRole,
}: DeleteUserDialogProps) {
  const [open, setOpen] = useState(false);
  const t = useTranslations("admin.users.detail");
  const router = useRouter();
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: () => deleteUser(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      toast.success(t("delete"));
      setOpen(false);
      router.push("/admin/users");
    },
    onError: (err) => {
      toast.error(
        err instanceof ApiError ? err.message : t("deleteWarning"),
      );
    },
  });

  // ADMIN never sees this control at all — SUPER_ADMIN only (§7.1).
  if (!canDelete(viewerRole)) return null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="destructive"
          size="sm"
          className="rounded-xl font-bold gap-1.5 shadow-xs hover:shadow-destructive/25 transition-all"
        >
          <Trash2 className="size-3.5" />
          <span>{t("delete")}</span>
        </Button>
      </DialogTrigger>

      <DialogContent className="rounded-3xl p-6 sm:p-7 sm:max-w-md relative overflow-hidden border border-destructive/30 bg-card shadow-2xl">
        {/* Ambient background glow */}
        <div className="absolute top-0 end-0 size-48 rounded-full bg-destructive/10 blur-3xl pointer-events-none" />

        {/* Watermark alert icon */}
        <AlertTriangle
          className="absolute -end-6 -bottom-6 size-40 text-destructive/[0.05] -rotate-12 pointer-events-none select-none"
          aria-hidden="true"
        />

        <div className="relative z-10 space-y-5">
          {/* Header */}
          <DialogHeader className="text-start space-y-3 pb-3 border-b border-border/60">
            <div className="flex items-center gap-3">
              <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-destructive/10 text-destructive border border-destructive/20 shadow-xs">
                <Trash2 className="size-5" />
              </div>
              <div className="space-y-1 min-w-0 flex-1">
                <DialogTitle className="font-heading text-base sm:text-lg font-bold text-foreground">
                  {t("deleteConfirm")}
                </DialogTitle>
                {userName && (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-muted text-foreground border border-border/60 text-xs font-semibold truncate max-w-full">
                    <User className="size-3 text-muted-foreground shrink-0" />
                    <span className="truncate">{userName}</span>
                  </div>
                )}
              </div>
            </div>

            <DialogDescription asChild>
              <div className="space-y-2 pt-1">
                <div className="flex items-center gap-2 rounded-xl bg-destructive/10 border border-destructive/20 px-3 py-2 text-xs font-bold text-destructive">
                  <AlertTriangle className="size-4 shrink-0" />
                  <span>{t("deleteWarning")}</span>
                </div>
              </div>
            </DialogDescription>
          </DialogHeader>

          {/* Action Impact Consequences Card */}
          <div className="rounded-2xl border border-destructive/20 bg-destructive/[0.02] p-4 space-y-2.5 text-xs text-muted-foreground">
            <div className="font-bold text-foreground flex items-center gap-1.5 text-xs">
              <ShieldAlert className="size-3.5 text-destructive" />
              <span>{t("deleteImpactTitle")}</span>
            </div>
            <ul className="space-y-2 ps-1 text-[11px] leading-relaxed">
              <li className="flex items-start gap-2">
                <span className="size-1.5 rounded-full bg-destructive shrink-0 mt-1.5" />
                <span>{t("deleteImpact1")}</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="size-1.5 rounded-full bg-destructive shrink-0 mt-1.5" />
                <span>{t("deleteImpact2")}</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="size-1.5 rounded-full bg-destructive shrink-0 mt-1.5" />
                <span>{t("deleteImpact3")}</span>
              </li>
            </ul>
          </div>

          {/* Footer */}
          <DialogFooter className="pt-3 border-t border-border/60 flex flex-row items-center justify-end gap-2.5">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={mutation.isPending}
              className="rounded-xl text-xs font-semibold px-4"
            >
              {t("cancel")}
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => mutation.mutate()}
              disabled={mutation.isPending}
              className="rounded-xl text-xs font-bold px-5 gap-1.5 shadow-xs"
            >
              {mutation.isPending ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>{t("delete")}</span>
                </>
              ) : (
                <>
                  <Trash2 className="size-3.5" />
                  <span>{t("delete")}</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}