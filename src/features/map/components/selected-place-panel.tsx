"use client";

import Image from "next/image";
import {
  BadgeCheck,
  Compass,
  Edit2,
  ExternalLink,
  MapPin,
  Navigation,
  Phone,
  Route,
  Trash2,
  X,
} from "lucide-react";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { PlaceFlatView } from "@/types/api/place";
import type { Locale } from "@/types/api/enums";
import type { TransportRouteFlatView } from "@/types/api/transport";
import { usePlace } from "@/features/places/hooks/use-places";
import { useSession } from "@/providers/session-provider";
import { useHubRoutes } from "../hooks/use-transport-routes";
import { PlaceCategoryIcon } from "@/features/places/components/place-category-icon";
import { ConfirmDialog } from "./unsaved-changes-dialog";

interface SelectedPlacePanelProps {
  place: PlaceFlatView;
  onClose: () => void;
  onRequestDirections: (place: PlaceFlatView) => void;
  onSelectRoute?: (route: TransportRouteFlatView) => void;
  onEditPlace?: (place: PlaceFlatView) => void;
  onDeletePlace?: (place: PlaceFlatView) => void;
  hasRoutes?: boolean;
  routesCount?: number;
  isRoutesCardOpen?: boolean;
  onToggleRoutes?: () => void;
  isLocating?: boolean;
  className?: string;
}

export function SelectedPlacePanel({
  place,
  onClose,
  onRequestDirections,
  onSelectRoute,
  onEditPlace,
  onDeletePlace,
  hasRoutes,
  routesCount,
  isRoutesCardOpen,
  onToggleRoutes,
  isLocating = false,
  className,
}: SelectedPlacePanelProps) {
  const t = useTranslations("map");
  const uiLocale = useLocale();
  const locale = uiLocale.toUpperCase() as Locale;
  const { user } = useSession();
  const isAuthorized = Boolean(
    user && ["EDITOR", "ADMIN", "SUPER_ADMIN"].includes(user.role),
  );
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [hasCoverError, setHasCoverError] = useState(false);

  // Optionally fetch rich details (e.g. gallery media, opening hours)
  const { data: detailData } = usePlace(place.slug, locale);
  const mediaList = detailData?.media || [];

  // Fetch connected transit routes if this place is a transport hub
  const { data: hubRoutesData } = useHubRoutes(place.slug || place.id, uiLocale);
  const connectedRoutes = [
    ...(hubRoutesData?.departures || []),
    ...(hubRoutesData?.transits || []),
    ...(hubRoutesData?.arrivals || []),
  ];

  const directionsUrl =
    place.googleMapsUrl ||
    `https://www.google.com/maps/dir/?api=1&destination=${place.latitude},${place.longitude}`;

  return (
    <div
      className={cn(
        "pointer-events-auto flex flex-col gap-3.5 sm:gap-4 rounded-3xl border border-white/20 dark:border-white/10 bg-background/85 dark:bg-background/90 p-3.5 sm:p-5 shadow-none backdrop-blur-2xl transition-all duration-300 animate-in fade-in slide-in-from-bottom-4 sm:slide-in-from-start-4 w-full max-w-[calc(100vw-1.5rem)] sm:w-[380px] md:w-[410px] max-h-[min(65vh,520px)] sm:max-h-[calc(100dvh-9.5rem)] overflow-y-auto scrollbar-thin overscroll-contain z-30 shrink-0",
        className,
      )}
    >
      {/* Top Header / Close Button */}
      <div className="flex items-center justify-between gap-2">
        {/* Category Badge */}
        <div className="flex items-center gap-1.5 rounded-full border border-white/20 dark:border-white/10 bg-background/60 px-3 py-1 text-xs font-bold shadow-none backdrop-blur-md">
          <span
            className="size-2 rounded-full"
            style={{ backgroundColor: place.category.color || "#0075ff" }}
          />
          <span className="text-foreground">{place.category.name}</span>
        </div>

        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="flex size-8 items-center justify-center rounded-full border border-white/15 dark:border-white/10 bg-background/50 text-muted-foreground hover:bg-background/80 hover:text-foreground backdrop-blur-md shadow-none transition-colors cursor-pointer"
          aria-label={t("close")}
        >
          <X className="size-4" />
        </button>
      </div>

      {/* Main Cover Image */}
      <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-white/15 dark:border-white/10 bg-muted/50 shadow-none">
        {place.coverImageUrl && !hasCoverError ? (
          <Image
            src={place.coverImageUrl}
            alt={place.name || t("unnamedPlace")}
            fill
            sizes="(max-width: 768px) 100vw, 420px"
            className="object-cover transition-transform duration-500 hover:scale-105"
            onError={() => setHasCoverError(true)}
          />
        ) : (
          <div className="flex size-full items-center justify-center bg-gradient-to-br from-primary/15 via-primary/5 to-muted">
            <PlaceCategoryIcon
              icon={place.category.icon}
              className="size-14 text-primary/40"
            />
          </div>
        )}

        {place.isFeatured && (
          <div className="absolute top-2.5 end-2.5 rounded-full border border-amber-300/40 bg-amber-500/90 px-2.5 py-0.5 text-[10px] font-extrabold text-white shadow-none backdrop-blur-md">
            {t("featured")}
          </div>
        )}
      </div>

      {/* Optional Mini Gallery Preview */}
      {mediaList.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {mediaList.slice(0, 5).map((media) => (
            <div
              key={media.id}
              className="relative size-14 shrink-0 overflow-hidden rounded-xl border border-white/20 dark:border-white/10 bg-muted/50 shadow-none"
            >
              <Image
                src={media.thumbnailUrl || media.url}
                alt={media.title || ""}
                fill
                sizes="56px"
                className="object-cover"
              />
            </div>
          ))}
        </div>
      )}

      {/* Place Title & Info */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="line-clamp-1 font-bold font-heading text-lg sm:text-xl text-foreground">
            {place.name || t("unnamedPlace")}
          </h2>
          {place.isVerified && (
            <BadgeCheck
              className="size-5 shrink-0 text-sky-500"
              aria-label={t("verified")}
            />
          )}
        </div>

        {place.shortDescription && (
          <p className="line-clamp-3 text-xs sm:text-sm text-muted-foreground leading-relaxed">
            {place.shortDescription}
          </p>
        )}
      </div>

      {/* Metadata Badges (Address, Distance, Phone, Hours) */}
      <div className="flex flex-col gap-2 rounded-2xl border border-white/15 dark:border-white/10 bg-background/40 p-3 text-xs text-muted-foreground backdrop-blur-md shadow-none">
        {place.address && (
          <div className="flex items-center gap-2">
            <MapPin className="size-4 shrink-0 text-primary" aria-hidden />
            <span className="line-clamp-1 font-medium">{place.address}</span>
          </div>
        )}

        {place.distanceKm !== undefined && (
          <div className="flex items-center gap-2 font-bold text-primary">
            <Compass className="size-4 shrink-0" aria-hidden />
            <span>
              {place.distanceKm} {t("km")}
            </span>
          </div>
        )}

        {place.phone && (
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <Phone className="size-4 shrink-0 text-primary" aria-hidden />
              <span className="font-mono">{place.phone}</span>
            </span>
            <a
              href={`tel:${place.phone}`}
              className="rounded-lg border border-primary/25 bg-primary/10 px-2 py-0.5 text-[11px] font-bold text-primary hover:bg-primary/20 transition-colors shadow-none backdrop-blur-md"
            >
              {t("callNow")}
            </a>
          </div>
        )}
      </div>

      {/* Available Transit Routes Trigger (Opens separated card on the map) */}
      {(hasRoutes || connectedRoutes.length > 0) && (
        <button
          type="button"
          onClick={onToggleRoutes}
          className={cn(
            "flex items-center justify-between gap-2.5 rounded-2xl border p-3 shadow-none backdrop-blur-md transition-all cursor-pointer text-start",
            isRoutesCardOpen
              ? "border-primary/40 bg-primary/10 text-primary"
              : "border-white/15 dark:border-white/10 bg-background/50 text-foreground hover:border-primary/30 hover:bg-primary/5",
          )}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-xl border shadow-none transition-colors",
                isRoutesCardOpen
                  ? "bg-primary text-white border-primary"
                  : "bg-primary/15 text-primary border-primary/25",
              )}
            >
              <Route className="size-4" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-bold font-heading text-xs truncate">
                {t("availableRoutes")}
              </span>
              <span className="text-[11px] text-muted-foreground">
                {(routesCount ?? connectedRoutes.length)} {t("routes")}
              </span>
            </div>
          </div>

          <span
            className={cn(
              "rounded-xl px-2.5 py-1 text-[11px] font-bold border transition-colors shrink-0",
              isRoutesCardOpen
                ? "bg-primary text-white border-primary/40"
                : "bg-background/80 text-foreground border-white/20 hover:border-primary/40",
            )}
          >
            {isRoutesCardOpen ? t("hideRoutes") : t("showRoutes")}
          </span>
        </button>
      )}

      {/* Actions */}
      <div className="mt-1 flex flex-col sm:flex-row items-center gap-2.5 border-t border-white/15 dark:border-white/10 pt-3">
        {/* Directions Action */}
        <button
          type="button"
          onClick={() => onRequestDirections(place)}
          disabled={isLocating}
          className="inline-flex w-full sm:w-auto flex-1 items-center justify-center gap-2 rounded-2xl border border-primary/40 bg-primary/90 px-4 py-2.5 text-xs font-bold text-primary-foreground shadow-none backdrop-blur-xl hover:bg-primary transition-all hover:scale-102 cursor-pointer disabled:opacity-70 disabled:pointer-events-none"
        >
          {isLocating ? (
            <span className="size-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
          ) : (
            <Navigation className="size-4" />
          )}
          <span>{isLocating ? t("locating") : t("directions")}</span>
        </button>

        {/* View Details Action */}
        <Link
          href={`/places/${place.slug}`}
          className="inline-flex w-full sm:w-auto items-center justify-center gap-1.5 rounded-2xl border border-white/20 dark:border-white/10 bg-background/60 px-4 py-2.5 text-xs font-bold text-foreground hover:bg-background/85 transition-all shadow-none backdrop-blur-xl"
        >
          <span>{t("viewDetails")}</span>
          <span aria-hidden className="rtl:rotate-180">&rarr;</span>
        </Link>

        {/* External Google Maps Button */}
        <a
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          title={t("openInGoogleMaps")}
          className="inline-flex size-10 items-center justify-center rounded-2xl border border-white/20 dark:border-white/10 bg-background/60 text-foreground hover:bg-background/85 transition-all shadow-none backdrop-blur-xl shrink-0"
        >
          <ExternalLink className="size-4 text-primary" />
        </a>
      </div>

      {/* Author Actions: Edit & Delete */}
      {isAuthorized && (
        <div className="flex items-center gap-2 border-t border-white/10 pt-2.5">
          <button
            type="button"
            onClick={() => onEditPlace?.(place)}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-primary/30 bg-primary/10 hover:bg-primary hover:text-white py-2 text-xs font-bold text-primary transition-all shadow-none cursor-pointer"
          >
            <Edit2 className="size-3.5" />
            <span>{t("editPlace")}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowDeleteConfirm(true)}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-destructive/30 bg-destructive/10 hover:bg-destructive hover:text-white px-3 py-2 text-xs font-bold text-destructive transition-all shadow-none cursor-pointer"
          >
            <Trash2 className="size-3.5" />
            <span>{t("deletePlace")}</span>
          </button>
        </div>
      )}

      <ConfirmDialog
        isOpen={showDeleteConfirm}
        type="delete"
        title={t("deletePlace")}
        message={t("deletePlaceConfirm")}
        confirmLabel={t("deletePlace")}
        onConfirm={() => {
          setShowDeleteConfirm(false);
          onDeletePlace?.(place);
        }}
        onCancel={() => setShowDeleteConfirm(false)}
        isDestructive
      />
    </div>
  );
}
