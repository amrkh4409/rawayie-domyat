"use client";

import Image from "next/image";
import {
  BadgeCheck,
  Compass,
  Edit2,
  ExternalLink,
  MapPin,
  MoreVertical,
  Navigation,
  Phone,
  Route,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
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
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click or escape key
  useEffect(() => {
    if (!isMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMenuOpen]);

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
      {/* Top Header / Actions & Close Button */}
      <div className="flex items-center justify-between gap-2">
        {/* Category Badge */}
        <div className="flex items-center gap-1.5 rounded-full border border-white/20 dark:border-white/10 bg-background/60 px-3 py-1 text-xs font-bold shadow-none backdrop-blur-md">
          <span
            className="size-2 rounded-full"
            style={{ backgroundColor: place.category.color || "#0075ff" }}
          />
          <span className="text-foreground">{place.category.name}</span>
        </div>

        {/* Header Right Actions */}
        <div className="flex items-center gap-1.5">
          {/* 3-dots Menu for authorized users (Edit / Delete) */}
          {isAuthorized && (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="flex size-8 items-center justify-center rounded-full border border-white/15 dark:border-white/10 bg-background/50 text-muted-foreground hover:bg-background/80 hover:text-foreground backdrop-blur-md shadow-none transition-colors cursor-pointer"
                title={t("authorActions")}
                aria-label={t("authorActions")}
                aria-expanded={isMenuOpen}
              >
                <MoreVertical className="size-4" />
              </button>

              {isMenuOpen && (
                <div className="absolute end-0 top-full mt-1.5 z-50 flex w-36 flex-col gap-0.5 rounded-2xl border border-white/20 dark:border-white/10 bg-background/95 p-1.5 shadow-xl backdrop-blur-2xl animate-in fade-in-0 zoom-in-95">
                  <button
                    type="button"
                    onClick={() => {
                      setIsMenuOpen(false);
                      onEditPlace?.(place);
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold text-foreground hover:bg-primary/10 hover:text-primary transition-colors cursor-pointer"
                  >
                    <Edit2 className="size-3.5" />
                    <span>{t("editPlace")}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsMenuOpen(false);
                      setShowDeleteConfirm(true);
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                  >
                    <Trash2 className="size-3.5" />
                    <span>{t("deletePlace")}</span>
                  </button>
                </div>
              )}
            </div>
          )}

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
      </div>

      {/* Main Cover Image - 4:3 on mobile with min-h-[220px], 16:9 on desktop */}
      <div className="relative aspect-[4/3] min-h-[220px] sm:aspect-video sm:min-h-0 w-full overflow-hidden rounded-2xl border border-white/15 dark:border-white/10 bg-muted/50 shadow-none">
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
          <p className="line-clamp-2 text-xs sm:text-sm text-muted-foreground leading-relaxed">
            {place.shortDescription}
          </p>
        )}

        {place.address && (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <MapPin className="size-3.5 shrink-0 text-primary" />
            <span className="line-clamp-1">{place.address}</span>
          </div>
        )}

        {place.phone && (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Phone className="size-3.5 shrink-0 text-primary" />
            <a
              href={`tel:${place.phone}`}
              className="hover:underline dir-ltr text-foreground font-mono"
            >
              {place.phone}
            </a>
          </div>
        )}
      </div>

      {/* Hub Connected Transit Routes Button */}
      {hasRoutes && (
        <button
          type="button"
          onClick={onToggleRoutes}
          className={cn(
            "flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-xs font-semibold transition-all shadow-none cursor-pointer",
            isRoutesCardOpen
              ? "border-primary/40 bg-primary/10 text-primary"
              : "border-white/15 dark:border-white/10 bg-background/50 text-foreground hover:bg-background/80",
          )}
        >
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex size-7 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <Route className="size-3.5" />
            </div>
            <div className="flex flex-col text-start min-w-0">
              <span className="font-bold text-xs truncate">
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
      <div className="mt-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 border-t border-white/15 dark:border-white/10 pt-3">
        {/* Directions Action (Primary full-width on mobile, flex-1 on desktop) */}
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

        {/* Secondary Actions (Side-by-side View Details + Google Maps on mobile, inline on desktop) */}
        <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
          <Link
            href={`/places/${place.slug}`}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 rounded-2xl border border-white/20 dark:border-white/10 bg-background/60 px-4 py-2.5 text-xs font-bold text-foreground hover:bg-background/85 transition-all shadow-none backdrop-blur-xl"
          >
            <span>{t("viewDetails")}</span>
            <span aria-hidden className="rtl:rotate-180">&rarr;</span>
          </Link>

          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            title={t("openInGoogleMaps")}
            aria-label={t("openInGoogleMaps")}
            className="inline-flex size-10 items-center justify-center rounded-2xl border border-white/20 dark:border-white/10 bg-background/60 text-foreground hover:bg-background/85 transition-all shadow-none backdrop-blur-xl shrink-0"
          >
            <ExternalLink className="size-4 text-primary" />
          </a>
        </div>
      </div>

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
