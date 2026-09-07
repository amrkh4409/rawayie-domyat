"use client";

import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { ArrowUpDown } from "lucide-react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { usePathname, useRouter } from "@/i18n/navigation";

export function CategoryArticlesToolbar() {
  const t = useTranslations("articles.filters");
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const currentSort = searchParams.get("sort") ?? "newest";

  function updateSort(value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value && value !== "newest") {
      params.set("sort", value);
    } else {
      params.delete("sort");
    }
    params.delete("page");
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  }

  return (
    <div className="flex items-center justify-between gap-3 pt-2">
      <div className="text-xs font-semibold text-muted-foreground">
        <span>{t("sortLabel")}:</span>
      </div>

      <Select value={currentSort} onValueChange={updateSort}>
        <SelectTrigger
          aria-label={t("sortLabel")}
          className="h-9 w-40 rounded-xl border-border/70 bg-card/80 text-xs font-medium transition-colors hover:border-primary/30"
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
  );
}
