"use client";

interface SceneLightingProps {
  isDark: boolean;
  isMobile: boolean;
}

export function SceneLighting({ isDark, isMobile }: SceneLightingProps) {
  const fogColor = isDark ? "#0d111a" : "#eef3fa";
  const skyColor = isDark ? "#3b82f6" : "#93c5fd";
  const groundColor = isDark ? "#0f172a" : "#cbd5e1";

  return (
    <>
      <color attach="background" args={[fogColor]} />
      <fog attach="fog" args={[fogColor, 22, 52]} />

      {/* Balanced hemisphere light for architectural facets */}
      <hemisphereLight
        args={[skyColor, groundColor, isDark ? 0.85 : 1.15]}
        position={[0, 25, 0]}
      />

      {/* Ambient base fill */}
      <ambientLight intensity={isDark ? 0.55 : 0.75} />

      {/* Primary Mediterranean key sun light */}
      <directionalLight
        position={[16, 26, 14]}
        intensity={isDark ? 1.85 : 2.1}
        color={isDark ? "#93c5fd" : "#fffbeb"}
        castShadow={!isMobile}
        shadow-mapSize-width={isMobile ? 512 : 1024}
        shadow-mapSize-height={isMobile ? 512 : 1024}
        shadow-camera-near={2}
        shadow-camera-far={60}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
        shadow-bias={-0.0005}
      />

      {/* Secondary coastal teal rim light from North-West */}
      <directionalLight
        position={[-18, 14, -16]}
        intensity={isDark ? 1.1 : 0.85}
        color="#74cbaa"
      />

      {/* Subtle warm point light over Central Damietta & Shata */}
      <pointLight
        position={[2.5, 4.5, 7.5]}
        intensity={isDark ? 2.2 : 1.1}
        distance={18}
        color="#38bdf8"
      />
    </>
  );
}

