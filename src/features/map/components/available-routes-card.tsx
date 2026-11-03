"use client";

import { useState } from "react";
import {
  ArrowLeft,
  Bus,
  ChevronRight,
  Clock,
  Compass,
  CreditCard,
  MapPin,
  Navigation,
  Route as RouteIcon,
  Ship,
  Train,
  X,
} from "lucide-react";
import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";
import type { TransportRouteFlatView, TransportType } from "@/types/api/transport";

interface AvailableRoutesCardProps {
  routes: TransportRouteFlatView[];
  hubName?: string | null;
  onSelectRoute: (route: TransportRouteFlatView) => void;
  onClose: () => void;
  onBack?: () => void;
  className?: string;
}

export function AvailableRoutesCard({
  routes,
  hubName,
  onSelectRoute,
  onClose,
  onBack,
  className,
}: AvailableRoutesCardProps) {
  const t = useTranslations("map");
  const [activeFilter, setActiveFilter] = useState<string>("ALL");
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [touchStartY, setTouchStartY] = useState<number | null>(null);

  const handleDragTouchStart = (e: React.TouchEvent) => {
    setTouchStartY(e.touches[0].clientY);
  };

  const handleDragTouchEnd = (e: React.TouchEvent) => {
    if (touchStartY === null) return;
    const deltaY = e.changedTouches[0].clientY - touchStartY;
    if (deltaY < -35) {
      setIsFullScreen(true);
    } else if (deltaY > 35) {
      if (isFullScreen) {
        setIsFullScreen(false);
      } else {
        (onBack || onClose)();
      }
    }
    setTouchStartY(null);
  };

  const getTransportIcon = (type: TransportType) => {
    switch (type) {
      case "BUS":
        return <Bus className="size-3.5" />;
      case "TRAIN":
        return <Train className="size-3.5" />;
      case "FERRY":
        return <Ship className="size-3.5" />;
      case "MICROBUS":
      default:
        return <RouteIcon className="size-3.5" />;
    }
  };

  const getTransportBadgeText = (type: TransportType) => {
    switch (type) {
      case "BUS":
        return t("bus");
      case "TRAIN":
        return t("train");
      case "FERRY":
        return t("ferry");
      case "MICROBUS":
      default:
        return t("microbus");
    }
  };

  const filteredRoutes = routes.filter((r) => {
    if (activeFilter === "ALL") return true;
    return r.transportType === activeFilter;
  });

  // Unique transport types present in current routes
  const availableTypes = Array.from(new Set(routes.map((r) => r.transportType)));

  return (
    <div
      className={cn(
        "pointer-events-auto flex flex-col bg-background/85 dark:bg-background/90 p-3.5 sm:p-5 shadow-none backdrop-blur-2xl transition-all duration-300 animate-in fade-in slide-in-from-bottom-4 sm:slide-in-from-start-4 w-full sm:w-[370px] md:w-[400px] overflow-hidden z-30 shrink-0",
        // Full width edge-to-edge on mobile, rounded-3xl floating card on desktop
        "rounded-t-3xl rounded-b-none sm:rounded-3xl border-t border-x-0 border-b-0 sm:border border-white/20 dark:border-white/10",
        isFullScreen
          ? "h-[calc(100dvh-4.75rem)] max-h-[calc(100dvh-4.75rem)]"
          : "max-h-[min(55vh,480px)] sm:max-h-[calc(100dvh-9.5rem)] sm:h-auto",
        className,
      )}
    >
      {/* Mobile Drag Handle: tap or swipe to toggle height */}
      <button
        type="button"
        onClick={() => setIsFullScreen((prev) => !prev)}
        className="mx-auto h-1.5 w-12 -mt-1 mb-1.5 rounded-full bg-muted-foreground/30 hover:bg-muted-foreground/60 active:scale-95 transition-all sm:hidden cursor-pointer shrink-0"
        title={t("toggleSheetHeight")}
        aria-label={t("toggleSheetHeight")}
      />

      {/* Card Header (Fixed at top) */}
      <div
        className="flex items-center justify-between gap-2 border-b border-white/15 dark:border-white/10 pb-3 shrink-0 touch-pan-y"
        onTouchStart={handleDragTouchStart}
        onTouchEnd={handleDragTouchEnd}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-2xl bg-primary/15 text-primary border border-primary/25 shadow-none">
            <RouteIcon className="size-4.5" />
          </div>
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-1.5">
              <h3 className="font-bold font-heading text-sm text-foreground truncate">
                {t("availableRoutes")}
              </h3>
              <span className="rounded-full border border-primary/30 bg-primary/10 px-2 py-0.2 text-[10px] font-bold text-primary shrink-0">
                {routes.length}
              </span>
            </div>
            {hubName && (
              <span className="text-[11px] font-medium text-muted-foreground truncate">
                📍 {hubName}
              </span>
            )}
          </div>
        </div>

        {/* Action Button: Back on Mobile (< sm), Close on Desktop (sm+) */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Mobile Back Button */}
          <button
            type="button"
            onClick={onBack || onClose}
            className="flex sm:hidden size-8 shrink-0 items-center justify-center rounded-full border border-white/15 dark:border-white/10 bg-background/50 text-muted-foreground hover:bg-background/80 hover:text-foreground backdrop-blur-md shadow-none transition-colors cursor-pointer"
            title={t("backToPlace")}
            aria-label={t("backToPlace")}
          >
            <ArrowLeft className="size-4 rtl:rotate-180" />
          </button>

          {/* Desktop Close Button */}
          <button
            type="button"
            onClick={onClose}
            className="hidden sm:flex size-8 shrink-0 items-center justify-center rounded-full border border-white/15 dark:border-white/10 bg-background/50 text-muted-foreground hover:bg-background/80 hover:text-foreground backdrop-blur-md shadow-none transition-colors cursor-pointer"
            title={t("close")}
            aria-label={t("close")}
          >
            <X className="size-4" />
          </button>
        </div>
      </div>

      {/* Filter Tags / Pills (Fixed at top, never scrolled away) */}
      {availableTypes.length > 1 && (
        <div className="flex items-center gap-1.5 overflow-x-auto py-2 scrollbar-none shrink-0 border-b border-white/10">
          <button
            type="button"
            onClick={() => setActiveFilter("ALL")}
            className={cn(
              "rounded-xl px-2.5 py-1 text-[11px] font-bold transition-all shadow-none shrink-0 cursor-pointer border",
              activeFilter === "ALL"
                ? "border-primary/40 bg-primary text-white"
                : "border-white/10 bg-background/50 text-muted-foreground hover:text-foreground",
            )}
          >
            {t("allRoutes")} ({routes.length})
          </button>
          {availableTypes.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setActiveFilter(type)}
              className={cn(
                "rounded-xl px-2.5 py-1 text-[11px] font-bold transition-all shadow-none shrink-0 cursor-pointer border flex items-center gap-1.5",
                activeFilter === type
                  ? "border-primary/40 bg-primary text-white"
                  : "border-white/10 bg-background/50 text-muted-foreground hover:text-foreground",
              )}
            >
              {getTransportIcon(type)}
              <span>{getTransportBadgeText(type)}</span>
            </button>
          ))}
        </div>
      )}

      {/* Routes List (Independently scrollable area) */}
      <div className="flex flex-col gap-2.5 flex-1 min-h-0 overflow-y-auto scrollbar-thin overscroll-contain pt-2 pr-1">
        {filteredRoutes.map((r) => (
          <div
            key={r.id}
            className="group flex flex-col gap-2 rounded-2xl border border-white/15 dark:border-white/10 bg-background/50 p-3 hover:border-primary/40 hover:bg-primary/5 transition-all shadow-none backdrop-blur-md"
          >
            {/* Top row: Transport badge & Fare */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className="flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-bold text-white"
                  style={{ backgroundColor: r.color || "#2563eb" }}
                >
                  {getTransportIcon(r.transportType)}
                  <span>{getTransportBadgeText(r.transportType)}</span>
                </span>
                {r.stopsCount > 0 && (
                  <span className="text-[10px] font-semibold text-muted-foreground">
                    {r.stopsCount} {t("stopsCount")}
                  </span>
                )}
              </div>

              {r.fare !== null && r.fare !== undefined && (
                <span className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-lg border border-emerald-500/20">
                  {r.fare} {r.currency}
                </span>
              )}
            </div>

            {/* Route Title & Direction */}
            <div className="flex flex-col gap-0.5">
              <h4 className="font-bold font-heading text-xs sm:text-sm text-foreground group-hover:text-primary transition-colors">
                {r.name}
              </h4>
              <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                <span className="truncate max-w-[45%]">{r.origin.name}</span>
                <span className="text-primary font-bold">&rarr;</span>
                <span className="truncate max-w-[45%]">{r.destination.name}</span>
              </div>
            </div>

            {/* Via info */}
            {r.via && (
              <p className="text-[10px] text-muted-foreground/80 line-clamp-1">
                <span className="font-semibold text-foreground/70">{t("via")}: </span>
                {r.via}
              </p>
            )}

            {/* Metrics & Action Button */}
            <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-2 mt-0.5">
              <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                {r.durationMinutes && (
                  <span className="flex items-center gap-1 font-medium">
                    <Clock className="size-3 text-primary/80" />
                    <span>{r.durationMinutes} {t("min")}</span>
                  </span>
                )}
                {r.distanceKm && (
                  <span className="flex items-center gap-1 font-medium">
                    <Compass className="size-3 text-primary/80" />
                    <span>{r.distanceKm} {t("km")}</span>
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => onSelectRoute(r)}
                className="inline-flex items-center gap-1 rounded-xl border border-primary/30 bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary hover:bg-primary hover:text-white transition-all shadow-none cursor-pointer"
              >
                <span>{t("viewRoute")}</span>
                <ChevronRight className="size-3.5 rtl:rotate-180" />
              </button>
            </div>
          </div>
        ))}

        {filteredRoutes.length === 0 && (
          <div className="flex flex-col items-center justify-center p-6 text-center text-muted-foreground">
            <RouteIcon className="size-6 text-muted-foreground/40 mb-1" />
            <p className="text-xs font-bold">{t("noResults")}</p>
          </div>
        )}
      </div>
    </div>
  );
}
