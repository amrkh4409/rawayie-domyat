"use client";

import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { Plus, FolderPlus, FolderOpen } from "lucide-react";
import { toast } from "sonner";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { CategoryView } from "@/types/api/category";
import { buildCategoryTree, type CategoryTreeNode } from "@/lib/utils/category-tree";
import { createCategory } from "@/lib/api/categories";
import type { Locale } from "@/types/api/enums";
import { cn } from "@/lib/utils";

type FlatCategoryItem = {
  id: string;
  name: string;
  slug: string;
  level: number;
  isParent: boolean;
};

function flattenCategoryTree(
  nodes: CategoryTreeNode[],
  level = 0,
): FlatCategoryItem[] {
  const result: FlatCategoryItem[] = [];
  for (const node of nodes) {
    result.push({
      id: node.id,
      name: node.name,
      slug: node.slug,
      level,
      isParent: node.children.length > 0,
    });
    if (node.children.length > 0) {
      result.push(...flattenCategoryTree(node.children, level + 1));
    }
  }
  return result;
}

/**
 * Controlled category select for the article editor.
 * Builds a hierarchical category tree sorted by parent and subcategories,
 * taking full width with comfortable padding and visual depth indicators,
 * with bilingual Category Creation Dialog (Arabic & English).
 */
export function CategoryPicker({
  categories,
  value,
  onChange,
  className,
}: {
  categories: CategoryView[];
  value?: string;
  onChange: (id: string) => void;
  className?: string;
}) {
  const t = useTranslations("studio.editor");
  const locale = useLocale() as "ar" | "en";
  const apiLocale = locale.toUpperCase() as Locale;

  const [dialogOpen, setDialogOpen] = useState(false);
  const [nameAr, setNameAr] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [parentId, setParentId] = useState<string>("");

  const queryClient = useQueryClient();

  const flatCategories = useMemo(() => {
    const tree = buildCategoryTree(categories);
    return flattenCategoryTree(tree);
  }, [categories]);

  const createMutation = useMutation({
    mutationFn: () => {
      const translations: { locale: Locale; name: string }[] = [];
      const trimmedAr = nameAr.trim();
      const trimmedEn = nameEn.trim();

      if (trimmedAr) {
        translations.push({ locale: "AR", name: trimmedAr });
      }
      if (trimmedEn) {
        translations.push({ locale: "EN", name: trimmedEn });
      }

      if (translations.length === 0) {
        throw new Error("Category name is required");
      }

      return createCategory({
        translations,
        parentId: parentId || undefined,
      });
    },
    onSuccess: (created) => {
      onChange(created.id);
      setNameAr("");
      setNameEn("");
      setParentId("");
      setDialogOpen(false);
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      toast.success(t("saved"));
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : t("saveError"));
    },
  });

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameAr.trim() && !nameEn.trim()) return;
    createMutation.mutate();
  };

  const handleSelectChange = (selectedVal: string) => {
    if (selectedVal === "__CREATE_NEW__") {
      setDialogOpen(true);
      return;
    }
    onChange(selectedVal);
  };

  return (
    <>
      <Select value={value} onValueChange={handleSelectChange}>
        <SelectTrigger
          className={cn(
            "w-full h-10 rounded-xl border border-border/50 bg-card/40 px-3 py-2 text-xs transition-all hover:bg-card/70 focus:ring-2 focus:ring-primary/20",
            className,
          )}
        >
          <SelectValue placeholder={t("categoryPlaceholder")} />
        </SelectTrigger>
        <SelectContent className="w-full min-w-[var(--radix-select-trigger-width)] max-h-72 p-2 rounded-xl border-border/70 shadow-lg">
          {flatCategories.map((c) => (
            <SelectItem
              key={c.id}
              value={c.id}
              className={cn(
                "cursor-pointer rounded-lg py-2 px-3 text-xs transition-colors my-0.5",
                c.level > 0 && "ps-7 text-muted-foreground",
                c.level === 0 && "font-semibold text-foreground",
              )}
            >
              <div className="flex items-center gap-1.5">
                {c.level > 0 && (
                  <span className="text-muted-foreground/60 select-none font-mono">
                    ↳
                  </span>
                )}
                <span>{c.name}</span>
              </div>
            </SelectItem>
          ))}

          <div className="pt-1 mt-1 border-t border-border/40">
            <SelectItem
              value="__CREATE_NEW__"
              className="cursor-pointer rounded-lg py-2 px-3 text-xs font-semibold text-primary focus:bg-primary/10 focus:text-primary"
            >
              <div className="flex items-center gap-1.5">
                <Plus size={13} className="text-primary" />
                <span>{t("addCategory")}</span>
              </div>
            </SelectItem>
          </div>
        </SelectContent>
      </Select>

      {/* ── Bilingual Category Creation Dialog ── */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl p-6">
          <form onSubmit={handleCreateSubmit} className="space-y-4">
            <DialogHeader>
              <div className="flex items-center gap-2">
                <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <FolderPlus size={16} />
                </div>
                <DialogTitle className="text-base font-bold">
                  {t("createCategoryDialogTitle")}
                </DialogTitle>
              </div>
              <DialogDescription className="text-xs text-muted-foreground">
                {t("createCategoryDialogDesc")}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3 pt-2">
              {/* Arabic Name Input */}
              <div className="space-y-1.5">
                <Label htmlFor="cat-name-ar" className="text-xs font-bold flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <span className="rounded-sm bg-primary/10 px-1 py-0.2 text-[10px] font-bold text-primary">AR</span>
                    <span>{t("nameAr")}</span>
                  </span>
                  <span className="text-[11px] text-muted-foreground font-normal">العربية</span>
                </Label>
                <Input
                  id="cat-name-ar"
                  value={nameAr}
                  onChange={(e) => setNameAr(e.target.value)}
                  placeholder="مثال: السياحة البيئية، الحرف اليدوية"
                  dir="rtl"
                  className="h-9 text-xs rounded-xl"
                  autoFocus
                />
              </div>

              {/* English Name Input */}
              <div className="space-y-1.5">
                <Label htmlFor="cat-name-en" className="text-xs font-bold flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <span className="rounded-sm bg-accent px-1 py-0.2 text-[10px] font-bold text-muted-foreground">EN</span>
                    <span>{t("nameEn")}</span>
                  </span>
                  <span className="text-[11px] text-muted-foreground font-normal">English</span>
                </Label>
                <Input
                  id="cat-name-en"
                  value={nameEn}
                  onChange={(e) => setNameEn(e.target.value)}
                  placeholder="e.g. Ecotourism, Handcrafts"
                  dir="ltr"
                  className="h-9 text-xs rounded-xl font-sans"
                />
              </div>

              {/* Parent Category Select (Optional) */}
              <div className="space-y-1.5">
                <Label className="text-xs font-bold flex items-center gap-1.5">
                  <FolderOpen size={13} className="text-primary" />
                  <span>{t("parentCategory")}</span>
                </Label>
                <select
                  value={parentId}
                  onChange={(e) => setParentId(e.target.value)}
                  className="h-9 w-full rounded-xl border border-border/50 bg-background px-3 py-1 text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/20"
                >
                  <option value="">{t("noneRoot")}</option>
                  {categories
                    .filter((c) => !c.parentId)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                </select>
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setDialogOpen(false)}
                className="h-8 rounded-xl text-xs"
              >
                {t("cancel")}
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={(!nameAr.trim() && !nameEn.trim()) || createMutation.isPending}
                className="h-8 rounded-xl text-xs font-bold"
              >
                {createMutation.isPending ? t("saving") : t("createCategoryAction")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}