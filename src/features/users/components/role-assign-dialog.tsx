"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ArrowRight,
  CheckCircle2,
  Crown,
  FileEdit,
  Loader2,
  PenTool,
  Shield,
  ShieldAlert,
  Sparkles,
  User,
} from "lucide-react";

import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { assignUserRole } from "@/lib/api/users";
import { assignableRoles } from "@/lib/auth/role-permissions";
import { ApiError } from "@/lib/api/errors";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/api/enums";

export function RoleAssignDialog({
  userId,
  currentRole,
  viewerRole,
  onRoleAssigned,
}: {
  userId: string;
  currentRole: UserRole;
  viewerRole: UserRole;
  onRoleAssigned?: (newRole: UserRole) => void;
}) {
  const t = useTranslations("admin.users.detail");
  const queryClient = useQueryClient();
  const router = useRouter();
  const [selected, setSelected] = useState<UserRole>(currentRole);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setSelected(currentRole);
  }, [currentRole]);

  // Client-side ceiling — real enforcement is server-side (§7.2).
  const options = assignableRoles(viewerRole);

  const mutation = useMutation({
    mutationFn: () => assignUserRole(userId, selected),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      toast.success(t("roleUpdateSuccess"));
      onRoleAssigned?.(selected);
      if (typeof router?.refresh === "function") {
        router.refresh();
      }
      setOpen(false);
    },
    onError: (err) => {
      if (err instanceof ApiError && err.statusCode === 403) {
        toast.error(t("cannotAssignAboveCeiling"));
      } else if (err instanceof ApiError) {
        toast.error(err.message);
      }
    },
  });

  // Viewer can't assign any role at all (§7.1).
  if (options.length === 0) return null;

  const getRoleMeta = (role: UserRole) => {
    switch (role) {
      case "SUPER_ADMIN":
        return {
          icon: Crown,
          title: t("roleMeta.superAdmin.title"),
          color: "text-amber-600 dark:text-amber-400",
          badge:
            "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
          desc: t("roleMeta.superAdmin.desc"),
          tier: t("roleMeta.superAdmin.tier"),
        };
      case "ADMIN":
        return {
          icon: ShieldAlert,
          title: t("roleMeta.admin.title"),
          color: "text-indigo-600 dark:text-indigo-400",
          badge:
            "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30",
          desc: t("roleMeta.admin.desc"),
          tier: t("roleMeta.admin.tier"),
        };
      case "EDITOR":
        return {
          icon: FileEdit,
          title: t("roleMeta.editor.title"),
          color: "text-primary",
          badge: "bg-primary/15 text-primary border-primary/30",
          desc: t("roleMeta.editor.desc"),
          tier: t("roleMeta.editor.tier"),
        };
      case "AUTHOR":
        return {
          icon: PenTool,
          title: t("roleMeta.author.title"),
          color: "text-sky-600 dark:text-sky-400",
          badge:
            "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30",
          desc: t("roleMeta.author.desc"),
          tier: t("roleMeta.author.tier"),
        };
      default:
        return {
          icon: User,
          title: t("roleMeta.user.title"),
          color: "text-muted-foreground",
          badge: "bg-muted text-muted-foreground border-border/60",
          desc: t("roleMeta.user.desc"),
          tier: t("roleMeta.user.tier"),
        };
    }
  };

  const currentMeta = getRoleMeta(currentRole);
  const selectedMeta = getRoleMeta(selected);
  const SelectedIcon = selectedMeta.icon;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="rounded-xl font-bold gap-1.5 border-border/80 hover:bg-accent shadow-2xs"
        >
          <Shield className="size-3.5 text-primary" />
          <span>{t("assignRole")}</span>
        </Button>
      </DialogTrigger>

      <DialogContent className="rounded-3xl p-6 sm:max-w-lg relative overflow-hidden">
        {/* Subtle decorative background glow */}
        <div className="absolute -top-12 -right-12 size-36 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />

        <DialogHeader className="text-start space-y-2 pb-4 border-b border-border/60 relative z-10">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 shrink-0">
              <Shield className="size-5.5" />
            </span>
            <div>
              <DialogTitle className="font-heading text-lg font-bold flex items-center gap-2 text-foreground">
                <span>{t("assignRole")}</span>
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground leading-relaxed mt-0.5">
                {t("assignRoleDesc")}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 py-2 relative z-10">
          {/* Current vs Target Transition Visual */}
          <div className="rounded-2xl border border-border/60 bg-muted/20 p-3.5 flex items-center justify-between gap-3">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                {t("currentRoleLabel")}
              </span>
              <Badge
                variant="outline"
                className={cn("text-xs px-2.5 py-0.5 font-bold", currentMeta.badge)}
              >
                {currentRole}
              </Badge>
            </div>

            <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-background border border-border/60 text-muted-foreground">
              <ArrowRight className="size-3.5 rtl:rotate-0 ltr:rotate-180" />
            </div>

            <div className="space-y-1 text-end">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                {t("newRoleLabel")}
              </span>
              <Badge
                variant="outline"
                className={cn(
                  "text-xs px-2.5 py-0.5 font-bold transition-all",
                  selectedMeta.badge,
                )}
              >
                {selected}
              </Badge>
            </div>
          </div>

          {/* Select Menu */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground">
              {t("role")}
            </label>
            <Select
              value={selected}
              onValueChange={(v) => setSelected(v as UserRole)}
            >
              <SelectTrigger className="rounded-xl h-11 bg-background border-border/70 text-xs sm:text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="rounded-2xl p-1.5 shadow-lg">
                {options.map((r) => (
                  <SelectItem key={r} value={r}>
                    {r}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Dynamic Role Capability Inspector Card */}
          <div className="rounded-2xl border border-border/60 bg-card p-4 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <SelectedIcon className={cn("size-4.5", selectedMeta.color)} />
                <span className="text-xs font-bold text-foreground">
                  {selectedMeta.title}
                </span>
              </div>
              <span className="text-[10px] font-semibold text-muted-foreground bg-muted/60 px-2 py-0.5 rounded-md border border-border/40">
                {selectedMeta.tier}
              </span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {selectedMeta.desc}
            </p>
          </div>
        </div>

        <DialogFooter className="pt-4 border-t border-border/60 flex flex-row items-center justify-end gap-2.5 relative z-10">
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
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending || selected === currentRole}
            className="rounded-xl font-bold px-5 text-xs gap-1.5 shadow-xs"
          >
            {mutation.isPending && <Loader2 className="size-3.5 animate-spin" />}
            <span>{t("assignRole")}</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}