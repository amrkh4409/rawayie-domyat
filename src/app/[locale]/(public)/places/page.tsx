import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Compass, MapPin } from "lucide-react";

import { routing } from "@/i18n/routing";
import { PlacesExplorer } from "@/features/places/components/places-explorer";
import { FadeInUp } from "@/components/shared/gsap-animations";
import { getPlaces } from "@/lib/api/places";
import type { Locale } from "@/types/api/enums";

interface PlacesPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({
  params,
}: PlacesPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "places" });

  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    openGraph: {
      title: t("metaTitle"),
      description: t("metaDescription"),
    },
  };
}

export default async function PlacesPage({ params }: PlacesPageProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: "places" });
  const apiLocale = locale.toUpperCase() as Locale;

  // Initial count lookup for editorial pill badge
  const initialData = await getPlaces({ locale: apiLocale, limit: 1 }).catch(() => null);
  const totalCount = initialData?.total;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8 space-y-8">
      {/* Editorial Coastal Hero Header matching Website Theme */}
      <FadeInUp>
        <div className="relative flex flex-col gap-3 border-b border-border/70 pb-8">
          {/* Subtle Coastal Ambient Glow */}
          <div
            className="pointer-events-none absolute -top-10 -start-10 h-32 w-72 rounded-full bg-primary/5 blur-3xl dark:bg-primary/10"
            aria-hidden="true"
          />

          {/* Top Pill Badges */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-semibold text-primary backdrop-blur-xs">
              <Compass className="size-3.5" />
              <span>{t("curatedGuide")}</span>
            </div>

            {totalCount !== undefined && totalCount > 0 && (
              <div className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-muted/40 px-3 py-1 text-xs font-semibold text-muted-foreground">
                <MapPin className="size-3 text-primary/70" />
                <span>{t("placesCount", { count: totalCount })}</span>
              </div>
            )}
          </div>

          {/* High-Contrast Crisp Editorial Title */}
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold font-heading text-foreground tracking-tight">
            {t("title")}
          </h1>

          {/* Editorial Subtitle with Mediterranean coastal theme */}
          <p className="text-sm sm:text-base text-muted-foreground max-w-3xl leading-relaxed">
            {t("subtitle")}
          </p>
        </div>
      </FadeInUp>

      {/* Interactive Explorer with Synchronized List & Map */}
      <PlacesExplorer />
    </div>
  );
}
