"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowUpDown,
  Building2,
  Check,
  Compass,
  Edit,
  ExternalLink,
  Eye,
  Hash,
  LayoutGrid,
  Loader2,
  Map,
  MapPin,
  Palette,
  Plus,
  Search,
  Sparkles,
  Table as TableIcon,
  Tags,
  Trash2,
  X,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { FadeInUp } from "@/components/shared/gsap-animations";
import {
  createPlaceCategory,
  deletePlaceCategory,
  getPlaceCategoryBySlug,
  updatePlaceCategory,
} from "@/lib/api/place-categories";
import { PlaceCategoryIcon } from "./place-category-icon";
import type {
  PlaceCategoryTranslationView,
  PlaceCategoryView,
} from "@/types/api/place-category";

interface StudioPlaceCategoriesManagerProps {
  initialCategories: PlaceCategoryView[];
  className?: string;
}

const ICON_GROUPS = [
  {
    titleAr: "الضيافة والأطعمة",
    titleEn: "Hospitality & Food",
    icons: [
      { id: "utensils", label: "مطاعم ومأكولات" },
      { id: "coffee", label: "مقاهي وكافيهات" },
      { id: "cake", label: "حلويات ومخابز" },
      { id: "hotel", label: "فنادق ومنتجعات" },
      { id: "bed", label: "شقق فندقية" },
    ],
  },
  {
    titleAr: "الأثاث والصناعة",
    titleEn: "Furniture & Industry",
    icons: [
      { id: "armchair", label: "أثاث وموبيليات" },
      { id: "factory", label: "مصانع وورش" },
      { id: "store", label: "معارض ومحلات" },
      { id: "sparkles", label: "حرف وتشطيبات" },
    ],
  },
  {
    titleAr: "السياحة والبحر",
    titleEn: "Tourism & Coast",
    icons: [
      { id: "landmark", label: "معالم ومزارات" },
      { id: "waves", label: "شواطئ ورأس البر" },
      { id: "anchor", label: "موانئ وصيد" },
      { id: "palmtree", label: "حدائق ومتنزهات" },
      { id: "compass", label: "استكشاف وسياحة" },
      { id: "camera", label: "معالم تصويرية" },
    ],
  },
  {
    titleAr: "الصحة والتعليم",
    titleEn: "Health & Education",
    icons: [
      { id: "hospital", label: "مستشفيات ومراكز" },
      { id: "heart-pulse", label: "عيادات وطوارئ" },
      { id: "stethoscope", label: "صيدليات ورعاية" },
      { id: "graduation-cap", label: "جامعات وكليات" },
      { id: "book-open", label: "مدارس ومكتبات" },
    ],
  },
  {
    titleAr: "النقل والخدمات",
    titleEn: "Transport & Civic",
    icons: [
      { id: "bus", label: "مواقف ونقل" },
      { id: "navigation", label: "مواصلات ومحطات" },
      { id: "shopping-bag", label: "أسواق ومولات" },
      { id: "building", label: "مقار حكومية" },
      { id: "fish", label: "سوق الأسماك" },
      { id: "map-pin", label: "موقع عام" },
    ],
  },
];

const PRESET_COLORS = [
  { hex: "#0284C7", label: "أزرق متوسطي" },
  { hex: "#0D9488", label: "تيل ساحلي" },
  { hex: "#10B981", label: "زمردي النيل" },
  { hex: "#D97706", label: "خشب دمياطي ذهبي" },
  { hex: "#EA580C", label: "تيراكوتا حرفي" },
  { hex: "#E11D48", label: "وردي كركديه" },
  { hex: "#8B5CF6", label: "بنفسجي ملكي" },
  { hex: "#6366F1", label: "نيلي حديث" },
  { hex: "#CA8A04", label: "أوكر ذهبي" },
  { hex: "#EC4899", label: "وردي قرمزي" },
  { hex: "#475569", label: "رمادي إداري" },
  { hex: "#1E293B", label: "كحلي كلاسيكي" },
];

type SortOption = "order" | "name" | "places";

export function StudioPlaceCategoriesManager({
  initialCategories,
  className,
}: StudioPlaceCategoriesManagerProps) {
  const t = useTranslations("studio.placeCategories");

  const [categories, setCategories] =
    useState<PlaceCategoryView[]>(initialCategories);

  useEffect(() => {
    if (initialCategories) {
      setCategories(initialCategories);
    }
  }, [initialCategories]);

  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("order");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");

  // Create / Edit Modal State
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] =
    useState<PlaceCategoryView | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeLangTab, setActiveLangTab] = useState<"ar" | "en">("ar");

  // Form Fields
  const [arName, setArName] = useState("");
  const [enName, setEnName] = useState("");
  const [slug, setSlug] = useState("");
  const [arDesc, setArDesc] = useState("");
  const [enDesc, setEnDesc] = useState("");
  const [icon, setIcon] = useState("landmark");
  const [color, setColor] = useState("#0284C7");
  const [order, setOrder] = useState(0);

  // Delete State
  const [categoryToDelete, setCategoryToDelete] =
    useState<PlaceCategoryView | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Metrics
  const totalCategories = categories.length;
  const totalPlacesCount = useMemo(
    () => categories.reduce((sum, cat) => sum + (cat.placeCount || 0), 0),
    [categories],
  );
  const mostActiveCategory = useMemo(() => {
    if (categories.length === 0) return null;
    return [...categories].sort(
      (a, b) => (b.placeCount || 0) - (a.placeCount || 0),
    )[0];
  }, [categories]);

  // Filtered & Sorted Categories
  const filteredCategories = useMemo(() => {
    return categories
      .filter((cat) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase().trim();
        return (
          cat.name?.toLowerCase().includes(q) ||
          cat.slug?.toLowerCase().includes(q) ||
          cat.description?.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === "name") {
          return (a.name || "").localeCompare(b.name || "", "ar");
        }
        if (sortBy === "places") {
          return (b.placeCount || 0) - (a.placeCount || 0);
        }
        return (a.order || 0) - (b.order || 0);
      });
  }, [categories, search, sortBy]);

  const openCreateDialog = () => {
    setEditingCategory(null);
    setActiveLangTab("ar");
    setArName("");
    setEnName("");
    setSlug("");
    setArDesc("");
    setEnDesc("");
    setIcon("landmark");
    setColor("#0284C7");
    setOrder(categories.length + 1);
    setDialogOpen(true);
  };

  const openEditDialog = (cat: PlaceCategoryView) => {
    setEditingCategory(cat);
    setActiveLangTab("ar");

    const arTrans = cat.translations?.find((t) => t.locale === "AR");
    const enTrans = cat.translations?.find((t) => t.locale === "EN");

    setArName(arTrans?.name || cat.name || "");
    setArDesc(arTrans?.description || cat.description || "");
    setEnName(enTrans?.name || "");
    setEnDesc(enTrans?.description || "");
    setSlug(cat.slug || "");
    setIcon(cat.icon || "landmark");
    setColor(cat.color || "#0284C7");
    setOrder(cat.order || 0);
    setDialogOpen(true);

    // If English translation wasn't in the initial listing, fetch full details asynchronously
    if (!enTrans) {
      getPlaceCategoryBySlug(cat.slug)
        .then((detail: any) => {
          if (detail?.translations) {
            const ar = detail.translations.find((t: any) => t.locale === "AR");
            const en = detail.translations.find((t: any) => t.locale === "EN");
            if (ar?.name) setArName(ar.name);
            if (ar?.description) setArDesc(ar.description);
            if (en?.name) setEnName(en.name);
            if (en?.description) setEnDesc(en.description);
          }
        })
        .catch(() => {});
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!arName.trim()) {
      setActiveLangTab("ar");
      toast.error(t("arabicName") + " مطلوب");
      return;
    }

    setIsSubmitting(true);
    try {
      const translationsPayload = [
        {
          locale: "AR" as const,
          name: arName.trim(),
          description: arDesc.trim() || undefined,
        },
        ...(enName.trim()
          ? [
              {
                locale: "EN" as const,
                name: enName.trim(),
                description: enDesc.trim() || undefined,
              },
            ]
          : []),
      ];

      const updatedTranslations: PlaceCategoryTranslationView[] = [
        {
          locale: "AR" as const,
          name: arName.trim(),
          description: arDesc.trim() || null,
        },
        ...(enName.trim()
          ? [
              {
                locale: "EN" as const,
                name: enName.trim(),
                description: enDesc.trim() || null,
              },
            ]
          : []),
      ];

      if (editingCategory) {
        await updatePlaceCategory(editingCategory.id, {
          icon,
          color,
          order,
          slug: slug.trim() || undefined,
          translations: translationsPayload,
        });

        setCategories((prev) =>
          prev.map((c) =>
            c.id === editingCategory.id
              ? {
                  ...c,
                  name: arName.trim(),
                  description: arDesc.trim() || null,
                  slug: slug.trim() || c.slug,
                  icon,
                  color,
                  order,
                  translations: updatedTranslations,
                }
              : c,
          ),
        );
      } else {
        const created = await createPlaceCategory({
          icon,
          color,
          order,
          slug: slug.trim() || undefined,
          translations: translationsPayload,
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
            translations: updatedTranslations,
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

  const handleConfirmDelete = async () => {
    if (!categoryToDelete) return;
    setIsDeleting(true);
    try {
      await deletePlaceCategory(categoryToDelete.id);
      setCategories((prev) => prev.filter((c) => c.id !== categoryToDelete.id));
      toast.success(t("deleteSuccess"));
      setCategoryToDelete(null);
    } catch (err: any) {
      toast.error(err?.message || "Failed to delete category");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div
      className={cn(
        "mx-auto max-w-7xl space-y-6 sm:space-y-8 px-4 sm:px-6 lg:px-8 py-6 sm:py-8",
        className,
      )}
    >
      {/* ── 1. HEADER BANNER ────────────────────────────────────────── */}
      <FadeInUp duration={0.4}>
        <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-border/70 bg-gradient-to-br from-primary/10 via-card to-accent/15 p-5 sm:p-7 md:p-8 shadow-xs">
          <div className="pointer-events-none absolute end-0 top-0 size-72 rounded-full bg-primary/10 blur-3xl" />
          <div className="relative z-10 flex flex-col gap-5 sm:gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1.5 sm:space-y-2 text-start">
              <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
                <Tags className="size-3.5" />
                <span>{t("title")}</span>
              </div>
              <h1 className="font-heading text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight text-foreground">
                {t("title")}
              </h1>
              <p className="max-w-2xl text-xs sm:text-sm leading-relaxed text-muted-foreground">
                {t("subtitle")}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:self-start">
              <Link
                href="/map"
                target="_blank"
                className={buttonVariants({
                  variant: "outline",
                  size: "sm",
                  className:
                    "h-9 gap-1.5 rounded-xl font-bold text-xs shadow-2xs hover:border-primary/40",
                })}
              >
                <Map className="size-3.5 text-primary" />
                <span>{t("viewOnMap")}</span>
              </Link>

              <Link
                href="/studio/places"
                className={buttonVariants({
                  variant: "outline",
                  size: "sm",
                  className:
                    "h-9 gap-1.5 rounded-xl font-bold text-xs shadow-2xs hover:border-primary/40",
                })}
              >
                <MapPin className="size-3.5 text-muted-foreground" />
                <span>{t("managePlaces")}</span>
              </Link>

              <Button
                type="button"
                size="sm"
                onClick={openCreateDialog}
                className="h-9 gap-1.5 rounded-xl font-bold text-xs shadow-xs"
              >
                <Plus className="size-4" />
                <span>{t("newCategory")}</span>
              </Button>
            </div>
          </div>
        </div>
      </FadeInUp>

      {/* ── 2. METRICS RIBBON ───────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        {/* Total Categories */}
        <div className="flex items-center gap-3.5 rounded-2xl border border-border/70 bg-card p-4 transition-all hover:border-border">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Tags className="size-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-bold text-muted-foreground">
              {t("totalCategories")}
            </div>
            <div className="font-heading text-xl font-extrabold text-foreground">
              {totalCategories}
            </div>
          </div>
        </div>

        {/* Total Linked Places */}
        <div className="flex items-center gap-3.5 rounded-2xl border border-border/70 bg-card p-4 transition-all hover:border-border">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <MapPin className="size-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-bold text-muted-foreground">
              {t("totalPlaces")}
            </div>
            <div className="font-heading text-xl font-extrabold text-foreground">
              {totalPlacesCount}
            </div>
          </div>
        </div>

        {/* Most Active Category */}
        <div className="flex items-center gap-3.5 rounded-2xl border border-border/70 bg-card p-4 transition-all hover:border-border">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
            <Sparkles className="size-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-bold text-muted-foreground">
              {t("mostActive")}
            </div>
            <div className="font-heading text-sm font-extrabold text-foreground truncate">
              {mostActiveCategory?.name || "—"}
            </div>
            <div className="text-[10px] text-muted-foreground">
              {mostActiveCategory
                ? `${mostActiveCategory.placeCount} ${t("placesCountSuffix")}`
                : "—"}
            </div>
          </div>
        </div>
      </div>

      {/* ── 3. SEARCH & CONTROLS ────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 rounded-2xl border border-border/70 bg-card p-3 sm:p-4">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("searchPlaceholder")}
            className="h-10 w-full rounded-xl border border-border/70 bg-background pe-8 ps-9 text-xs text-foreground placeholder:text-muted-foreground/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute end-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        {/* Sort & View Mode Switcher */}
        <div className="flex items-center gap-2">
          {/* Sort Selector */}
          <div className="flex items-center gap-1.5 rounded-xl border border-border/70 bg-background px-2.5 py-1 text-xs">
            <ArrowUpDown className="size-3.5 text-muted-foreground" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="bg-transparent text-xs font-bold text-foreground focus-visible:outline-none cursor-pointer"
            >
              <option value="order">{t("sortOrder")}</option>
              <option value="name">{t("sortName")}</option>
              <option value="places">{t("sortPlaces")}</option>
            </select>
          </div>

          {/* View Toggle */}
          <div className="flex items-center rounded-xl border border-border/70 bg-background p-1">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              title={t("viewModeGrid")}
              className={cn(
                "rounded-lg p-1.5 transition-colors cursor-pointer",
                viewMode === "grid"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <LayoutGrid className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              title={t("viewModeTable")}
              className={cn(
                "rounded-lg p-1.5 transition-colors cursor-pointer",
                viewMode === "table"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <TableIcon className="size-4" />
            </button>
          </div>
        </div>
      </div>

      {/* ── 4. CATEGORIES CONTENT ───────────────────────────────────── */}
      {filteredCategories.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border/70 bg-card/50 p-12 text-center">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground mb-3">
            <Tags className="size-6" />
          </div>
          <h3 className="font-heading text-base font-bold text-foreground">
            {t("noCategoriesFound")}
          </h3>
          <p className="mt-1 text-xs text-muted-foreground max-w-sm">
            {search
              ? "جرّب تعديل كلمات البحث لتصل إلى القسم المطلوب."
              : "لم يتم إنشاء أي أقسام للأماكن بعد. يمكنك البدء بإضافة القسم الأول الآن."}
          </p>
          {search && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setSearch("")}
              className="mt-4 rounded-xl text-xs font-bold"
            >
              مسح البحث
            </Button>
          )}
        </div>
      ) : viewMode === "grid" ? (
        /* ── GRID VIEW ────────────────────────────────────────────── */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {filteredCategories.map((category) => {
            const catColor = category.color || "#0284C7";
            return (
              <div
                key={category.id}
                className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-border/70 bg-card p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-xs"
              >
                <div>
                  {/* Top Header: Icon & Order & Actions */}
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div
                      className="flex size-12 items-center justify-center rounded-2xl text-white shadow-2xs transition-transform duration-200 group-hover:scale-105"
                      style={{ backgroundColor: catColor }}
                    >
                      <PlaceCategoryIcon
                        icon={category.icon}
                        className="size-6 text-white"
                      />
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-full border border-border/60 bg-muted/60 px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                        <Hash className="size-2.5" />
                        <span>{category.order}</span>
                      </span>

                      <button
                        type="button"
                        onClick={() => openEditDialog(category)}
                        title={t("editCategory")}
                        className="rounded-xl border border-border/70 p-1.5 text-muted-foreground hover:border-primary/30 hover:bg-accent hover:text-foreground transition-colors cursor-pointer"
                      >
                        <Edit className="size-3.5 text-primary" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setCategoryToDelete(category)}
                        title={t("deleteCategory")}
                        className="rounded-xl border border-border/70 p-1.5 text-muted-foreground hover:border-destructive/30 hover:bg-destructive/10 hover:text-destructive transition-colors cursor-pointer"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Category Title & Slug */}
                  <div className="space-y-1 mb-2.5">
                    <h3 className="font-heading text-base font-extrabold text-foreground group-hover:text-primary transition-colors">
                      {category.name}
                    </h3>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] text-muted-foreground/90 bg-muted/70 px-2 py-0.5 rounded-md">
                        {category.slug}
                      </span>
                      <span
                        className="inline-block size-2 rounded-full border border-border/40"
                        style={{ backgroundColor: catColor }}
                        title={catColor}
                      />
                    </div>
                  </div>

                  {/* Description */}
                  <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2 min-h-8">
                    {category.description || "لا يوجد وصف مدخل لهذا القسم حالياً."}
                  </p>
                </div>

                {/* Card Footer: Places Count Link & Map Link */}
                <div className="mt-5 pt-3.5 border-t border-border/50 flex items-center justify-between text-xs">
                  <Link
                    href={`/studio/places?category=${category.slug || category.id}`}
                    className="inline-flex items-center gap-1.5 font-bold text-primary hover:underline hover:opacity-85 transition-opacity"
                  >
                    <MapPin className="size-3.5" />
                    <span>
                      {category.placeCount} {t("placesCountSuffix")}
                    </span>
                  </Link>

                  <Link
                    href={`/map?category=${category.slug}`}
                    target="_blank"
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <span>{t("viewOnMap")}</span>
                    <ExternalLink className="size-3" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* ── TABLE VIEW ───────────────────────────────────────────── */
        <div className="overflow-hidden rounded-2xl border border-border/70 bg-card">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-muted/40">
                <TableRow className="border-border/60 hover:bg-transparent">
                  <TableHead className="w-16 px-4 py-3.5 text-start font-bold">
                    {t("icon")}
                  </TableHead>
                  <TableHead className="px-4 py-3.5 text-start font-bold">
                    {t("name")}
                  </TableHead>
                  <TableHead className="px-4 py-3.5 text-start font-bold">
                    {t("color")}
                  </TableHead>
                  <TableHead className="px-4 py-3.5 text-start font-bold">
                    {t("placesCount")}
                  </TableHead>
                  <TableHead className="px-4 py-3.5 text-start font-bold">
                    {t("order")}
                  </TableHead>
                  <TableHead className="px-4 py-3.5 text-end font-bold">
                    الإجراءات
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-border/40">
                {filteredCategories.map((category) => {
                  const catColor = category.color || "#0284C7";
                  return (
                    <TableRow
                      key={category.id}
                      className="border-border/40 hover:bg-accent/30 transition-colors"
                    >
                      {/* Icon */}
                      <TableCell className="px-4 py-3">
                        <div
                          className="flex size-9 items-center justify-center rounded-xl text-white shadow-2xs"
                          style={{ backgroundColor: catColor }}
                        >
                          <PlaceCategoryIcon
                            icon={category.icon}
                            className="size-4.5 text-white"
                          />
                        </div>
                      </TableCell>

                      {/* Name & Slug & Desc */}
                      <TableCell className="px-4 py-3">
                        <div className="flex flex-col gap-0.5">
                          <span className="font-heading font-bold text-foreground">
                            {category.name}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[10px] text-muted-foreground/80">
                              {category.slug}
                            </span>
                            {category.description && (
                              <span className="text-[11px] text-muted-foreground line-clamp-1">
                                • {category.description}
                              </span>
                            )}
                          </div>
                        </div>
                      </TableCell>

                      {/* Color */}
                      <TableCell className="px-4 py-3 font-mono text-[11px]">
                        <div className="flex items-center gap-2">
                          <span
                            className="size-3.5 rounded-full border border-border/40"
                            style={{ backgroundColor: catColor }}
                          />
                          <span className="text-muted-foreground">
                            {catColor}
                          </span>
                        </div>
                      </TableCell>

                      {/* Places Count */}
                      <TableCell className="px-4 py-3">
                        <Link
                          href={`/studio/places?category=${category.slug || category.id}`}
                          className="inline-flex items-center gap-1 font-bold text-primary hover:underline"
                        >
                          <MapPin className="size-3.5" />
                          <span>{category.placeCount}</span>
                        </Link>
                      </TableCell>

                      {/* Order */}
                      <TableCell className="px-4 py-3">
                        <span className="inline-flex items-center rounded-md border border-border/60 bg-muted/50 px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
                          #{category.order}
                        </span>
                      </TableCell>

                      {/* Actions */}
                      <TableCell className="px-4 py-3 text-end">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={`/map?category=${category.slug}`}
                            target="_blank"
                            title={t("viewOnMap")}
                            className="rounded-xl border border-border/70 p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
                          >
                            <ExternalLink className="size-3.5" />
                          </Link>

                          <button
                            type="button"
                            onClick={() => openEditDialog(category)}
                            title={t("editCategory")}
                            className="rounded-xl border border-border/70 p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors cursor-pointer"
                          >
                            <Edit className="size-3.5 text-primary" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setCategoryToDelete(category)}
                            title={t("deleteCategory")}
                            className="rounded-xl border border-border/70 p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors cursor-pointer"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      {/* ── 5. CREATE / EDIT CATEGORY MODAL DIALOG ──────────────────── */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent
          role="dialog"
          className="max-h-[92vh] max-w-xl overflow-y-auto rounded-3xl p-6 sm:p-7 border border-border/80 shadow-2xl"
        >
          <DialogHeader className="border-b border-border/50 pb-3.5 text-start">
            <DialogTitle className="font-heading text-lg font-extrabold text-foreground">
              {editingCategory ? t("editCategory") : t("newCategory")}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              {t("subtitle")}
            </DialogDescription>
          </DialogHeader>

          {/* Live Card Preview */}
          <div className="rounded-2xl border border-border/70 bg-muted/30 p-4 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-bold text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Eye className="size-3.5 text-primary" />
                <span>{t("preview")}</span>
                <span className="text-[10px] font-normal text-muted-foreground">
                  ({activeLangTab === "ar" ? "معاينة بالعربية" : "English Preview"})
                </span>
              </span>
              <span className="font-mono text-[10px]">#{order}</span>
            </div>

            <div className="flex items-start gap-3.5 rounded-xl border border-border/80 bg-card p-3.5">
              <div
                className="flex size-11 shrink-0 items-center justify-center rounded-xl text-white shadow-2xs"
                style={{ backgroundColor: color }}
              >
                <PlaceCategoryIcon icon={icon} className="size-5.5 text-white" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-heading font-extrabold text-foreground text-sm">
                  {activeLangTab === "ar"
                    ? arName || "اسم القسم بالعربية"
                    : enName || arName || "Category Name (EN)"}
                </div>
                <div className="font-mono text-[10px] text-muted-foreground mt-0.5">
                  {slug || (enName ? enName.toLowerCase().replace(/\s+/g, "-") : "category-slug")}
                </div>
                <p className="text-[11px] text-muted-foreground line-clamp-1 mt-1">
                  {activeLangTab === "ar"
                    ? arDesc || "الوصف المختصر للقسم سيظهر هنا..."
                    : enDesc || arDesc || "English category description preview will appear here..."}
                </p>
              </div>
            </div>
          </div>

          {/* Language Switcher Tabs */}
          <div className="flex items-center justify-between rounded-2xl border border-border/70 bg-muted/40 p-1.5 mt-1">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setActiveLangTab("ar")}
                className={cn(
                  "flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer",
                  activeLangTab === "ar"
                    ? "bg-background text-foreground shadow-2xs border border-border/60"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <span>العربية (AR)</span>
                {arName.trim() && (
                  <Check className="size-3 text-emerald-600 dark:text-emerald-400" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveLangTab("en")}
                className={cn(
                  "flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer",
                  activeLangTab === "en"
                    ? "bg-background text-foreground shadow-2xs border border-border/60"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <span>English (EN)</span>
                {enName.trim() && (
                  <Check className="size-3 text-emerald-600 dark:text-emerald-400" />
                )}
              </button>
            </div>

            <span className="text-[10px] font-medium text-muted-foreground px-2">
              {activeLangTab === "ar" ? "بيانات اللغة العربية *" : "English Localization"}
            </span>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4 text-xs mt-1">
            {/* Arabic Tab Content */}
            {activeLangTab === "ar" && (
              <div className="space-y-3 animate-in fade-in-50 duration-150">
                {/* Arabic Name (Required) */}
                <div className="flex flex-col gap-1.5">
                  <label className="font-bold text-foreground flex items-center justify-between">
                    <span className="flex items-center gap-1">
                      <span>{t("name")}</span>
                      <span className="text-muted-foreground font-normal">
                        ({t("arabicName")})
                      </span>
                      <span className="text-destructive">*</span>
                    </span>
                    <span className="text-[10px] font-bold text-primary">مطلوب</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={arName}
                    onChange={(e) => setArName(e.target.value)}
                    placeholder="مثال: مطاعم ومأكولات، معالم وسياحة، أثاث وموبيليات"
                    className="h-10 rounded-xl border border-border/70 bg-background px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
                  />
                </div>

                {/* Arabic Description */}
                <div className="flex flex-col gap-1.5">
                  <label className="font-bold text-foreground">
                    {t("arabicDesc")}
                  </label>
                  <textarea
                    rows={3}
                    value={arDesc}
                    onChange={(e) => setArDesc(e.target.value)}
                    placeholder="اكتب وصفاً توضيحياً لأماكن وأنشطة هذا القسم باللغة العربية..."
                    className="rounded-xl border border-border/70 bg-background p-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
                  />
                </div>
              </div>
            )}

            {/* English Tab Content */}
            {activeLangTab === "en" && (
              <div className="space-y-3 animate-in fade-in-50 duration-150">
                {/* English Name */}
                <div className="flex flex-col gap-1.5">
                  <label className="font-bold text-foreground flex items-center justify-between">
                    <span className="flex items-center gap-1">
                      <span>{t("englishName")}</span>
                      <span className="text-muted-foreground font-normal">
                        (Category English Name)
                      </span>
                    </span>
                    <span className="text-[10px] text-muted-foreground">موصى به</span>
                  </label>
                  <input
                    type="text"
                    value={enName}
                    onChange={(e) => {
                      setEnName(e.target.value);
                      if (!slug && !editingCategory) {
                        setSlug(
                          e.target.value
                            .toLowerCase()
                            .trim()
                            .replace(/[^a-z0-9]+/g, "-")
                            .replace(/^-|-$/g, ""),
                        );
                      }
                    }}
                    placeholder="e.g. Restaurants & Food, Tourism & Landmarks, Furniture"
                    className="h-10 rounded-xl border border-border/70 bg-background px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
                    dir="ltr"
                  />
                </div>

                {/* English Description */}
                <div className="flex flex-col gap-1.5">
                  <label className="font-bold text-foreground">
                    {t("englishDesc")}
                  </label>
                  <textarea
                    rows={3}
                    value={enDesc}
                    onChange={(e) => setEnDesc(e.target.value)}
                    placeholder="Enter a brief, descriptive summary of places in this category in English..."
                    className="rounded-xl border border-border/70 bg-background p-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
                    dir="ltr"
                  />
                </div>
              </div>
            )}

            {/* Slug & Order Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="flex flex-col gap-1.5">
                <label className="font-bold text-foreground">
                  {t("slug")}
                </label>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="e.g. restaurants-food"
                  className="h-10 rounded-xl border border-border/70 bg-background px-3 font-mono text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
                  dir="ltr"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="font-bold text-foreground">{t("order")}</label>
                <input
                  type="number"
                  value={order}
                  onChange={(e) => setOrder(Number(e.target.value))}
                  className="h-10 rounded-xl border border-border/70 bg-background px-3 font-mono text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
                />
              </div>
            </div>

            {/* Icon Picker (Categorized) */}
            <div className="flex flex-col gap-2 rounded-2xl border border-border/70 bg-muted/20 p-3.5">
              <label className="font-bold text-foreground flex items-center gap-1.5">
                <Sparkles className="size-3.5 text-primary" />
                <span>{t("selectIcon")}</span>
              </label>

              <div className="space-y-3">
                {ICON_GROUPS.map((group) => (
                  <div key={group.titleAr} className="space-y-1.5">
                    <span className="text-[10px] font-bold text-muted-foreground block">
                      {group.titleAr}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {group.icons.map((ic) => {
                        const isSelected = icon === ic.id;
                        return (
                          <button
                            key={ic.id}
                            type="button"
                            onClick={() => setIcon(ic.id)}
                            title={ic.label}
                            className={cn(
                              "flex size-9 items-center justify-center rounded-xl border transition-all cursor-pointer",
                              isSelected
                                ? "border-primary bg-primary text-primary-foreground shadow-xs scale-105"
                                : "border-border/70 bg-background text-muted-foreground hover:border-primary/40 hover:bg-accent hover:text-foreground",
                            )}
                          >
                            <PlaceCategoryIcon icon={ic.id} className="size-4" />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Color Picker (Curated Damietta Palette + Hex) */}
            <div className="flex flex-col gap-2 rounded-2xl border border-border/70 bg-muted/20 p-3.5">
              <label className="font-bold text-foreground flex items-center gap-1.5">
                <Palette className="size-3.5 text-primary" />
                <span>{t("selectColor")}</span>
              </label>

              <div className="flex flex-wrap items-center gap-2">
                {PRESET_COLORS.map((pc) => {
                  const isSelected = color.toUpperCase() === pc.hex.toUpperCase();
                  return (
                    <button
                      key={pc.hex}
                      type="button"
                      onClick={() => setColor(pc.hex)}
                      title={pc.label}
                      className={cn(
                        "flex size-7 items-center justify-center rounded-full border-2 transition-all cursor-pointer",
                        isSelected
                          ? "border-foreground scale-110 shadow-xs"
                          : "border-transparent hover:scale-105",
                      )}
                      style={{ backgroundColor: pc.hex }}
                    >
                      {isSelected && <Check className="size-3 text-white drop-shadow-sm" />}
                    </button>
                  );
                })}

                {/* Native Picker & Hex Input */}
                <div className="flex items-center gap-1.5 ms-auto">
                  <input
                    type="color"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    className="size-7 rounded-lg border border-border/70 p-0 cursor-pointer bg-transparent"
                    title="التقاط لون مخصص"
                  />
                  <input
                    type="text"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    className="h-8 w-24 rounded-lg border border-border/70 bg-background px-2 font-mono text-[11px] text-foreground"
                    dir="ltr"
                  />
                </div>
              </div>
            </div>

            {/* Display Order */}
            <div className="flex flex-col gap-1.5">
              <label className="font-bold text-foreground">{t("order")}</label>
              <input
                type="number"
                value={order}
                onChange={(e) => setOrder(Number(e.target.value))}
                className="h-10 w-32 rounded-xl border border-border/70 bg-background px-3 font-mono text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
              />
            </div>

            {/* Submit Buttons */}
            <DialogFooter className="flex items-center justify-end gap-2 pt-3 border-t border-border/50">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setDialogOpen(false)}
                className="rounded-xl font-bold text-xs"
              >
                {t("cancel")}
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isSubmitting}
                className="gap-1.5 rounded-xl font-bold text-xs shadow-xs"
              >
                {isSubmitting ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Check className="size-3.5" />
                )}
                <span>{t("save")}</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── 6. DELETE CONFIRMATION ALERT DIALOG ─────────────────────── */}
      <AlertDialog
        open={Boolean(categoryToDelete)}
        onOpenChange={(open) => !open && setCategoryToDelete(null)}
      >
        <AlertDialogContent className="rounded-3xl border border-border/80 shadow-2xl p-6">
          <AlertDialogHeader className="text-start">
            {categoryToDelete && categoryToDelete.placeCount > 0 ? (
              <>
                <div className="flex size-11 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 mb-2">
                  <AlertTriangle className="size-5" />
                </div>
                <AlertDialogTitle className="font-heading text-base font-extrabold text-foreground">
                  {t("cannotDeleteTitle")}
                </AlertDialogTitle>
                <AlertDialogDescription className="text-xs text-muted-foreground leading-relaxed pt-1">
                  {t("cannotDeleteDesc", {
                    count: categoryToDelete.placeCount,
                  })}
                </AlertDialogDescription>
              </>
            ) : (
              <>
                <div className="flex size-11 items-center justify-center rounded-2xl bg-destructive/10 text-destructive mb-2">
                  <Trash2 className="size-5" />
                </div>
                <AlertDialogTitle className="font-heading text-base font-extrabold text-foreground">
                  {t("deleteCategory")}
                </AlertDialogTitle>
                <AlertDialogDescription className="text-xs text-muted-foreground leading-relaxed pt-1">
                  {categoryToDelete
                    ? t("deleteConfirmDesc", { name: categoryToDelete.name || "" })
                    : t("deleteConfirm")}
                </AlertDialogDescription>
              </>
            )}
          </AlertDialogHeader>

          <AlertDialogFooter className="flex items-center gap-2 pt-3 border-t border-border/50">
            {categoryToDelete && categoryToDelete.placeCount > 0 ? (
              <>
                <AlertDialogCancel className="rounded-xl text-xs font-bold">
                  فهمت ذلك
                </AlertDialogCancel>
                <Link
                  href={`/studio/places?category=${categoryToDelete.slug || categoryToDelete.id}`}
                  className={buttonVariants({
                    variant: "default",
                    size: "sm",
                    className: "rounded-xl text-xs font-bold gap-1.5",
                  })}
                >
                  <MapPin className="size-3.5" />
                  <span>{t("goToStudioPlaces")}</span>
                </Link>
              </>
            ) : (
              <>
                <AlertDialogCancel className="rounded-xl text-xs font-bold">
                  {t("cancel")}
                </AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleConfirmDelete}
                  disabled={isDeleting}
                  className="rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90 text-xs font-bold gap-1.5"
                >
                  {isDeleting ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="size-3.5" />
                  )}
                  <span>{t("delete")}</span>
                </AlertDialogAction>
              </>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
