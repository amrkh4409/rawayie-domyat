"use client";

import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";

import { StudioShell } from "@/features/studio/components/studio-shell";
import { PlaceEditorForm } from "@/features/places/components/place-editor-form";
import { getPlaceCategories } from "@/lib/api/place-categories";
import { createPlace } from "@/lib/api/places";
import type { Locale } from "@/types/api/enums";

export default function NewPlacePage() {
  const locale = useLocale();
  const apiLocale = locale.toUpperCase() as Locale;
  const t = useTranslations("studio.places");

  const { data: categoriesData } = useQuery({
    queryKey: ["place-categories", apiLocale],
    queryFn: () => getPlaceCategories({ locale: apiLocale, limit: 100 }),
  });

  return (
    <StudioShell>
      <PlaceEditorForm
        categories={categoriesData?.items || []}
        onSubmit={async (data) => {
          await createPlace(data);
        }}
      />
    </StudioShell>
  );
}
