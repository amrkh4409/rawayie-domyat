"use client";

import { useState } from "react";
import { Compass, Layers, Minus, Plus, RotateCcw } from "lucide-react";
import { useTranslations } from "next-intl";

import { DAMIETTA_PRESETS, type MapStyleKey } from "@/config/map";
import { cn } from "@/lib/utils";

interface MapControlsProps {
  onZoomIn: () => void;
  onZoomOut: () => void;
  onRecenter: () => void;
  onToggle3D: () => void;
  is3D: boolean;
  onFlyToPreset: (coords: [number, number], zoom: number, pitch?: number) => void;
  currentStyle: MapStyleKey;
  onSelectStyle: (style: MapStyleKey) => void;
  dropUp?: boolean;
  className?: string;
}

export function MapControls({
  onZoomIn,
  onZoomOut,
  onRecenter,
  onToggle3D,
  is3D,
  onFlyToPreset,
  currentStyle,
  onSelectStyle,
  dropUp = false,
  className,
}: MapControlsProps) {
  const t = useTranslations("map");
  const [styleMenuOpen, setStyleMenuOpen] = useState(false);
  const [presetsOpen, setPresetsOpen] = useState(false);

  return (
    <div className={cn("flex flex-col items-end gap-2 z-20", className)}>
      {/* Quick Landmarks Fly-to Dropdown */}
      <div className={cn("relative", presetsOpen ? "z-30" : "z-10")}>
        <button
          type="button"
          onClick={() => {
            setPresetsOpen((prev) => !prev);
            setStyleMenuOpen(false);
          }}
          title={t("landmarks")}
          aria-expanded={presetsOpen}
          className="flex h-10 items-center gap-1.5 rounded-2xl border border-white/20 dark:border-white/10 bg-background/70 px-3 text-xs font-bold text-foreground shadow-none backdrop-blur-xl transition-all hover:bg-background/85 hover:scale-102 cursor-pointer"
        >
          <Compass className="size-4 text-primary" />
          <span className="hidden md:inline">{t("landmarks")}</span>
        </button>

        {presetsOpen && (
          <div
            className={cn(
              "absolute end-0 z-50 flex w-48 flex-col gap-1 rounded-2xl border border-white/20 dark:border-white/10 bg-background/95 p-1.5 shadow-xl backdrop-blur-2xl animate-in fade-in zoom-in-95 duration-150",
              dropUp ? "bottom-12 sm:bottom-auto sm:top-12" : "top-12",
            )}
          >
            {DAMIETTA_PRESETS.map((preset) => (
              <button
                key={preset.key}
                type="button"
                onClick={() => {
                  onFlyToPreset(preset.coords, preset.zoom, preset.pitch);
                  setPresetsOpen(false);
                }}
                className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-foreground hover:bg-primary/10 hover:text-primary transition-colors cursor-pointer text-start"
              >
                <span>{t(preset.key)}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Map Style Selector Dropdown */}
      <div className={cn("relative", styleMenuOpen ? "z-30" : "z-10")}>
        <button
          type="button"
          onClick={() => {
            setStyleMenuOpen((prev) => !prev);
            setPresetsOpen(false);
          }}
          title={t("layerStyles")}
          aria-expanded={styleMenuOpen}
          className="flex size-10 items-center justify-center rounded-2xl border border-white/20 dark:border-white/10 bg-background/70 text-foreground shadow-none backdrop-blur-xl transition-all hover:bg-background/85 hover:scale-105 cursor-pointer"
        >
          <Layers className="size-4 text-primary" />
        </button>

        {styleMenuOpen && (
          <div
            className={cn(
              "absolute end-0 z-50 flex w-40 flex-col gap-1 rounded-2xl border border-white/20 dark:border-white/10 bg-background/95 p-1.5 shadow-xl backdrop-blur-2xl animate-in fade-in zoom-in-95 duration-150",
              dropUp ? "bottom-12 sm:bottom-auto sm:top-12" : "top-12",
            )}
          >
            {(["light", "dark", "streets", "satellite"] as MapStyleKey[]).map((style) => (
              <button
                key={style}
                type="button"
                onClick={() => {
                  onSelectStyle(style);
                  setStyleMenuOpen(false);
                }}
                className={cn(
                  "flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition-colors cursor-pointer text-start",
                  currentStyle === style
                    ? "bg-primary text-primary-foreground font-bold"
                    : "text-foreground hover:bg-accent",
                )}
              >
                <span>
                  {style === "light" && t("lightMode")}
                  {style === "dark" && t("darkMode")}
                  {style === "streets" && t("streetsMode")}
                  {style === "satellite" && t("satelliteMode")}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 3D Tilt Toggle */}
      <button
        type="button"
        onClick={onToggle3D}
        title={t("tilt3d")}
        aria-pressed={is3D}
        className={cn(
          "flex size-10 items-center justify-center rounded-2xl border shadow-none backdrop-blur-xl transition-all hover:scale-105 cursor-pointer",
          is3D
            ? "border-primary/40 bg-primary/90 text-primary-foreground font-bold"
            : "border-white/20 dark:border-white/10 bg-background/70 text-foreground hover:bg-background/85",
        )}
      >
        <span className="text-xs font-black">3D</span>
      </button>

      {/* Zoom In */}
      <button
        type="button"
        onClick={onZoomIn}
        title={t("zoomIn")}
        aria-label="Zoom in"
        className="flex size-10 items-center justify-center rounded-2xl border border-white/20 dark:border-white/10 bg-background/70 text-foreground shadow-none backdrop-blur-xl transition-all hover:bg-background/85 hover:scale-105 cursor-pointer"
      >
        <Plus className="size-4" />
      </button>

      {/* Zoom Out */}
      <button
        type="button"
        onClick={onZoomOut}
        title={t("zoomOut")}
        aria-label="Zoom out"
        className="flex size-10 items-center justify-center rounded-2xl border border-white/20 dark:border-white/10 bg-background/70 text-foreground shadow-none backdrop-blur-xl transition-all hover:bg-background/85 hover:scale-105 cursor-pointer"
      >
        <Minus className="size-4" />
      </button>

      {/* Recenter View */}
      <button
        type="button"
        onClick={onRecenter}
        title={t("recenter")}
        aria-label={t("recenter")}
        className="flex size-10 items-center justify-center rounded-2xl border border-white/20 dark:border-white/10 bg-background/70 text-foreground shadow-none backdrop-blur-xl transition-all hover:bg-background/85 hover:scale-105 cursor-pointer"
      >
        <RotateCcw className="size-4 text-primary" />
      </button>
    </div>
  );
}
