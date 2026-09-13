"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

interface PlaceLocationPickerClientProps {
  latitude: number;
  longitude: number;
  onChange: (lat: number, lng: number) => void;
  className?: string;
}

const DAMIETTA_CENTER: [number, number] = [31.4165, 31.8133];

export default function PlaceLocationPickerClient({
  latitude,
  longitude,
  onChange,
  className,
}: PlaceLocationPickerClientProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialLat = latitude || DAMIETTA_CENTER[0];
    const initialLng = longitude || DAMIETTA_CENTER[1];

    const map = L.map(containerRef.current, {
      center: [initialLat, initialLng],
      zoom: 13,
    });

    L.tileLayer(
      "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png",
      {
        attribution: '&copy; <a href="https://carto.com/">CARTO</a>',
        maxZoom: 19,
        subdomains: "abcd",
      },
    ).addTo(map);

    const pinHtml = `
      <div class="relative flex items-center justify-center">
        <div class="size-8 rounded-full border-2 border-white bg-primary shadow-lg flex items-center justify-center">
          <span class="size-2.5 rounded-full bg-white"></span>
        </div>
        <div class="absolute -bottom-1 size-2.5 rotate-45 border-r-2 border-b-2 border-white bg-primary"></div>
      </div>
    `;

    const icon = L.divIcon({
      html: pinHtml,
      className: "bg-transparent border-none",
      iconSize: [32, 36],
      iconAnchor: [16, 36],
    });

    const marker = L.marker([initialLat, initialLng], {
      icon,
      draggable: true,
    }).addTo(map);

    marker.on("dragend", () => {
      const pos = marker.getLatLng();
      onChange(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
    });

    map.on("click", (e) => {
      marker.setLatLng(e.latlng);
      onChange(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
    });

    mapRef.current = map;
    markerRef.current = marker;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, [onChange]); // run once

  // Update marker position when lat/lng props change from inputs
  useEffect(() => {
    if (markerRef.current && mapRef.current) {
      const currentPos = markerRef.current.getLatLng();
      if (
        Math.abs(currentPos.lat - latitude) > 0.0001 ||
        Math.abs(currentPos.lng - longitude) > 0.0001
      ) {
        markerRef.current.setLatLng([latitude, longitude]);
        mapRef.current.panTo([latitude, longitude]);
      }
    }
  }, [latitude, longitude]);

  return <div ref={containerRef} className={`size-full z-0 ${className || ""}`} />;
}
