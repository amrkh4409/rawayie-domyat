"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  AlertTriangle,
  CheckCircle2,
  Lock,
  Loader2,
  RotateCcw,
  ShieldAlert,
  UserCheck,
  UserX,
} from "lucide-react";

import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toggleUserBan } from "@/lib/api/users";
import { canBan } from "@/lib/auth/role-permissions";
import { ApiError } from "@/lib/api/errors";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/api/enums";

export function BanToggleDialog({
  userId,
  isBanned,
  targetRole,
  viewerRole,
  onBanToggled,
}: {
  userId: string;
  isBanned: boolean;
  targetRole: UserRole;
  viewerRole: UserRole;
  onBanToggled?: (newBanned: boolean) => void;
}) {
  const t = useTranslations("admin.users.detail");
  const queryClient = useQueryClient();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const mutation = useMutation({
    mutationFn: () => toggleUserBan(userId, !isBanned),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      toast.success(isBanned ? t("unbanSuccess") : t("banSuccess"));
      onBanToggled?.(!isBanned);
      if (typeof router?.refresh === "function") {
        router.refresh();
      }
      setOpen(false);
    },
    onError: (err) => {
      if (err instanceof ApiError && err.statusCode === 403) {
        toast.error(t("cannotBanSuperAdmin"));
      } else if (err instanceof ApiError) {
        toast.error(err.message);
      }
    },
  });

  // e.g. ADMIN viewing a SUPER_ADMIN — no ban control at all (§7.1).
  if (!canBan(viewerRole, targetRole)) return null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant={isBanned ? "outline" : "destructive"}
          size="sm"
          className={cn(
            "rounded-xl font-bold gap-1.5 shadow-2xs",
            isBanned
              ? "border-border/80 hover:bg-accent"
              : "bg-destructive text-destructive-foreground hover:bg-destructive/90",
          )}
        >
          {isBanned ? (
            <UserCheck className="size-3.5" />
          ) : (
            <UserX className="size-3.5" />
          )}
          <span>{isBanned ? t("unban") : t("ban")}</span>
        </Button>
      </DialogTrigger>

      <DialogContent className="rounded-3xl p-6 sm:max-w-md relative overflow-hidden">
        {/* Subtle Watermark Decoration */}
        {isBanned ? (
          <CheckCircle2
            className="absolute -end-6 -top-6 size-36 text-emerald-500/[0.08] -rotate-12 pointer-events-none select-none"
            aria-hidden="true"
          />
        ) : (
          <AlertTriangle
            className="absolute -end-6 -top-6 size-36 text-destructive/[0.08] -rotate-12 pointer-events-none select-none"
            aria-hidden="true"
          />
        )}

        <div className="relative z-10 space-y-4">
          <DialogHeader className="text-start space-y-3 pb-3 border-b border-border/60">
            <div className="flex items-center gap-3">
              <span
                className={cn(
                  "flex size-11 items-center justify-center rounded-2xl border shrink-0",
                  isBanned
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                    : "bg-destructive/10 text-destructive border-destructive/20",
                )}
              >
                {isBanned ? (
                  <UserCheck className="size-5.5" />
                ) : (
                  <UserX className="size-5.5" />
                )}
              </span>

              <div>
                <DialogTitle className="font-heading text-lg font-bold text-foreground">
                  {isBanned ? t("unbanConfirm") : t("banConfirm")}
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground leading-relaxed mt-0.5">
                  {isBanned
                    ? t("unbanSuccessDetails")
                    : t("banWarningDetails")}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {/* Action Impact Overview Card */}
          {isBanned ? (
            <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.04] p-3.5 space-y-2 text-xs">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-bold text-xs">
                <CheckCircle2 className="size-3.5 shrink-0" />
                <span>{t("unbanImpactTitle")}</span>
              </div>
              <ul className="space-y-1 text-muted-foreground text-[11px] list-disc list-inside">
                <li>{t("unbanImpact1")}</li>
                <li>{t("unbanImpact2")}</li>
              </ul>
            </div>
          ) : (
            <div className="rounded-2xl border border-destructive/25 bg-destructive/[0.04] p-3.5 space-y-2 text-xs">
              <div className="flex items-center gap-2 text-destructive font-bold text-xs">
                <Lock className="size-3.5 shrink-0" />
                <span>{t("banImpactTitle")}</span>
              </div>
              <ul className="space-y-1 text-muted-foreground text-[11px] list-disc list-inside">
                <li>{t("banImpact1")}</li>
                <li>{t("banImpact2")}</li>
                <li>{t("banImpact3")}</li>
              </ul>
            </div>
          )}

          <DialogFooter className="pt-3 border-t border-border/60 flex flex-row items-center justify-end gap-2.5">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              className="rounded-xl px-4 text-xs font-semibold border-border/80 hover:bg-accent"
            >
              {t("cancel")}
            </Button>

            <Button
              type="button"
              variant={isBanned ? "default" : "destructive"}
              onClick={() => mutation.mutate()}
              disabled={mutation.isPending}
              className={cn(
                "rounded-xl font-bold px-5 text-xs gap-1.5 shadow-xs",
                isBanned && "bg-emerald-600 hover:bg-emerald-700 text-white",
              )}
            >
              {mutation.isPending && (
                <Loader2 className="size-3.5 animate-spin" />
              )}
              <span>{isBanned ? t("unban") : t("ban")}</span>
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}