"use client";

import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Search } from "lucide-react";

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

/**
 * Filter/search bar for the article listing. Every control writes its value
 * into the URL query (shareable, back/forward friendly) and resets `page`
 * so a changed filter never lands on a now-empty page. Search is debounced;
 * selects apply instantly. next-intl router.push drives an RSC navigation —
 * results swap without a full page reload.
 */
export function ArticleFilters({ categories }: { categories: CategoryView[] }) {
  const t = useTranslations("articles.filters");
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function updateParam(key: string, value: string | null) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    params.delete("page");
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  }

  const debouncedSearch = useDebouncedCallback(
    (value: string) => updateParam("search", value || null),
    400,
  );

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center bg-card border border-border p-4 rounded-xl shadow-xs">
      <div className="relative flex-1 sm:max-w-xs">
        <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground/60 pointer-events-none" />
        <Input
          placeholder={t("searchPlaceholder")}
          defaultValue={searchParams.get("search") ?? ""}
          onChange={(e) => debouncedSearch(e.target.value)}
          className="ps-9 w-full bg-background border-border hover:border-primary/20 focus-visible:border-primary/50 transition-colors"
        />
      </div>
      
      <div className="flex flex-wrap items-center gap-3">
        <Select
          defaultValue={searchParams.get("categoryId") ?? "all"}
          onValueChange={(v) => updateParam("categoryId", v === "all" ? null : v)}
        >
          <SelectTrigger aria-label={t("categoryLabel")} className="w-full sm:w-48 bg-background border-border hover:border-primary/20 focus:border-primary/50 transition-colors">
            <SelectValue />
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

        <Select
          defaultValue={searchParams.get("sort") ?? "newest"}
          onValueChange={(v) => updateParam("sort", v)}
        >
          <SelectTrigger aria-label={t("sortLabel")} className="w-full sm:w-40 bg-background border-border hover:border-primary/20 focus:border-primary/50 transition-colors">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="newest">{t("sortNewest")}</SelectItem>
            <SelectItem value="oldest">{t("sortOldest")}</SelectItem>
            <SelectItem value="mostViewed">{t("sortMostViewed")}</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}