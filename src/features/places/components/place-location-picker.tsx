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
      <div className="flex size-full min-h-[300px] items-center justify-center rounded-2xl bg-muted/50 border border-border/60 animate-pulse">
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

export function PlaceLocationPicker({
  latitude,
  longitude,
  onChange,
  className,
}: PlaceLocationPickerProps) {
  const t = useTranslations("studio.places");

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5 font-medium">
          <MapPin className="size-3.5 text-primary" />
          <span>{t("pickOnMap")}</span>
        </span>
        <span dir="ltr" className="font-mono text-[11px] bg-muted px-2 py-0.5 rounded-md">
          {latitude.toFixed(4)}, {longitude.toFixed(4)}
        </span>
      </div>

      <div className="relative h-64 sm:h-80 w-full overflow-hidden rounded-2xl border border-border/70 shadow-xs">
        <PlaceLocationPickerClient
          latitude={latitude}
          longitude={longitude}
          onChange={onChange}
        />
      </div>
    </div>
  );
}
