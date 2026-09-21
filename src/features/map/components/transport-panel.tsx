"use client";

import { Bike, Car, ExternalLink, Footprints, Loader2, Navigation, X } from "lucide-react";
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
  className?: string;
}

export function TransportPanel({
  destination,
  route,
  currentMode,
  onSelectMode,
  isLoading,
  error,
  onClose,
  className,
}: TransportPanelProps) {
  const t = useTranslations("map");

  const googleMapsUrl =
    destination.googleMapsUrl ||
    `https://www.google.com/maps/dir/?api=1&destination=${destination.latitude},${destination.longitude}`;

  const formatDuration = (mins: number) => {
    if (mins < 60) {
      return `${mins} ${t("min")}`;
    }
    const hours = Math.floor(mins / 60);
    const remainingMins = mins % 60;
    return remainingMins > 0
      ? `${hours} ${t("hr")} ${remainingMins} ${t("min")}`
      : `${hours} ${t("hr")}`;
  };

  return (
    <div
      className={cn(
        "pointer-events-auto flex flex-col gap-4 rounded-3xl border border-white/20 dark:border-white/10 bg-background/80 dark:bg-background/85 p-3.5 sm:p-5 shadow-none backdrop-blur-2xl transition-all duration-300 animate-in fade-in slide-in-from-bottom-4 sm:slide-in-from-start-4 w-full max-w-[calc(100vw-1.5rem)] sm:w-[380px] md:w-[410px] max-h-[min(70vh,560px)] sm:max-h-[calc(100dvh-9.5rem)] overflow-y-auto scrollbar-thin overscroll-contain z-30 shrink-0",
        className,
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-white/15 dark:border-white/10 pb-3">
        <div className="flex items-center gap-2">
          <div className="flex size-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Navigation className="size-4" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-foreground">{t("directions")}</h3>
            <p className="line-clamp-1 text-xs text-muted-foreground">{destination.name}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="flex size-8 items-center justify-center rounded-full border border-white/15 dark:border-white/10 bg-background/50 text-muted-foreground hover:bg-background/80 hover:text-foreground backdrop-blur-md shadow-none transition-colors cursor-pointer"
          aria-label={t("close")}
        >
          <X className="size-4" />
        </button>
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
          {/* Summary Box */}
          <div className="flex items-center justify-between rounded-2xl border border-primary/25 bg-primary/5 p-3 text-foreground backdrop-blur-md shadow-none">
            <div>
              <span className="text-xs text-muted-foreground">{t("duration")}</span>
              <p className="text-xl font-extrabold text-primary font-heading">
                {formatDuration(route.durationMinutes)}
              </p>
            </div>

            <div className="text-end">
              <span className="text-xs text-muted-foreground">{t("distance")}</span>
              <p className="text-lg font-bold text-foreground">
                {route.distanceKm} {t("km")}
              </p>
            </div>
          </div>

          {/* Turn-by-Turn Steps Preview */}
          {route.steps.length > 0 && (
            <div className="flex flex-col gap-1.5 max-h-44 overflow-y-auto pe-1 scrollbar-thin">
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
  );
}
