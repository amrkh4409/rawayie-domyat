"use client";

import { useQuery } from "@tanstack/react-query";
import { useLocale } from "next-intl";

import { getCategories } from "@/lib/api/categories";
import type { CategoryView } from "@/types/api/category";
import type { Locale } from "@/types/api/enums";

const PAGE_SIZE = 8;
const UI_LOCALE_TO_CONTENT_LOCALE: Record<string, Locale> = {
  ar: "AR",
  en: "EN",
};

/**
 * Live categories for the old-style dropdown/sidebar (the old project
 * hardcoded category slugs; here they come from the real API so links are
 * never invented). Public endpoint — browsers call it with own credentials.
 * The content locale follows the active UI locale so names/descriptions are
 * returned in the reader's language.
 */
export function useHeaderCategories() {
  const uiLocale = useLocale();
  const query = useQuery({
    queryKey: ["header-categories", PAGE_SIZE, uiLocale],
    queryFn: () =>
      getCategories({
        page: 1,
        limit: PAGE_SIZE,
        locale: UI_LOCALE_TO_CONTENT_LOCALE[uiLocale] ?? "AR",
      }),
    staleTime: 5 * 60_000,
  });

  const categories: CategoryView[] = query.data?.items ?? [];

  return { categories, isLoading: query.isLoading };
}