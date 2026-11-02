"use client";

import { useState } from "react";
import Image from "next/image";
import { BadgeCheck, Camera, Compass, MapPin, Navigation, Video } from "lucide-react";
import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { PlaceFlatView } from "@/types/api/place";
import { PlaceCategoryIcon } from "./place-category-icon";

interface PlaceCardProps {
  place: PlaceFlatView;
  isSelected?: boolean;
  onSelect?: (place: PlaceFlatView) => void;
  className?: string;
}

export function PlaceCard({
  place,
  isSelected,
  onSelect,
  className,
}: PlaceCardProps) {
  const t = useTranslations("places");
  const [hasImageError, setHasImageError] = useState(false);

  const directionsUrl =
    place.googleMapsUrl ||
    `https://www.google.com/maps/dir/?api=1&destination=${place.latitude},${place.longitude}`;

  return (
    <article
      data-place-id={place.id}
      onClick={() => onSelect?.(place)}
      className={cn(
        "group relative flex flex-col gap-3 rounded-2xl border p-3.5 transition-all duration-300 cursor-pointer",
        isSelected
          ? "border-primary ring-2 ring-primary/30 shadow-lg bg-accent/25"
          : "border-border/70 bg-card/95 hover:border-primary/50 hover:shadow-md hover:-translate-y-0.5",
        className,
      )}
    >
      {/* Thumbnail + Overlays */}
      <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-muted">
        {place.coverImageUrl && !hasImageError ? (
          <Image
            src={place.coverImageUrl}
            alt={place.name || t("unnamedPlace")}
            fill
            sizes="(max-width: 768px) 100vw, 420px"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            onError={() => setHasImageError(true)}
          />
        ) : (
          <div
            className="flex size-full items-center justify-center bg-gradient-to-br from-primary/10 via-primary/5 to-muted"
            style={{
              borderColor: place.category.color || undefined,
            }}
          >
            <PlaceCategoryIcon
              icon={place.category.icon}
              className="size-10 text-primary/40"
            />
          </div>
        )}

        {/* Coastal ambient gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

        {/* Category Badge */}
        <div className="absolute top-2.5 start-2.5 flex items-center gap-1.5 rounded-full border border-border/40 bg-background/90 px-2.5 py-1 text-xs font-bold text-foreground backdrop-blur-md shadow-xs">
          <span
            className="size-2 rounded-full shadow-2xs"
            style={{ backgroundColor: place.category.color || "#0075ff" }}
          />
          <span className="truncate max-w-[120px]">{place.category.name}</span>
        </div>

        {/* Media count badges */}
        <div className="absolute bottom-2.5 end-2.5 flex items-center gap-1.5">
          {place.mediaCount.images > 0 && (
            <span className="flex items-center gap-1 rounded-md bg-black/65 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-xs">
              <Camera className="size-3" aria-hidden />
              <span>{place.mediaCount.images}</span>
            </span>
          )}
          {place.mediaCount.videos > 0 && (
            <span className="flex items-center gap-1 rounded-md bg-black/65 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-xs">
              <Video className="size-3" aria-hidden />
              <span>{place.mediaCount.videos}</span>
            </span>
          )}
        </div>

        {/* Featured Ribbon */}
        {place.isFeatured && (
          <div className="absolute top-2.5 end-2.5 rounded-full bg-amber-500 px-2.5 py-0.5 text-[10px] font-extrabold text-white shadow-xs tracking-wide">
            {t("featured")}
          </div>
        )}
      </div>

      {/* Place Details */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-1 font-bold font-heading text-base text-foreground group-hover:text-primary transition-colors">
            {place.name || t("unnamedPlace")}
          </h3>
          {place.isVerified && (
            <BadgeCheck
              className="size-4 shrink-0 text-sky-500"
              aria-label={t("verified")}
            />
          )}
        </div>

        {place.shortDescription && (
          <p className="line-clamp-2 text-xs text-muted-foreground leading-relaxed">
            {place.shortDescription}
          </p>
        )}

        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {place.address && (
            <span className="flex items-center gap-1 line-clamp-1">
              <MapPin className="size-3.5 shrink-0 text-primary/70" aria-hidden />
              <span>{place.address}</span>
            </span>
          )}

          {place.distanceKm !== undefined && (
            <span className="flex items-center gap-1 font-semibold text-primary">
              <Compass className="size-3.5 shrink-0" aria-hidden />
              <span>{place.distanceKm} {t("km")}</span>
            </span>
          )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="mt-1 flex items-center justify-between border-t border-border/50 pt-2.5">
        <Link
          href={`/places/${place.slug}`}
          onClick={(e) => e.stopPropagation()}
          className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:text-primary/80 transition-colors"
        >
          <span>{t("viewDetails")}</span>
          <span aria-hidden className="transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5">&larr;</span>
        </Link>

        <a
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-border/80 bg-background/80 px-2.5 py-1 text-xs font-semibold text-foreground hover:bg-accent hover:border-primary/40 transition-all shadow-2xs"
        >
          <Navigation className="size-3 text-primary" aria-hidden />
          <span>{t("directions")}</span>
        </a>
      </div>
    </article>
  );
}
