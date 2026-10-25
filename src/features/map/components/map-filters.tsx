"use client";

import { Compass } from "lucide-react";
import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";
import type { PlaceCategoryView } from "@/types/api/place-category";
import { PlaceCategoryIcon } from "@/features/places/components/place-category-icon";

interface MapFiltersProps {
  categories: PlaceCategoryView[];
  selectedCategoryId?: string;
  onSelectCategory: (categoryId?: string) => void;
  totalCount?: number;
  className?: string;
}

export function MapFilters({
  categories,
  selectedCategoryId,
  onSelectCategory,
  totalCount = 0,
  className,
}: MapFiltersProps) {
  const t = useTranslations("map");

  return (
    <div
      className={cn(
        "flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none pointer-events-auto max-w-full",
        className,
      )}
      role="tablist"
      aria-label={t("filters")}
    >
      {/* "All" Tab */}
      <button
        type="button"
        role="tab"
        aria-selected={!selectedCategoryId}
        onClick={() => onSelectCategory(undefined)}
        className={cn(
          "inline-flex shrink-0 items-center gap-1.5 rounded-2xl border px-3 py-1.5 text-xs font-bold transition-all cursor-pointer shadow-none backdrop-blur-xl",
          !selectedCategoryId
            ? "border-primary/40 bg-primary/90 text-primary-foreground scale-102"
            : "border-white/20 dark:border-white/10 bg-background/65 text-foreground hover:bg-background/85",
        )}
      >
        <Compass className="size-3.5" aria-hidden />
        <span>{t("allPlaces")}</span>
        {totalCount > 0 && (
          <span
            className={cn(
              "rounded-full px-1.5 py-0.2 text-[10px] font-extrabold border border-white/10",
              !selectedCategoryId
                ? "bg-primary-foreground/20 text-primary-foreground"
                : "bg-muted/50 text-muted-foreground",
            )}
          >
            {totalCount}
          </span>
        )}
      </button>

      {/* Category Pills */}
      {categories.map((cat) => {
        const isSelected =
          Boolean(selectedCategoryId) &&
          (selectedCategoryId === cat.id || selectedCategoryId === cat.slug);
        const color = cat.color || "#0075ff";

        return (
          <button
            key={cat.id}
            type="button"
            role="tab"
            aria-selected={isSelected}
            onClick={() => onSelectCategory(isSelected ? undefined : cat.id)}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-2xl border px-3 py-1.5 text-xs font-bold transition-all cursor-pointer shadow-none backdrop-blur-xl",
              isSelected
                ? "border-primary/40 bg-primary/90 text-primary-foreground scale-102"
                : "border-white/20 dark:border-white/10 bg-background/65 text-foreground hover:bg-background/85",
            )}
          >
            <span
              className="size-2 rounded-full shrink-0"
              style={{ backgroundColor: isSelected ? "#ffffff" : color }}
            />
            <PlaceCategoryIcon
              icon={cat.icon}
              className={cn("size-3.5", isSelected ? "text-primary-foreground" : "text-foreground")}
            />
            <span>{cat.name}</span>
            {cat.placeCount !== undefined && cat.placeCount > 0 && (
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.2 text-[10px] font-extrabold border border-white/10",
                  isSelected
                    ? "bg-primary-foreground/20 text-primary-foreground"
                    : "bg-muted/50 text-muted-foreground",
                )}
              >
                {cat.placeCount}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
