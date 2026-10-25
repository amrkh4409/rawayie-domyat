"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import {
  BadgeCheck,
  Building,
  Edit,
  ExternalLink,
  LayoutGrid,
  Map,
  MapPin,
  Plus,
  RotateCcw,
  Search,
  Star,
  Table as TableIcon,
  Tags,
  Trash2,
  X,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { deletePlace, updatePlace } from "@/lib/api/places";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
import { FadeInUp } from "@/components/shared/gsap-animations";
import { PlaceCategoryIcon } from "./place-category-icon";
import type { PlaceCategoryView } from "@/types/api/place-category";
import type { PlaceFlatView } from "@/types/api/place";

interface StudioPlacesManagerProps {
  initialPlaces: PlaceFlatView[];
  categories: PlaceCategoryView[];
  initialCategory?: string;
  className?: string;
}

function PlaceThumbnail({
  src,
  alt,
  icon,
  sizeClass = "size-11",
}: {
  src?: string | null;
  alt: string;
  icon?: string | null;
  sizeClass?: string;
}) {
  const [hasError, setHasError] = useState(false);

  return (
    <div
      className={cn(
        "relative shrink-0 overflow-hidden rounded-xl bg-muted/60 border border-border/60",
        sizeClass,
      )}
    >
      {src && !hasError ? (
        <Image
          src={src}
          alt={alt}
          fill
          sizes="56px"
          className="object-cover"
          onError={() => setHasError(true)}
        />
      ) : (
        <div className="flex size-full items-center justify-center text-muted-foreground">
          <PlaceCategoryIcon icon={icon} className="size-4.5" />
        </div>
      )}
    </div>
  );
}

type StatusFilter = "ALL" | "PUBLISHED" | "DRAFT" | "FEATURED" | "ARCHIVED";

export function StudioPlacesManager({
  initialPlaces,
  categories,
  initialCategory,
  className,
}: StudioPlacesManagerProps) {
  const t = useTranslations("studio.places");
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const categoryQuery =
    searchParams?.get("category")?.trim() || initialCategory?.trim();

  const [places, setPlaces] = useState<PlaceFlatView[]>(initialPlaces);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");

  // Resolve active category id from query (slug or id)
  const initialResolvedCategory = useMemo(() => {
    if (!categoryQuery || categoryQuery === "ALL") return "ALL";
    const found = categories.find(
      (c) => c.slug === categoryQuery || c.id === categoryQuery,
    );
    return found ? found.id : categoryQuery;
  }, [categories, categoryQuery]);

  const [categoryFilter, setCategoryFilter] =
    useState<string>(initialResolvedCategory);
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");
  const [placeToDelete, setPlaceToDelete] = useState<PlaceFlatView | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Sync places if initialPlaces updates
  useEffect(() => {
    if (initialPlaces) {
      setPlaces(initialPlaces);
    }
  }, [initialPlaces]);

  // Sync categoryFilter if URL or categories change
  useEffect(() => {
    if (!categoryQuery || categoryQuery === "ALL") {
      setCategoryFilter("ALL");
      return;
    }
    const found = categories.find(
      (c) => c.slug === categoryQuery || c.id === categoryQuery,
    );
    setCategoryFilter(found ? found.id : categoryQuery);
  }, [categoryQuery, categories]);

  const getStatusLabel = (s: string) => {
    switch (s) {
      case "PUBLISHED":
        return t("statusPublished");
      case "DRAFT":
        return t("statusDraft");
      case "ARCHIVED":
        return t("statusArchived");
      default:
        return s;
    }
  };

  // Status counts for interactive filter pills (scoped to category filter if active)
  const statusCounts = useMemo(() => {
    const scopedPlaces =
      categoryFilter === "ALL"
        ? places
        : places.filter(
            (p) =>
              p.category.id === categoryFilter ||
              p.category.slug === categoryFilter,
          );

    return {
      ALL: scopedPlaces.length,
      PUBLISHED: scopedPlaces.filter((p) => p.status === "PUBLISHED").length,
      DRAFT: scopedPlaces.filter((p) => p.status === "DRAFT").length,
      FEATURED: scopedPlaces.filter((p) => p.isFeatured).length,
      ARCHIVED: scopedPlaces.filter((p) => p.status === "ARCHIVED").length,
    };
  }, [places, categoryFilter]);

  // Filtered Places list
  const filteredPlaces = useMemo(() => {
    return places.filter((place) => {
      // Status filter
      if (statusFilter === "FEATURED") {
        if (!place.isFeatured) return false;
      } else if (statusFilter !== "ALL" && place.status !== statusFilter) {
        return false;
      }

      // Category filter (match ID or slug)
      if (categoryFilter !== "ALL") {
        const matchesId = place.category.id === categoryFilter;
        const matchesSlug = place.category.slug === categoryFilter;
        if (!matchesId && !matchesSlug) {
          return false;
        }
      }

      // Search query
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const matchName = place.name?.toLowerCase().includes(q);
        const matchAddress = place.address?.toLowerCase().includes(q);
        const matchCategory = place.category.name?.toLowerCase().includes(q);
        if (!matchName && !matchAddress && !matchCategory) return false;
      }

      return true;
    });
  }, [places, statusFilter, categoryFilter, search]);

  const hasActiveFilters =
    search.trim() !== "" || statusFilter !== "ALL" || categoryFilter !== "ALL";

  const handleCategoryChange = (val: string) => {
    setCategoryFilter(val);
    const params = new URLSearchParams(searchParams?.toString() || "");
    if (val === "ALL") {
      params.delete("category");
    } else {
      const target = categories.find((c) => c.id === val || c.slug === val);
      params.set("category", target?.slug || val);
    }
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const clearAllFilters = () => {
    setSearch("");
    setStatusFilter("ALL");
    setCategoryFilter("ALL");
    const params = new URLSearchParams(searchParams?.toString() || "");
    params.delete("category");
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const handleDeleteConfirmed = async () => {
    if (!placeToDelete) return;
    setIsDeleting(true);
    try {
      await deletePlace(placeToDelete.id);
      setPlaces((prev) => prev.filter((p) => p.id !== placeToDelete.id));
      toast.success(t("deleteSuccess"));
      setPlaceToDelete(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to delete place";
      toast.error(message);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleToggleFeatured = async (place: PlaceFlatView) => {
    try {
      const nextVal = !place.isFeatured;
      await updatePlace(place.id, { isFeatured: nextVal });
      setPlaces((prev) =>
        prev.map((p) => (p.id === place.id ? { ...p, isFeatured: nextVal } : p)),
      );
      toast.success(t("toggleFeaturedSuccess"));
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to update place";
      toast.error(message);
    }
  };

  const filterTabs: { id: StatusFilter; label: string; count: number }[] = [
    { id: "ALL", label: t("allStatuses"), count: statusCounts.ALL },
    { id: "PUBLISHED", label: t("statusPublished"), count: statusCounts.PUBLISHED },
    { id: "DRAFT", label: t("statusDraft"), count: statusCounts.DRAFT },
    { id: "FEATURED", label: t("featured"), count: statusCounts.FEATURED },
    { id: "ARCHIVED", label: t("statusArchived"), count: statusCounts.ARCHIVED },
  ];

  return (
    <div className={cn("mx-auto max-w-7xl space-y-6 sm:space-y-8 px-4 sm:px-6 lg:px-8 py-6 sm:py-8", className)}>
      {/* ── 1. HEADER BANNER ────────────────────────────────────────── */}
      <FadeInUp duration={0.4}>
        <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-border/70 bg-gradient-to-br from-primary/10 via-card to-accent/15 p-5 sm:p-7 md:p-8 shadow-xs">
          <div className="pointer-events-none absolute end-0 top-0 size-72 rounded-full bg-primary/10 blur-3xl" />
          <div className="relative z-10 flex flex-col gap-5 sm:gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1.5 sm:space-y-2 text-start">
              <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
                <MapPin className="size-3.5" />
                <span>{t("places")}</span>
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
                  className: "h-9 gap-1.5 rounded-xl font-bold text-xs shadow-2xs hover:border-primary/40",
                })}
              >
                <Map className="size-3.5 text-primary" />
                <span>{t("interactiveMap")}</span>
              </Link>

              <Link
                href="/studio/place-categories"
                className={buttonVariants({
                  variant: "outline",
                  size: "sm",
                  className: "h-9 gap-1.5 rounded-xl font-bold text-xs shadow-2xs hover:border-primary/40",
                })}
              >
                <Tags className="size-3.5 text-muted-foreground" />
                <span>{t("allCategories")}</span>
              </Link>

              <Link
                href="/map?action=new&from=studio"
                className={buttonVariants({
                  size: "sm",
                  className:
                    "h-9 gap-1.5 rounded-xl bg-primary text-primary-foreground font-bold shadow-xs hover:bg-primary/90 text-xs",
                })}
              >
                <Plus className="size-4" />
                <span>{t("newPlace")}</span>
              </Link>
            </div>
          </div>
        </div>
      </FadeInUp>

      {/* ── 2. UNIFIED STATUS FILTER PILLS ──────────────────────────── */}
      <FadeInUp delay={0.05} duration={0.4}>
        <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1 no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
          {filterTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={cn(
                "inline-flex items-center gap-1.5 sm:gap-2 rounded-2xl px-3 sm:px-4 py-1.5 sm:py-2 text-xs font-bold transition-all whitespace-nowrap cursor-pointer",
                statusFilter === tab.id
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "border border-border/70 bg-card text-muted-foreground hover:bg-muted/70 hover:text-foreground",
              )}
            >
              <span>{tab.label}</span>
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.2 text-[10px] font-mono",
                  statusFilter === tab.id
                    ? "bg-primary-foreground/20 text-primary-foreground"
                    : "bg-muted text-muted-foreground",
                )}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      </FadeInUp>

      {/* ── 3. SEARCH & CONTROLS TOOLBAR ────────────────────────────── */}
      <FadeInUp delay={0.1} duration={0.4}>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/70 bg-card p-3 sm:p-3.5 shadow-xs">
          {/* Search Box */}
          <div className="relative flex-1 min-w-[200px] sm:min-w-[280px]">
            <Search className="absolute start-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("searchPlaceholder")}
              className="h-9 sm:h-10 w-full rounded-xl border border-border/80 bg-background pe-8 ps-9 text-xs text-foreground placeholder:text-muted-foreground/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 transition-all"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute end-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

          {/* Right Controls: Category Filter + View Switcher + Clear */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Category Select */}
            <select
              value={categoryFilter}
              onChange={(e) => handleCategoryChange(e.target.value)}
              className="h-9 sm:h-10 rounded-xl border border-border/80 bg-background px-3 text-xs font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 cursor-pointer"
            >
              <option value="ALL">{t("allCategories")}</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            {/* Clear Filters (if active) */}
            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={clearAllFilters}
                className="h-9 sm:h-10 text-xs text-muted-foreground hover:text-foreground gap-1 px-2.5"
                title={t("clearFilters")}
              >
                <RotateCcw className="size-3.5" />
                <span className="hidden sm:inline">{t("clearFilters")}</span>
              </Button>
            )}

            {/* View Mode Toggle (Desktop & Tablet) */}
            <div className="hidden sm:flex items-center rounded-xl border border-border/80 bg-background p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={cn(
                  "flex size-8 items-center justify-center rounded-lg transition-colors cursor-pointer",
                  viewMode === "table"
                    ? "bg-primary text-primary-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
                title={t("viewTable")}
                aria-label={t("viewTable")}
              >
                <TableIcon className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={cn(
                  "flex size-8 items-center justify-center rounded-lg transition-colors cursor-pointer",
                  viewMode === "grid"
                    ? "bg-primary text-primary-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
                title={t("viewGrid")}
                aria-label={t("viewGrid")}
              >
                <LayoutGrid className="size-3.5" />
              </button>
            </div>
          </div>
        </div>
      </FadeInUp>

      {/* ── 4. PLACES LIST CONTAINER ─────────────────────────────────── */}
      <FadeInUp delay={0.15} duration={0.4}>
        {filteredPlaces.length === 0 ? (
          /* Empty State */
          <div className="flex flex-col items-center justify-center gap-3.5 rounded-3xl border border-dashed border-border/80 bg-card/60 p-10 sm:p-14 text-center shadow-xs">
            <div className="flex size-14 items-center justify-center rounded-2xl bg-muted/60 text-muted-foreground">
              <Building className="size-7 opacity-60" />
            </div>
            <div className="space-y-1">
              <h3 className="font-heading text-base font-bold text-foreground">
                {t("noPlacesFound")}
              </h3>
              <p className="max-w-sm text-xs text-muted-foreground leading-relaxed">
                {t("noPlacesDesc")}
              </p>
            </div>
            {hasActiveFilters && (
              <Button
                variant="outline"
                size="sm"
                onClick={clearAllFilters}
                className="mt-2 text-xs font-semibold rounded-xl"
              >
                <RotateCcw className="size-3.5 me-1.5" />
                {t("clearFilters")}
              </Button>
            )}
          </div>
        ) : (
          <>
            {/* ── DESKTOP & TABLET TABLE VIEW (Hidden when grid selected or on small mobile) ── */}
            <div
              className={cn(
                "overflow-hidden rounded-2xl sm:rounded-3xl border border-border/70 bg-card shadow-xs",
                viewMode === "grid" ? "hidden" : "hidden sm:block",
              )}
            >
              <Table>
                <TableHeader className="bg-muted/40 text-muted-foreground">
                  <TableRow className="border-border/60 hover:bg-transparent">
                    <TableHead className="py-3.5 ps-5 pe-3 font-bold text-start text-xs text-muted-foreground">
                      {t("placeName")}
                    </TableHead>
                    <TableHead className="py-3.5 px-3 font-bold text-start text-xs text-muted-foreground">
                      {t("category")}
                    </TableHead>
                    <TableHead className="py-3.5 px-3 font-bold text-start text-xs text-muted-foreground">
                      {t("status")}
                    </TableHead>
                    <TableHead className="py-3.5 px-3 font-bold text-center text-xs text-muted-foreground">
                      {t("featured")}
                    </TableHead>
                    <TableHead className="py-3.5 pe-5 ps-3 font-bold text-end text-xs text-muted-foreground">
                      {t("actions")}
                    </TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody className="divide-y divide-border/40">
                  {filteredPlaces.map((place) => (
                    <TableRow
                      key={place.id}
                      className="border-border/40 hover:bg-accent/35 transition-colors group"
                    >
                      {/* Name, Image & Address */}
                      <TableCell className="py-3 ps-5 pe-3 max-w-[320px]">
                        <div className="flex items-center gap-3">
                          <PlaceThumbnail
                            src={place.coverImageUrl}
                            alt={place.name || ""}
                            icon={place.category.icon}
                            sizeClass="size-11"
                          />

                          <div className="flex flex-col min-w-0">
                            <div className="flex items-center gap-1.5">
                              <Link
                                href={`/map?action=edit&placeId=${place.id}&from=studio`}
                                className="font-bold text-xs sm:text-sm text-foreground hover:text-primary transition-colors truncate"
                              >
                                {place.name || t("unnamedPlace")}
                              </Link>
                              {place.isVerified && (
                                <BadgeCheck className="size-3.5 text-sky-500 shrink-0" />
                              )}
                            </div>
                            {place.address && (
                              <span className="line-clamp-1 text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                                <MapPin className="size-3 text-primary/70 shrink-0" />
                                <span className="truncate">{place.address}</span>
                              </span>
                            )}
                          </div>
                        </div>
                      </TableCell>

                      {/* Category Badge */}
                      <TableCell className="py-3 px-3">
                        <span
                          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold border border-border/40"
                          style={{
                            backgroundColor: `${place.category.color || "#0075ff"}15`,
                            color: place.category.color || "#0075ff",
                          }}
                        >
                          <PlaceCategoryIcon icon={place.category.icon} className="size-3 shrink-0" />
                          <span className="truncate max-w-[140px]">{place.category.name}</span>
                        </span>
                      </TableCell>

                      {/* Status Badge */}
                      <TableCell className="py-3 px-3">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold border",
                            place.status === "PUBLISHED" &&
                              "border-emerald-500/25 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
                            place.status === "DRAFT" &&
                              "border-amber-500/25 bg-amber-500/10 text-amber-600 dark:text-amber-400",
                            place.status === "ARCHIVED" &&
                              "border-border bg-muted/60 text-muted-foreground",
                          )}
                        >
                          <span
                            className={cn(
                              "size-1.5 rounded-full",
                              place.status === "PUBLISHED" && "bg-emerald-500",
                              place.status === "DRAFT" && "bg-amber-500",
                              place.status === "ARCHIVED" && "bg-muted-foreground",
                            )}
                          />
                          <span>{getStatusLabel(place.status)}</span>
                        </span>
                      </TableCell>

                      {/* Featured Toggle Button */}
                      <TableCell className="py-3 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => handleToggleFeatured(place)}
                          title={t("featured")}
                          className={cn(
                            "inline-flex size-8 items-center justify-center rounded-xl transition-all cursor-pointer",
                            place.isFeatured
                              ? "bg-amber-500/15 text-amber-500 hover:bg-amber-500/25 scale-105"
                              : "text-muted-foreground/30 hover:text-muted-foreground hover:bg-muted",
                          )}
                        >
                          <Star className={cn("size-4", place.isFeatured && "fill-current")} />
                        </button>
                      </TableCell>

                      {/* Actions */}
                      <TableCell className="py-3 pe-5 ps-3 text-end">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={`/places/${place.slug}`}
                            target="_blank"
                            title={t("viewPublic")}
                            className="inline-flex size-8 items-center justify-center rounded-xl border border-border/60 bg-background text-muted-foreground hover:bg-accent hover:text-foreground transition-colors shadow-2xs"
                          >
                            <ExternalLink className="size-3.5" />
                          </Link>

                          <Link
                            href={`/map?action=edit&placeId=${place.id}&from=studio`}
                            title={t("edit")}
                            className="inline-flex size-8 items-center justify-center rounded-xl border border-border/60 bg-background text-primary hover:bg-primary/10 transition-colors shadow-2xs"
                          >
                            <Edit className="size-3.5" />
                          </Link>

                          <button
                            type="button"
                            onClick={() => setPlaceToDelete(place)}
                            title={t("delete")}
                            className="inline-flex size-8 items-center justify-center rounded-xl border border-border/60 bg-background text-destructive hover:bg-destructive/10 transition-colors shadow-2xs cursor-pointer"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* ── RESPONSIVE CARDS VIEW (Mobile default & toggleable on desktop) ── */}
            <div
              className={cn(
                "grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3",
                viewMode === "grid" ? "grid" : "grid sm:hidden",
              )}
            >
              {filteredPlaces.map((place) => (
                <div
                  key={place.id}
                  className="flex flex-col justify-between overflow-hidden rounded-2xl border border-border/70 bg-card p-4 shadow-xs hover:border-primary/40 transition-all group"
                >
                  <div className="flex items-start gap-3">
                    {/* Thumbnail */}
                    <PlaceThumbnail
                      src={place.coverImageUrl}
                      alt={place.name || ""}
                      icon={place.category.icon}
                      sizeClass="size-14"
                    />

                    {/* Meta info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold border border-border/40"
                          style={{
                            backgroundColor: `${place.category.color || "#0075ff"}15`,
                            color: place.category.color || "#0075ff",
                          }}
                        >
                          <PlaceCategoryIcon icon={place.category.icon} className="size-2.5 shrink-0" />
                          <span className="truncate">{place.category.name}</span>
                        </span>

                        <button
                          type="button"
                          onClick={() => handleToggleFeatured(place)}
                          title={t("featured")}
                          className={cn(
                            "inline-flex size-6 items-center justify-center rounded-lg transition-all cursor-pointer",
                            place.isFeatured
                              ? "text-amber-500"
                              : "text-muted-foreground/30 hover:text-muted-foreground",
                          )}
                        >
                          <Star className={cn("size-3.5", place.isFeatured && "fill-current")} />
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5 mt-1">
                        <Link
                          href={`/map?action=edit&placeId=${place.id}&from=studio`}
                          className="font-bold text-xs sm:text-sm text-foreground hover:text-primary transition-colors truncate"
                        >
                          {place.name || t("unnamedPlace")}
                        </Link>
                        {place.isVerified && (
                          <BadgeCheck className="size-3.5 text-sky-500 shrink-0" />
                        )}
                      </div>

                      {place.address && (
                        <p className="line-clamp-1 text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                          <MapPin className="size-3 text-primary/70 shrink-0" />
                          <span className="truncate">{place.address}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Card Footer: Status & Actions */}
                  <div className="mt-4 pt-3 border-t border-border/50 flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold border",
                        place.status === "PUBLISHED" &&
                          "border-emerald-500/25 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
                        place.status === "DRAFT" &&
                          "border-amber-500/25 bg-amber-500/10 text-amber-600 dark:text-amber-400",
                        place.status === "ARCHIVED" &&
                          "border-border bg-muted/60 text-muted-foreground",
                      )}
                    >
                      <span
                        className={cn(
                          "size-1.5 rounded-full",
                          place.status === "PUBLISHED" && "bg-emerald-500",
                          place.status === "DRAFT" && "bg-amber-500",
                          place.status === "ARCHIVED" && "bg-muted-foreground",
                        )}
                      />
                      <span>{getStatusLabel(place.status)}</span>
                    </span>

                    <div className="flex items-center gap-1">
                      <Link
                        href={`/places/${place.slug}`}
                        target="_blank"
                        className="inline-flex size-7 items-center justify-center rounded-lg border border-border/60 bg-background text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
                        title={t("viewPublic")}
                      >
                        <ExternalLink className="size-3" />
                      </Link>

                      <Link
                        href={`/map?action=edit&placeId=${place.id}&from=studio`}
                        className="inline-flex size-7 items-center justify-center rounded-lg border border-border/60 bg-background text-primary hover:bg-primary/10 transition-colors"
                        title={t("edit")}
                      >
                        <Edit className="size-3" />
                      </Link>

                      <button
                        type="button"
                        onClick={() => setPlaceToDelete(place)}
                        className="inline-flex size-7 items-center justify-center rounded-lg border border-border/60 bg-background text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                        title={t("delete")}
                      >
                        <Trash2 className="size-3" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </FadeInUp>

      {/* ── 5. DELETE CONFIRMATION DIALOG (Shadcn AlertDialog) ──────── */}
      <AlertDialog
        open={Boolean(placeToDelete)}
        onOpenChange={(open) => {
          if (!open) setPlaceToDelete(null);
        }}
      >
        <AlertDialogContent className="rounded-3xl border border-border/70 bg-card p-6 shadow-xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-heading text-lg font-bold text-foreground">
              {t("deletePlaceTitle")}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-muted-foreground leading-relaxed mt-1">
              {t("deletePlaceMessage")}
              {placeToDelete && (
                <span className="block mt-2 font-bold text-foreground font-heading">
                  &ldquo;{placeToDelete.name}&rdquo;
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-4 gap-2">
            <AlertDialogCancel
              disabled={isDeleting}
              className="rounded-xl text-xs font-bold"
            >
              {t("cancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleDeleteConfirmed}
              disabled={isDeleting}
              className="rounded-xl text-xs font-bold"
            >
              {t("confirmDelete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
