"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

import type { PlaceFlatView } from "@/types/api/place";
import {
  DAMIETTA_3D_REGIONS,
  projectLngLatTo3D,
  type DamiettaRegionId,
  type DamiettaScrollState,
  type Declustered3DPlace,
} from "./damietta-geo-projection";

interface LocationHighlightProps {
  scrollState: React.RefObject<DamiettaScrollState>;
  activeRegionId: DamiettaRegionId;
  declusteredPlaces: Declustered3DPlace[];
  selectedPlace: PlaceFlatView | null;
  onSelectRegion: (regionId: DamiettaRegionId) => void;
}

export function LocationHighlight({
  scrollState,
  activeRegionId,
  declusteredPlaces,
  selectedPlace,
  onSelectRegion,
}: LocationHighlightProps) {
  const pulseRingRef = useRef<THREE.Mesh | null>(null);
  const innerRingRef = useRef<THREE.Mesh | null>(null);
  const diamondRefs = useRef<(THREE.Mesh | null)[]>([]);
  const projVecRef = useRef(new THREE.Vector3());

  const activeRegion =
    DAMIETTA_3D_REGIONS.find((r) => r.id === activeRegionId) ||
    DAMIETTA_3D_REGIONS[0];

  const selectedPlace3D = selectedPlace
    ? declusteredPlaces.find((d) => d.place.id === selectedPlace.id)
    : null;

  const selectedPlacePos: [number, number, number] | null = selectedPlace
    ? selectedPlace3D
      ? [selectedPlace3D.x, 1.15, selectedPlace3D.z]
      : projectLngLatTo3D(selectedPlace.longitude, selectedPlace.latitude, 1.15)
    : null;

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    const s = scrollState.current;
    const progress = s?.progress ?? 0;
    const handoffFade = Math.max(
      0,
      1 - (s?.mapHandoff ?? 0) * 1.15,
    );
    const placeTagsVis =
      THREE.MathUtils.clamp((progress - 0.12) * 4.0, 0, 1) * handoffFade;

    if (pulseRingRef.current) {
      const wave = (t * 0.85) % 1;
      const scale = 0.6 + wave * 0.7;
      pulseRingRef.current.scale.set(scale, scale, 1);

      const mat = pulseRingRef.current.material as THREE.MeshBasicMaterial;
      if (mat) {
        mat.opacity = (1 - wave) * 0.55 * handoffFade;
      }
    }

    if (innerRingRef.current) {
      innerRingRef.current.rotation.z = t * 0.45;
      const mat = innerRingRef.current.material as THREE.MeshBasicMaterial;
      if (mat) {
        mat.opacity = 0.4 * handoffFade;
      }
    }

    // Rotate regional 3D beacon diamonds
    diamondRefs.current.forEach((diamond, idx) => {
      if (!diamond) return;
      diamond.rotation.y = t * 1.4 + idx * 0.8;
      diamond.position.y = 0.62 + Math.sin(t * 2.2 + idx * 0.9) * 0.04;
    });

    if (typeof document === "undefined") return;

    const { width, height } = state.size;
    const halfW = width * 0.5;
    const halfH = height * 0.5;
    const vec = projVecRef.current;

    // 1. Project 5 Regional Badges
    for (const region of DAMIETTA_3D_REGIONS) {
      const el = document.getElementById(`damietta-3d-region-${region.id}`);
      if (!el) continue;

      const isActive = region.id === activeRegionId;
      const yHeight = isActive ? 1.05 : 0.88;
      vec.set(region.worldPos[0], yHeight, region.worldPos[2]);
      vec.project(state.camera);

      if (vec.z > 1 || handoffFade <= 0.05) {
        el.style.opacity = "0";
        el.style.pointerEvents = "none";
        continue;
      }

      const screenX = vec.x * halfW + halfW;
      const screenY = -vec.y * halfH + halfH;

      el.style.transform = `translate3d(${screenX.toFixed(1)}px, ${screenY.toFixed(1)}px, 0) translate(-50%, -100%)`;
      el.style.opacity = String((isActive ? 1 : 0.86) * handoffFade);
      el.style.pointerEvents = handoffFade > 0.25 ? "auto" : "none";
    }

    // 2. Project Top Featured De-Clustered Place Mini-Cards
    const topPlaces = declusteredPlaces.slice(0, 8);
    for (const item of topPlaces) {
      const el = document.getElementById(`damietta-3d-place-${item.place.id}`);
      if (!el) continue;

      if (selectedPlace?.id === item.place.id || placeTagsVis <= 0.05) {
        el.style.opacity = "0";
        el.style.pointerEvents = "none";
        continue;
      }

      vec.set(item.x, 0.95, item.z);
      vec.project(state.camera);

      if (vec.z > 1) {
        el.style.opacity = "0";
        el.style.pointerEvents = "none";
        continue;
      }

      const screenX = vec.x * halfW + halfW;
      const screenY = -vec.y * halfH + halfH;

      el.style.transform = `translate3d(${screenX.toFixed(1)}px, ${screenY.toFixed(1)}px, 0) translate(-50%, -100%)`;
      el.style.opacity = String(placeTagsVis * 0.92);
      el.style.pointerEvents = placeTagsVis > 0.2 ? "auto" : "none";
    }

    // 3. Project Active Selected Place Callout Card
    const placeEl = document.getElementById("damietta-3d-selected-place");
    if (placeEl) {
      if (!selectedPlacePos || handoffFade <= 0.05) {
        placeEl.style.opacity = "0";
      } else {
        vec.set(selectedPlacePos[0], selectedPlacePos[1], selectedPlacePos[2]);
        vec.project(state.camera);

        if (vec.z > 1) {
          placeEl.style.opacity = "0";
        } else {
          const screenX = vec.x * halfW + halfW;
          const screenY = -vec.y * halfH + halfH;
          placeEl.style.transform = `translate3d(${screenX.toFixed(1)}px, ${screenY.toFixed(1)}px, 0) translate(-50%, -100%)`;
          placeEl.style.opacity = String(handoffFade);
        }
      }
    }
  });

  return (
    <group>
      {/* Active Region Expanding Ground Radar Wave */}
      <mesh
        ref={pulseRingRef}
        position={[
          activeRegion.worldPos[0],
          0.385,
          activeRegion.worldPos[2],
        ]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <ringGeometry
          args={[
            activeRegion.radius * 0.65,
            activeRegion.radius * 0.72,
            48,
          ]}
        />
        <meshBasicMaterial
          color={activeRegion.color}
          transparent
          opacity={0.5}
        />
      </mesh>

      {/* Active Region Inner Base Halo */}
      <mesh
        ref={innerRingRef}
        position={[
          activeRegion.worldPos[0],
          0.39,
          activeRegion.worldPos[2],
        ]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <ringGeometry
          args={[
            activeRegion.radius * 0.28,
            activeRegion.radius * 0.32,
            32,
          ]}
        />
        <meshBasicMaterial
          color={activeRegion.color}
          transparent
          opacity={0.4}
        />
      </mesh>

      {/* 3D Regional Signature Monument Beacons */}
      {DAMIETTA_3D_REGIONS.map((region, idx) => {
        const isActive = region.id === activeRegionId;
        const pylonH = isActive ? 0.58 : 0.44;

        return (
          <group
            key={region.id}
            position={[region.worldPos[0], 0.38, region.worldPos[2]]}
            onClick={(e) => {
              e.stopPropagation();
              onSelectRegion(region.id);
            }}
          >
            {/* Ground Anchor Ring */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
              <ringGeometry args={[0.16, 0.26, 24]} />
              <meshBasicMaterial
                color={region.color}
                transparent
                opacity={isActive ? 0.9 : 0.5}
              />
            </mesh>

            {/* Glowing Light Pylon */}
            <mesh position={[0, pylonH * 0.5, 0]}>
              <cylinderGeometry args={[0.018, 0.024, pylonH, 8]} />
              <meshBasicMaterial
                color={region.color}
                transparent
                opacity={isActive ? 0.95 : 0.6}
              />
            </mesh>

            {/* Floating Geometric Diamond Herald at Summit */}
            <mesh
              ref={(el) => {
                diamondRefs.current[idx] = el;
              }}
              position={[0, pylonH + 0.1, 0]}
            >
              <octahedronGeometry args={[isActive ? 0.14 : 0.1, 0]} />
              <meshStandardMaterial
                color={region.color}
                emissive={region.color}
                emissiveIntensity={isActive ? 1.6 : 0.8}
                roughness={0.2}
                metalness={0.4}
              />
            </mesh>
          </group>
        );
      })}

      {/* 3D Ground Beam for Selected Real Place */}
      {selectedPlace && selectedPlacePos && (
        <group position={[selectedPlacePos[0], 0.385, selectedPlacePos[2]]}>
          {/* Vertical beacon beam */}
          <mesh position={[0, 0.6, 0]}>
            <cylinderGeometry args={[0.02, 0.02, 1.2, 8]} />
            <meshBasicMaterial
              color={selectedPlace.category?.color || "#0075ff"}
              transparent
              opacity={0.7}
            />
          </mesh>
          {/* Ground ripple ring */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
            <ringGeometry args={[0.22, 0.34, 28]} />
            <meshBasicMaterial
              color={selectedPlace.category?.color || "#0075ff"}
              transparent
              opacity={0.9}
            />
          </mesh>
        </group>
      )}
    </group>
  );
}
