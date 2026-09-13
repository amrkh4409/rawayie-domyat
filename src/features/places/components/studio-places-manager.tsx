"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import {
  BadgeCheck,
  Edit,
  ExternalLink,
  Eye,
  MapPin,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { deletePlace, updatePlace } from "@/lib/api/places";
import { PlaceCategoryIcon } from "./place-category-icon";
import type { PlaceCategoryView } from "@/types/api/place-category";
import type { PlaceFlatView } from "@/types/api/place";
import type { PlaceStatus } from "@/types/api/enums";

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
      toast.success("تم تحديث حالة التمييز");
    } catch (err: any) {
      toast.error(err?.message || "Failed to update place");
    }
  };

  return (
    <div className={cn("flex flex-col gap-6", className)}>
      {/* Header & New Place CTA */}
      <div className="flex flex-wrap items-center justify-between gap-4">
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
          className="inline-flex items-center gap-2 rounded-2xl bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground shadow-xs hover:bg-primary/90 transition-all hover:scale-102"
        >
          <Plus className="size-4" />
          <span>{t("newPlace")}</span>
        </Link>
      </div>

      {/* Control Bar: Search + Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-border/70 bg-card p-3 shadow-xs">
        {/* Search */}
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute start-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("searchPlaceholder")}
            className="h-9 w-full rounded-xl border border-border/80 bg-background pe-3 ps-9 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
          />
        </div>

        {/* Status Filter */}
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 rounded-xl border border-border/80 bg-background px-3 text-xs font-semibold text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
        >
          <option value="ALL">{t("allStatuses")}</option>
          <option value="PUBLISHED">منشور (Published)</option>
          <option value="DRAFT">مسودة (Draft)</option>
          <option value="ARCHIVED">مؤرشف (Archived)</option>
        </select>

        {/* Category Filter */}
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="h-9 rounded-xl border border-border/80 bg-background px-3 text-xs font-semibold text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
        >
          <option value="ALL">كل الأقسام</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Results Count */}
      <div className="text-xs font-bold text-muted-foreground px-1">
        {t("totalPlaces", { count: filteredPlaces.length })}
      </div>

      {/* Places Table */}
      {filteredPlaces.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-dashed border-border p-12 text-center bg-card">
          <MapPin className="size-12 text-muted-foreground/40" />
          <h3 className="font-bold text-foreground">{t("noPlacesFound")}</h3>
          <p className="max-w-xs text-xs text-muted-foreground">
            {t("noPlacesDesc")}
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-start text-xs">
              <thead className="border-b border-border/60 bg-muted/40 text-muted-foreground font-bold">
                <tr>
                  <th className="px-4 py-3.5 text-start">{t("placeName")}</th>
                  <th className="px-4 py-3.5 text-start">{t("category")}</th>
                  <th className="px-4 py-3.5 text-start">{t("status")}</th>
                  <th className="px-4 py-3.5 text-start">مميز / موثق</th>
                  <th className="px-4 py-3.5 text-start">المشاهدات</th>
                  <th className="px-4 py-3.5 text-end">{t("actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {filteredPlaces.map((place) => (
                  <tr
                    key={place.id}
                    className="hover:bg-accent/40 transition-colors"
                  >
                    {/* Name + Thumbnail */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="relative size-11 shrink-0 overflow-hidden rounded-xl bg-muted border border-border/60">
                          {place.coverImageUrl ? (
                            <Image
                              src={place.coverImageUrl}
                              alt={place.name || ""}
                              fill
                              sizes="44px"
                              className="object-cover"
                            />
                          ) : (
                            <div className="flex size-full items-center justify-center bg-primary/10">
                              <PlaceCategoryIcon
                                icon={place.category.icon}
                                className="size-5 text-primary/60"
                              />
                            </div>
                          )}
                        </div>

                        <div className="flex flex-col min-w-0">
                          <span className="font-bold text-foreground truncate max-w-xs sm:max-w-sm">
                            {place.name || "مكان بدون اسم"}
                          </span>
                          {place.address && (
                            <span className="text-[11px] text-muted-foreground truncate max-w-xs">
                              {place.address}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Category */}
                    <td className="px-4 py-3">
                      <div className="inline-flex items-center gap-1.5 rounded-full bg-muted/60 px-2.5 py-1 font-semibold text-foreground">
                        <span
                          className="size-2 rounded-full"
                          style={{
                            backgroundColor: place.category.color || "#0284C7",
                          }}
                        />
                        <span>{place.category.name}</span>
                      </div>
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          "inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold",
                          place.status === "PUBLISHED"
                            ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                            : place.status === "DRAFT"
                            ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                            : "bg-muted text-muted-foreground",
                        )}
                      >
                        {place.status}
                      </span>
                    </td>

                    {/* Featured & Verified */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleFeatured(place)}
                          title="تبديل حالة التمييز"
                          className={cn(
                            "rounded-full p-1 transition-colors cursor-pointer",
                            place.isFeatured
                              ? "bg-amber-500/15 text-amber-500"
                              : "text-muted-foreground/40 hover:text-foreground",
                          )}
                        >
                          <Sparkles className="size-3.5" />
                        </button>

                        {place.isVerified && (
                          <BadgeCheck className="size-4 text-sky-500" />
                        )}
                      </div>
                    </td>

                    {/* Views */}
                    <td className="px-4 py-3 text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Eye className="size-3.5 opacity-60" />
                        <span>{place.viewCount}</span>
                      </div>
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3 text-end">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          href={`/places/${place.slug}`}
                          target="_blank"
                          title={t("viewPublic")}
                          className="rounded-xl border border-border p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
                        >
                          <ExternalLink className="size-3.5" />
                        </Link>

                        <Link
                          href={`/studio/places/${place.id}/edit`}
                          title={t("edit")}
                          className="rounded-xl border border-border p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
                        >
                          <Edit className="size-3.5 text-primary" />
                        </Link>

                        <button
                          type="button"
                          disabled={deletingId === place.id}
                          onClick={() =>
                            handleDelete(place.id, place.name || "هذا المكان")
                          }
                          title={t("delete")}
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
      )}
    </div>
  );
}
