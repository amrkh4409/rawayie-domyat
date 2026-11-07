"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

import {
  DAMIETTA_3D_REGIONS,
  NILE_RIVER_WGS84_PATH,
  projectLngLatTo3D,
  type DamiettaScrollState,
} from "./damietta-geo-projection";

interface TerrainProps {
  scrollState: React.RefObject<DamiettaScrollState>;
  isDark: boolean;
}

/**
 * Helper to create a horizontal 3D slab in the XZ plane from 2D [x, z] points.
 */
function createHorizontalSlabGeometry(
  pointsXZ: [number, number][],
  depth: number,
  bevelSize = 0.05,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  pointsXZ.forEach(([x, z], idx) => {
    if (idx === 0) {
      shape.moveTo(x, -z);
    } else {
      shape.lineTo(x, -z);
    }
  });
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize,
    bevelThickness: bevelSize,
  });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

export function Terrain({ scrollState, isDark }: TerrainProps) {
  const terrainGroupRef = useRef<THREE.Group | null>(null);
  const waterMaterialRef = useRef<THREE.MeshStandardMaterial | null>(null);

  const {
    westMainlandGeo,
    rasPeninsulaGeo,
    eastMainlandGeo,
    westParkTerraceGeo,
    eastDeltaTerraceGeo,
    rasPromenadeGeo,
    coastalBeachGeo,
    nileRiverGeo,
    nileBanksGeo,
  } = useMemo(() => {
    // 1. West Mainland (New Damietta, Damietta Port, West Central Damietta)
    const westMainland = createHorizontalSlabGeometry(
      [
        [-13.8, -5.2],
        [-6.6, -5.0],
        [-6.4, -1.5],
        [-4.2, -1.5],
        [-4.0, -4.8],
        [-1.8, -4.6],
        [1.1, -0.8],
        [1.45, 3.5],
        [1.15, 7.5],
        [0.45, 11.4],
        [-13.8, 11.4],
      ],
      0.34,
      0.06,
    );

    // 2. Ras El Bar Triangular Peninsula (Between Mediterranean & Nile)
    const rasPeninsula = createHorizontalSlabGeometry(
      [
        [-1.4, -4.4],
        [0.5, -7.4],
        [2.25, -10.1],
        [2.65, -7.2],
        [2.15, -3.2],
        [1.2, -0.6],
      ],
      0.34,
      0.05,
    );

    // 3. East Mainland (Ezbet El Borg, East Central Damietta, Shata)
    const eastMainland = createHorizontalSlabGeometry(
      [
        [3.35, -9.1],
        [8.8, -6.8],
        [10.2, -2.5],
        [8.4, 2.2],
        [11.8, 5.8],
        [12.4, 11.4],
        [1.85, 11.4],
        [2.55, 7.5],
        [2.85, 3.5],
        [2.55, -0.8],
        [3.55, -5.2],
      ],
      0.34,
      0.06,
    );

    // 4. Lush Green Delta & Park Terraces
    const westParkTerrace = createHorizontalSlabGeometry(
      [
        [-12.4, -3.2],
        [-7.2, -3.0],
        [-7.0, 3.2],
        [-2.0, 3.0],
        [-1.6, 9.6],
        [-12.4, 9.6],
      ],
      0.07,
      0.02,
    );

    const eastDeltaTerrace = createHorizontalSlabGeometry(
      [
        [3.8, -3.8],
        [7.6, -4.2],
        [7.4, 4.4],
        [10.6, 6.8],
        [10.6, 10.2],
        [3.4, 10.2],
      ],
      0.07,
      0.02,
    );

    const rasPromenade = createHorizontalSlabGeometry(
      [
        [-0.6, -4.4],
        [0.8, -7.0],
        [2.1, -9.2],
        [2.3, -6.8],
        [1.7, -3.2],
        [0.8, -1.0],
      ],
      0.06,
      0.02,
    );

    // 5. Sandy Mediterranean Beach Strip along New Damietta & Ras El Bar
    const coastalBeach = createHorizontalSlabGeometry(
      [
        [-13.9, -5.6],
        [-6.4, -5.35],
        [-6.4, -4.85],
        [-13.9, -5.05],
      ],
      0.14,
      0.03,
    );

    // 6. Nile River Damietta Branch Water Channel
    const nilePoints = NILE_RIVER_WGS84_PATH.map(([lng, lat]) => {
      const [x, , z] = projectLngLatTo3D(lng, lat, 0.12);
      return new THREE.Vector3(x, 0.12, z);
    });
    const curve = new THREE.CatmullRomCurve3(nilePoints);
    const nileRiver = new THREE.TubeGeometry(curve, 72, 0.65, 14, false);
    nileRiver.scale(1, 0.08, 1);

    const nileBanks = new THREE.TubeGeometry(curve, 72, 0.84, 12, false);
    nileBanks.scale(1, 0.05, 1);

    return {
      westMainlandGeo: westMainland,
      rasPeninsulaGeo: rasPeninsula,
      eastMainlandGeo: eastMainland,
      westParkTerraceGeo: westParkTerrace,
      eastDeltaTerraceGeo: eastDeltaTerrace,
      rasPromenadeGeo: rasPromenade,
      coastalBeachGeo: coastalBeach,
      nileRiverGeo: nileRiver,
      nileBanksGeo: nileBanks,
    };
  }, []);

  useFrame((state) => {
    const s = scrollState.current;
    if (terrainGroupRef.current && s) {
      const reveal = THREE.MathUtils.clamp(s.introReveal * 1.25, 0, 1);
      terrainGroupRef.current.position.y = THREE.MathUtils.lerp(
        -1.5,
        0,
        reveal,
      );
    }

    if (waterMaterialRef.current) {
      const t = state.clock.getElapsedTime();
      waterMaterialRef.current.emissiveIntensity =
        (isDark ? 0.32 : 0.16) + Math.sin(t * 1.5) * 0.04;
    }
  });

  // Rich, vibrant architectural color palette
  const basePedestalColor = isDark ? "#080e1a" : "#cbd5e1";
  const waterColor = isDark ? "#0369a1" : "#38bdf8";
  const waterEmissive = isDark ? "#0284c7" : "#0284c7";
  const landTopColor = isDark ? "#0f172a" : "#f8fafc";
  const parkColor = isDark ? "#064e3b" : "#86efac";
  const beachColor = isDark ? "#785e3a" : "#fde68a";
  const nileColor = isDark ? "#0284c7" : "#0284c7";
  const gridMainColor = isDark ? "#1e293b" : "#94a3b8";
  const gridSubColor = isDark ? "#0f172a" : "#cbd5e1";

  // 3 Illuminated Nile Bridges
  const nileBridges: {
    pos: [number, number, number];
    rotY: number;
    length: number;
  }[] = [
    { pos: [1.85, 0.44, 7.4], rotY: -0.12, length: 1.85 },
    { pos: [2.1, 0.45, 4.2], rotY: -0.1, length: 1.9 },
    { pos: [1.9, 0.44, -0.7], rotY: -0.15, length: 1.8 },
  ];

  return (
    <group ref={terrainGroupRef}>
      {/* ── 1. ARCHITECTURAL BASE PEDESTAL SLAB ── */}
      <mesh position={[0, -0.34, 0]} receiveShadow>
        <boxGeometry args={[30.2, 0.48, 25.2]} />
        <meshStandardMaterial
          color={basePedestalColor}
          roughness={0.85}
          metalness={0.2}
        />
      </mesh>

      {/* ── 2. VIBRANT AZURE MEDITERRANEAN SEA WATER SURFACE ── */}
      <mesh
        position={[0, -0.05, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[29.4, 24.4]} />
        <meshStandardMaterial
          ref={waterMaterialRef}
          color={waterColor}
          emissive={waterEmissive}
          emissiveIntensity={isDark ? 0.32 : 0.16}
          roughness={0.18}
          metalness={0.65}
        />
      </mesh>

      {/* ── 3. ARCHITECTURAL GRID ── */}
      <gridHelper
        args={[29.0, 32, gridMainColor, gridSubColor]}
        position={[0, -0.02, 0]}
      />

      {/* ── 4. GOLDEN COASTAL BEACH STRIP ── */}
      <mesh geometry={coastalBeachGeo} position={[0, 0.02, 0]} receiveShadow>
        <meshStandardMaterial
          color={beachColor}
          roughness={0.9}
        />
      </mesh>

      {/* ── 5. DAMIETTA LANDMASS PLATES ── */}
      <mesh
        geometry={westMainlandGeo}
        position={[0, 0.02, 0]}
        receiveShadow
        castShadow
      >
        <meshStandardMaterial
          color={landTopColor}
          roughness={0.78}
          metalness={0.1}
        />
      </mesh>

      <mesh
        geometry={rasPeninsulaGeo}
        position={[0, 0.02, 0]}
        receiveShadow
        castShadow
      >
        <meshStandardMaterial
          color={landTopColor}
          roughness={0.78}
          metalness={0.1}
        />
      </mesh>

      <mesh
        geometry={eastMainlandGeo}
        position={[0, 0.02, 0]}
        receiveShadow
        castShadow
      >
        <meshStandardMaterial
          color={landTopColor}
          roughness={0.78}
          metalness={0.1}
        />
      </mesh>

      {/* ── 6. LUSH GREEN DELTA & PARK TERRACES ── */}
      <mesh geometry={westParkTerraceGeo} position={[0, 0.38, 0]} receiveShadow>
        <meshStandardMaterial color={parkColor} roughness={0.8} />
      </mesh>
      <mesh geometry={eastDeltaTerraceGeo} position={[0, 0.38, 0]} receiveShadow>
        <meshStandardMaterial color={parkColor} roughness={0.8} />
      </mesh>
      <mesh geometry={rasPromenadeGeo} position={[0, 0.36, 0]} receiveShadow>
        <meshStandardMaterial color={parkColor} roughness={0.75} />
      </mesh>

      {/* ── 7. ELECTRIC BLUE NILE RIVER & CORNICHE EMBANKMENTS ── */}
      <mesh geometry={nileBanksGeo} position={[0, 0.33, 0]}>
        <meshStandardMaterial
          color={isDark ? "#1e293b" : "#cbd5e1"}
          roughness={0.65}
        />
      </mesh>

      <mesh geometry={nileRiverGeo} position={[0, 0.36, 0]}>
        <meshStandardMaterial
          color={nileColor}
          emissive="#0075ff"
          emissiveIntensity={isDark ? 0.65 : 0.35}
          roughness={0.15}
          metalness={0.75}
        />
      </mesh>

      {/* ── 8. ILLUMINATED NILE BRIDGES ── */}
      {nileBridges.map((bridge, idx) => (
        <group
          key={idx}
          position={bridge.pos}
          rotation={[0, bridge.rotY, 0]}
        >
          {/* Bridge deck */}
          <mesh castShadow receiveShadow>
            <boxGeometry args={[bridge.length, 0.06, 0.26]} />
            <meshStandardMaterial
              color={isDark ? "#475569" : "#64748b"}
              metalness={0.4}
              roughness={0.4}
            />
          </mesh>
          {/* Glowing illuminated rails */}
          <mesh position={[0, 0.08, 0.1]}>
            <boxGeometry args={[bridge.length * 0.9, 0.08, 0.03]} />
            <meshStandardMaterial
              color="#38bdf8"
              emissive="#0075ff"
              emissiveIntensity={0.8}
            />
          </mesh>
          <mesh position={[0, 0.08, -0.1]}>
            <boxGeometry args={[bridge.length * 0.9, 0.08, 0.03]} />
            <meshStandardMaterial
              color="#38bdf8"
              emissive="#0075ff"
              emissiveIntensity={0.8}
            />
          </mesh>
        </group>
      ))}

      {/* ── 9. EL-LESAN CONFLUENCE PLAZA & LIGHTHOUSE ── */}
      <group position={[2.25, 0.36, -10.1]} rotation={[0, -0.2, 0]}>
        <mesh position={[0, 0.04, 0]} receiveShadow>
          <cylinderGeometry args={[0.5, 0.6, 0.1, 24]} />
          <meshStandardMaterial color={isDark ? "#334155" : "#e2e8f0"} />
        </mesh>
        <mesh position={[0, 0.05, -0.85]} castShadow>
          <boxGeometry args={[0.18, 0.14, 1.7]} />
          <meshStandardMaterial color={isDark ? "#475569" : "#94a3b8"} />
        </mesh>
        <mesh position={[0, 0.55, -1.45]} castShadow>
          <cylinderGeometry args={[0.07, 0.14, 1.0, 14]} />
          <meshStandardMaterial color="#f8fafc" />
        </mesh>
        {/* Glowing Lighthouse Beacon */}
        <mesh position={[0, 1.15, -1.45]}>
          <sphereGeometry args={[0.12, 16, 16]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive="#0075ff"
            emissiveIntensity={2.5}
          />
        </mesh>
      </group>

      {/* ── 10. DAMIETTA PORT CARGO VESSEL ── */}
      <group position={[-5.3, 0.22, -3.1]}>
        <mesh position={[0, 0.06, 0]} castShadow>
          <boxGeometry args={[0.42, 0.18, 1.3]} />
          <meshStandardMaterial color="#1e3a8a" />
        </mesh>
        <mesh position={[0, 0.2, -0.38]} castShadow>
          <boxGeometry args={[0.32, 0.16, 0.24]} />
          <meshStandardMaterial color="#f8fafc" />
        </mesh>
        <mesh position={[0, 0.18, 0.12]} castShadow>
          <boxGeometry args={[0.34, 0.14, 0.6]} />
          <meshStandardMaterial color="#f59e0b" />
        </mesh>
      </group>

      {/* ── 11. REGIONAL SIGNATURE COLOR RINGS ── */}
      {DAMIETTA_3D_REGIONS.map((region) => (
        <group
          key={region.id}
          position={[region.worldPos[0], 0.42, region.worldPos[2]]}
        >
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry
              args={[region.radius * 0.72, region.radius * 0.76, 48]}
            />
            <meshBasicMaterial
              color={region.color}
              transparent
              opacity={isDark ? 0.45 : 0.35}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}
