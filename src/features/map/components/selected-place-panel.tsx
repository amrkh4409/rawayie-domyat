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
import { createPortal } from "react-dom";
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
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [dragTouchStartY, setDragTouchStartY] = useState<number | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const handleDragTouchStart = (e: React.TouchEvent) => {
    setDragTouchStartY(e.touches[0].clientY);
  };

  const handleDragTouchEnd = (e: React.TouchEvent) => {
    if (dragTouchStartY === null) return;
    const deltaY = e.changedTouches[0].clientY - dragTouchStartY;
    if (deltaY < -35) {
      // Swiped UP -> expand to full-screen below navbar
      setIsFullScreen(true);
    } else if (deltaY > 35) {
      // Swiped DOWN -> if full-screen, reduce to half; if already half, close the sheet
      if (isFullScreen) {
        setIsFullScreen(false);
      } else {
        onClose();
      }
    }
    setDragTouchStartY(null);
  };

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
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Prevent background body scrolling when full-screen viewer is open
  useEffect(() => {
    if (!viewerOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [viewerOpen]);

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
      if (viewerOpen) {
        if (diff > 0) {
          setViewerIndex((prev) => (prev + 1) % totalSlides);
        } else {
          setViewerIndex((prev) => (prev - 1 + totalSlides) % totalSlides);
        }
      } else {
        if (diff > 0) {
          handleNextSlide();
        } else {
          handlePrevSlide();
        }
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
        "pointer-events-auto flex flex-col bg-background/85 dark:bg-background/90 p-3.5 sm:p-5 shadow-none backdrop-blur-2xl transition-all duration-300 animate-in fade-in slide-in-from-bottom-4 sm:slide-in-from-start-4 w-full sm:w-[380px] md:w-[410px] overflow-hidden z-30 shrink-0",
        // Full width edge-to-edge on mobile, rounded-3xl floating card on desktop
        "rounded-t-3xl rounded-b-none sm:rounded-3xl border-t border-x-0 border-b-0 sm:border border-white/20 dark:border-white/10",
        isFullScreen
          ? "h-[calc(100dvh-4.75rem)] max-h-[calc(100dvh-4.75rem)]"
          : "max-h-[min(55vh,480px)] sm:max-h-[calc(100dvh-9.5rem)] sm:h-auto",
        className,
      )}
    >
      {/* ── PINNED HEADER (drag handle + category & top actions) ── */}
      <div
        className="shrink-0 flex flex-col gap-2 border-b border-white/15 dark:border-white/10 pb-2.5 touch-pan-y"
        onTouchStart={handleDragTouchStart}
        onTouchEnd={handleDragTouchEnd}
      >
        {/* Mobile Top Drag Handle: tap or swipe to toggle height */}
        <button
          type="button"
          onClick={() => setIsFullScreen((prev) => !prev)}
          className="mx-auto h-1.5 w-12 -mt-1 mb-0.5 rounded-full bg-muted-foreground/30 hover:bg-muted-foreground/60 active:scale-95 transition-all sm:hidden cursor-pointer shrink-0"
          title={t("toggleSheetHeight")}
          aria-label={t("toggleSheetHeight")}
        />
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
      </div>

      {/* ── SCROLLABLE BODY (expands to fill space when sheet is expanded/fullscreen) ── */}
      <div className="flex-1 min-h-0 overflow-y-auto scrollbar-thin overscroll-contain flex flex-col gap-3.5 pt-2.5 pr-0.5">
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
              <span className="flex items-center gap-1 rounded-full border border-white/15 bg-black/60 dark:bg-black/80 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur-md shadow-none opacity-90 transition-opacity group-hover/carousel:opacity-100">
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
                  className="absolute start-2 top-1/2 -translate-y-1/2 z-20 flex size-8 items-center justify-center rounded-full border border-white/15 bg-black/55 hover:bg-black/80 text-white backdrop-blur-md transition-all shadow-none cursor-pointer active:scale-95 opacity-90 sm:opacity-0 sm:group-hover/carousel:opacity-100"
                  title={t("prevPhoto")}
                  aria-label={t("prevPhoto")}
                >
                  <ChevronLeft className="size-4 rtl:rotate-180" />
                </button>

                <button
                  type="button"
                  onClick={handleNextSlide}
                  className="absolute end-2 top-1/2 -translate-y-1/2 z-20 flex size-8 items-center justify-center rounded-full border border-white/15 bg-black/55 hover:bg-black/80 text-white backdrop-blur-md transition-all shadow-none cursor-pointer active:scale-95 opacity-90 sm:opacity-0 sm:group-hover/carousel:opacity-100"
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
                <div className="flex items-center gap-1 border border-white/15 bg-black/40 dark:bg-black/60 backdrop-blur-md px-2 py-1 rounded-full pointer-events-auto">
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
                <span className="flex items-center rounded-full border border-white/15 bg-black/60 dark:bg-black/80 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-md shadow-none">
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
              "inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-bold border transition-colors shrink-0",
              isRoutesCardOpen
                ? "bg-primary text-white border-primary/40"
                : "bg-background/80 text-foreground border-white/20 hover:border-primary/40",
            )}
          >
            <span>{isRoutesCardOpen ? t("hideRoutes") : t("showRoutes")}</span>
            <ChevronRight className="size-3 rtl:rotate-180" />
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
      </div>

      {/* ── FULLSCREEN LIGHTBOX PHOTO VIEWER (Edge-to-Edge Portal & Theme Compatible) ── */}
      {isMounted &&
        viewerOpen &&
        currentViewerSlide &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            onClick={() => setViewerOpen(false)}
            className="fixed inset-0 z-[9999] flex items-center justify-center w-screen h-[100dvh] bg-background/95 dark:bg-black/95 backdrop-blur-2xl animate-in fade-in-0 duration-200 select-none overflow-hidden cursor-zoom-out"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            {/* Floating Top Controls Header */}
            <div
              className="absolute top-4 inset-x-4 sm:inset-x-8 z-30 flex items-center justify-between pointer-events-none"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Title & Counter Badge */}
              <div className="flex items-center gap-2.5 rounded-full border border-white/15 bg-black/60 dark:bg-black/80 px-4 py-1.5 shadow-none backdrop-blur-md pointer-events-auto max-w-[calc(100vw-6rem)]">
                <span className="font-bold text-sm text-white truncate">
                  {currentViewerSlide.title || place.name}
                </span>
                {totalSlides > 1 && (
                  <span className="rounded-full bg-white/20 text-white px-2 py-0.5 text-xs font-semibold shrink-0">
                    {t("photoCounter", {
                      current: viewerIndex + 1,
                      total: totalSlides,
                    })}
                  </span>
                )}
              </div>

              {/* Close Button */}
              <button
                type="button"
                onClick={() => setViewerOpen(false)}
                className="flex size-10 items-center justify-center rounded-full border border-white/15 bg-black/55 hover:bg-black/80 text-white backdrop-blur-md transition-all shadow-none cursor-pointer active:scale-95 pointer-events-auto"
                title={t("close")}
                aria-label={t("close")}
              >
                <X className="size-5" />
              </button>
            </div>

            {/* Full-Screen Centered Image (Edge-to-edge max viewport fit) */}
            <div
              className="relative w-full h-full flex items-center justify-center p-2 sm:p-8 cursor-default"
              onClick={(e) => e.stopPropagation()}
            >
              <Image
                src={currentViewerSlide.url}
                alt={currentViewerSlide.title || place.name || ""}
                fill
                sizes="100vw"
                className="object-contain pointer-events-none"
                priority
              />
            </div>

            {/* Floating Navigation Arrows */}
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
                  className="absolute start-3 sm:start-6 top-1/2 -translate-y-1/2 z-30 flex size-10 sm:size-11 items-center justify-center rounded-full border border-white/15 bg-black/55 hover:bg-black/80 text-white backdrop-blur-md transition-all shadow-none cursor-pointer active:scale-95"
                  title={t("prevPhoto")}
                  aria-label={t("prevPhoto")}
                >
                  <ChevronLeft className="size-5 sm:size-6 rtl:rotate-180" />
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setViewerIndex((prev) => (prev + 1) % totalSlides);
                  }}
                  className="absolute end-3 sm:end-6 top-1/2 -translate-y-1/2 z-30 flex size-10 sm:size-11 items-center justify-center rounded-full border border-white/15 bg-black/55 hover:bg-black/80 text-white backdrop-blur-md transition-all shadow-none cursor-pointer active:scale-95"
                  title={t("nextPhoto")}
                  aria-label={t("nextPhoto")}
                >
                  <ChevronRight className="size-5 sm:size-6 rtl:rotate-180" />
                </button>
              </>
            )}
          </div>,
          document.body,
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
