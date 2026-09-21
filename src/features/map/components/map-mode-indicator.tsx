"use client";

import { Check, MapPin, Route, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

interface MapModeIndicatorProps {
  mode: "PLACE_SELECTING" | "TRANSPORT_DRAWING";
  selectedCoords?: [number, number] | null; // [lng, lat]
  stopsCount?: number;
  onCancel: () => void;
  onContinue: () => void;
  className?: string;
}

export function MapModeIndicator({
  mode,
  selectedCoords,
  stopsCount = 0,
  onCancel,
  onContinue,
  className,
}: MapModeIndicatorProps) {
  const t = useTranslations("map");

  const isPlaceSelecting = mode === "PLACE_SELECTING";
  const canContinue = isPlaceSelecting ? Boolean(selectedCoords) : stopsCount >= 2;

  return (
    <div
      className={cn(
        "pointer-events-auto flex items-center justify-between gap-3 rounded-2xl border border-primary/40 bg-background/90 px-4 py-2.5 shadow-none backdrop-blur-2xl animate-in slide-in-from-top-4 duration-200 z-30 max-w-xl w-full",
        className,
      )}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <div
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-xl border shadow-none",
            isPlaceSelecting
              ? "bg-primary/15 text-primary border-primary/30"
              : "bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30",
          )}
        >
          {isPlaceSelecting ? (
            <MapPin className="size-4 animate-bounce" />
          ) : (
            <Route className="size-4 animate-pulse" />
          )}
        </div>

        <div className="flex flex-col min-w-0">
          <span className="font-bold font-heading text-xs text-foreground truncate">
            {isPlaceSelecting
              ? t("selectPlaceLocation")
              : t("selectTransportStops")}
          </span>

          <span className="font-mono text-[11px] text-muted-foreground truncate">
            {isPlaceSelecting
              ? selectedCoords
                ? `${selectedCoords[1].toFixed(5)}, ${selectedCoords[0].toFixed(5)}`
                : t("clickMapPrompt") || "—"
              : `${stopsCount} ${t("stopsCount")}`}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl border border-white/15 dark:border-white/10 bg-background/60 px-3 py-1.5 text-xs font-bold text-muted-foreground hover:bg-background/80 hover:text-foreground transition-colors shadow-none cursor-pointer"
        >
          {t("close")}
        </button>

        <button
          type="button"
          disabled={!canContinue}
          onClick={onContinue}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold shadow-none transition-all cursor-pointer",
            canContinue
              ? "bg-primary text-primary-foreground hover:bg-primary/90"
              : "bg-muted text-muted-foreground opacity-50 cursor-not-allowed",
          )}
        >
          <span>{isPlaceSelecting ? t("continue") : t("continueToDetails")}</span>
          <Check className="size-3.5" />
        </button>
      </div>
    </div>
  );
}
