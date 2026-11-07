"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

import {
  DAMIETTA_3D_REGIONS,
  isPointInWaterChannel,
  type DamiettaScrollState,
} from "./damietta-geo-projection";

interface CityBuildingsProps {
  scrollState: React.RefObject<DamiettaScrollState>;
  isDark: boolean;
  isMobile: boolean;
}

interface BuildingInstanceData {
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  rotationY: number;
  delay: number;
  regionIndex: number;
  hasCrown: boolean;
}

interface TreeInstanceData {
  x: number;
  z: number;
  scale: number;
  delay: number;
}

/** Deterministic pseudo-random generator for reproducible urban layout */
function seededRandom(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export function CityBuildings({
  scrollState,
  isDark,
  isMobile,
}: CityBuildingsProps) {
  const mainMeshRef = useRef<THREE.InstancedMesh | null>(null);
  const crownMeshRef = useRef<THREE.InstancedMesh | null>(null);
  const treeMeshRef = useRef<THREE.InstancedMesh | null>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  // Generate well-proportioned architectural buildings (moderate heights: 0.30 to 1.25)
  const { buildings, crownBuildings, trees } = useMemo(() => {
    const bList: BuildingInstanceData[] = [];
    const tList: TreeInstanceData[] = [];
    const countPerRegion = isMobile ? 54 : 92;

    // 1. Regional Urban Cores & Street Grids
    DAMIETTA_3D_REGIONS.forEach((region, rIdx) => {
      const [cx, , cz] = region.worldPos;
      const isOrthogonalGrid =
        region.id === "newDamietta" || region.id === "rasElBar";
      const isShata = region.id === "shata";
      const isCentral = region.id === "centralDamietta";

      for (let i = 0; i < countPerRegion; i++) {
        const seed = rIdx * 1200 + i * 19 + 7;
        const r1 = seededRandom(seed);
        const r2 = seededRandom(seed + 1);
        const r3 = seededRandom(seed + 2);
        const r4 = seededRandom(seed + 3);
        const r5 = seededRandom(seed + 4);

        let bx: number;
        let bz: number;

        if (isOrthogonalGrid) {
          const cols = isMobile ? 7 : 10;
          const col = i % cols;
          const row = Math.floor(i / cols);
          const spacingX = region.id === "rasElBar" ? 0.34 : 0.62;
          const spacingZ = region.id === "rasElBar" ? 0.48 : 0.62;
          bx = cx + (col - cols / 2) * spacingX + (r1 - 0.5) * 0.12;
          bz =
            cz +
            (row - countPerRegion / cols / 2) * spacingZ +
            (r2 - 0.5) * 0.12;
        } else {
          const angle = r1 * Math.PI * 2;
          const dist = Math.pow(r2, 0.64) * (region.radius * 1.12);
          bx = cx + Math.cos(angle) * dist;
          bz = cz + Math.sin(angle) * dist;
        }

        if (isPointInWaterChannel(bx, bz)) continue;

        const distFromCenter = Math.hypot(bx - cx, bz - cz);
        const normalizedDist = Math.min(
          1,
          distFromCenter / (region.radius * 1.18),
        );

        const width = isShata
          ? 0.36 + r3 * 0.34
          : isOrthogonalGrid
            ? 0.26 + r3 * 0.22
            : 0.24 + r3 * 0.26;
        const depth = isShata
          ? 0.32 + r4 * 0.32
          : isOrthogonalGrid
            ? 0.26 + r4 * 0.22
            : 0.24 + r4 * 0.26;

        // Moderate architectural building heights ("make the building high a little bit")
        const height = isCentral
          ? 0.45 + Math.pow(1 - normalizedDist, 1.2) * 0.65 + r5 * 0.25
          : region.id === "rasElBar"
            ? 0.32 + r5 * 0.42
            : isShata
              ? 0.34 + r5 * 0.44
              : 0.36 + (1 - normalizedDist * 0.4) * 0.42 + r5 * 0.22;

        bList.push({
          x: bx,
          z: bz,
          width,
          depth,
          height,
          rotationY: isOrthogonalGrid ? 0 : (r1 - 0.5) * 0.3,
          delay: normalizedDist * 0.3 + rIdx * 0.05,
          regionIndex: rIdx,
          hasCrown: height > 0.55 && r4 > 0.3,
        });
      }
    });

    // 2. Inter-District Connectors & Nile Corniche Ribbon
    const connectorCount = isMobile ? 65 : 120;
    for (let i = 0; i < connectorCount; i++) {
      const seed = 9000 + i * 23;
      const r1 = seededRandom(seed);
      const r2 = seededRandom(seed + 1);
      const r3 = seededRandom(seed + 2);
      const r4 = seededRandom(seed + 3);

      let bx = 0;
      let bz = 0;
      let regionIndex = 0;

      if (i % 3 === 0) {
        bz = -4.5 + r1 * 14.0;
        const isEastBank = r2 > 0.48;
        const nileX = 1.85 + ((10 - bz) / 20) * 0.85;
        bx = isEastBank
          ? nileX + 1.15 + r3 * 1.8
          : nileX - 1.15 - r3 * 1.8;
        regionIndex = bz < -1 ? 1 : 0;
      } else if (i % 3 === 1) {
        bx = -9.5 + r1 * 9.5;
        bz = -2.5 + r2 * 10.5;
        regionIndex = bx < -5 ? 3 : 0;
      } else {
        bx = 3.2 + r1 * 6.5;
        bz = -3.5 + r2 * 12.5;
        regionIndex = bz < 1 ? 2 : 4;
      }

      if (isPointInWaterChannel(bx, bz)) continue;

      const width = 0.24 + r3 * 0.22;
      const depth = 0.24 + r4 * 0.22;
      const height = 0.28 + r1 * 0.35;

      bList.push({
        x: bx,
        z: bz,
        width,
        depth,
        height,
        rotationY: (r2 - 0.5) * 0.25,
        delay: 0.18 + r1 * 0.25,
        regionIndex,
        hasCrown: height > 0.5,
      });
    }

    // 3. Green Park Groves & Corniche Trees
    const treeCount = isMobile ? 50 : 95;
    for (let i = 0; i < treeCount; i++) {
      const seed = 15000 + i * 31;
      const r1 = seededRandom(seed);
      const r2 = seededRandom(seed + 1);
      const r3 = seededRandom(seed + 2);

      let tx = 0;
      let tz = 0;
      if (i % 3 === 0) {
        // Nile Corniche trees
        tz = -6.5 + r1 * 16.0;
        const nileX = 1.85 + ((10 - tz) / 20) * 0.85;
        tx = (r2 > 0.5 ? 1 : -1) * (0.95 + r3 * 0.4) + nileX;
      } else {
        // Mainland park groves
        tx = -11.5 + r1 * 21.0;
        tz = -3.5 + r2 * 13.5;
      }

      if (isPointInWaterChannel(tx, tz)) continue;

      tList.push({
        x: tx,
        z: tz,
        scale: 0.14 + r3 * 0.12,
        delay: 0.2 + r1 * 0.3,
      });
    }

    const crowns = bList.filter((b) => b.hasCrown);
    return { buildings: bList, crownBuildings: crowns, trees: tList };
  }, [isMobile]);

  // Apply rich architectural colors with district-tinted crowns
  useEffect(() => {
    const mainMesh = mainMeshRef.current;
    if (mainMesh) {
      const color = new THREE.Color();
      buildings.forEach((b, i) => {
        if (isDark) {
          // Dark mode: slate facades with subtle warm/district undertones
          const lightness = 0.22 + (b.height / 1.3) * 0.22;
          const hue =
            b.regionIndex === 1
              ? 0.52 // Ras El Bar cyan
              : b.regionIndex === 3
                ? 0.72 // New Damietta violet
                : b.regionIndex === 4
                  ? 0.12 // Shata amber
                  : 0.58; // Blue
          color.setHSL(hue, 0.38, Math.min(0.52, lightness));
        } else {
          // Light mode: warm limestone & alabaster with crisp facets
          const lightness = 0.8 + (b.height / 1.3) * 0.18;
          color.setHSL(0.58, 0.16, Math.min(0.98, lightness));
        }
        mainMesh.setColorAt(i, color);
      });
      if (mainMesh.instanceColor) mainMesh.instanceColor.needsUpdate = true;
    }

    const crownMesh = crownMeshRef.current;
    if (crownMesh) {
      const crownColor = new THREE.Color();
      crownBuildings.forEach((b, i) => {
        const regColor = DAMIETTA_3D_REGIONS[b.regionIndex]?.color || "#38bdf8";
        crownColor.set(regColor);
        crownMesh.setColorAt(i, crownColor);
      });
      if (crownMesh.instanceColor) crownMesh.instanceColor.needsUpdate = true;
    }
  }, [buildings, crownBuildings, isDark]);

  // Animate vertical building emergence & subtle active-region elevation
  useFrame(() => {
    const mainMesh = mainMeshRef.current;
    const crownMesh = crownMeshRef.current;
    const treeMesh = treeMeshRef.current;
    const s = scrollState.current;
    if (!mainMesh || !s) return;

    const intro = s.introReveal;
    const activeIdx = s.activeRegionIndex;
    const inTour = s.progress >= 0.22 && s.progress <= 0.72;

    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i];
      const localProgress = THREE.MathUtils.clamp(
        (intro - b.delay * 0.55) / 0.55,
        0.01,
        1,
      );
      const eased = 1 - Math.pow(1 - localProgress, 3);
      const activeBoost =
        inTour && b.regionIndex === activeIdx ? 1.14 : 1.0;
      const currentH = b.height * eased * activeBoost;

      dummy.position.set(b.x, 0.36 + currentH / 2, b.z);
      dummy.rotation.set(0, b.rotationY, 0);
      dummy.scale.set(b.width, currentH, b.depth);
      dummy.updateMatrix();
      mainMesh.setMatrixAt(i, dummy.matrix);
    }
    mainMesh.instanceMatrix.needsUpdate = true;

    if (crownMesh) {
      for (let i = 0; i < crownBuildings.length; i++) {
        const b = crownBuildings[i];
        const localProgress = THREE.MathUtils.clamp(
          (intro - b.delay * 0.55) / 0.55,
          0.01,
          1,
        );
        const eased = 1 - Math.pow(1 - localProgress, 3);
        const activeBoost =
          inTour && b.regionIndex === activeIdx ? 1.14 : 1.0;
        const currentH = b.height * eased * activeBoost;
        const crownH = Math.max(0.06, currentH * 0.16);

        dummy.position.set(b.x, 0.36 + currentH + crownH / 2, b.z);
        dummy.rotation.set(0, b.rotationY, 0);
        dummy.scale.set(b.width * 0.68, crownH, b.depth * 0.68);
        dummy.updateMatrix();
        crownMesh.setMatrixAt(i, dummy.matrix);
      }
      crownMesh.instanceMatrix.needsUpdate = true;
    }

    if (treeMesh) {
      for (let i = 0; i < trees.length; i++) {
        const tr = trees[i];
        const localProgress = THREE.MathUtils.clamp(
          (intro - tr.delay * 0.5) / 0.5,
          0.01,
          1,
        );
        const sc = tr.scale * localProgress;
        dummy.position.set(tr.x, 0.38 + sc * 0.6, tr.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(sc, sc * 1.3, sc);
        dummy.updateMatrix();
        treeMesh.setMatrixAt(i, dummy.matrix);
      }
      treeMesh.instanceMatrix.needsUpdate = true;
    }
  });

  const landmarkWall = isDark ? "#1e293b" : "#f8fafc";

  return (
    <group>
      {/* ── 1. ARCHITECTURAL CITY BUILDINGS ── */}
      <instancedMesh
        ref={mainMeshRef}
        args={[undefined, undefined, buildings.length]}
        castShadow={!isMobile}
        receiveShadow={!isMobile}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          roughness={isDark ? 0.38 : 0.44}
          metalness={isDark ? 0.32 : 0.16}
        />
      </instancedMesh>

      {/* ── 2. GLOWING DISTRICT-TINTED ROOFTOP CROWNS ── */}
      <instancedMesh
        ref={crownMeshRef}
        args={[undefined, undefined, crownBuildings.length]}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          roughness={0.25}
          metalness={0.5}
          emissiveIntensity={isDark ? 0.45 : 0.2}
        />
      </instancedMesh>

      {/* ── 3. GREEN PARK AND DELTA CANOPIES ── */}
      <instancedMesh
        ref={treeMeshRef}
        args={[undefined, undefined, trees.length]}
      >
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial
          color={isDark ? "#10b981" : "#16a34a"}
          roughness={0.65}
          metalness={0.1}
        />
      </instancedMesh>

      {/* ── 4. BESPOKE ARCHITECTURAL LANDMARKS ── */}

      {/* A. Central Damietta Heritage Mosque (مسجد البحر التاريخي) */}
      <group position={[1.15, 0.38, 7.2]}>
        <mesh position={[0, 0.28, 0]} castShadow>
          <boxGeometry args={[0.85, 0.56, 0.85]} />
          <meshStandardMaterial color={landmarkWall} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.62, 0]} castShadow>
          <sphereGeometry args={[0.32, 20, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial
            color="#06b6d4"
            emissive="#0891b2"
            emissiveIntensity={0.5}
            metalness={0.4}
            roughness={0.25}
          />
        </mesh>
        <mesh position={[0.36, 0.85, 0.36]} castShadow>
          <cylinderGeometry args={[0.035, 0.05, 1.6, 12]} />
          <meshStandardMaterial color={landmarkWall} />
        </mesh>
        <mesh position={[-0.36, 0.85, 0.36]} castShadow>
          <cylinderGeometry args={[0.035, 0.05, 1.6, 12]} />
          <meshStandardMaterial color={landmarkWall} />
        </mesh>
      </group>

      {/* B. Shata — Damietta Furniture City Exhibition Dome */}
      <group position={[7.2, 0.38, 8.6]}>
        <mesh position={[0, 0.2, 0]} castShadow>
          <cylinderGeometry args={[0.75, 0.85, 0.4, 24]} />
          <meshStandardMaterial color={landmarkWall} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.4, 0]}>
          <sphereGeometry args={[0.68, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial
            color="#f59e0b"
            emissive="#d97706"
            emissiveIntensity={0.6}
            roughness={0.25}
            metalness={0.5}
          />
        </mesh>
      </group>

      {/* C. Damietta Port Gantry Cranes */}
      <group position={[-4.2, 0.38, -3.2]}>
        {[-0.5, -0.1, 0.3].map((offsetZ, idx) => (
          <group key={idx} position={[-0.15, 0.45, offsetZ]}>
            <mesh>
              <boxGeometry args={[0.07, 0.9, 0.16]} />
              <meshStandardMaterial color="#0284c7" />
            </mesh>
            <mesh position={[-0.3, 0.38, 0]}>
              <boxGeometry args={[0.72, 0.06, 0.1]} />
              <meshStandardMaterial color="#0284c7" />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}
