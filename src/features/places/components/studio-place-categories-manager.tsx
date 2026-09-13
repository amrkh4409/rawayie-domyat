"use client";

import { useState } from "react";
import {
  Armchair,
  Building2,
  Bus,
  Check,
  Compass,
  Edit,
  GraduationCap,
  Hospital,
  Landmark,
  Loader2,
  MapPin,
  Plus,
  ShoppingBag,
  Sparkles,
  Trash2,
  Utensils,
  X,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import {
  createPlaceCategory,
  deletePlaceCategory,
  updatePlaceCategory,
} from "@/lib/api/place-categories";
import { PlaceCategoryIcon } from "./place-category-icon";
import type { PlaceCategoryView } from "@/types/api/place-category";

interface StudioPlaceCategoriesManagerProps {
  initialCategories: PlaceCategoryView[];
  className?: string;
}

const AVAILABLE_ICONS = [
  "landmark",
  "hospital",
  "graduation-cap",
  "armchair",
  "utensils",
  "bus",
  "building",
  "compass",
  "shopping-bag",
  "sparkles",
];

const PRESET_COLORS = [
  "#0284C7",
  "#E11D48",
  "#8B5CF6",
  "#D97706",
  "#10B981",
  "#6366F1",
  "#EC4899",
  "#14B8A6",
];

export function StudioPlaceCategoriesManager({
  initialCategories,
  className,
}: StudioPlaceCategoriesManagerProps) {
  const t = useTranslations("studio.placeCategories");
  const [categories, setCategories] =
    useState<PlaceCategoryView[]>(initialCategories);

  // Dialog State
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] =
    useState<PlaceCategoryView | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Form Fields
  const [arName, setArName] = useState("");
  const [enName, setEnName] = useState("");
  const [arDesc, setArDesc] = useState("");
  const [enDesc, setEnDesc] = useState("");
  const [icon, setIcon] = useState("landmark");
  const [color, setColor] = useState("#0284C7");
  const [order, setOrder] = useState(0);

  const openCreateDialog = () => {
    setEditingCategory(null);
    setArName("");
    setEnName("");
    setArDesc("");
    setEnDesc("");
    setIcon("landmark");
    setColor("#0284C7");
    setOrder(categories.length + 1);
    setDialogOpen(true);
  };

  const openEditDialog = (cat: PlaceCategoryView) => {
    setEditingCategory(cat);
    setArName(cat.name || "");
    setEnName("");
    setArDesc(cat.description || "");
    setEnDesc("");
    setIcon(cat.icon || "landmark");
    setColor(cat.color || "#0284C7");
    setOrder(cat.order || 0);
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!arName.trim()) {
      toast.error(t("arabicName") + " مطلوب");
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingCategory) {
        // Update
        await updatePlaceCategory(editingCategory.id, {
          icon,
          color,
          order,
          translations: [
            { locale: "AR", name: arName.trim(), description: arDesc.trim() || undefined },
            ...(enName.trim() ? [{ locale: "EN" as const, name: enName.trim(), description: enDesc.trim() || undefined }] : []),
          ],
        });
        setCategories((prev) =>
          prev.map((c) =>
            c.id === editingCategory.id
              ? { ...c, name: arName.trim(), description: arDesc.trim() || null, icon, color, order }
              : c,
          ),
        );
      } else {
        // Create
        const created = await createPlaceCategory({
          icon,
          color,
          order,
          translations: [
            { locale: "AR", name: arName.trim(), description: arDesc.trim() || undefined },
            ...(enName.trim() ? [{ locale: "EN" as const, name: enName.trim(), description: enDesc.trim() || undefined }] : []),
          ],
        });
        setCategories((prev) => [
          ...prev,
          {
            id: created.id,
            slug: created.slug,
            icon,
            color,
            parentId: null,
            order,
            name: arName.trim(),
            description: arDesc.trim() || null,
            isFallbackLocale: false,
            placeCount: 0,
          },
        ]);
      }

      toast.success(t("saveSuccess"));
      setDialogOpen(false);
    } catch (err: any) {
      toast.error(err?.message || "Failed to save category");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`${t("deleteConfirm")}\n"${name}"`)) {
      return;
    }

    setDeletingId(id);
    try {
      await deletePlaceCategory(id);
      setCategories((prev) => prev.filter((c) => c.id !== id));
      toast.success(t("deleteSuccess"));
    } catch (err: any) {
      toast.error(err?.message || "Failed to delete category");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className={cn("flex flex-col gap-6", className)}>
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-heading text-foreground">
            {t("title")}
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            {t("subtitle")}
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateDialog}
          className="inline-flex items-center gap-2 rounded-2xl bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground shadow-xs hover:bg-primary/90 transition-all hover:scale-102 cursor-pointer"
        >
          <Plus className="size-4" />
          <span>{t("newCategory")}</span>
        </button>
      </div>

      {/* Categories Table */}
      <div className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-start text-xs">
            <thead className="border-b border-border/60 bg-muted/40 text-muted-foreground font-bold">
              <tr>
                <th className="px-4 py-3.5 text-start">{t("icon")}</th>
                <th className="px-4 py-3.5 text-start">{t("name")}</th>
                <th className="px-4 py-3.5 text-start">{t("color")}</th>
                <th className="px-4 py-3.5 text-start">{t("placesCount")}</th>
                <th className="px-4 py-3.5 text-start">{t("order")}</th>
                <th className="px-4 py-3.5 text-end">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40">
              {categories.map((category) => (
                <tr
                  key={category.id}
                  className="hover:bg-accent/40 transition-colors"
                >
                  <td className="px-4 py-3">
                    <div
                      className="flex size-9 items-center justify-center rounded-xl text-white shadow-2xs"
                      style={{ backgroundColor: category.color || "#0284C7" }}
                    >
                      <PlaceCategoryIcon
                        icon={category.icon}
                        className="size-4 text-white"
                      />
                    </div>
                  </td>

                  <td className="px-4 py-3 font-bold text-foreground">
                    <div className="flex flex-col">
                      <span>{category.name}</span>
                      {category.description && (
                        <span className="text-[11px] font-normal text-muted-foreground line-clamp-1">
                          {category.description}
                        </span>
                      )}
                    </div>
                  </td>

                  <td className="px-4 py-3 font-mono text-[11px]">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="size-3 rounded-full border border-border/40"
                        style={{ backgroundColor: category.color || "#0284C7" }}
                      />
                      <span>{category.color || "#0284C7"}</span>
                    </div>
                  </td>

                  <td className="px-4 py-3 font-bold text-primary">
                    {category.placeCount}
                  </td>

                  <td className="px-4 py-3 text-muted-foreground">
                    {category.order}
                  </td>

                  <td className="px-4 py-3 text-end">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditDialog(category)}
                        title={t("editCategory")}
                        className="rounded-xl border border-border p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors cursor-pointer"
                      >
                        <Edit className="size-3.5 text-primary" />
                      </button>

                      <button
                        type="button"
                        disabled={deletingId === category.id}
                        onClick={() =>
                          handleDelete(category.id, category.name || "")
                        }
                        title="حذف"
                        className="rounded-xl border border-border p-1.5 text-destructive/80 hover:bg-destructive/10 hover:text-destructive transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Dialog Modal */}
      {dialogOpen && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setDialogOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex flex-col max-h-[90vh] max-w-lg w-full overflow-y-auto rounded-3xl bg-card p-6 shadow-2xl border border-border/80 gap-5"
          >
            <div className="flex items-center justify-between border-b border-border/50 pb-3">
              <h3 className="font-bold text-base text-foreground font-heading">
                {editingCategory ? t("editCategory") : t("newCategory")}
              </h3>
              <button
                type="button"
                onClick={() => setDialogOpen(false)}
                className="rounded-full p-1 text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4 text-xs">
              <div className="flex flex-col gap-1.5">
                <label className="font-bold text-foreground">
                  {t("arabicName")} *
                </label>
                <input
                  type="text"
                  required
                  value={arName}
                  onChange={(e) => setArName(e.target.value)}
                  placeholder="مثال: معالم وسياحة، أثاث وصناعات"
                  className="h-10 rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="font-bold text-foreground">
                  {t("englishName")}
                </label>
                <input
                  type="text"
                  value={enName}
                  onChange={(e) => setEnName(e.target.value)}
                  placeholder="e.g. Tourism & Landmarks"
                  className="h-10 rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
                  dir="ltr"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="font-bold text-foreground">
                  {t("arabicDesc")}
                </label>
                <textarea
                  rows={2}
                  value={arDesc}
                  onChange={(e) => setArDesc(e.target.value)}
                  placeholder="وصف مختصر للقسم"
                  className="rounded-xl border border-border/80 bg-background p-3 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
                />
              </div>

              {/* Icon Picker */}
              <div className="flex flex-col gap-2">
                <label className="font-bold text-foreground">{t("icon")}</label>
                <div className="flex flex-wrap gap-2">
                  {AVAILABLE_ICONS.map((ic) => {
                    const isSelected = icon === ic;
                    return (
                      <button
                        key={ic}
                        type="button"
                        onClick={() => setIcon(ic)}
                        className={cn(
                          "flex size-9 items-center justify-center rounded-xl border transition-all cursor-pointer",
                          isSelected
                            ? "border-primary bg-primary text-primary-foreground shadow-xs scale-105"
                            : "border-border/80 bg-background text-muted-foreground hover:bg-accent",
                        )}
                      >
                        <PlaceCategoryIcon icon={ic} className="size-4" />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Color Picker */}
              <div className="flex flex-col gap-2">
                <label className="font-bold text-foreground">{t("color")}</label>
                <div className="flex items-center gap-2">
                  {PRESET_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      className={cn(
                        "size-7 rounded-full border-2 transition-transform cursor-pointer",
                        color === c
                          ? "border-foreground scale-110 shadow-xs"
                          : "border-transparent",
                      )}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                  <input
                    type="text"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    className="h-8 w-24 rounded-lg border border-border/80 bg-background px-2 font-mono text-[11px] text-foreground ms-2"
                    dir="ltr"
                  />
                </div>
              </div>

              {/* Order */}
              <div className="flex flex-col gap-1.5">
                <label className="font-bold text-foreground">{t("order")}</label>
                <input
                  type="number"
                  value={order}
                  onChange={(e) => setOrder(Number(e.target.value))}
                  className="h-10 w-32 rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground"
                />
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/50">
                <button
                  type="button"
                  onClick={() => setDialogOpen(false)}
                  className="rounded-xl border border-border px-4 py-2 font-bold text-muted-foreground hover:bg-accent cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2 font-bold text-primary-foreground shadow-xs hover:bg-primary/90 cursor-pointer disabled:opacity-70"
                >
                  {isSubmitting ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Check className="size-3.5" />
                  )}
                  <span>حفظ القسم</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
