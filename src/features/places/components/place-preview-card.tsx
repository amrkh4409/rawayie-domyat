"use client";

import Image from "next/image";
import { BadgeCheck, Camera, Compass, MapPin, Navigation, Video, X } from "lucide-react";
import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { PlaceFlatView } from "@/types/api/place";
import { PlaceCategoryIcon } from "./place-category-icon";

interface PlacePreviewCardProps {
  place: PlaceFlatView;
  onClose: () => void;
  className?: string;
}

export function PlacePreviewCard({
  place,
  onClose,
  className,
}: PlacePreviewCardProps) {
  const t = useTranslations("places");

  const directionsUrl =
    place.googleMapsUrl ||
    `https://www.google.com/maps/dir/?api=1&destination=${place.latitude},${place.longitude}`;

  return (
    <div
      className={cn(
        "relative flex flex-col gap-3 rounded-2xl border border-border/80 bg-background/95 p-3.5 shadow-2xl backdrop-blur-md transition-all duration-300 animate-in fade-in slide-in-from-bottom-4 sm:max-w-md w-full",
        className,
      )}
    >
      {/* Close button */}
      <button
        type="button"
        onClick={onClose}
        className="absolute top-2.5 end-2.5 z-10 flex size-7 items-center justify-center rounded-full bg-background/80 text-muted-foreground shadow-xs hover:bg-background hover:text-foreground cursor-pointer transition-colors backdrop-blur-xs"
        aria-label={t("closeCard")}
      >
        <X className="size-4" />
      </button>

      {/* Media Cover & Badges */}
      <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-muted">
        {place.coverImageUrl ? (
          <Image
            src={place.coverImageUrl}
            alt={place.name || t("unnamedPlace")}
            fill
            sizes="(max-width: 768px) 100vw, 360px"
            className="object-cover"
          />
        ) : (
          <div className="flex size-full items-center justify-center bg-gradient-to-br from-primary/10 via-primary/5 to-muted">
            <PlaceCategoryIcon
              icon={place.category.icon}
              className="size-12 text-primary/40"
            />
          </div>
        )}

        {/* Category Pill */}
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
          <div className="absolute top-2.5 end-11 rounded-full bg-amber-500/95 px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
            {t("featured")}
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="line-clamp-1 font-bold text-base text-foreground">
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

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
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

      {/* Actions */}
      <div className="mt-1 flex items-center justify-between gap-2 border-t border-border/50 pt-2.5">
        <Link
          href={`/places/${place.slug}`}
          className="inline-flex flex-1 items-center justify-center rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground shadow-xs hover:bg-primary/90 transition-colors"
        >
          {t("viewDetails")}
        </Link>

        <a
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground hover:bg-accent transition-colors"
        >
          <Navigation className="size-3.5 text-primary" aria-hidden />
          <span>{t("directions")}</span>
        </a>
      </div>
    </div>
  );
}
