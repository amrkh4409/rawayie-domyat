"use client";

import Image from "next/image";
import {
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  Compass,
  Edit2,
  ExternalLink,
  MapPin,
  Maximize2,
  MoreVertical,
  Navigation,
  Phone,
  Route,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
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

  // Unified slides array: rich media list, falling back to coverImageUrl
  const slides = useMemo(() => {
    if (mediaList.length > 0) {
      return mediaList;
    }
    if (place.coverImageUrl) {
      return [
        {
          id: "cover",
          type: "IMAGE" as const,
          provider: "EXTERNAL" as const,
          url: place.coverImageUrl,
          thumbnailUrl: place.coverImageUrl,
          title: place.name,
          caption: null,
          sortOrder: 1,
          metadata: null,
        },
      ];
    }
    return [];
  }, [mediaList, place.coverImageUrl, place.name]);

  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerIndex, setViewerIndex] = useState(0);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);

  // Reset active slide when place changes
  useEffect(() => {
    setActiveSlideIndex(0);
  }, [place.id]);

  const totalSlides = slides.length;
  const currentSlide = slides[activeSlideIndex] ?? null;
  const currentViewerSlide = slides[viewerIndex] ?? null;

  const handlePrevSlide = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (totalSlides <= 1) return;
    setActiveSlideIndex((prev) => (prev - 1 + totalSlides) % totalSlides);
  };

  const handleNextSlide = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (totalSlides <= 1) return;
    setActiveSlideIndex((prev) => (prev + 1) % totalSlides);
  };

  const handleOpenViewer = (index = activeSlideIndex) => {
    setViewerIndex(index);
    setViewerOpen(true);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStartX(e.touches[0].clientX);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX === null || totalSlides <= 1) return;
    const touchEndX = e.changedTouches[0].clientX;
    const diff = touchStartX - touchEndX;
    if (Math.abs(diff) > 40) {
      if (diff > 0) {
        handleNextSlide();
      } else {
        handlePrevSlide();
      }
    }
    setTouchStartX(null);
  };

  // Keyboard navigation inside lightbox
  useEffect(() => {
    if (!viewerOpen) return;
    const handleViewerKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setViewerOpen(false);
      } else if (e.key === "ArrowLeft") {
        setViewerIndex((prev) => (prev - 1 + totalSlides) % totalSlides);
      } else if (e.key === "ArrowRight") {
        setViewerIndex((prev) => (prev + 1) % totalSlides);
      }
    };
    window.addEventListener("keydown", handleViewerKeyDown);
    return () => window.removeEventListener("keydown", handleViewerKeyDown);
  }, [viewerOpen, totalSlides]);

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

      {/* ── PHOTO CAROUSEL CONTAINER (4:3 on mobile with min-h-[220px], 16:9 on desktop) ── */}
      <div
        className="group/carousel relative aspect-[4/3] min-h-[220px] sm:aspect-video sm:min-h-0 w-full overflow-hidden rounded-2xl border border-white/15 dark:border-white/10 bg-muted/50 shadow-none select-none cursor-pointer"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onClick={() => currentSlide && handleOpenViewer(activeSlideIndex)}
      >
        {currentSlide && !hasCoverError ? (
          <>
            <Image
              key={currentSlide.id || activeSlideIndex}
              src={currentSlide.url}
              alt={currentSlide.title || place.name || t("unnamedPlace")}
              fill
              sizes="(max-width: 768px) 100vw, 420px"
              className="object-cover transition-transform duration-500 group-hover/carousel:scale-105"
              onError={() => setHasCoverError(true)}
            />

            {/* Subtle Gradient Overlays */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20 pointer-events-none" />

            {/* View Fullscreen Pill Button */}
            <div className="absolute top-2.5 start-2.5 flex items-center gap-1.5 z-10 pointer-events-none">
              <span className="flex items-center gap-1 rounded-full bg-black/60 dark:bg-black/80 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur-md shadow-xs opacity-90 transition-opacity group-hover/carousel:opacity-100">
                <Maximize2 className="size-3" />
                <span>{t("viewFullScreen")}</span>
              </span>
            </div>

            {/* Navigation Arrows (Rendered when multiple photos exist) */}
            {totalSlides > 1 && (
              <>
                <button
                  type="button"
                  onClick={handlePrevSlide}
                  className="absolute start-2 top-1/2 -translate-y-1/2 z-20 flex size-8 items-center justify-center rounded-full bg-black/55 hover:bg-black/80 text-white backdrop-blur-md transition-all shadow-md cursor-pointer active:scale-95 opacity-90 sm:opacity-0 sm:group-hover/carousel:opacity-100"
                  title={t("prevPhoto")}
                  aria-label={t("prevPhoto")}
                >
                  <ChevronLeft className="size-4 rtl:rotate-180" />
                </button>

                <button
                  type="button"
                  onClick={handleNextSlide}
                  className="absolute end-2 top-1/2 -translate-y-1/2 z-20 flex size-8 items-center justify-center rounded-full bg-black/55 hover:bg-black/80 text-white backdrop-blur-md transition-all shadow-md cursor-pointer active:scale-95 opacity-90 sm:opacity-0 sm:group-hover/carousel:opacity-100"
                  title={t("nextPhoto")}
                  aria-label={t("nextPhoto")}
                >
                  <ChevronRight className="size-4 rtl:rotate-180" />
                </button>
              </>
            )}

            {/* Bottom Dots & Slide Counter Badge */}
            {totalSlides > 1 && (
              <div className="absolute bottom-2.5 inset-x-2.5 flex items-center justify-between z-10 pointer-events-none">
                {/* Dots indicator */}
                <div className="flex items-center gap-1 bg-black/40 dark:bg-black/60 backdrop-blur-md px-2 py-1 rounded-full pointer-events-auto">
                  {slides.map((_, dotIdx) => (
                    <button
                      key={dotIdx}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveSlideIndex(dotIdx);
                      }}
                      className={cn(
                        "rounded-full transition-all cursor-pointer",
                        dotIdx === activeSlideIndex
                          ? "w-3.5 h-1.5 bg-primary"
                          : "size-1.5 bg-white/60 hover:bg-white",
                      )}
                      aria-label={`Slide ${dotIdx + 1}`}
                    />
                  ))}
                </div>

                {/* Counter Badge */}
                <span className="flex items-center rounded-full bg-black/60 dark:bg-black/80 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-md shadow-xs">
                  {t("photoCounter", {
                    current: activeSlideIndex + 1,
                    total: totalSlides,
                  })}
                </span>
              </div>
            )}
          </>
        ) : (
          <div className="flex size-full items-center justify-center bg-gradient-to-br from-primary/15 via-primary/5 to-muted">
            <PlaceCategoryIcon
              icon={place.category.icon}
              className="size-14 text-primary/40"
            />
          </div>
        )}

        {place.isFeatured && (
          <div className="absolute top-2.5 end-2.5 rounded-full border border-amber-300/40 bg-amber-500/90 px-2.5 py-0.5 text-[10px] font-extrabold text-white shadow-none backdrop-blur-md z-10">
            {t("featured")}
          </div>
        )}
      </div>

      {/* Optional Mini Gallery Thumbnails (Syncs with carousel and opens viewer) */}
      {slides.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {slides.slice(0, 6).map((media, idx) => (
            <button
              key={media.id || idx}
              type="button"
              onClick={() => {
                setActiveSlideIndex(idx);
                handleOpenViewer(idx);
              }}
              className={cn(
                "relative size-14 shrink-0 overflow-hidden rounded-xl border transition-all cursor-pointer shadow-none",
                idx === activeSlideIndex
                  ? "border-primary ring-2 ring-primary/40 opacity-100"
                  : "border-white/20 dark:border-white/10 opacity-70 hover:opacity-100",
              )}
              aria-label={`View photo ${idx + 1}`}
            >
              <Image
                src={media.thumbnailUrl || media.url}
                alt={media.title || ""}
                fill
                sizes="56px"
                className="object-cover"
              />
            </button>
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

      {/* ── FULLSCREEN LIGHTBOX PHOTO VIEWER (Theme Compatible) ── */}
      {viewerOpen && currentViewerSlide && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setViewerOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-background/90 dark:bg-black/95 p-3 sm:p-6 backdrop-blur-2xl animate-in fade-in duration-200"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex flex-col max-h-[92vh] max-w-5xl w-full overflow-hidden rounded-3xl bg-card border border-border/80 dark:border-white/10 shadow-2xl transition-all"
          >
            {/* Viewer Top Bar */}
            <div className="flex items-center justify-between border-b border-border/50 dark:border-white/10 px-4 sm:px-6 py-3.5 bg-card/90">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-bold text-sm sm:text-base text-foreground truncate">
                  {currentViewerSlide.title || place.name}
                </span>
                {totalSlides > 1 && (
                  <span className="rounded-full bg-muted/80 dark:bg-white/10 px-2.5 py-0.5 text-xs font-semibold text-muted-foreground shrink-0">
                    {t("photoCounter", {
                      current: viewerIndex + 1,
                      total: totalSlides,
                    })}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => setViewerOpen(false)}
                className="flex size-9 items-center justify-center rounded-full border border-border/60 dark:border-white/15 bg-muted/70 hover:bg-muted text-foreground transition-colors cursor-pointer"
                title={t("close")}
                aria-label={t("close")}
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Viewer Image Container */}
            <div className="relative aspect-[4/3] sm:aspect-16/10 w-full min-h-[280px] max-h-[68vh] bg-black/5 dark:bg-black/60 flex items-center justify-center overflow-hidden">
              <Image
                src={currentViewerSlide.url}
                alt={currentViewerSlide.title || place.name || ""}
                fill
                sizes="100vw"
                className="object-contain"
                priority
              />

              {/* Prev / Next buttons inside viewer */}
              {totalSlides > 1 && (
                <>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setViewerIndex(
                        (prev) => (prev - 1 + totalSlides) % totalSlides,
                      );
                    }}
                    className="absolute start-3 top-1/2 -translate-y-1/2 z-10 flex size-10 items-center justify-center rounded-full border border-border/60 dark:border-white/15 bg-background/80 dark:bg-black/75 text-foreground hover:bg-background transition-all shadow-lg cursor-pointer"
                    title={t("prevPhoto")}
                    aria-label={t("prevPhoto")}
                  >
                    <ChevronLeft className="size-5 rtl:rotate-180" />
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setViewerIndex((prev) => (prev + 1) % totalSlides);
                    }}
                    className="absolute end-3 top-1/2 -translate-y-1/2 z-10 flex size-10 items-center justify-center rounded-full border border-border/60 dark:border-white/15 bg-background/80 dark:bg-black/75 text-foreground hover:bg-background transition-all shadow-lg cursor-pointer"
                    title={t("nextPhoto")}
                    aria-label={t("nextPhoto")}
                  >
                    <ChevronRight className="size-5 rtl:rotate-180" />
                  </button>
                </>
              )}
            </div>

            {/* Viewer Bottom Caption / Thumbnails */}
            <div className="flex items-center justify-between gap-3 border-t border-border/50 dark:border-white/10 px-4 sm:px-6 py-3 bg-card/90">
              <span className="text-xs text-muted-foreground line-clamp-1">
                {currentViewerSlide.caption ||
                  place.shortDescription ||
                  place.name}
              </span>

              {totalSlides > 1 && (
                <div className="flex items-center gap-1.5 overflow-x-auto max-w-[240px] scrollbar-none shrink-0">
                  {slides.map((s, sIdx) => (
                    <button
                      key={s.id || sIdx}
                      type="button"
                      onClick={() => setViewerIndex(sIdx)}
                      className={cn(
                        "relative size-9 rounded-lg overflow-hidden border transition-all shrink-0 cursor-pointer",
                        sIdx === viewerIndex
                          ? "border-primary ring-2 ring-primary/40"
                          : "border-border/60 dark:border-white/20 opacity-60 hover:opacity-100",
                      )}
                    >
                      <Image
                        src={s.thumbnailUrl || s.url}
                        alt=""
                        fill
                        sizes="36px"
                        className="object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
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
