"use client";

import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { ArrowUpDown, Filter, Search, Tag, X } from "lucide-react";
import { useRef } from "react";

import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useDebouncedCallback } from "@/hooks/use-debounced-callback";
import { usePathname, useRouter } from "@/i18n/navigation";
import type { CategoryView } from "@/types/api/category";

export function ArticleFilters({ categories }: { categories: CategoryView[] }) {
  const t = useTranslations("articles.filters");
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchInputRef = useRef<HTMLInputElement>(null);

  const currentCategory = searchParams.get("categoryId");
  const currentSearch =
    searchParams.get("search") ?? searchParams.get("q") ?? "";
  const currentSort = searchParams.get("sort") ?? "newest";

  function updateParam(key: string, value: string | null) {
    const params = new URLSearchParams(searchParams.toString());
    if (key === "search") {
      params.delete("q");
    }
    if (value) params.set(key, value);
    else params.delete(key);
    params.delete("page");
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  }

  function clearSearch() {
    if (searchInputRef.current) {
      searchInputRef.current.value = "";
    }
    const params = new URLSearchParams(searchParams.toString());
    params.delete("search");
    params.delete("q");
    params.delete("page");
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  }

  function clearAll() {
    if (searchInputRef.current) {
      searchInputRef.current.value = "";
    }
    const params = new URLSearchParams();
    if (currentSort && currentSort !== "newest") {
      params.set("sort", currentSort);
    }
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  }

  const debouncedSearch = useDebouncedCallback(
    (value: string) => updateParam("search", value.trim() || null),
    350,
  );

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      updateParam("search", e.currentTarget.value.trim() || null);
    }
  }

  const selectedCategoryObj = categories.find((c) => c.id === currentCategory);
  const hasActiveFilters = Boolean(currentCategory || currentSearch);

  return (
    <div className="flex flex-col gap-5">
      {/* Main Search & Filter Toolbar */}
      <div className="flex flex-col items-stretch justify-between gap-3.5 rounded-2xl border border-border/70 bg-card/80 p-3 shadow-xs backdrop-blur-xs sm:flex-row sm:items-center sm:p-4">
        {/* Search Input with Clear Button */}
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground/60" />
          <Input
            ref={searchInputRef}
            placeholder={t("searchPlaceholder")}
            defaultValue={currentSearch}
            onChange={(e) => debouncedSearch(e.target.value)}
            onKeyDown={handleKeyDown}
            className="h-10 w-full rounded-xl border-border/70 bg-background/80 ps-9 pe-9 text-sm transition-colors hover:border-primary/30 focus-visible:border-primary/50"
          />
          {currentSearch && (
            <button
              type="button"
              onClick={clearSearch}
              aria-label={t("clearSearch")}
              className="absolute end-3 top-1/2 flex size-5 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted/80 hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        {/* Dropdowns Cluster */}
        <div className="flex shrink-0 items-center gap-2.5">
          {/* Category Select */}
          <Select
            value={currentCategory ?? "all"}
            onValueChange={(v) =>
              updateParam("categoryId", v === "all" ? null : v)
            }
          >
            <SelectTrigger
              aria-label={t("categoryLabel")}
              className="h-10 w-full rounded-xl border-border/70 bg-background/80 text-xs font-medium transition-colors hover:border-primary/30 sm:w-44 sm:text-sm"
            >
              <div className="flex items-center gap-1.5 truncate">
                <Tag className="size-3.5 shrink-0 text-primary/70" />
                <SelectValue placeholder={t("allCategories")} />
              </div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("allCategories")}</SelectItem>
              {categories.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Sort Select */}
          <Select
            value={currentSort}
            onValueChange={(v) => updateParam("sort", v)}
          >
            <SelectTrigger
              aria-label={t("sortLabel")}
              className="h-10 w-full rounded-xl border-border/70 bg-background/80 text-xs font-medium transition-colors hover:border-primary/30 sm:w-36 sm:text-sm"
            >
              <div className="flex items-center gap-1.5 truncate">
                <ArrowUpDown className="size-3.5 shrink-0 text-primary/70" />
                <SelectValue />
              </div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">{t("sortNewest")}</SelectItem>
              <SelectItem value="oldest">{t("sortOldest")}</SelectItem>
              <SelectItem value="mostViewed">{t("sortMostViewed")}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* 3. Active Filters Chips Row */}
      {hasActiveFilters && (
        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
          <span className="flex items-center gap-1 font-medium text-muted-foreground">
            <Filter className="size-3 text-primary" />
            <span>{t("activeCategory", { name: "" }).split(":")[0]}:</span>
          </span>

          {selectedCategoryObj && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 font-semibold text-primary">
              <span>
                {t("activeCategory", { name: selectedCategoryObj.name })}
              </span>
              <button
                type="button"
                onClick={() => updateParam("categoryId", null)}
                className="cursor-pointer transition-colors hover:text-destructive"
              >
                <X className="size-3" />
              </button>
            </span>
          )}

          {currentSearch && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 font-semibold text-primary">
              <span>{t("activeSearch", { query: currentSearch })}</span>
              <button
                type="button"
                onClick={clearSearch}
                className="cursor-pointer transition-colors hover:text-destructive"
              >
                <X className="size-3" />
              </button>
            </span>
          )}

          <button
            type="button"
            onClick={clearAll}
            className="ms-auto cursor-pointer text-xs font-semibold text-muted-foreground transition-colors hover:text-destructive"
          >
            {t("clearAll")}
          </button>
        </div>
      )}
    </div>
  );
}
