"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocale } from "next-intl";

import { getCategories } from "@/lib/api/categories";
import { getTags } from "@/lib/api/tags";
import { ArticleEditorForm } from "@/features/articles/components/article-editor-form";

export default function NewArticlePage() {
  const locale = useLocale();
  const apiLocale = locale === "en" ? "EN" : "AR";

  // Fetch categories and tags to populate picker elements on empty creation canvas
  const { data: categoriesData } = useQuery({
    queryKey: ["categories", apiLocale],
    queryFn: () => getCategories({ locale: apiLocale, limit: 50 }),
  });

  const { data: tagsData } = useQuery({
    queryKey: ["tags", "all"],
    queryFn: () => getTags({ limit: 50 }),
  });

  return (
    <ArticleEditorForm
      isNew={true}
      categories={categoriesData?.items || []}
      initialTags={tagsData?.items || []}
    />
  );
}