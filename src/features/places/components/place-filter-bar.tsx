"use client";

import { Compass } from "lucide-react";
import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";
import type { PlaceCategoryView } from "@/types/api/place-category";
import { PlaceCategoryIcon } from "./place-category-icon";

interface PlaceFilterBarProps {
  categories: PlaceCategoryView[];
  selectedCategorySlug?: string;
  onSelectCategory: (slug?: string) => void;
  className?: string;
}

export function PlaceFilterBar({
  categories,
  selectedCategorySlug,
  onSelectCategory,
  className,
}: PlaceFilterBarProps) {
  const t = useTranslations("places");

  const totalPlaces = categories.reduce((sum, c) => sum + (c.placeCount || 0), 0);

  return (
    <div
      className={cn(
        "flex w-full items-center gap-2 overflow-x-auto pb-1 scrollbar-none scroll-smooth",
        className,
      )}
      role="tablist"
      aria-label={t("filterByCategory")}
    >
      {/* "All" button */}
      <button
        type="button"
        role="tab"
        aria-selected={!selectedCategorySlug}
        onClick={() => onSelectCategory(undefined)}
        className={cn(
          "inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 cursor-pointer shadow-2xs",
          !selectedCategorySlug
            ? "border-primary bg-primary text-primary-foreground shadow-sm"
            : "border-border/80 bg-background text-foreground hover:bg-accent hover:border-primary/40",
        )}
      >
        <Compass className="size-3.5" aria-hidden />
        <span>{t("allCategories")}</span>
        {totalPlaces > 0 && (
          <span
            className={cn(
              "rounded-full px-1.5 py-0.2 text-[10px] font-bold",
              !selectedCategorySlug
                ? "bg-primary-foreground/20 text-primary-foreground"
                : "bg-muted text-muted-foreground",
            )}
          >
            {totalPlaces}
          </span>
        )}
      </button>

      {/* Category Pills */}
      {categories.map((cat) => {
        const isSelected = selectedCategorySlug === cat.slug;
        return (
          <button
            key={cat.id}
            type="button"
            role="tab"
            aria-selected={isSelected}
            onClick={() => onSelectCategory(isSelected ? undefined : cat.slug)}
            className={cn(
              "inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 cursor-pointer shadow-2xs",
              isSelected
                ? "border-primary bg-primary text-primary-foreground shadow-sm"
                : "border-border/80 bg-background text-foreground hover:bg-accent hover:border-primary/40",
            )}
          >
            <PlaceCategoryIcon
              icon={cat.icon}
              className={cn("size-3.5", isSelected ? "text-primary-foreground" : "text-primary")}
            />
            <span>{cat.name}</span>
            {cat.placeCount !== undefined && cat.placeCount > 0 && (
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.2 text-[10px] font-bold",
                  isSelected
                    ? "bg-primary-foreground/20 text-primary-foreground"
                    : "bg-muted text-muted-foreground",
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
