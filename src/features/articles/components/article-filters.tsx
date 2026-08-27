"use client";

import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";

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
    <div className="flex flex-col gap-3 sm:flex-row">
      <Input
        placeholder={t("searchPlaceholder")}
        defaultValue={searchParams.get("search") ?? ""}
        onChange={(e) => debouncedSearch(e.target.value)}
        className="sm:max-w-xs"
      />
      <Select
        defaultValue={searchParams.get("categoryId") ?? "all"}
        onValueChange={(v) => updateParam("categoryId", v === "all" ? null : v)}
      >
        <SelectTrigger aria-label={t("categoryLabel")} className="sm:w-48">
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
        <SelectTrigger aria-label={t("sortLabel")} className="sm:w-40">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="newest">{t("sortNewest")}</SelectItem>
          <SelectItem value="oldest">{t("sortOldest")}</SelectItem>
          <SelectItem value="mostViewed">{t("sortMostViewed")}</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}