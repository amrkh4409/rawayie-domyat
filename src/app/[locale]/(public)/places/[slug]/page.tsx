import type { Metadata } from "next";
import { cache } from "react";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { hasLocale } from "next-intl";

import { routing } from "@/i18n/routing";
import { getPlaceBySlug, getPlaces } from "@/lib/api/places";
import { ApiError } from "@/lib/api/errors";
import type { Locale } from "@/types/api/enums";
import type { PlaceDetailView } from "@/types/api/place";
import {
  PlaceCard,
  PlaceContactCard,
  PlaceDetailHero,
  PlaceJsonLd,
  PlaceMediaGallery,
  PlaceMiniMap,
  PlaceOpeningHours,
} from "@/features/places/components";

interface PlaceDetailPageProps {
  params: Promise<{ locale: string; slug: string }>;
}

async function fetchPlace(
  slug: string,
  apiLocale: Locale,
): Promise<PlaceDetailView | null> {
  try {
    return await getPlaceBySlug(slug, apiLocale);
  } catch (err) {
    if (err instanceof ApiError && err.statusCode === 404) return null;
    throw err;
  }
}

const getPlace = cache((slug: string, locale: Locale) =>
  fetchPlace(slug, locale),
);

export async function generateMetadata({
  params,
}: PlaceDetailPageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) return {};

  const place = await getPlace(slug, locale.toUpperCase() as Locale);
  if (!place) return {};

  const t = await getTranslations({ locale, namespace: "places" });
  const title = `${place.name || t("unnamedPlace")} | ${t("title")}`;
  const description =
    place.shortDescription || place.description || t("metaDescription");

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: place.coverImageUrl ? [{ url: place.coverImageUrl }] : undefined,
    },
    alternates: {
      canonical: locale === "en" ? `/en/places/${slug}` : `/places/${slug}`,
      languages: {
        ar: `/places/${slug}`,
        en: `/en/places/${slug}`,
      },
    },
  };
}

export default async function PlaceDetailPage({
  params,
}: PlaceDetailPageProps) {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const apiLocale = locale.toUpperCase() as Locale;
  const place = await getPlace(slug, apiLocale);
  if (!place) notFound();

  const t = await getTranslations({ locale, namespace: "places" });

  // Fetch related places in the same category
  const relatedResponse = await getPlaces({
    categoryId: place.category.id,
    locale: apiLocale,
    limit: 4,
  }).catch(() => null);

  const relatedPlaces =
    relatedResponse?.items.filter((p) => p.id !== place.id).slice(0, 3) || [];

  return (
    <article className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8 space-y-10">
      <PlaceJsonLd place={place} />

      {/* Hero Header */}
      <PlaceDetailHero place={place} />

      {/* Main Content Layout */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Left/Main Column: Overview & Media Gallery */}
        <div className="space-y-10 lg:col-span-8">
          {/* Detailed Description */}
          {place.description ? (
            <section className="flex flex-col gap-4 rounded-3xl border border-border/70 bg-card p-6 sm:p-8 shadow-xs">
              <h2 className="text-xl font-bold font-heading text-foreground">
                {t("overview")}
              </h2>
              <div className="prose dark:prose-invert max-w-none text-muted-foreground leading-relaxed text-sm sm:text-base whitespace-pre-line">
                {place.description}
              </div>
            </section>
          ) : null}

          {/* Media Gallery (Photos + YouTube videos) */}
          <PlaceMediaGallery
            media={place.media}
            placeName={place.name || t("unnamedPlace")}
          />
        </div>

        {/* Right/Sidebar Column: Opening Hours, Contact, Mini Map */}
        <aside className="space-y-6 lg:col-span-4">
          <PlaceOpeningHours openingHours={place.openingHours} />

          <PlaceContactCard place={place} />

          <div className="space-y-2">
            <h3 className="text-sm font-bold text-foreground px-1">
              {t("locationAndDirections")}
            </h3>
            <PlaceMiniMap
              latitude={place.latitude}
              longitude={place.longitude}
              name={place.name || t("unnamedPlace")}
              categoryColor={place.category.color}
              googleMapsUrl={place.googleMapsUrl}
            />
          </div>
        </aside>
      </div>

      {/* Related Places Section */}
      {relatedPlaces.length > 0 && (
        <section className="space-y-6 border-t border-border/60 pt-10">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold font-heading text-foreground">
              {t("relatedPlaces")}
            </h2>
            <span className="text-xs font-semibold text-muted-foreground">
              {place.category.name}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {relatedPlaces.map((related) => (
              <PlaceCard key={related.id} place={related} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
