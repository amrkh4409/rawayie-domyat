"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

import {
  DAMIETTA_3D_REGIONS,
  type DamiettaScrollState,
} from "./damietta-geo-projection";

interface ScrollCameraControllerProps {
  scrollState: React.RefObject<DamiettaScrollState>;
  selectedPlaceWorldPos: [number, number, number] | null;
  isMobile: boolean;
}

export function ScrollCameraController({
  scrollState,
  selectedPlaceWorldPos,
  isMobile,
}: ScrollCameraControllerProps) {
  // Hero isometric perspective: nicely framed, not too far or steep
  const currentPosRef = useRef(new THREE.Vector3(0, 11.2, 16.5));
  const currentLookAtRef = useRef(new THREE.Vector3(0, 0.6, 0.8));
  const desiredPosRef = useRef(new THREE.Vector3());
  const desiredLookAtRef = useRef(new THREE.Vector3());

  // Build smooth Catmull-Rom spline curves across all 5 Damietta regional camera waypoints
  const { posCurve, targetCurve } = useMemo(() => {
    const mobileDistMultiplier = isMobile ? 1.2 : 1.0;

    const camPoints = DAMIETTA_3D_REGIONS.map(
      (r) =>
        new THREE.Vector3(
          r.cameraPos[0] * mobileDistMultiplier,
          r.cameraPos[1] * mobileDistMultiplier,
          r.cameraPos[2] * mobileDistMultiplier,
        ),
    );
    const targetPoints = DAMIETTA_3D_REGIONS.map(
      (r) =>
        new THREE.Vector3(
          r.cameraTarget[0],
          r.cameraTarget[1],
          r.cameraTarget[2],
        ),
    );

    return {
      posCurve: new THREE.CatmullRomCurve3(camPoints, false, "centripetal"),
      targetCurve: new THREE.CatmullRomCurve3(
        targetPoints,
        false,
        "centripetal",
      ),
    };
  }, [isMobile]);

  useFrame((state, delta) => {
    const s = scrollState.current;
    if (!s) return;

    const desiredPos = desiredPosRef.current;
    const desiredLookAt = desiredLookAtRef.current;

    const p = THREE.MathUtils.clamp(s.progress, 0, 1);
    const distScale = isMobile ? 1.18 : 1.0;

    if (selectedPlaceWorldPos && p > 0.12 && p < 0.88) {
      // Focus smoothly on the selected 3D place pin
      const [px, , pz] = selectedPlaceWorldPos;
      desiredPos.set(
        px + 2.2 * distScale,
        3.8 * distScale,
        pz + 4.8 * distScale,
      );
      desiredLookAt.set(px, 0.7, pz);
    } else if (s.manualRegionId && p > 0.12 && p < 0.82) {
      // Focus on manually clicked region pill
      const region =
        DAMIETTA_3D_REGIONS.find((r) => r.id === s.manualRegionId) ||
        DAMIETTA_3D_REGIONS[0];
      desiredPos.set(
        region.cameraPos[0] * distScale,
        region.cameraPos[1] * distScale,
        region.cameraPos[2] * distScale,
      );
      desiredLookAt.set(
        region.cameraTarget[0],
        region.cameraTarget[1],
        region.cameraTarget[2],
      );
    } else if (p < 0.24) {
      // STAGE 01: Hero isometric perspective with subtle entrance approach
      const t1 = THREE.MathUtils.smoothstep(p / 0.24, 0, 1);
      const startPos = new THREE.Vector3(0, 11.2 * distScale, 16.5 * distScale);
      const firstRegionPos = posCurve.getPointAt(0);
      desiredPos.lerpVectors(startPos, firstRegionPos, t1);

      const startLook = new THREE.Vector3(0, 0.6, 0.8);
      const firstLook = targetCurve.getPointAt(0);
      desiredLookAt.lerpVectors(startLook, firstLook, t1);
    } else if (p <= 0.72) {
      // STAGE 02: Sweeping aerial tour across Damietta's real regions
      const tourU = THREE.MathUtils.clamp((p - 0.24) / 0.48, 0, 1);
      posCurve.getPointAt(tourU, desiredPos);
      targetCurve.getPointAt(tourU, desiredLookAt);
    } else {
      // STAGE 03: Ascend into cartographic top-down perspective for 3D-to-Real-Map handoff
      const handoffU = THREE.MathUtils.smoothstep((p - 0.72) / 0.28, 0, 1);
      const lastTourPos = posCurve.getPointAt(1);
      const lastTourLook = targetCurve.getPointAt(1);

      const cartographicPos = new THREE.Vector3(
        0,
        18.5 * distScale,
        3.2 * distScale,
      );
      const cartographicLook = new THREE.Vector3(0.5, 0, 0);

      desiredPos.lerpVectors(lastTourPos, cartographicPos, handoffU);
      desiredLookAt.lerpVectors(lastTourLook, cartographicLook, handoffU);
    }

    // Subtle pointer parallax on desktop
    if (!isMobile) {
      desiredPos.x += state.pointer.x * 0.45;
      desiredPos.y += state.pointer.y * 0.22;
    }

    // Smooth frame-rate independent damping
    const dampFactor = 4.2;
    currentPosRef.current.x = THREE.MathUtils.damp(
      currentPosRef.current.x,
      desiredPos.x,
      dampFactor,
      delta,
    );
    currentPosRef.current.y = THREE.MathUtils.damp(
      currentPosRef.current.y,
      desiredPos.y,
      dampFactor,
      delta,
    );
    currentPosRef.current.z = THREE.MathUtils.damp(
      currentPosRef.current.z,
      desiredPos.z,
      dampFactor,
      delta,
    );

    currentLookAtRef.current.x = THREE.MathUtils.damp(
      currentLookAtRef.current.x,
      desiredLookAt.x,
      dampFactor * 1.15,
      delta,
    );
    currentLookAtRef.current.y = THREE.MathUtils.damp(
      currentLookAtRef.current.y,
      desiredLookAt.y,
      dampFactor * 1.15,
      delta,
    );
    currentLookAtRef.current.z = THREE.MathUtils.damp(
      currentLookAtRef.current.z,
      desiredLookAt.z,
      dampFactor * 1.15,
      delta,
    );

    state.camera.position.copy(currentPosRef.current);
    state.camera.lookAt(currentLookAtRef.current);
  });

  return null;
}
