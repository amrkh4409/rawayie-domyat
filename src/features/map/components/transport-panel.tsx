"use client";

import { useState } from "react";
import {
  Bike,
  Car,
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  ExternalLink,
  Footprints,
  Loader2,
  LocateFixed,
  Navigation,
  X,
} from "lucide-react";
import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";
import type { PlaceFlatView } from "@/types/api/place";
import type { RouteSummary, TransportMode } from "../types";

interface TransportPanelProps {
  destination: PlaceFlatView;
  route: RouteSummary | null;
  currentMode: TransportMode;
  onSelectMode: (mode: TransportMode) => void;
  isLoading: boolean;
  error?: string | null;
  onClose: () => void;
  onFitRoute?: () => void;
  className?: string;
  liveDistanceKm?: number | null;
  liveDurationMinutes?: number | null;
  isArrived?: boolean;
  isRerouting?: boolean;
  isTrackingUser?: boolean;
  onRecenterUser?: () => void;
}

export function TransportPanel({
  destination,
  route,
  currentMode,
  onSelectMode,
  isLoading,
  error,
  onClose,
  onFitRoute,
  className,
  liveDistanceKm,
  liveDurationMinutes,
  isArrived = false,
  isRerouting = false,
  isTrackingUser = true,
  onRecenterUser,
}: TransportPanelProps) {
  const t = useTranslations("map");
  const [isExpanded, setIsExpanded] = useState(false);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [touchStartY, setTouchStartY] = useState<number | null>(null);

  const handleDragTouchStart = (e: React.TouchEvent) => {
    setTouchStartY(e.touches[0].clientY);
  };

  const handleDragTouchEnd = (e: React.TouchEvent) => {
    if (touchStartY === null) return;
    const deltaY = e.changedTouches[0].clientY - touchStartY;
    if (deltaY < -35) {
      // Swiped UP -> expand to full-screen below navbar
      setIsFullScreen(true);
    } else if (deltaY > 35) {
      // Swiped DOWN -> if full-screen reduce to half; if already half, collapse to bottom bar
      if (isFullScreen) {
        setIsFullScreen(false);
      } else {
        setIsExpanded(false);
      }
    }
    setTouchStartY(null);
  };

  const handleCollapsedTouchStart = (e: React.TouchEvent) => {
    setTouchStartY(e.touches[0].clientY);
  };

  const handleCollapsedTouchEnd = (e: React.TouchEvent) => {
    if (touchStartY === null) return;
    const deltaY = e.changedTouches[0].clientY - touchStartY;
    if (deltaY < -30) {
      // Swiped UP on collapsed bar -> expand to half sheet
      setIsExpanded(true);
    }
    setTouchStartY(null);
  };

  const googleMapsUrl =
    destination.googleMapsUrl ||
    `https://www.google.com/maps/dir/?api=1&destination=${destination.latitude},${destination.longitude}`;

  const effectiveDistanceKm =
    typeof liveDistanceKm === "number"
      ? liveDistanceKm
      : route?.distanceKm ?? null;

  const effectiveDurationMinutes =
    typeof liveDurationMinutes === "number"
      ? liveDurationMinutes
      : route?.durationMinutes ?? null;

  const formatDistance = (distKm: number | null) => {
    if (distKm === null) return "";
    if (distKm < 1) {
      const meters = Math.max(0, Math.round(distKm * 1000));
      return `${meters} ${t("meters")}`;
    }
    return `${distKm.toFixed(1)} ${t("km")}`;
  };

  const formatDuration = (mins: number) => {
    if (mins <= 0) {
      return `0 ${t("min")}`;
    }
    if (mins < 60) {
      return `${mins} ${t("min")}`;
    }
    const hours = Math.floor(mins / 60);
    const remainingMins = mins % 60;
    return remainingMins > 0
      ? `${hours} ${t("hr")} ${remainingMins} ${t("min")}`
      : `${hours} ${t("hr")}`;
  };

  const ModeIcon =
    currentMode === "driving"
      ? Car
      : currentMode === "walking"
        ? Footprints
        : Bike;

  return (
    <div
      className={cn(
        "pointer-events-auto flex flex-col bg-background/85 dark:bg-background/90 shadow-none backdrop-blur-2xl transition-all duration-300 animate-in fade-in slide-in-from-bottom-4 sm:slide-in-from-start-4 w-full sm:w-[380px] md:w-[410px] overflow-hidden z-30 shrink-0",
        // Full width edge-to-edge on mobile, rounded-3xl floating card on desktop
        "rounded-t-3xl rounded-b-none sm:rounded-3xl border-t border-x-0 border-b-0 sm:border border-white/20 dark:border-white/10",
        isExpanded
          ? cn(
              "p-3.5 sm:p-5 overflow-hidden",
              isFullScreen
                ? "h-[calc(100dvh-4.75rem)] max-h-[calc(100dvh-4.75rem)]"
                : "max-h-[min(55vh,480px)] sm:max-h-[calc(100dvh-9.5rem)] sm:h-auto",
            )
          : "p-2.5 sm:p-5 sm:max-h-[calc(100dvh-9.5rem)] sm:overflow-hidden",
        className,
      )}
    >
      {/* ── MOBILE COLLAPSED NAVIGATION BAR (Shown only on < sm when collapsed) ── */}
      {!isExpanded && (
        <div
          className="flex sm:hidden items-center justify-between gap-2 w-full touch-pan-y"
          onTouchStart={handleCollapsedTouchStart}
          onTouchEnd={handleCollapsedTouchEnd}
        >
          {/* Tap to expand or re-fit */}
          <button
            type="button"
            onClick={() => setIsExpanded(true)}
            className="flex items-center gap-2.5 min-w-0 text-start flex-1 cursor-pointer"
            aria-label={t("expandDirections")}
          >
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
              <ModeIcon className="size-4" />
            </div>
            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-1.5">
                {isArrived ? (
                  <span className="font-extrabold text-xs text-emerald-600 dark:text-emerald-400 font-heading">
                    {t("youHaveArrived")}
                  </span>
                ) : effectiveDurationMinutes !== null ? (
                  <span className="font-extrabold text-sm text-foreground font-heading">
                    {formatDuration(effectiveDurationMinutes)}
                  </span>
                ) : isLoading ? (
                  <span className="text-xs font-semibold text-primary flex items-center gap-1">
                    <Loader2 className="size-3 animate-spin" />
                    {t("calculatingRoute")}
                  </span>
                ) : null}
                {!isArrived && effectiveDistanceKm !== null && (
                  <span className="text-xs text-muted-foreground font-medium">
                    ({formatDistance(effectiveDistanceKm)})
                  </span>
                )}
                {isRerouting && (
                  <span className="size-2 rounded-full bg-amber-500 animate-ping" />
                )}
              </div>
              <p className="line-clamp-1 text-[11px] text-muted-foreground truncate">
                {destination.name}
              </p>
            </div>
          </button>

          {/* Quick Action Buttons */}
          <div className="flex items-center gap-1.5 shrink-0">
            {onRecenterUser && !isTrackingUser && (
              <button
                type="button"
                onClick={onRecenterUser}
                className="flex size-8 items-center justify-center rounded-full border border-primary/40 bg-primary/10 text-primary hover:bg-primary/20 backdrop-blur-md shadow-none transition-colors cursor-pointer"
                title={t("recenterOnMe")}
                aria-label={t("recenterOnMe")}
              >
                <LocateFixed className="size-3.5" />
              </button>
            )}

            {onFitRoute && (
              <button
                type="button"
                onClick={onFitRoute}
                className="flex size-8 items-center justify-center rounded-full border border-white/15 dark:border-white/10 bg-background/60 text-muted-foreground hover:bg-background/90 hover:text-foreground backdrop-blur-md shadow-none transition-colors cursor-pointer"
                title={t("fitRoute")}
                aria-label={t("fitRoute")}
              >
                <Compass className="size-3.5" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsExpanded(true)}
              className="flex size-8 items-center justify-center rounded-full border border-white/15 dark:border-white/10 bg-background/60 text-muted-foreground hover:bg-background/90 hover:text-foreground backdrop-blur-md shadow-none transition-colors cursor-pointer"
              title={t("expandDirections")}
              aria-label={t("expandDirections")}
            >
              <ChevronUp className="size-4" />
            </button>

            <button
              type="button"
              onClick={onClose}
              className="flex size-8 items-center justify-center rounded-full border border-white/15 dark:border-white/10 bg-background/60 text-muted-foreground hover:bg-destructive/90 hover:text-white backdrop-blur-md shadow-none transition-colors cursor-pointer"
              title={t("close")}
              aria-label={t("close")}
            >
              <X className="size-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* ── EXPANDED / DESKTOP VIEW ── */}
      <div
        className={cn(
          "flex-col w-full min-h-0 flex-1",
          isExpanded ? "flex" : "hidden sm:flex",
        )}
      >
        {/* Pinned Header (Drag handle + Title, Status & Mode Selector) */}
        <div
          className="shrink-0 flex flex-col gap-2.5 border-b border-white/15 dark:border-white/10 pb-2.5 touch-pan-y"
          onTouchStart={handleDragTouchStart}
          onTouchEnd={handleDragTouchEnd}
        >
          {/* Mobile Drag Handle: tap or swipe to toggle height */}
          <button
            type="button"
            onClick={() => setIsFullScreen((prev) => !prev)}
            className="mx-auto h-1.5 w-12 -mt-1 mb-0.5 rounded-full bg-muted-foreground/30 hover:bg-muted-foreground/60 active:scale-95 transition-all sm:hidden cursor-pointer shrink-0"
            title={isFullScreen ? t("collapseDirections") : t("expandDirections")}
            aria-label={isFullScreen ? t("collapseDirections") : t("expandDirections")}
          />

          {/* Header */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex size-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Navigation className="size-4" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-foreground">
                  {t("directions")}
                </h3>
                <p className="line-clamp-1 text-xs text-muted-foreground">
                  {destination.name}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {onRecenterUser && !isTrackingUser && (
                <button
                  type="button"
                  onClick={onRecenterUser}
                  className="flex size-8 items-center justify-center rounded-full border border-primary/40 bg-primary/10 text-primary hover:bg-primary/20 backdrop-blur-md shadow-none transition-colors cursor-pointer"
                  title={t("recenterOnMe")}
                  aria-label={t("recenterOnMe")}
                >
                  <LocateFixed className="size-3.5" />
                </button>
              )}

              {onFitRoute && (
                <button
                  type="button"
                  onClick={onFitRoute}
                  className="flex size-8 items-center justify-center rounded-full border border-white/15 dark:border-white/10 bg-background/50 text-muted-foreground hover:bg-background/80 hover:text-foreground backdrop-blur-md shadow-none transition-colors cursor-pointer"
                  title={t("fitRoute")}
                  aria-label={t("fitRoute")}
                >
                  <Compass className="size-3.5" />
                </button>
              )}

              {/* Collapse on mobile */}
              <button
                type="button"
                onClick={() => {
                  setIsExpanded(false);
                  setIsFullScreen(false);
                }}
                className="flex sm:hidden size-8 items-center justify-center rounded-full border border-white/15 dark:border-white/10 bg-background/50 text-muted-foreground hover:bg-background/80 hover:text-foreground backdrop-blur-md shadow-none transition-colors cursor-pointer"
                title={t("collapseDirections")}
                aria-label={t("collapseDirections")}
              >
                <ChevronDown className="size-4" />
              </button>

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

          {/* Mode Selector Tabs */}
          <div className="grid grid-cols-3 gap-2 rounded-2xl border border-white/15 dark:border-white/10 bg-background/40 backdrop-blur-md p-1 shadow-none">
            {(
              [
                { mode: "driving", label: t("driving"), icon: Car },
                { mode: "walking", label: t("walking"), icon: Footprints },
                { mode: "cycling", label: t("cycling"), icon: Bike },
              ] as const
            ).map(({ mode, label, icon: Icon }) => (
              <button
                key={mode}
                type="button"
                onClick={() => onSelectMode(mode)}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 rounded-xl py-2 text-xs font-bold transition-all cursor-pointer shadow-none",
                  currentMode === mode
                    ? "bg-background/80 text-primary border border-white/20 dark:border-white/10 backdrop-blur-md"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="size-4" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Body Content */}
        <div className="flex-1 min-h-0 overflow-y-auto scrollbar-thin overscroll-contain flex flex-col gap-3.5 pt-2.5 pr-0.5">

        {/* Route Calculation Status */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center gap-2 py-8 text-center text-muted-foreground">
            <Loader2 className="size-6 animate-spin text-primary" />
            <span className="text-xs font-medium">{t("calculatingRoute")}</span>
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-3 text-center text-xs text-destructive">
            <p>{error}</p>
          </div>
        ) : route ? (
          <div className="flex flex-col gap-3">
            {/* Arrival Banner */}
            {isArrived && (
              <div className="flex items-center justify-between gap-2.5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-emerald-600 dark:text-emerald-400 backdrop-blur-md animate-in fade-in zoom-in-95">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-white shadow-xs">
                    <Check className="size-4" />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="font-bold text-xs text-foreground">
                      {t("youHaveArrived")}
                    </span>
                    <span className="text-[11px] text-muted-foreground truncate">
                      {destination.name}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1 text-xs font-bold transition-all shadow-none cursor-pointer shrink-0"
                >
                  {t("completeTrip")}
                </button>
              </div>
            )}

            {/* Summary Box */}
            <div className="flex items-center justify-between rounded-2xl border border-primary/25 bg-primary/5 p-3 text-foreground backdrop-blur-md shadow-none">
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-muted-foreground">
                    {t("duration")}
                  </span>
                  {isRerouting && (
                    <span className="text-[10px] text-amber-500 font-semibold animate-pulse flex items-center gap-0.5">
                      <Loader2 className="size-2.5 animate-spin" />
                      {t("recalculatingRoute")}
                    </span>
                  )}
                </div>
                <p className="text-xl font-extrabold text-primary font-heading">
                  {formatDuration(effectiveDurationMinutes ?? route.durationMinutes)}
                </p>
              </div>

              <div className="text-end">
                <span className="text-xs text-muted-foreground">
                  {t("distance")}
                </span>
                <p className="text-lg font-bold text-foreground">
                  {formatDistance(effectiveDistanceKm ?? route.distanceKm)}
                </p>
              </div>
            </div>

            {/* Turn-by-Turn Steps Preview */}
            {route.steps.length > 0 && (
              <div
                className={cn(
                  "flex flex-col gap-1.5 pe-1",
                  isFullScreen ? "max-h-none" : "max-h-48 overflow-y-auto scrollbar-thin",
                )}
              >
                {route.steps.map((step, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2 rounded-xl border border-white/10 bg-background/40 p-2 text-[11px] text-foreground leading-relaxed backdrop-blur-sm shadow-none"
                  >
                    <span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-bold text-primary">
                      {idx + 1}
                    </span>
                    <span className="flex-1">{step.instruction}</span>
                    <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                      {step.distance >= 1000
                        ? `${(step.distance / 1000).toFixed(1)} ${t("km")}`
                        : `${Math.round(step.distance)} m`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : null}

        {/* Bottom Actions */}
        <div className="mt-1 flex items-center gap-2 border-t border-white/15 dark:border-white/10 pt-3">
          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl border border-white/20 dark:border-white/10 bg-background/60 px-3 py-2.5 text-xs font-semibold text-foreground hover:bg-background/85 transition-all shadow-none backdrop-blur-xl"
          >
            <ExternalLink className="size-3.5 text-primary" />
            <span>{t("openInGoogleMaps")}</span>
          </a>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center rounded-2xl border border-white/15 dark:border-white/10 bg-background/50 px-4 py-2.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors cursor-pointer shadow-none backdrop-blur-md"
          >
            {t("exitRoute")}
          </button>
        </div>
      </div>
    </div>
  </div>
);
}
