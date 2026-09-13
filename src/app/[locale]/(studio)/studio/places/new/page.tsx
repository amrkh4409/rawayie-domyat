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
      <div className="flex flex-col gap-6 max-w-4xl mx-auto py-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-heading text-foreground">
            {t("newPlace")}
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            {t("subtitle")}
          </p>
        </div>

        <PlaceEditorForm
          categories={categoriesData?.items || []}
          onSubmit={async (data) => {
            await createPlace(data);
          }}
        />
      </div>
    </StudioShell>
  );
}
