"use client";

import { useTranslations } from "next-intl";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { CategoryView } from "@/types/api/category";

/**
 * Controlled category select for the article editor. The options come
 * pre-localized from the API (CategoryView.name), so the picker is purely
 * presentational — value flows down, ids flow up via onChange.
 */
export function CategoryPicker({
  categories,
  value,
  onChange,
}: {
  categories: CategoryView[];
  value?: string;
  onChange: (id: string) => void;
}) {
  const t = useTranslations("studio.editor");

  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger>
        <SelectValue placeholder={t("categoryPlaceholder")} />
      </SelectTrigger>
      <SelectContent>
        {categories.map((c) => (
          <SelectItem key={c.id} value={c.id}>
            {c.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}