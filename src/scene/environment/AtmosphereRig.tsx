import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, Sky } from "@react-three/drei";
import type { Sky as SkyImpl } from "three-stdlib";
import { telemetry, useExperienceStore } from "../../state/useExperienceStore";
import { mapTimeModeToDayPhase } from "../../data/chapters";

interface DiurnalColors {
  skyBg: THREE.Color;
  fogColor: THREE.Color;
  sunColor: THREE.Color;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
}

export function AtmosphereRig() {
  const timeMode = useExperienceStore((s) => s.timeMode);
  const qualityPreset = useExperienceStore((s) => s.qualityPreset);
  const cutawayMode = useExperienceStore((s) => s.cutawayMode);
  const { scene } = useThree();

  const sunLightRef = useRef<THREE.DirectionalLight>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight>(null);
  const fillLightRef = useRef<THREE.DirectionalLight>(null);
  const skyRef = useRef<SkyImpl>(null);
  const skyPosRef = useRef(new THREE.Vector3(24, 16, -24));
  const lastShadowPhaseRef = useRef(-1);
  const lastShadowTimeRef = useRef(-1);

  const shadowSize =
    qualityPreset === "ultra" ? 4096 : qualityPreset === "eco" ? 1024 : 2048;

  // Freeze automatic per-frame shadow re-rendering; trigger updates only on phase/cutaway shifts
  useEffect(() => {
    const sun = sunLightRef.current;
    if (!sun) return;
    sun.shadow.autoUpdate = false;
    sun.shadow.needsUpdate = true;
    lastShadowPhaseRef.current = telemetry.dayPhase;
  }, [shadowSize, cutawayMode]);

  const colors = useMemo<DiurnalColors>(
    () => ({
      skyBg: new THREE.Color("#1a2623"),
      fogColor: new THREE.Color("#293733"),
      sunColor: new THREE.Color("#fff1dc"),
      hemiSky: new THREE.Color("#9ab7c4"),
      hemiGround: new THREE.Color("#2b3629"),
    }),
    []
  );

  const palette = useMemo(
    () => ({
      dawnSky: new THREE.Color("#28363c"),
      noonSky: new THREE.Color("#7399b0"),
      goldenSky: new THREE.Color("#422f2d"),
      twilightSky: new THREE.Color("#070c14"),

      dawnFog: new THREE.Color("#3b4948"),
      noonFog: new THREE.Color("#82a0a4"),
      goldenFog: new THREE.Color("#5a453c"),
      twilightFog: new THREE.Color("#0b121c"),

      dawnSun: new THREE.Color("#ffd0a3"),
      noonSun: new THREE.Color("#fff6e8"),
      goldenSun: new THREE.Color("#ff9d52"),
      twilightSun: new THREE.Color("#5c79b5"),

      dawnHemiSky: new THREE.Color("#8ea7b5"),
      noonHemiSky: new THREE.Color("#c0dae9"),
      goldenHemiSky: new THREE.Color("#f0b584"),
      twilightHemiSky: new THREE.Color("#263b66"),
    }),
    []
  );

  useFrame((state, delta) => {
    const targetPhase = mapTimeModeToDayPhase(timeMode, telemetry.scrollProgress);
    const dt = Math.min(delta, 0.05);
    telemetry.dayPhase = THREE.MathUtils.lerp(telemetry.dayPhase, targetPhase, 1 - Math.exp(-dt * 4.5));
    const p = telemetry.dayPhase;

    const elevationDeg =
      p < 0.38
        ? THREE.MathUtils.lerp(9, 50, p / 0.38)
        : p < 0.78
          ? THREE.MathUtils.lerp(50, 7, (p - 0.38) / 0.4)
          : THREE.MathUtils.lerp(7, -6, (p - 0.78) / 0.22);

    const azimuthDeg = THREE.MathUtils.lerp(115, 245, p);
    const phi = THREE.MathUtils.degToRad(90 - elevationDeg);
    const theta = THREE.MathUtils.degToRad(azimuthDeg);

    const sunDir = skyPosRef.current.setFromSphericalCoords(45, phi, theta);

    // Sync physical Sky dome shader with live sun arc
    if (skyRef.current && skyRef.current.material instanceof THREE.ShaderMaterial) {
      const uniforms = skyRef.current.material.uniforms;
      if (uniforms.sunPosition) uniforms.sunPosition.value.copy(sunDir);
      if (uniforms.turbidity) {
        uniforms.turbidity.value = p < 0.55 ? 4.4 : THREE.MathUtils.lerp(4.4, 8.8, (p - 0.55) / 0.45);
      }
      if (uniforms.rayleigh) {
        uniforms.rayleigh.value = p < 0.65 ? 1.5 : THREE.MathUtils.lerp(1.5, 2.6, (p - 0.65) / 0.35);
      }
    }

    if (p < 0.36) {
      const t = p / 0.36;
      colors.skyBg.copy(palette.dawnSky).lerp(palette.noonSky, t);
      colors.fogColor.copy(palette.dawnFog).lerp(palette.noonFog, t);
      colors.sunColor.copy(palette.dawnSun).lerp(palette.noonSun, t);
      colors.hemiSky.copy(palette.dawnHemiSky).lerp(palette.noonHemiSky, t);
    } else if (p < 0.72) {
      const t = (p - 0.36) / 0.36;
      colors.skyBg.copy(palette.noonSky).lerp(palette.goldenSky, t);
      colors.fogColor.copy(palette.noonFog).lerp(palette.goldenFog, t);
      colors.sunColor.copy(palette.noonSun).lerp(palette.goldenSun, t);
      colors.hemiSky.copy(palette.noonHemiSky).lerp(palette.goldenHemiSky, t);
    } else {
      const t = Math.min(1, (p - 0.72) / 0.28);
      colors.skyBg.copy(palette.goldenSky).lerp(palette.twilightSky, t);
      colors.fogColor.copy(palette.goldenFog).lerp(palette.twilightFog, t);
      colors.sunColor.copy(palette.goldenSun).lerp(palette.twilightSun, t);
      colors.hemiSky.copy(palette.goldenHemiSky).lerp(palette.twilightHemiSky, t);
    }

    const twilightGlow = THREE.MathUtils.smoothstep(p, 0.45, 0.88);
    const dawnGlow = 1 - THREE.MathUtils.smoothstep(p, 0.0, 0.28);
    telemetry.interiorWarmth = Math.max(0.18, Math.min(1.0, twilightGlow * 0.92 + dawnGlow * 0.36 + 0.14));

    if (sunLightRef.current) {
      sunLightRef.current.position.copy(sunDir);
      sunLightRef.current.color.copy(colors.sunColor);
      const dayStrength =
        p < 0.36
          ? THREE.MathUtils.lerp(1.55, 2.55, p / 0.36)
          : p < 0.74
            ? THREE.MathUtils.lerp(2.55, 1.85, (p - 0.36) / 0.38)
            : THREE.MathUtils.lerp(1.85, 0.38, (p - 0.74) / 0.26);
      sunLightRef.current.intensity = dayStrength;

      // Throttle shadow map re-rasterization to ~10Hz and ONLY when dayPhase meaningfully changed
      const nowSec = state.clock.elapsedTime;
      if (
        Math.abs(p - lastShadowPhaseRef.current) > 0.0025 &&
        nowSec - lastShadowTimeRef.current >= 0.1
      ) {
        sunLightRef.current.shadow.autoUpdate = false;
        sunLightRef.current.shadow.needsUpdate = true;
        lastShadowPhaseRef.current = p;
        lastShadowTimeRef.current = nowSec;
      }
    }

    if (hemiLightRef.current) {
      hemiLightRef.current.color.copy(colors.hemiSky);
      hemiLightRef.current.intensity = THREE.MathUtils.lerp(0.68, 0.32, THREE.MathUtils.smoothstep(p, 0.65, 0.98));
    }

    if (fillLightRef.current) {
      fillLightRef.current.intensity = THREE.MathUtils.lerp(0.45, 0.18, THREE.MathUtils.smoothstep(p, 0.65, 0.98));
    }

    scene.environmentIntensity = THREE.MathUtils.lerp(0.72, 0.26, THREE.MathUtils.smoothstep(p, 0.62, 0.96));

    if (scene.background instanceof THREE.Color) {
      scene.background.copy(colors.skyBg);
    }
    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.copy(colors.fogColor);
      scene.fog.density =
        THREE.MathUtils.lerp(0.0105, 0.008, THREE.MathUtils.smoothstep(p, 0.1, 0.45)) +
        THREE.MathUtils.smoothstep(p, 0.75, 1.0) * 0.0028;
    }
  });

  return (
    <>
      <color attach="background" args={["#1a2623"]} />
      <fogExp2 attach="fog" args={["#293733", 0.01]} />

      <Sky
        ref={skyRef}
        distance={450}
        sunPosition={[24, 16, -24]}
        turbidity={4.8}
        rayleigh={1.5}
        mieCoefficient={0.005}
        mieDirectionalG={0.82}
      />

      {/* Crisp 256px Procedural Architectural IBL */}
      <Environment resolution={256} frames={1}>
        <Lightformer
          form="rect"
          intensity={2.2}
          color="#fff4e0"
          position={[18, 22, -14]}
          rotation={[Math.PI / 4, -Math.PI / 4, 0]}
          scale={[22, 10, 1]}
        />
        <Lightformer
          form="ring"
          intensity={1.2}
          color="#9ac4d6"
          position={[0, 28, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[38, 38, 1]}
        />
        <Lightformer
          form="rect"
          intensity={0.8}
          color="#35523b"
          position={[-20, 4, -18]}
          rotation={[0, Math.PI / 2, 0]}
          scale={[30, 8, 1]}
        />
        <Lightformer
          form="rect"
          intensity={0.65}
          color="#ffd7a3"
          position={[0, 2, 14]}
          rotation={[0, Math.PI, 0]}
          scale={[18, 5, 1]}
        />
      </Environment>

      <hemisphereLight ref={hemiLightRef} args={["#9ab7c4", "#2b3629", 0.65]} />

      <directionalLight
        key={shadowSize}
        ref={sunLightRef}
        castShadow
        position={[24, 18, -22]}
        intensity={2.4}
        color="#fff1dc"
        shadow-mapSize={[shadowSize, shadowSize]}
        shadow-camera-left={-26}
        shadow-camera-right={26}
        shadow-camera-top={26}
        shadow-camera-bottom={-26}
        shadow-camera-near={1}
        shadow-camera-far={95}
        shadow-bias={-0.00012}
        shadow-normalBias={0.02}
      />

      <directionalLight position={[-20, 8, -26]} ref={fillLightRef} intensity={0.4} color="#8fb8cc" />
    </>
  );
}
