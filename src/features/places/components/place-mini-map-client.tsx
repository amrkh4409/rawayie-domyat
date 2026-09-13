"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

interface PlaceMiniMapClientProps {
  latitude: number;
  longitude: number;
  name: string;
  categoryColor?: string | null;
  className?: string;
}

export default function PlaceMiniMapClient({
  latitude,
  longitude,
  categoryColor,
  className,
}: PlaceMiniMapClientProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [latitude, longitude],
      zoom: 15,
      zoomControl: false,
      dragging: false,
      scrollWheelZoom: false,
      doubleClickZoom: false,
      touchZoom: false,
    });

    L.tileLayer(
      "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png",
      {
        attribution: '&copy; <a href="https://carto.com/">CARTO</a>',
        maxZoom: 19,
        subdomains: "abcd",
      },
    ).addTo(map);

    const pinColor = categoryColor || "#0284C7";
    const markerHtml = `
      <div class="relative flex items-center justify-center">
        <div class="size-8 rounded-full border-2 border-white shadow-lg flex items-center justify-center" style="background-color: ${pinColor};">
          <span class="size-3 rounded-full bg-white"></span>
        </div>
        <div class="absolute -bottom-1 size-2.5 rotate-45 border-r-2 border-b-2 border-white" style="background-color: ${pinColor};"></div>
      </div>
    `;

    const icon = L.divIcon({
      html: markerHtml,
      className: "bg-transparent border-none",
      iconSize: [32, 36],
      iconAnchor: [16, 36],
    });

    L.marker([latitude, longitude], { icon }).addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [latitude, longitude, categoryColor]);

  return <div ref={containerRef} className={`size-full z-0 ${className || ""}`} />;
}
