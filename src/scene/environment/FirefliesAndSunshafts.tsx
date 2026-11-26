import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { createForestMistMaterial } from "../../shaders/forestMistShader";
import { telemetry } from "../../state/useExperienceStore";

export function FirefliesAndSunshafts() {
  const mistMat1 = useMemo(() => createForestMistMaterial(), []);
  const mistMat2 = useMemo(() => createForestMistMaterial(), []);

  const mistPalette = useMemo(
    () => ({
      dawn: new THREE.Color("#9fb4b0"),
      golden: new THREE.Color("#c99d7a"),
      night: new THREE.Color("#1a2738"),
    }),
    []
  );

  const particleMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uTwilight: { value: 0 },
      },
      vertexShader: /* glsl */ `
        attribute float aPhase;
        attribute float aSize;
        uniform float uTime;
        varying float vAlpha;

        void main() {
          vec3 pos = position;
          pos.y += sin(uTime * 0.65 + aPhase) * 0.55;
          pos.x += cos(uTime * 0.42 + aPhase * 1.3) * 0.7;
          pos.z += sin(uTime * 0.38 + aPhase * 0.7) * 0.7;

          vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
          gl_PointSize = aSize * (210.0 / max(1.0, -mvPosition.z));
          gl_Position = projectionMatrix * mvPosition;
          vAlpha = 0.35 + 0.65 * (0.5 + 0.5 * sin(uTime * 1.9 + aPhase * 3.1));
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTwilight;
        varying float vAlpha;

        void main() {
          float dist = length(gl_PointCoord - vec2(0.5));
          if (dist > 0.5) discard;
          float glow = pow(1.0 - dist * 2.0, 2.2);

          vec3 sunMote = vec3(1.0, 0.91, 0.72);
          vec3 firefly = vec3(0.82, 0.96, 0.46);
          vec3 col = mix(sunMote, firefly, uTwilight);

          gl_FragColor = vec4(col * (1.0 + uTwilight * 0.9), glow * vAlpha * (0.45 + uTwilight * 0.55));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });
  }, []);

  const particleGeo = useMemo(() => {
    const count = 320;
    const positions = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    const sizes = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const s1 = Math.sin(i * 12.9898) * 43758.5453;
      const r1 = s1 - Math.floor(s1);
      const s2 = Math.sin(i * 78.233 + 1.5) * 43758.5453;
      const r2 = s2 - Math.floor(s2);
      const s3 = Math.sin(i * 45.164 + 3.1) * 43758.5453;
      const r3 = s3 - Math.floor(s3);

      positions[i * 3] = (r1 - 0.5) * 62;
      positions[i * 3 + 1] = 0.6 + r2 * 9.5;
      positions[i * 3 + 2] = -36 + r3 * 48;

      phases[i] = r1 * Math.PI * 2;
      sizes[i] = 0.14 + r2 * 0.24;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
    geo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    return geo;
  }, []);

  const pointsRef = useRef<THREE.Points>(null);

  useEffect(() => {
    return () => {
      particleGeo.dispose();
      particleMaterial.dispose();
      mistMat1.dispose();
      mistMat2.dispose();
    };
  }, [particleGeo, particleMaterial, mistMat1, mistMat2]);

  useFrame((_, delta) => {
    const t = (particleMaterial.uniforms.uTime.value += delta);
    const p = telemetry.dayPhase;
    const twilight = THREE.MathUtils.smoothstep(p, 0.55, 0.95);
    particleMaterial.uniforms.uTwilight.value = twilight;

    mistMat1.uniforms.uTime.value = t;
    mistMat2.uniforms.uTime.value = t * 0.72 + 12.0;

    // Tint valley mist smoothly across dayPhase using pre-allocated palette colors
    const curMist = mistMat1.uniforms.uMistColor.value as THREE.Color;
    if (p < 0.65) {
      curMist.copy(mistPalette.dawn).lerp(mistPalette.golden, THREE.MathUtils.smoothstep(p, 0.35, 0.65));
    } else {
      curMist.copy(mistPalette.golden).lerp(mistPalette.night, THREE.MathUtils.smoothstep(p, 0.65, 0.95));
    }
    mistMat2.uniforms.uMistColor.value.copy(curMist);

    const mistAlpha = p < 0.35 ? 0.36 : p < 0.7 ? 0.22 : 0.34;
    mistMat1.uniforms.uOpacity.value = mistAlpha;
    mistMat2.uniforms.uOpacity.value = mistAlpha * 0.78;
  });

  return (
    <group>
      <points ref={pointsRef} geometry={particleGeo} material={particleMaterial} frustumCulled={false} />

      {/* Valley drifting mist sheets */}
      <mesh position={[0, -5.8, -33]} rotation={[-Math.PI / 2, 0, 0]} material={mistMat1}>
        <planeGeometry args={[125, 78, 1, 1]} />
      </mesh>
      <mesh position={[-8, -8.8, -42]} rotation={[-Math.PI / 2, 0, 0.2]} material={mistMat2}>
        <planeGeometry args={[145, 90, 1, 1]} />
      </mesh>
    </group>
  );
}
