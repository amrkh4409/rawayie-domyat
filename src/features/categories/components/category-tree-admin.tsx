"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { AlertTriangle, CornerDownLeft, Edit3, Folder, FolderOpen, Loader2, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { ApiError } from "@/lib/api/errors";
import { deleteCategory, getAdminCategories, getCategories } from "@/lib/api/categories";
import { buildCategoryTree, type CategoryTreeNode } from "@/lib/utils/category-tree";
import { useSession } from "@/providers/session-provider";
import { CategoryForm, type CategoryFormEditCategory } from "./category-form";
import { CategoryTreeSkeleton } from "./category-tree-skeleton";

function CategoryRow({
  node,
  depth,
  canDelete,
  onEdit,
  onDelete,
}: {
  node: CategoryTreeNode;
  depth: number;
  canDelete: boolean;
  onEdit: (node: CategoryTreeNode) => void;
  onDelete: (node: CategoryTreeNode) => void;
}) {
  const t = useTranslations("admin.categories");
  const hasChildren = node.children && node.children.length > 0;

  return (
    <div className="space-y-1.5">
      <div
        className="group relative flex items-center justify-between gap-3 rounded-2xl border border-transparent p-3 transition-colors hover:border-border/60 hover:bg-accent/40"
        style={{ paddingInlineStart: `${Math.max(0.75, depth * 2)}rem` }}
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          {depth > 0 && (
            <CornerDownLeft className="size-3.5 text-muted-foreground/40 shrink-0 rtl:scale-x-[-1]" />
          )}
          <div className="size-8 flex items-center justify-center rounded-xl bg-primary/10 text-primary shrink-0 border border-primary/20">
            {hasChildren ? <FolderOpen className="size-4" /> : <Folder className="size-4" />}
          </div>
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm text-foreground truncate">
                {node.name}
              </span>
              {hasChildren && (
                <span className="rounded-md bg-muted px-2 py-0.5 text-[10px] font-bold text-muted-foreground">
                  {t("subCategoryBadge", { count: node.children.length })}
                </span>
              )}
            </div>
            {node.description && (
              <span className="text-xs text-muted-foreground truncate max-w-md">
                {node.description}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="rounded-lg bg-muted/60 px-2 py-0.5 text-xs font-mono font-medium text-muted-foreground">
            #{node.order}
          </span>

          {/* Edit Category Button */}
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onEdit(node)}
            className="size-8 p-0 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10"
            title={t("editBtnTitle")}
          >
            <Edit3 className="size-3.5" />
            <span className="sr-only">{t("edit")}</span>
          </Button>

          {/* Delete Category Button (Admin only) */}
          {canDelete ? (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => onDelete(node)}
              className="size-8 p-0 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
            >
              <Trash2 className="size-3.5" />
              <span className="sr-only">{t("delete")}</span>
            </Button>
          ) : (
            <span className="text-xs text-muted-foreground px-2" title={t("adminOnly")}>
              —
            </span>
          )}
        </div>
      </div>

      {node.children.map((child) => (
        <CategoryRow
          key={child.id}
          node={child}
          depth={depth + 1}
          canDelete={canDelete}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
}

export function CategoryTreeAdmin() {
  const { user } = useSession();
  const queryClient = useQueryClient();
  const t = useTranslations("admin.categories");
  const locale = useLocale();
  const apiLocale = locale === "en" ? "EN" : "AR";
  const [editingNode, setEditingNode] = useState<CategoryTreeNode | CategoryFormEditCategory | null>(null);
  const [deletingNode, setDeletingNode] = useState<CategoryTreeNode | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "categories", apiLocale],
    queryFn: () => getCategories({ locale: apiLocale, limit: 100 }),
  });

  const { data: adminData } = useQuery({
    queryKey: ["admin", "categories", "all"],
    queryFn: () => getAdminCategories({ limit: 100 }),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteCategory,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "categories"] });
      toast.success(t("toastDeleted"));
      setDeletingNode(null);
    },
    onError: (err) => {
      if (err instanceof ApiError) toast.error(err.message);
    },
  });

  if (isLoading || !data) {
    return <CategoryTreeSkeleton />;
  }

  const tree = buildCategoryTree(data.items);

  if (tree.length === 0) {
    return (
      <EmptyState
        icon={Folder}
        title={t("emptyTitle")}
        description={t("emptyDescription")}
      />
    );
  }

  // Delete is Admin+ only per §7.1
  const canDelete = user?.role === "ADMIN" || user?.role === "SUPER_ADMIN";

  return (
    <div className="space-y-1.5">
      {tree.map((node) => (
        <CategoryRow
          key={node.id}
          node={node}
          depth={0}
          canDelete={canDelete}
          onEdit={(target) => {
            const admin = adminData?.items.find((c) => c.id === target.id);
            setEditingNode(
              admin
                ? {
                    id: admin.id,
                    parentId: admin.parentId,
                    order: admin.order,
                    name: target.name,
                    description: target.description,
                    translations: admin.translations,
                  }
                : target,
            );
          }}
          onDelete={(target) => setDeletingNode(target)}
        />
      ))}

      {/* Edit Category Dialog */}
      <Dialog
        open={Boolean(editingNode)}
        onOpenChange={(open) => !open && setEditingNode(null)}
      >
        <DialogContent className="sm:max-w-lg p-6">
          <DialogHeader className="mb-4 pb-3 border-b border-border text-start">
            <DialogTitle className="font-heading text-lg font-bold flex items-center gap-2 text-foreground">
              <Edit3 className="size-5 text-primary" />
              <span>{t("editDialogTitle")}</span>
            </DialogTitle>
            <DialogDescription>
              {t("editDialogDescription")}
            </DialogDescription>
          </DialogHeader>

          {editingNode && (
            <CategoryForm
              categories={data.items}
              category={editingNode}
              onUpdated={() => setEditingNode(null)}
              onCreated={() => setEditingNode(null)}
              onCancel={() => setEditingNode(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Category Confirmation Dialog */}
      <Dialog
        open={Boolean(deletingNode)}
        onOpenChange={(open) => {
          if (!open && !deleteMutation.isPending) {
            setDeletingNode(null);
          }
        }}
      >
        <DialogContent className="relative overflow-hidden sm:max-w-md p-6">
          <AlertTriangle
            className="absolute -end-4 -top-4 size-32 text-destructive/[0.07] -rotate-12 pointer-events-none select-none"
            aria-hidden="true"
          />

          <div className="relative z-10 space-y-4">
            <DialogHeader className="p-0 text-start space-y-1.5">
              <DialogTitle className="font-heading text-lg font-bold text-destructive flex items-center gap-2">
                <span className="size-2 rounded-full bg-destructive shrink-0" />
                <span>{t("deleteConfirm")}</span>
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground leading-relaxed">
                {t("deleteDescription")}
              </DialogDescription>
            </DialogHeader>

            {/* Category preview card */}
            {deletingNode && (
              <div className="rounded-2xl border border-destructive/20 bg-destructive/5 p-4 space-y-2 text-xs text-start">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-foreground">{deletingNode.name}</span>
                  <span className="font-mono text-[11px] text-muted-foreground bg-background px-2 py-0.5 rounded-md border border-border/50">
                    #{deletingNode.order}
                  </span>
                </div>
                {deletingNode.children && deletingNode.children.length > 0 && (
                  <p className="text-xs text-destructive font-medium border-t border-destructive/15 pt-2 flex items-center gap-1.5">
                    <span className="size-1.5 rounded-full bg-destructive shrink-0" />
                    <span>
                      {t("deleteHasChildren", {
                        count: deletingNode.children.length,
                      })}
                    </span>
                  </p>
                )}
              </div>
            )}

            <DialogFooter className="flex-row items-center justify-end gap-2.5 pt-2 border-t border-border/50">
              <Button
                type="button"
                variant="outline"
                disabled={deleteMutation.isPending}
                onClick={() => setDeletingNode(null)}
                className="rounded-xl px-4 text-xs font-semibold border-border/80 hover:bg-accent"
              >
                <span>{t("cancel")}</span>
              </Button>
              <Button
                variant="destructive"
                disabled={deleteMutation.isPending}
                onClick={() => deletingNode && deleteMutation.mutate(deletingNode.id)}
                className="rounded-xl font-bold gap-1.5 px-4 text-xs"
              >
                {deleteMutation.isPending ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Trash2 className="size-3.5" />
                )}
                <span>{deleteMutation.isPending ? t("deleting") : t("delete")}</span>
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
