"use client";

import { use } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";

import { StudioShell } from "@/features/studio/components/studio-shell";
import { PlaceEditorForm } from "@/features/places/components/place-editor-form";
import { getPlaceCategories } from "@/lib/api/place-categories";
import { getAdminPlace, updatePlace } from "@/lib/api/places";
import type { Locale } from "@/types/api/enums";

export default function EditPlacePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const locale = useLocale();
  const apiLocale = locale.toUpperCase() as Locale;
  const t = useTranslations("studio.places");

  const { data: categoriesData } = useQuery({
    queryKey: ["place-categories", apiLocale],
    queryFn: () => getPlaceCategories({ locale: apiLocale, limit: 100 }),
  });

  const { data: placeData, isLoading } = useQuery({
    queryKey: ["place-admin", id],
    queryFn: () => getAdminPlace(id),
  });

  return (
    <StudioShell>
      {isLoading ? (
        <div className="mx-auto max-w-4xl p-6">
          <div className="h-96 rounded-3xl bg-card border border-border/70 animate-pulse" />
        </div>
      ) : (
        <PlaceEditorForm
          initialPlace={placeData}
          categories={categoriesData?.items || []}
          onSubmit={async (data) => {
            await updatePlace(id, data);
          }}
        />
      )}
    </StudioShell>
  );
}
