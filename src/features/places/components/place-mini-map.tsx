"use client";

import dynamic from "next/dynamic";
import { ExternalLink, Navigation } from "lucide-react";
import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";

const PlaceMiniMapClient = dynamic(() => import("./place-mini-map-client"), {
  ssr: false,
  loading: () => (
    <div className="size-full bg-muted/50 animate-pulse rounded-3xl" />
  ),
});

interface PlaceMiniMapProps {
  latitude: number;
  longitude: number;
  name: string;
  categoryColor?: string | null;
  googleMapsUrl?: string | null;
  className?: string;
}

export function PlaceMiniMap({
  latitude,
  longitude,
  name,
  categoryColor,
  googleMapsUrl,
  className,
}: PlaceMiniMapProps) {
  const t = useTranslations("places");

  const directionsUrl =
    googleMapsUrl ||
    `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;

  return (
    <div
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-3xl border border-border/70 bg-card shadow-xs transition-all hover:shadow-md",
        className,
      )}
    >
      <div className="relative h-52 w-full overflow-hidden">
        <PlaceMiniMapClient
          latitude={latitude}
          longitude={longitude}
          name={name}
          categoryColor={categoryColor}
        />

        {/* Overlay Navigation Button */}
        <a
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="absolute bottom-3 end-3 z-10 inline-flex items-center gap-1.5 rounded-2xl border border-border/80 bg-background/95 px-3.5 py-2 text-xs font-bold text-foreground shadow-lg backdrop-blur-md hover:bg-background hover:scale-102 transition-all"
        >
          <Navigation className="size-3.5 text-primary" />
          <span>{t("openInGoogleMaps")}</span>
          <ExternalLink className="size-3 text-muted-foreground" />
        </a>
      </div>
    </div>
  );
}
