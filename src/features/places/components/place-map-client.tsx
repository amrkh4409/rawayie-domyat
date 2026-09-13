"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Compass, RotateCcw } from "lucide-react";
import { useTranslations } from "next-intl";

import type { Coordinates } from "@/features/places/hooks/use-user-location";
import type { PlaceFlatView } from "@/types/api/place";

interface PlaceMapClientProps {
  places: PlaceFlatView[];
  selectedPlace?: PlaceFlatView | null;
  onSelectPlace: (place: PlaceFlatView | null) => void;
  userLocation?: Coordinates | null;
  className?: string;
}

const DAMIETTA_CENTER: [number, number] = [31.4165, 31.8133];
const DEFAULT_ZOOM = 12;

const DAMIETTA_PRESETS = [
  { key: "centralDamietta", coords: [31.4165, 31.8133] as [number, number], zoom: 14 },
  { key: "rasElBar", coords: [31.5165, 31.8188] as [number, number], zoom: 14 },
  { key: "newDamietta", coords: [31.4385, 31.6668] as [number, number], zoom: 14 },
  { key: "ezbetElBorg", coords: [31.5036, 31.8415] as [number, number], zoom: 14 },
];

export default function PlaceMapClient({
  places,
  selectedPlace,
  onSelectPlace,
  userLocation,
  className,
}: PlaceMapClientProps) {
  const t = useTranslations("places");
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const userMarkerRef = useRef<L.Marker | null>(null);

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: DAMIETTA_CENTER,
      zoom: DEFAULT_ZOOM,
      zoomControl: false,
    });

    L.control.zoom({ position: "bottomright" }).addTo(map);

    // CartoDB Voyager tiles (crisp, modern, high contrast)
    L.tileLayer(
      "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png",
      {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
        maxZoom: 19,
        subdomains: "abcd",
      },
    ).addTo(map);

    // Click outside to deselect
    map.on("click", (e) => {
      const target = e.originalEvent?.target as HTMLElement | undefined;
      if (target && !target.closest(".custom-place-marker")) {
        onSelectPlace(null);
      }
    });

    const markersGroup = L.layerGroup().addTo(map);
    markersLayerRef.current = markersGroup;
    mapInstanceRef.current = map;

    // Handle container resize
    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });
    resizeObserver.observe(mapContainerRef.current);

    return () => {
      resizeObserver.disconnect();
      map.remove();
      mapInstanceRef.current = null;
    };
  }, [onSelectPlace]);

  // Update Place Markers
  useEffect(() => {
    const map = mapInstanceRef.current;
    const markersGroup = markersLayerRef.current;
    if (!map || !markersGroup) return;

    markersGroup.clearLayers();

    places.forEach((place) => {
      const isSelected = selectedPlace?.id === place.id;
      const categoryColor = place.category.color || "#0075ff";

      const markerHtml = `
        <div class="custom-place-marker relative flex items-center justify-center cursor-pointer transition-transform duration-300 ${
          isSelected ? "scale-125 z-50" : "hover:scale-115"
        }">
          <div class="relative flex items-center justify-center size-9 rounded-full shadow-xl border-2 border-white dark:border-zinc-900 transition-all" style="background-color: ${categoryColor};">
            ${
              isSelected
                ? '<span class="absolute -inset-2 rounded-full animate-ping opacity-60" style="background-color: ' +
                  categoryColor +
                  ';"></span>'
                : ""
            }
            <span class="size-3.5 rounded-full bg-white shadow-xs"></span>
          </div>
          <div class="absolute -bottom-1.5 size-3 rotate-45 border-r-2 border-b-2 border-white dark:border-zinc-900 shadow-xs" style="background-color: ${categoryColor};"></div>
        </div>
      `;

      const customIcon = L.divIcon({
        html: markerHtml,
        className: "bg-transparent border-none",
        iconSize: [36, 42],
        iconAnchor: [18, 42],
        popupAnchor: [0, -42],
      });

      const marker = L.marker([place.latitude, place.longitude], {
        icon: customIcon,
        zIndexOffset: isSelected ? 1000 : 0,
      });

      marker.on("click", (e) => {
        L.DomEvent.stopPropagation(e);
        onSelectPlace(place);
        map.flyTo([place.latitude, place.longitude], Math.max(map.getZoom(), 14), {
          duration: 0.6,
        });
      });

      markersGroup.addLayer(marker);
    });
  }, [places, selectedPlace, onSelectPlace]);

  // Smooth fly to selected place if changed externally
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !selectedPlace) return;

    map.flyTo(
      [selectedPlace.latitude, selectedPlace.longitude],
      Math.max(map.getZoom(), 14),
      { duration: 0.6 },
    );
  }, [selectedPlace]);

  // Update User Location Marker
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (userMarkerRef.current) {
      userMarkerRef.current.remove();
      userMarkerRef.current = null;
    }

    if (userLocation) {
      const userHtml = `
        <div class="relative flex items-center justify-center size-6">
          <span class="absolute size-6 rounded-full bg-blue-500/30 animate-ping"></span>
          <span class="relative size-4 rounded-full border-2 border-white bg-blue-600 shadow-md"></span>
        </div>
      `;

      const userIcon = L.divIcon({
        html: userHtml,
        className: "bg-transparent border-none",
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      });

      const marker = L.marker([userLocation.latitude, userLocation.longitude], {
        icon: userIcon,
        zIndexOffset: 500,
      }).addTo(map);

      userMarkerRef.current = marker;

      // Pan to user location initially
      map.flyTo([userLocation.latitude, userLocation.longitude], 14, {
        duration: 0.8,
      });
    }
  }, [userLocation]);

  const handleRecenter = () => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (places.length > 0) {
      const bounds = L.latLngBounds(places.map((p) => [p.latitude, p.longitude]));
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 });
    } else {
      map.flyTo(DAMIETTA_CENTER, DEFAULT_ZOOM, { duration: 0.8 });
    }
  };

  const handleFlyToPreset = (coords: [number, number], zoom: number) => {
    const map = mapInstanceRef.current;
    if (!map) return;
    map.flyTo(coords, zoom, { duration: 0.8 });
  };

  return (
    <div className={`relative size-full overflow-hidden ${className || ""}`}>
      <div ref={mapContainerRef} className="size-full z-0" />

      {/* Floating Top Bar: Quick Damietta Presets */}
      <div className="absolute top-3 start-3 z-10 hidden sm:flex items-center gap-1.5 rounded-2xl border border-border/80 bg-background/90 p-1.5 shadow-md backdrop-blur-md">
        <span className="flex items-center gap-1 text-[11px] font-bold text-muted-foreground px-2">
          <Compass className="size-3 text-primary" />
          <span>{t("landmarks")}</span>
        </span>
        {DAMIETTA_PRESETS.map((preset) => (
          <button
            key={preset.key}
            type="button"
            onClick={() => handleFlyToPreset(preset.coords, preset.zoom)}
            className="rounded-xl px-2.5 py-1 text-xs font-semibold text-foreground hover:bg-accent hover:text-primary transition-colors cursor-pointer"
          >
            {t(preset.key)}
          </button>
        ))}
      </div>

      {/* Recenter / Reset Button */}
      <button
        type="button"
        onClick={handleRecenter}
        title={t("recenterMap")}
        aria-label={t("recenterMap")}
        className="absolute top-3 end-3 z-10 flex size-9 items-center justify-center rounded-2xl border border-border/80 bg-background/90 text-foreground shadow-md backdrop-blur-md transition-all hover:bg-background hover:scale-105 cursor-pointer"
      >
        <RotateCcw className="size-4 text-primary" />
      </button>

      {/* Bottom info count badge */}
      <div className="absolute bottom-3 start-3 z-10 rounded-full border border-border/70 bg-background/90 px-3 py-1 text-[11px] font-bold text-foreground backdrop-blur-md shadow-sm">
        {t("placesCount", { count: places.length })}
      </div>
    </div>
  );
}
