"use client";

import dynamic from "next/dynamic";
import { Compass, MapPin } from "lucide-react";
import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";

const PlaceLocationPickerClient = dynamic(
  () => import("./place-location-picker-client"),
  {
    ssr: false,
    loading: () => (
      <div className="flex size-full min-h-[300px] items-center justify-center rounded-3xl bg-muted/50 border border-border/60 animate-pulse">
        <Compass className="size-8 text-muted-foreground animate-spin" />
      </div>
    ),
  },
);

interface PlaceLocationPickerProps {
  latitude: number;
  longitude: number;
  onChange: (lat: number, lng: number) => void;
  className?: string;
}

const DAMIETTA_PRESETS = [
  { key: "centralDamietta", coords: [31.4165, 31.8133] as [number, number] },
  { key: "rasElBar", coords: [31.5165, 31.8188] as [number, number] },
  { key: "newDamietta", coords: [31.4385, 31.6668] as [number, number] },
  { key: "ezbetElBorg", coords: [31.5036, 31.8415] as [number, number] },
  { key: "damiettaPort", coords: [31.4722, 31.7583] as [number, number] },
];

export function PlaceLocationPicker({
  latitude,
  longitude,
  onChange,
  className,
}: PlaceLocationPickerProps) {
  const tStudio = useTranslations("studio.places");
  const tPlaces = useTranslations("places");

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5 font-bold text-foreground">
          <MapPin className="size-3.5 text-primary" />
          <span>{tStudio("pickOnMap")}</span>
        </span>
        <span dir="ltr" className="font-mono text-xs bg-muted px-2.5 py-1 rounded-xl font-semibold text-foreground border border-border/60">
          {latitude.toFixed(6)}, {longitude.toFixed(6)}
        </span>
      </div>

      {/* Damietta Quick Region Presets */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-semibold text-muted-foreground pe-1">
          {tPlaces("landmarks")}:
        </span>
        {DAMIETTA_PRESETS.map((preset) => (
          <button
            key={preset.key}
            type="button"
            onClick={() => onChange(preset.coords[0], preset.coords[1])}
            className="rounded-xl border border-border/80 bg-background/80 px-2.5 py-1 text-[11px] font-semibold text-foreground hover:bg-accent hover:border-primary/40 transition-colors cursor-pointer shadow-2xs"
          >
            {tPlaces(preset.key)}
          </button>
        ))}
      </div>

      <div className="relative h-72 sm:h-96 w-full overflow-hidden rounded-3xl border border-border/70 shadow-md">
        <PlaceLocationPickerClient
          latitude={latitude}
          longitude={longitude}
          onChange={onChange}
        />

        <div className="absolute bottom-3 start-3 z-10 rounded-full border border-border/70 bg-background/90 px-3 py-1 text-[11px] font-semibold text-foreground backdrop-blur-md shadow-xs">
          {tPlaces("dragPinHint")}
        </div>
      </div>
    </div>
  );
}
