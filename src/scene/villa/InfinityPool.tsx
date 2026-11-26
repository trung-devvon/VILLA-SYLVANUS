import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { getProceduralLibrary } from "../../procedural/textures";
import { createPoolWaterMaterial } from "../../shaders/poolWaterShader";
import { createCausticsMaterial } from "../../shaders/causticsShader";
import { createFireMaterial } from "../../shaders/fireShader";
import { telemetry, useExperienceStore } from "../../state/useExperienceStore";
import {
  createCurvedLoungerGeo,
  createDecanterGeo,
  createSoftPillowGeo,
} from "./furniturePrimitives";

export function InfinityPool() {
  const cutawayMode = useExperienceStore((s) => s.cutawayMode);
  const isBlueprint = cutawayMode === "blueprint";
  const textures = useMemo(() => getProceduralLibrary(), []);

  const poolGeos = useMemo(() => {
    const curvedLounger = createCurvedLoungerGeo(0.76, 0.085);
    const loungerBase = new RoundedBoxGeometry(0.84, 0.08, 1.98, 3, 0.025);
    const banqSeat = new RoundedBoxGeometry(1.06, 0.12, 0.78, 4, 0.04);
    const banqBack = new RoundedBoxGeometry(1.04, 0.38, 0.16, 4, 0.04);
    const outdoorPillow = createSoftPillowGeo(0.42, 0.34, 0.15);
    const carafe = createDecanterGeo();
    return { curvedLounger, loungerBase, banqSeat, banqBack, outdoorPillow, carafe };
  }, []);

  const waterMat = useMemo(() => createPoolWaterMaterial(), []);
  const causticsMat = useMemo(() => createCausticsMaterial(), []);
  const shallowCausticsMat = useMemo(() => {
    const mat = createCausticsMaterial();
    mat.uniforms.uBoundsSize.value.set(3.5, 5.2);
    mat.uniforms.uCornerRadius.value = 0.85;
    return mat;
  }, []);
  const weirMat = useMemo(() => {
    const mat = createPoolWaterMaterial();
    mat.uniforms.uBoundsSize.value.set(16.9, 0.85);
    mat.uniforms.uDampEdges.value = 0.0;
    mat.uniforms.uWeirEdge.value = 0.0;
    return mat;
  }, []);
  const outdoorFireMat = useMemo(() => createFireMaterial(), []);

  useEffect(() => {
    return () => {
      Object.values(poolGeos).forEach((g) => g.dispose());
      waterMat.dispose();
      causticsMat.dispose();
      shallowCausticsMat.dispose();
      weirMat.dispose();
      outdoorFireMat.dispose();
    };
  }, [poolGeos, waterMat, causticsMat, shallowCausticsMat, weirMat, outdoorFireMat]);

  const poolLight1Ref = useRef<THREE.PointLight>(null);
  const poolLight2Ref = useRef<THREE.PointLight>(null);
  const fireLightRef = useRef<THREE.PointLight>(null);
  const poolLedStripRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const p = telemetry.dayPhase;
    const warmth = telemetry.interiorWarmth;

    waterMat.uniforms.uTime.value += delta;
    waterMat.uniforms.uWarmLed.value = warmth;
    causticsMat.uniforms.uTime.value += delta;
    causticsMat.uniforms.uWarmLed.value = warmth;
    const sunStrength = Math.max(0.15, 1.0 - THREE.MathUtils.smoothstep(p, 0.6, 0.98));
    causticsMat.uniforms.uSunStrength.value = sunStrength;
    shallowCausticsMat.uniforms.uTime.value += delta;
    shallowCausticsMat.uniforms.uWarmLed.value = warmth;
    shallowCausticsMat.uniforms.uSunStrength.value = sunStrength;

    weirMat.uniforms.uTime.value += delta * 1.8;
    weirMat.uniforms.uWarmLed.value = warmth;

    outdoorFireMat.uniforms.uTime.value += delta;
    outdoorFireMat.uniforms.uIntensity.value = 0.8 + warmth * 0.65;

    // Sky reflection tint on water
    const skyTint = waterMat.uniforms.uSkyColor.value as THREE.Color;
    if (p < 0.4) {
      skyTint.set("#8bb4c7");
    } else if (p < 0.72) {
      skyTint.set("#e2a574");
    } else {
      skyTint.set("#1c2e4a");
    }

    if (poolLight1Ref.current && poolLight2Ref.current) {
      const poolGlow = 8 + warmth * 38;
      poolLight1Ref.current.intensity = poolGlow;
      poolLight2Ref.current.intensity = poolGlow;
    }

    if (poolLedStripRef.current) {
      poolLedStripRef.current.emissiveIntensity = 0.28 + warmth * 0.72;
    }

    if (fireLightRef.current) {
      const flicker = Math.sin(t * 11.0) * 8 + Math.cos(t * 17.0) * 5;
      fireLightRef.current.intensity = (45 + warmth * 75) + flicker;
    }
  });

  // Pool water covers X in [-11.0, +6.0] (width 17m), Z in [-13.2, -7.8] (depth 5.4m), centered at (-2.5, -0.10, -10.5)
  // Teak deck panels wrap cleanly around pool cutout without overlapping water volume!
  return (
    <group>
      {/* ================= BURMESE TEAK POOL DECKS ================= */}
      {/* North Poolside Walkway (X in [-12.2, +11.6], Z in [-7.8, -6.12] — clean gap from interior floor) */}
      <mesh position={[-0.3, -0.125, -6.96]} receiveShadow>
        <boxGeometry args={[23.8, 0.24, 1.68]} />
        <meshStandardMaterial
          map={textures.teak.map}
          normalMap={textures.teak.normalMap}
          normalScale={[0.7, 0.7]}
          roughnessMap={textures.teak.roughnessMap}
          roughness={0.72}
          color="#a8764c"
          wireframe={isBlueprint}
        />
      </mesh>

      {/* West Pool Coping Edge (X in [-12.2, -11.0], Z in [-13.4, -7.8]) */}
      <mesh position={[-11.6, -0.12, -10.6]} receiveShadow>
        <boxGeometry args={[1.2, 0.24, 5.6]} />
        <meshStandardMaterial
          map={textures.teak.map}
          normalMap={textures.teak.normalMap}
          normalScale={[0.7, 0.7]}
          roughnessMap={textures.teak.roughnessMap}
          color="#a8764c"
          roughness={0.72}
          wireframe={isBlueprint}
        />
      </mesh>

      {/* East Fire-Pit Lounge Terrace (X in [+6.0, +11.6], Z in [-13.4, -7.8]) */}
      <mesh position={[8.8, -0.12, -10.6]} receiveShadow>
        <boxGeometry args={[5.6, 0.24, 5.6]} />
        <meshStandardMaterial
          map={textures.teak.map}
          normalMap={textures.teak.normalMap}
          normalScale={[0.7, 0.7]}
          roughnessMap={textures.teak.roughnessMap}
          color="#a8764c"
          roughness={0.72}
          wireframe={isBlueprint}
        />
      </mesh>

      {/* Deep Concrete Underbelly under Pool & Terrace overhanging the cliff */}
      <mesh position={[-0.3, -1.65, -10.4]} receiveShadow castShadow>
        <boxGeometry args={[23.6, 2.8, 7.0]} />
        <meshStandardMaterial
          map={textures.concrete.map}
          normalMap={textures.concrete.normalMap}
          normalScale={[0.75, 0.75]}
          roughnessMap={textures.concrete.roughnessMap}
          color="#4f5452"
          roughness={0.9}
          wireframe={isBlueprint}
        />
      </mesh>

      {/* ================= INFINITY POOL BASIN & MOSAIC ================= */}
      {/* Pool Floor at y = -1.52 */}
      <mesh position={[-2.5, -1.52, -10.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[17.0, 5.4]} />
        <meshStandardMaterial
          map={textures.mosaic.map}
          normalMap={textures.mosaic.normalMap}
          normalScale={[0.75, 0.75]}
          roughnessMap={textures.mosaic.roughnessMap}
          roughness={0.35}
        />
      </mesh>

      {/* Animated Caustics Layer projected slightly above Pool Floor */}
      <mesh position={[-2.5, -1.49, -10.5]} rotation={[-Math.PI / 2, 0, 0]} material={causticsMat}>
        <planeGeometry args={[16.8, 5.2]} />
      </mesh>

      {/* Pool Inner Perimeter Walls */}
      <mesh position={[-2.5, -0.8, -7.82]} receiveShadow>
        <boxGeometry args={[17.0, 1.44, 0.08]} />
        <meshStandardMaterial map={textures.mosaic.map} roughness={0.35} />
      </mesh>
      <mesh position={[-10.98, -0.8, -10.5]} receiveShadow>
        <boxGeometry args={[0.08, 1.44, 5.4]} />
        <meshStandardMaterial map={textures.mosaic.map} roughness={0.35} />
      </mesh>
      <mesh position={[5.98, -0.8, -10.5]} receiveShadow>
        <boxGeometry args={[0.08, 1.44, 5.4]} />
        <meshStandardMaterial map={textures.mosaic.map} roughness={0.35} />
      </mesh>

      {/* Submerged Sunbathing Ledge (West Pool Shallow Zone X in [-11.0, -7.4], y = -0.38) */}
      <mesh position={[-9.2, -0.95, -10.5]} receiveShadow>
        <boxGeometry args={[3.6, 1.14, 5.36]} />
        <meshStandardMaterial map={textures.mosaic.map} roughness={0.35} />
      </mesh>
      <mesh position={[-9.2, -0.36, -10.5]} rotation={[-Math.PI / 2, 0, 0]} material={shallowCausticsMat}>
        <planeGeometry args={[3.5, 5.2]} />
      </mesh>

      {/* Submerged Entry Steps on East side */}
      {[0, 1, 2].map((s) => (
        <mesh key={`step-${s}`} position={[5.55 - s * 0.42, -0.36 - s * 0.34, -8.8]} receiveShadow>
          <boxGeometry args={[0.45, 0.32, 1.8]} />
          <meshStandardMaterial map={textures.mosaic.map} roughness={0.35} />
        </mesh>
      ))}

      {/* Two Ergonomic S-Curve Submerged Pool Loungers on Shallow Ledge */}
      {[-9.8, -8.3].map((lx, i) => (
        <group key={`sub-lounger-${i}`} position={[lx, -0.34, -10.6]}>
          <mesh geometry={poolGeos.curvedLounger} position={[0, 0.08, 0]} castShadow receiveShadow>
            <meshStandardMaterial map={textures.boucle.map} color="#ded7c9" roughness={0.86} />
          </mesh>
        </group>
      ))}

      {/* Infinity Edge South Weir Wall & Lower Catch Basin */}
      <mesh position={[-2.5, -0.78, -13.25]} receiveShadow>
        <boxGeometry args={[17.1, 1.38, 0.14]} />
        <meshStandardMaterial color="#1f2728" roughness={0.22} metalness={0.15} />
      </mesh>
      {/* Cascading sheet of water down the infinity weir */}
      <mesh position={[-2.5, -0.52, -13.34]} material={weirMat}>
        <planeGeometry args={[16.9, 0.85, 24, 4]} />
      </mesh>
      {/* Lower Catch Basin Trough */}
      <mesh position={[-2.5, -0.92, -13.65]} receiveShadow>
        <boxGeometry args={[17.3, 0.22, 0.85]} />
        <meshStandardMaterial color="#14191a" roughness={0.4} />
      </mesh>

      {/* Underwater Cove LED Strip recessed gently along North Pool Wall */}
      <mesh position={[-2.5, -0.34, -7.89]}>
        <boxGeometry args={[16.2, 0.032, 0.032]} />
        <meshStandardMaterial
          ref={poolLedStripRef}
          color="#8fe8f0"
          emissive="#4ad4df"
          emissiveIntensity={1.0}
        />
      </mesh>

      {/* Animated GLSL Water Surface */}
      <mesh
        position={[-2.5, -0.1, -10.5]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={waterMat}
      >
        <planeGeometry args={[17.0, 5.4, 72, 26]} />
      </mesh>

      {/* Soft Deep-Basin Underwater Pool Lights (recessed inward so teak corners stay smooth) */}
      <pointLight ref={poolLight1Ref} position={[-3.8, -0.96, -10.5]} color="#4cd6de" intensity={24} distance={10.5} decay={2} />
      <pointLight ref={poolLight2Ref} position={[2.2, -0.96, -10.5]} color="#4cd6de" intensity={24} distance={10.5} decay={2} />

      {/* ================= POOLSIDE ERGONOMIC S-CURVE TEAK SUN LOUNGERS ================= */}
      {[-4.8, -2.5].map((lx, idx) => (
        <group key={`deck-lounger-${idx}`} position={[lx, 0.01, -6.96]} rotation={[0, Math.PI, 0]}>
          {/* Teak Cradle Frame */}
          <mesh geometry={poolGeos.loungerBase} position={[0, 0.14, 0]} castShadow receiveShadow>
            <meshStandardMaterial map={textures.teak.map} normalMap={textures.teak.normalMap} roughness={0.65} color="#9e6d44" />
          </mesh>
          {/* S-Curve Ergonomic Mattress */}
          <mesh geometry={poolGeos.curvedLounger} position={[0, 0.17, 0]} castShadow receiveShadow>
            <meshStandardMaterial map={textures.boucle.map} normalMap={textures.boucle.normalMap} normalScale={[0.5, 0.5]} color="#ded7c9" roughness={0.92} />
          </mesh>
          {/* Capsule Bolster Head Pillow nestled cleanly on raised backrest (-Z) */}
          <mesh position={[0, 0.54, -0.74]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <capsuleGeometry args={[0.068, 0.4, 8, 16]} />
            <meshStandardMaterial color="#c4ad8f" roughness={0.88} />
          </mesh>
        </group>
      ))}
      {/* Travertine Side Table & Glass Carafe between Loungers */}
      <group position={[-3.65, 0.0, -6.96]}>
        <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.28, 0.24, 0.44, 28]} />
          <meshStandardMaterial map={textures.marble.map} normalMap={textures.marble.normalMap} roughness={0.4} color="#dad2c4" />
        </mesh>
        <mesh geometry={poolGeos.carafe} position={[0, 0.44, 0]}>
          <meshPhysicalMaterial color="#dce6e4" transparent opacity={0.44} roughness={0.05} clearcoat={1} />
        </mesh>
      </group>

      {/* ================= OUTDOOR FIRE PIT LOUNGE (X=8.7, Z=-9.6) ================= */}
      <group position={[8.7, 0.0, -10.5]}>
        {/* Circular Granite Hearth Ring */}
        <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[1.05, 1.15, 0.44, 36]} />
          <meshStandardMaterial color="#2a2d2c" roughness={0.78} metalness={0.1} />
        </mesh>
        {/* Glowing Ember Bed */}
        <mesh position={[0, 0.45, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.72, 24]} />
          <meshStandardMaterial color="#2a0d05" emissive="#ff5214" emissiveIntensity={1.6} roughness={0.9} />
        </mesh>
        {/* Crossed GLSL Fire Planes */}
        <mesh position={[0, 0.78, 0]} material={outdoorFireMat}>
          <planeGeometry args={[0.95, 0.85, 8, 8]} />
        </mesh>
        <mesh position={[0, 0.78, 0]} rotation={[0, Math.PI / 2, 0]} material={outdoorFireMat}>
          <planeGeometry args={[0.95, 0.85, 8, 8]} />
        </mesh>
        <pointLight ref={fireLightRef} position={[0, 1.0, 0]} color="#ff8a3d" intensity={70} distance={12} decay={2} />

        {/* Curved Built-in Teak & Rounded Linen Outdoor Banquette */}
        {[-0.85, -0.3, 0.25, 0.8, 1.35].map((ang, i) => {
          const r = 2.05;
          const bx = Math.sin(ang) * r;
          const bz = Math.cos(ang) * r;
          return (
            <group key={`banq-${i}`} position={[bx, 0, bz]} rotation={[0, ang, 0]}>
              <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
                <boxGeometry args={[1.1, 0.44, 0.82]} />
                <meshStandardMaterial map={textures.teak.map} normalMap={textures.teak.normalMap} color="#8f5d38" roughness={0.7} />
              </mesh>
              <mesh geometry={poolGeos.banqSeat} position={[0, 0.49, 0]} castShadow>
                <meshStandardMaterial map={textures.boucle.map} color="#dfd8cb" roughness={0.92} />
              </mesh>
              <mesh geometry={poolGeos.banqBack} position={[0, 0.74, 0.3]} castShadow>
                <meshStandardMaterial map={textures.boucle.map} color="#d6cfc1" roughness={0.92} />
              </mesh>
              {i % 2 === 0 && (
                <mesh geometry={poolGeos.outdoorPillow} position={[0.18, 0.68, 0.14]} rotation={[0.28, -0.18, 0]} castShadow>
                  <meshStandardMaterial map={textures.boucle.map} color={i === 0 ? "#8d583c" : "#58695a"} roughness={0.9} />
                </mesh>
              )}
            </group>
          );
        })}
      </group>
    </group>
  );
}
