"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

import type { PlaceFlatView } from "@/types/api/place";
import {
  type DamiettaScrollState,
  type Declustered3DPlace,
} from "./damietta-geo-projection";

interface LocationMarkersProps {
  declusteredPlaces: Declustered3DPlace[];
  scrollState: React.RefObject<DamiettaScrollState>;
  selectedPlaceId: string | null;
  onSelectPlace: (place: PlaceFlatView) => void;
  isDark: boolean;
}

export function LocationMarkers({
  declusteredPlaces,
  scrollState,
  selectedPlaceId,
  onSelectPlace,
}: LocationMarkersProps) {
  const groupRef = useRef<THREE.Group | null>(null);
  const pinGroupRefs = useRef<(THREE.Group | null)[]>([]);
  const radarRingRefs = useRef<(THREE.Mesh | null)[]>([]);

  useFrame((state) => {
    const s = scrollState.current;
    if (!groupRef.current || !s) return;

    const t = state.clock.getElapsedTime();
    const markerVis = THREE.MathUtils.clamp((s.progress - 0.08) * 4.5, 0, 1);
    groupRef.current.scale.set(1, markerVis, 1);
    groupRef.current.visible = markerVis > 0.02;

    declusteredPlaces.forEach((item, idx) => {
      const pinGroup = pinGroupRefs.current[idx];
      const radarRing = radarRingRefs.current[idx];
      const isSelected = selectedPlaceId === item.place.id;

      if (pinGroup) {
        // Floating hover bobbing
        const bob = Math.sin(t * 2.6 + idx * 0.7) * 0.03;
        const stemBase = isSelected ? 0.42 : item.isFeaturedOrTop ? 0.32 : 0.24;
        pinGroup.position.y = stemBase + bob;

        if (isSelected) {
          pinGroup.rotation.y = t * 1.5;
        } else {
          pinGroup.rotation.y = 0;
        }

        const targetScale = isSelected
          ? 1.45
          : item.isFeaturedOrTop
            ? 1.15
            : 0.98;
        pinGroup.scale.setScalar(targetScale);
      }

      if (radarRing) {
        const wave = (t * 0.9 + idx * 0.12) % 1;
        const rScale = 0.8 + wave * 0.8;
        radarRing.scale.set(rScale, rScale, 1);
        const mat = radarRing.material as THREE.MeshBasicMaterial;
        if (mat) {
          mat.opacity = (1 - wave) * (isSelected ? 0.85 : 0.45);
        }
      }
    });
  });

  return (
    <group ref={groupRef}>
      {declusteredPlaces.map((item, idx) => {
        const isSelected = selectedPlaceId === item.place.id;
        const pinColor = item.color;

        return (
          <group
            key={item.place.id}
            position={[item.x, 0.38, item.z]}
            onClick={(e) => {
              e.stopPropagation();
              onSelectPlace(item.place);
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              if (typeof document !== "undefined") {
                document.body.style.cursor = "pointer";
              }
            }}
            onPointerOut={() => {
              if (typeof document !== "undefined") {
                document.body.style.cursor = "auto";
              }
            }}
          >
            {/* Ground Static Target Disc */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
              <ringGeometry
                args={[
                  isSelected ? 0.16 : 0.09,
                  isSelected ? 0.26 : 0.14,
                  24,
                ]}
              />
              <meshBasicMaterial
                color={pinColor}
                transparent
                opacity={isSelected ? 0.95 : 0.65}
              />
            </mesh>

            {/* Pulsing Ground Radar Wave */}
            <mesh
              ref={(el) => {
                radarRingRefs.current[idx] = el;
              }}
              rotation={[-Math.PI / 2, 0, 0]}
              position={[0, 0.015, 0]}
            >
              <ringGeometry args={[0.18, 0.22, 24]} />
              <meshBasicMaterial
                color={pinColor}
                transparent
                opacity={0.5}
              />
            </mesh>

            {/* Vertical Anchor Stem Connecting Ground to Pin */}
            <mesh position={[0, 0.14, 0]}>
              <cylinderGeometry args={[0.014, 0.014, 0.28, 8]} />
              <meshBasicMaterial
                color={pinColor}
                transparent
                opacity={isSelected ? 0.95 : 0.7}
              />
            </mesh>

            {/* Iconic 3D Teardrop Map Pin Group */}
            <group
              ref={(el) => {
                pinGroupRefs.current[idx] = el;
              }}
              position={[0, 0.28, 0]}
            >
              {/* Inverted Cone Tip Pointing Directly at Location */}
              <mesh position={[0, 0.12, 0]} rotation={[Math.PI, 0, 0]}>
                <coneGeometry args={[0.12, 0.26, 24]} />
                <meshStandardMaterial
                  color={pinColor}
                  emissive={pinColor}
                  emissiveIntensity={isSelected ? 1.4 : 0.6}
                  roughness={0.25}
                  metalness={0.3}
                />
              </mesh>

              {/* Rounded Upper Sphere Dome */}
              <mesh position={[0, 0.24, 0]}>
                <sphereGeometry args={[0.12, 24, 18]} />
                <meshStandardMaterial
                  color={pinColor}
                  emissive={pinColor}
                  emissiveIntensity={isSelected ? 1.5 : 0.7}
                  roughness={0.22}
                  metalness={0.35}
                />
              </mesh>

              {/* Contrasting White Center Location Eyelet Ring */}
              <mesh
                position={[0, 0.33, 0]}
                rotation={[-Math.PI / 2, 0, 0]}
              >
                <torusGeometry args={[0.048, 0.018, 12, 24]} />
                <meshBasicMaterial color="#ffffff" />
              </mesh>
            </group>
          </group>
        );
      })}
    </group>
  );
}
