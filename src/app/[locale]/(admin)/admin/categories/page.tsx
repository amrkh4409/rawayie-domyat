"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { FolderPlus, FolderTree, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { CategoryForm } from "@/features/categories/components/category-form";
import { CategoryTreeAdmin } from "@/features/categories/components/category-tree-admin";
import { getCategories } from "@/lib/api/categories";
import { FadeInUp } from "@/components/shared/gsap-animations";

export default function AdminCategoriesPage() {
  const t = useTranslations("admin.categories");
  const locale = useLocale();
  const apiLocale = locale === "en" ? "EN" : "AR";
  const [open, setOpen] = useState(false);
  const { data } = useQuery({
    queryKey: ["admin", "categories", apiLocale],
    queryFn: () => getCategories({ locale: apiLocale, limit: 100 }),
  });

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
      <div className="space-y-8">
        {/* Header Banner */}
        <FadeInUp>
          <div className="relative overflow-hidden rounded-3xl border border-border/60 bg-gradient-to-br from-primary/10 via-card to-accent/15 p-6 sm:p-8 shadow-xs">
            <div className="absolute top-0 end-0 size-64 rounded-full bg-primary/10 blur-3xl pointer-events-none" />
            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 border border-primary/20 px-3 py-1 text-xs font-semibold text-primary">
                  <Sparkles className="size-3.5" />
                  <span>{t("badge")}</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight font-heading text-foreground">
                  {t("title")}
                </h1>
                <p className="text-sm text-muted-foreground max-w-xl">
                  {t("description")}
                </p>
              </div>

              <Dialog open={open} onOpenChange={setOpen}>
                <DialogTrigger asChild>
                  <Button className="rounded-2xl gap-2 font-bold shadow-xs">
                    <FolderPlus className="size-4" />
                    <span>{t("newCategory")}</span>
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl rounded-3xl p-6">
                  <DialogHeader>
                    <DialogTitle className="text-xl font-bold font-heading">
                      {t("newCategory")}
                    </DialogTitle>
                    <DialogDescription className="text-xs text-muted-foreground">
                      {t("dialogDescription")}
                    </DialogDescription>
                  </DialogHeader>
                  <CategoryForm
                    categories={data?.items ?? []}
                    onCreated={() => setOpen(false)}
                    onUpdated={() => setOpen(false)}
                    onCancel={() => setOpen(false)}
                  />
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </FadeInUp>

        {/* Category Tree Container */}
        <FadeInUp delay={0.1}>
          <div className="rounded-3xl border border-border/60 bg-card p-5 sm:p-7 space-y-4">
            <div className="flex items-center justify-between pb-4 border-b border-border/60">
              <div className="flex items-center gap-2 text-sm font-bold text-foreground">
                <FolderTree className="size-4 text-primary" />
                <span>{t("treeTitle", { count: data?.items.length ?? 0 })}</span>
              </div>
              <span className="text-xs text-muted-foreground">
                {t("treeHint")}
              </span>
            </div>

            <CategoryTreeAdmin />
          </div>
        </FadeInUp>
      </div>
    </div>
  );
}
