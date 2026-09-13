"use client";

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

  const directionsUrl =
    place.googleMapsUrl ||
    `https://www.google.com/maps/dir/?api=1&destination=${place.latitude},${place.longitude}`;

  return (
    <article
      onClick={() => onSelect?.(place)}
      className={cn(
        "group relative flex flex-col gap-3 rounded-2xl border bg-card p-3.5 transition-all duration-200 hover:shadow-md cursor-pointer",
        isSelected
          ? "border-primary ring-2 ring-primary/20 shadow-md bg-accent/30"
          : "border-border/70 hover:border-primary/40",
        className,
      )}
    >
      {/* Thumbnail + Overlays */}
      <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-muted">
        {place.coverImageUrl ? (
          <Image
            src={place.coverImageUrl}
            alt={place.name || t("unnamedPlace")}
            fill
            sizes="(max-width: 768px) 100vw, 420px"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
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

        {/* Category Badge */}
        <div className="absolute top-2.5 start-2.5 flex items-center gap-1.5 rounded-full bg-background/90 px-2.5 py-1 text-xs font-semibold backdrop-blur-md shadow-xs">
          <span
            className="size-2 rounded-full"
            style={{ backgroundColor: place.category.color || "#0284C7" }}
          />
          <span className="text-foreground">{place.category.name}</span>
        </div>

        {/* Media count badges */}
        <div className="absolute bottom-2.5 end-2.5 flex items-center gap-1.5">
          {place.mediaCount.images > 0 && (
            <span className="flex items-center gap-1 rounded-md bg-black/60 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-xs">
              <Camera className="size-3" aria-hidden />
              <span>{place.mediaCount.images}</span>
            </span>
          )}
          {place.mediaCount.videos > 0 && (
            <span className="flex items-center gap-1 rounded-md bg-black/60 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-xs">
              <Video className="size-3" aria-hidden />
              <span>{place.mediaCount.videos}</span>
            </span>
          )}
        </div>

        {/* Featured Ribbon */}
        {place.isFeatured && (
          <div className="absolute top-2.5 end-2.5 rounded-full bg-amber-500/95 px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
            {t("featured")}
          </div>
        )}
      </div>

      {/* Place Details */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-1 font-bold text-base text-foreground group-hover:text-primary transition-colors">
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
              <MapPin className="size-3.5 shrink-0 text-muted-foreground/70" aria-hidden />
              <span>{place.address}</span>
            </span>
          )}

          {place.distanceKm !== undefined && (
            <span className="flex items-center gap-1 font-medium text-primary">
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
          className="inline-flex items-center justify-center text-xs font-bold text-primary hover:underline"
        >
          {t("viewDetails")} &larr;
        </Link>

        <a
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground hover:bg-accent transition-colors"
        >
          <Navigation className="size-3 text-primary" aria-hidden />
          <span>{t("directions")}</span>
        </a>
      </div>
    </article>
  );
}
