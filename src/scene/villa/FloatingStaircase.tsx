import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { getProceduralLibrary } from "../../procedural/textures";
import { telemetry, useExperienceStore } from "../../state/useExperienceStore";

export function FloatingStaircase() {
  const cutawayMode = useExperienceStore((s) => s.cutawayMode);
  const isBlueprint = cutawayMode === "blueprint";
  const textures = useMemo(() => getProceduralLibrary(), []);

  const ledMaterialsRef = useRef<Array<THREE.MeshStandardMaterial | null>>([]);
  const stairLightRef = useRef<THREE.PointLight>(null);

  const bullnoseTreadGeo = useMemo(() => new RoundedBoxGeometry(0.4, 0.095, 1.36, 3, 0.025), []);

  const treads = useMemo(() => {
    const count = 14;
    return Array.from({ length: count }, (_, i) => {
      const frac = i / (count - 1);
      return {
        x: THREE.MathUtils.lerp(-0.7, 4.1, frac),
        y: THREE.MathUtils.lerp(0.29, 3.92, frac),
      };
    });
  }, []);

  // Continuous Curved Tube Handrail sweeping from Ground Entry -> Slope -> Mezzanine Landing
  const handrailGeo = useMemo(() => {
    const pts = [
      new THREE.Vector3(-1.15, 1.05, 3.96),
      new THREE.Vector3(-0.7, 1.24, 3.96),
      new THREE.Vector3(1.7, 3.06, 3.96),
      new THREE.Vector3(4.1, 4.88, 3.96),
      new THREE.Vector3(4.65, 5.05, 3.96),
    ];
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.028, 12, false);
  }, []);

  useEffect(() => {
    return () => {
      bullnoseTreadGeo.dispose();
      handrailGeo.dispose();
    };
  }, [bullnoseTreadGeo, handrailGeo]);

  useFrame(() => {
    const nightWeight = THREE.MathUtils.smoothstep(telemetry.dayPhase, 0.45, 0.92);
    const intensity = 0.45 + nightWeight * 1.4;
    for (let i = 0; i < ledMaterialsRef.current.length; i++) {
      const m = ledMaterialsRef.current[i];
      if (m) m.emissiveIntensity = intensity;
    }
    if (stairLightRef.current) {
      stairLightRef.current.intensity = 10 + nightWeight * 28;
    }
  });

  return (
    <group>
      {treads.map((t, i) => (
        <group key={`tread-${i}`} position={[t.x, t.y, 4.65]}>
          {/* Bullnose Rounded Russian Oak Cantilevered Tread */}
          <mesh geometry={bullnoseTreadGeo} castShadow receiveShadow>
            <meshStandardMaterial
              map={textures.oak.map}
              normalMap={textures.oak.normalMap}
              normalScale={[0.55, 0.55]}
              roughnessMap={textures.oak.roughnessMap}
              color="#9a6e48"
              roughness={0.58}
              wireframe={isBlueprint}
            />
          </mesh>
          {/* Steel-Bronze Wall Anchor Bracket into Concrete Spine Wall */}
          <mesh position={[0, 0, 0.68]}>
            <boxGeometry args={[0.24, 0.14, 0.1]} />
            <meshStandardMaterial color="#232524" roughness={0.4} metalness={0.85} />
          </mesh>
          {/* Architectural Glass Standoff Clamp Pin on South Tread Edge */}
          <mesh position={[0, 0.01, -0.7]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.026, 0.026, 0.06, 16]} />
            <meshStandardMaterial color="#b8925a" roughness={0.28} metalness={0.9} />
          </mesh>
          {/* Warm Recessed Under-Tread LED Strip */}
          <mesh position={[0, -0.052, 0]}>
            <boxGeometry args={[0.34, 0.014, 1.24]} />
            <meshStandardMaterial
              ref={(el) => {
                ledMaterialsRef.current[i] = el;
              }}
              color="#ffe5be"
              emissive="#ffba68"
              emissiveIntensity={1.0}
            />
          </mesh>
        </group>
      ))}

      {/* Frameless Glass Balustrade along South Edge of Staircase */}
      {!isBlueprint && (
        <mesh position={[1.7, 2.55, 3.95]} rotation={[0, 0, Math.atan2(3.63, 4.8)]}>
          <boxGeometry args={[6.1, 1.05, 0.036]} />
          <meshPhysicalMaterial
            color="#d8e7e4"
            transparent
            opacity={0.2}
            roughness={0.12}
            clearcoat={0.25}
            depthWrite={false}
          />
        </mesh>
      )}
      {/* Continuous Seamless Curved Brushed-Bronze Tube Handrail */}
      <mesh geometry={handrailGeo} castShadow>
        <meshStandardMaterial color="#b8925a" roughness={0.26} metalness={0.9} />
      </mesh>

      <pointLight ref={stairLightRef} position={[1.7, 3.6, 4.65]} color="#ffd39e" intensity={14} distance={10} decay={2} />
    </group>
  );
}
