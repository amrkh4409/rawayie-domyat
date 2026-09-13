"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import {
  BadgeCheck,
  Building,
  Edit,
  ExternalLink,
  Eye,
  FileText,
  MapPin,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Star,
  Trash2,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { deletePlace, updatePlace } from "@/lib/api/places";
import { FadeInUp, StaggerContainer } from "@/components/shared/gsap-animations";
import { PlaceCategoryIcon } from "./place-category-icon";
import type { PlaceCategoryView } from "@/types/api/place-category";
import type { PlaceFlatView } from "@/types/api/place";

interface StudioPlacesManagerProps {
  initialPlaces: PlaceFlatView[];
  categories: PlaceCategoryView[];
  className?: string;
}

export function StudioPlacesManager({
  initialPlaces,
  categories,
  className,
}: StudioPlacesManagerProps) {
  const t = useTranslations("studio.places");
  const [places, setPlaces] = useState<PlaceFlatView[]>(initialPlaces);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Filtered Places
  const filteredPlaces = useMemo(() => {
    return places.filter((place) => {
      // Status
      if (statusFilter !== "ALL" && place.status !== statusFilter) {
        return false;
      }
      // Category
      if (categoryFilter !== "ALL" && place.category.id !== categoryFilter) {
        return false;
      }
      // Search
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const matchName = place.name?.toLowerCase().includes(q);
        const matchAddress = place.address?.toLowerCase().includes(q);
        if (!matchName && !matchAddress) return false;
      }
      return true;
    });
  }, [places, statusFilter, categoryFilter, search]);

  // Statistics
  const stats = useMemo(() => {
    const total = places.length;
    const published = places.filter((p) => p.status === "PUBLISHED").length;
    const draft = places.filter((p) => p.status === "DRAFT").length;
    const featured = places.filter((p) => p.isFeatured).length;
    return { total, published, draft, featured };
  }, [places]);

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`${t("deleteConfirm")}\n"${name}"`)) {
      return;
    }

    setDeletingId(id);
    try {
      await deletePlace(id);
      setPlaces((prev) => prev.filter((p) => p.id !== id));
      toast.success(t("deleteSuccess"));
    } catch (err: any) {
      toast.error(err?.message || "Failed to delete place");
    } finally {
      setDeletingId(null);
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
    } catch (err: any) {
      toast.error(err?.message || "Failed to update place");
    }
  };

  return (
    <div className={cn("flex flex-col gap-6", className)}>
      {/* Header & New Place CTA */}
      <FadeInUp>
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border/70 pb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold font-heading text-foreground">
              {t("title")}
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              {t("subtitle")}
            </p>
          </div>

          <Link
            href="/studio/places/new"
            className="inline-flex items-center gap-2 rounded-2xl bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground shadow-md hover:bg-primary/90 transition-all hover:scale-102"
          >
            <Plus className="size-4" />
            <span>{t("newPlace")}</span>
          </Link>
        </div>
      </FadeInUp>

      {/* Stats Cards Row */}
      <FadeInUp delay={0.05}>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="flex items-center gap-3.5 rounded-2xl border border-border/70 bg-card p-4 shadow-xs">
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Building className="size-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">{t("totalPlaces", { count: stats.total })}</p>
              <p className="text-xl font-extrabold font-heading text-foreground">{stats.total}</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5 rounded-2xl border border-border/70 bg-card p-4 shadow-xs">
            <div className="flex size-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <FileText className="size-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">{t("statusPublished")}</p>
              <p className="text-xl font-extrabold font-heading text-foreground">{stats.published}</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5 rounded-2xl border border-border/70 bg-card p-4 shadow-xs">
            <div className="flex size-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-500">
              <Sparkles className="size-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">{t("statusDraft")}</p>
              <p className="text-xl font-extrabold font-heading text-foreground">{stats.draft}</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5 rounded-2xl border border-border/70 bg-card p-4 shadow-xs">
            <div className="flex size-10 items-center justify-center rounded-xl bg-sky-500/10 text-sky-500">
              <Star className="size-5 fill-current" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">{t("featured")}</p>
              <p className="text-xl font-extrabold font-heading text-foreground">{stats.featured}</p>
            </div>
          </div>
        </div>
      </FadeInUp>

      {/* Control Bar: Search + Filters */}
      <FadeInUp delay={0.1}>
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-border/70 bg-card p-3.5 shadow-xs">
          {/* Search */}
          <div className="relative flex-1 min-w-[220px]">
            <Search className="absolute start-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("searchPlaceholder")}
              className="h-10 w-full rounded-xl border border-border/80 bg-background pe-3 ps-9 text-xs text-foreground placeholder:text-muted-foreground/70 focus-visible:ring-2 focus-visible:ring-primary/20"
            />
          </div>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 rounded-xl border border-border/80 bg-background px-3 text-xs font-semibold text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
          >
            <option value="ALL">{t("allStatuses")}</option>
            <option value="PUBLISHED">{t("statusPublished")}</option>
            <option value="DRAFT">{t("statusDraft")}</option>
            <option value="ARCHIVED">{t("statusArchived")}</option>
          </select>

          {/* Category Filter */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-10 rounded-xl border border-border/80 bg-background px-3 text-xs font-semibold text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
          >
            <option value="ALL">{t("allCategories")}</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </FadeInUp>

      {/* Places List / Table */}
      <FadeInUp delay={0.15}>
        {filteredPlaces.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-dashed border-border/80 bg-card/50 p-12 text-center">
            <Building className="size-12 text-muted-foreground/40" />
            <h3 className="font-bold text-foreground">{t("noPlacesFound")}</h3>
            <p className="max-w-xs text-xs text-muted-foreground">
              {t("noPlacesDesc")}
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-start text-xs">
                <thead>
                  <tr className="border-b border-border/60 bg-muted/30 text-muted-foreground">
                    <th className="p-4 text-start font-bold">{t("placeName")}</th>
                    <th className="p-4 text-start font-bold">{t("category")}</th>
                    <th className="p-4 text-start font-bold">{t("status")}</th>
                    <th className="p-4 text-center font-bold">{t("featured")}</th>
                    <th className="p-4 text-end font-bold">{t("actions")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/40">
                  {filteredPlaces.map((place) => (
                    <tr
                      key={place.id}
                      className="hover:bg-accent/30 transition-colors"
                    >
                      {/* Name & Thumbnail */}
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="relative size-12 shrink-0 overflow-hidden rounded-xl bg-muted border border-border/60">
                            {place.coverImageUrl ? (
                              <Image
                                src={place.coverImageUrl}
                                alt={place.name || ""}
                                fill
                                sizes="48px"
                                className="object-cover"
                              />
                            ) : (
                              <div className="flex size-full items-center justify-center text-muted-foreground">
                                <PlaceCategoryIcon icon={place.category.icon} className="size-5" />
                              </div>
                            )}
                          </div>

                          <div className="flex flex-col gap-0.5">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-sm text-foreground hover:text-primary transition-colors">
                                {place.name || t("unnamedPlace")}
                              </span>
                              {place.isVerified && (
                                <BadgeCheck className="size-3.5 text-sky-500 shrink-0" />
                              )}
                            </div>
                            {place.address && (
                              <span className="line-clamp-1 text-[11px] text-muted-foreground flex items-center gap-1">
                                <MapPin className="size-3 text-primary/70 shrink-0" />
                                <span>{place.address}</span>
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Category Badge */}
                      <td className="p-4 whitespace-nowrap">
                        <span
                          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold border border-border/40"
                          style={{
                            backgroundColor: `${place.category.color || "#0075ff"}15`,
                            color: place.category.color || "#0075ff",
                          }}
                        >
                          <PlaceCategoryIcon icon={place.category.icon} className="size-3" />
                          <span>{place.category.name}</span>
                        </span>
                      </td>

                      {/* Status */}
                      <td className="p-4 whitespace-nowrap">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold",
                            place.status === "PUBLISHED" && "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
                            place.status === "DRAFT" && "bg-amber-500/15 text-amber-600 dark:text-amber-400",
                            place.status === "ARCHIVED" && "bg-muted text-muted-foreground",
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
                          <span>{t(`status${place.status.charAt(0) + place.status.slice(1).toLowerCase()}` as any)}</span>
                        </span>
                      </td>

                      {/* Featured Toggle Button */}
                      <td className="p-4 text-center whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleToggleFeatured(place)}
                          title={t("featured")}
                          className={cn(
                            "inline-flex size-8 items-center justify-center rounded-xl transition-all cursor-pointer",
                            place.isFeatured
                              ? "bg-amber-500/15 text-amber-500 hover:bg-amber-500/25 scale-110"
                              : "text-muted-foreground/40 hover:text-muted-foreground hover:bg-muted",
                          )}
                        >
                          <Star className={cn("size-4", place.isFeatured && "fill-current")} />
                        </button>
                      </td>

                      {/* Actions */}
                      <td className="p-4 text-end whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={`/places/${place.slug}`}
                            target="_blank"
                            title={t("viewPublic")}
                            className="inline-flex size-8 items-center justify-center rounded-xl border border-border/60 bg-background/80 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
                          >
                            <ExternalLink className="size-3.5" />
                          </Link>

                          <Link
                            href={`/studio/places/${place.id}/edit`}
                            title={t("edit")}
                            className="inline-flex size-8 items-center justify-center rounded-xl border border-border/60 bg-background/80 text-primary hover:bg-primary/10 transition-colors"
                          >
                            <Edit className="size-3.5" />
                          </Link>

                          <button
                            type="button"
                            onClick={() => handleDelete(place.id, place.name || "")}
                            disabled={deletingId === place.id}
                            title={t("delete")}
                            className="inline-flex size-8 items-center justify-center rounded-xl border border-border/60 bg-background/80 text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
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
        )}
      </FadeInUp>
    </div>
  );
}
