"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  Check,
  Copy,
  ExternalLink,
  MoreVertical,
  Pencil,
  Plus,
  Star,
  Trash2,
  Users2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { CommunityGroup, CreateCommunityGroupInput } from "@/types/api/settings";
import {
  useCreateCommunityGroup,
  useDeleteCommunityGroup,
  useUpdateCommunityGroup,
} from "../hooks/use-settings";
import { PlatformIcon } from "./platform-icons";
import { CommunityGroupDialog } from "./community-group-dialog";

export function CommunityGroupsTab({
  groups = [],
}: {
  groups: CommunityGroup[];
}) {
  const t = useTranslations("admin.settings.community");
  const commonT = useTranslations("common");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<CommunityGroup | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CommunityGroup | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const createMutation = useCreateCommunityGroup();
  const updateMutation = useUpdateCommunityGroup();
  const deleteMutation = useDeleteCommunityGroup();

  const handleOpenAdd = () => {
    setEditingGroup(null);
    setDialogOpen(true);
  };

  const handleOpenEdit = (group: CommunityGroup) => {
    setEditingGroup(group);
    setDialogOpen(true);
  };

  const handleSave = async (values: CreateCommunityGroupInput) => {
    if (editingGroup) {
      await updateMutation.mutateAsync({
        id: editingGroup.id,
        input: values,
      });
    } else {
      await createMutation.mutateAsync(values);
    }
  };

  const handleToggleActive = async (group: CommunityGroup, nextActive: boolean) => {
    await updateMutation.mutateAsync({
      id: group.id,
      input: { isActive: nextActive },
    });
  };

  const handleSetPrimary = async (group: CommunityGroup) => {
    await updateMutation.mutateAsync({
      id: group.id,
      input: { isPrimary: true },
    });
  };

  const confirmDelete = async () => {
    if (deleteTarget) {
      await deleteMutation.mutateAsync(deleteTarget.id);
      setDeleteTarget(null);
    }
  };

  const handleCopyLink = (group: CommunityGroup) => {
    navigator.clipboard.writeText(group.url);
    setCopiedId(group.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Tab Top Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-2xl bg-card border border-border/70">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <Users2 className="size-4 text-primary" />
            <h2 className="text-base sm:text-lg font-bold font-heading text-foreground">
              {t("tabTitle")}
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground">
            {t("tabDescription")}
          </p>
        </div>
        <Button onClick={handleOpenAdd} className="gap-2 shrink-0 rounded-xl font-bold">
          <Plus className="size-4" />
          <span>{t("addGroupBtn")}</span>
        </Button>
      </div>

      {/* Groups List */}
      {groups.length === 0 ? (
        <div className="text-center py-16 px-4 rounded-3xl border border-dashed border-border/80 bg-muted/10 space-y-4">
          <div className="size-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary mx-auto ring-8 ring-primary/5">
            <Users2 className="size-7" />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h3 className="text-base font-bold text-foreground">
              {t("noGroupsTitle")}
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {t("noGroupsDesc")}
            </p>
          </div>
          <Button onClick={handleOpenAdd} className="gap-2 rounded-xl">
            <Plus className="size-4" />
            <span>{t("addGroupBtn")}</span>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {groups.map((group) => {
            const isCopied = copiedId === group.id;
            return (
              <div
                key={group.id}
                className={`p-5 rounded-2xl border transition-all flex flex-col justify-between gap-4 ${
                  group.isPrimary
                    ? "bg-gradient-to-br from-primary/[0.05] via-card to-card border-primary/50 ring-1 ring-primary/20"
                    : "bg-card border-border/70 hover:border-primary/40"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="size-11 rounded-xl bg-muted/80 flex items-center justify-center shrink-0 border border-border/60">
                      <PlatformIcon platform={group.platform} className="size-5 text-foreground" />
                    </div>
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-foreground truncate">
                          {group.name}
                        </span>
                        {group.isPrimary && (
                          <Badge
                            variant="default"
                            className="text-[10px] gap-1 bg-gradient-to-r from-amber-500 to-amber-600 text-white font-bold px-2 py-0.5 border border-amber-600/30"
                          >
                            <Star className="size-2.5 fill-current" />
                            <span>{t("primaryBadge")}</span>
                          </Badge>
                        )}
                        {!group.isActive && (
                          <Badge variant="secondary" className="text-[10px]">
                            {t("inactiveBadge")}
                          </Badge>
                        )}
                      </div>
                      {group.description && (
                        <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                          {group.description}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Actions Dropdown */}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="size-8 rounded-lg shrink-0">
                        <MoreVertical className="size-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-44">
                      <DropdownMenuItem onClick={() => handleOpenEdit(group)} className="gap-2">
                        <Pencil className="size-3.5" />
                        <span>{commonT("edit")}</span>
                      </DropdownMenuItem>
                      {!group.isPrimary && (
                        <DropdownMenuItem onClick={() => handleSetPrimary(group)} className="gap-2">
                          <Star className="size-3.5 text-amber-500" />
                          <span>{t("makePrimary")}</span>
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onClick={() => setDeleteTarget(group)}
                        className="gap-2 text-destructive focus:text-destructive"
                      >
                        <Trash2 className="size-3.5" />
                        <span>{commonT("delete")}</span>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                {/* URL Bar & Interactive Actions */}
                <div className="flex items-center justify-between gap-2 p-2 rounded-xl bg-muted/30 border border-border/50 text-xs">
                  <span className="truncate font-mono text-muted-foreground text-[11px] ps-1" dir="ltr">
                    {group.url}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-7 rounded-lg"
                      onClick={() => handleCopyLink(group)}
                      title={t("copyLink") ?? "نسخ الرابط"}
                    >
                      {isCopied ? (
                        <Check className="size-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="size-3.5 text-muted-foreground" />
                      )}
                    </Button>
                    <a
                      href={group.url}
                      target="_blank"
                      rel="noreferrer"
                      className="size-7 rounded-lg inline-flex items-center justify-center hover:bg-accent text-muted-foreground hover:text-primary transition-colors"
                      title={t("visitGroup") ?? "زيارة الرابط"}
                    >
                      <ExternalLink className="size-3.5" />
                    </a>
                  </div>
                </div>

                {/* Card Footer: Active Switch & Status */}
                <div className="pt-2 border-t border-border/40 flex items-center justify-between text-xs text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <span className="capitalize font-medium">{group.platform.toLowerCase()}</span>
                    {group.isActive && (
                      <span className="inline-flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
                        <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        <span>{t("active")}</span>
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span>{group.isActive ? t("active") : t("hidden")}</span>
                    <Switch
                      checked={group.isActive}
                      onCheckedChange={(checked) => handleToggleActive(group, checked)}
                      aria-label={t("toggleVisibility")}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit/Add Dialog */}
      <CommunityGroupDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        group={editingGroup}
        onSave={handleSave}
        isLoading={createMutation.isPending || updateMutation.isPending}
      />

      {/* Delete Confirmation */}
      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("deleteConfirmTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("deleteConfirmDesc", { name: deleteTarget?.name ?? "" })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{commonT("cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {commonT("delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
