"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

import {
  DAMIETTA_ROAD_CORRIDORS,
  projectLngLatTo3D,
  type DamiettaScrollState,
} from "./damietta-geo-projection";

interface RoadsProps {
  scrollState: React.RefObject<DamiettaScrollState>;
  isDark: boolean;
}

export function Roads({ scrollState, isDark }: RoadsProps) {
  const dashRefs = useRef<(THREE.Mesh | null)[]>([]);
  const roadsGroupRef = useRef<THREE.Group | null>(null);
  const lookAtTarget = useRef(new THREE.Vector3());

  const corridors = useMemo(() => {
    return DAMIETTA_ROAD_CORRIDORS.map((corridor) => {
      const vecs = corridor.points.map(([lng, lat]) => {
        const [x, , z] = projectLngLatTo3D(lng, lat, 0.375);
        return new THREE.Vector3(x, 0.375, z);
      });
      const curve = new THREE.CatmullRomCurve3(vecs);
      const geometry = new THREE.TubeGeometry(curve, 52, 0.028, 8, false);
      geometry.scale(1, 0.35, 1);
      return {
        id: corridor.id,
        color: corridor.color,
        curve,
        geometry,
      };
    });
  }, []);

  useFrame((state) => {
    const s = scrollState.current;
    const t = state.clock.getElapsedTime();

    if (roadsGroupRef.current && s) {
      const reveal = THREE.MathUtils.clamp((s.introReveal - 0.15) * 1.4, 0, 1);
      roadsGroupRef.current.scale.setScalar(0.95 + reveal * 0.05);
      roadsGroupRef.current.position.y = (1 - reveal) * -0.2;
    }

    corridors.forEach((corridor, idx) => {
      const dashMesh = dashRefs.current[idx];
      if (!dashMesh) return;
      const u = (t * 0.16 + idx * 0.27) % 1;
      const nextU = Math.min(1, u + 0.02);
      const pt = corridor.curve.getPointAt(u);
      const nextPt = corridor.curve.getPointAt(nextU);

      dashMesh.position.copy(pt);
      dashMesh.position.y += 0.014;
      lookAtTarget.current.copy(nextPt);
      lookAtTarget.current.y = dashMesh.position.y;
      dashMesh.lookAt(lookAtTarget.current);
    });
  });

  return (
    <group ref={roadsGroupRef}>
      {corridors.map((corridor, idx) => (
        <group key={corridor.id}>
          {/* Vibrant Arterial Highway Ribbon */}
          <mesh geometry={corridor.geometry}>
            <meshStandardMaterial
              color={corridor.color}
              emissive={corridor.color}
              emissiveIntensity={isDark ? 0.6 : 0.3}
              roughness={0.35}
              metalness={0.4}
              transparent
              opacity={isDark ? 0.85 : 0.75}
            />
          </mesh>

          {/* Animated Light Streak Dash */}
          <mesh
            ref={(el) => {
              dashRefs.current[idx] = el;
            }}
          >
            <boxGeometry args={[0.045, 0.016, 0.28]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
        </group>
      ))}
    </group>
  );
}
