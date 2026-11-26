import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import * as BufferGeometryUtils from "three/addons/utils/BufferGeometryUtils.js";
import { getProceduralLibrary } from "../../procedural/textures";
import { createPoolWaterMaterial } from "../../shaders/poolWaterShader";
import { telemetry } from "../../state/useExperienceStore";
import { createSoftPillowGeo } from "./furniturePrimitives";
import { roofElevation } from "./ArchitectureShell";

/**
 * Generates a realistic sinusoidal pleated curtain drapery mesh hanging from a ceiling pocket.
 */
function createPleatedCurtainGeo(
  width: number,
  height: number,
  pleats = 9,
  depth = 0.085
): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, height, pleats * 5, 6);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const u = (x + width * 0.5) / width;
    const v = 0.5 - y / height; // 0 at top -> 1 at floor
    const fold = Math.sin(u * pleats * Math.PI * 2) * depth * (0.45 + 0.55 * v);
    const flare = (Math.sin(u * Math.PI * 3) * 0.025) * v;
    pos.setZ(i, fold + flare);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates crossed arched foliage cards for architectural balcony planters (zero cotton-ball blobs).
 */
function createPlanterShrubGeo(): THREE.BufferGeometry {
  const planes: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 6; i++) {
    const yaw = (i / 6) * Math.PI;
    const tilt = 0.25 + (i % 2) * 0.22;
    const card = new THREE.PlaneGeometry(0.46, 0.44, 2, 2);
    const pos = card.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < pos.count; k++) {
      const px = pos.getX(k);
      const py = pos.getY(k);
      pos.setZ(k, -0.06 * (px * px * 4 + (py + 0.1) * 0.5));
    }
    card.translate(0, 0.2, 0);
    card.rotateX(tilt);
    card.rotateY(yaw);
    card.computeVertexNormals();
    planes.push(card);
  }
  const merged = BufferGeometryUtils.mergeGeometries(planes);
  planes.forEach((p) => p.dispose());
  return merged;
}

export function MasterSuiteAndSpa() {
  const textures = useMemo(() => getProceduralLibrary(), []);

  const tubWaterMat = useMemo(() => {
    const mat = createPoolWaterMaterial();
    mat.uniforms.uDeepColor.value.set("#113438");
    mat.uniforms.uShallowColor.value.set("#235b61");
    mat.uniforms.uOpacity.value = 0.65;
    if (mat.uniforms.uBoundsSize) mat.uniforms.uBoundsSize.value.set(1.24, 1.24);
    if (mat.uniforms.uCornerRadius) mat.uniforms.uCornerRadius.value = 0.62;
    if (mat.uniforms.uDampEdges) mat.uniforms.uDampEdges.value = 0.0;
    return mat;
  }, []);

  const masterLightRef = useRef<THREE.PointLight>(null);
  const spaLightRef = useRef<THREE.PointLight>(null);
  const lamp1Ref = useRef<THREE.MeshStandardMaterial>(null);
  const lamp2Ref = useRef<THREE.MeshStandardMaterial>(null);
  const mirrorHaloRef = useRef<THREE.MeshStandardMaterial>(null);
  const vanityMirrorHaloRef = useRef<THREE.MeshStandardMaterial>(null);
  const wardrobeLedMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const headboardGlowMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const balconyCandleRef = useRef<THREE.MeshStandardMaterial>(null);
  const slatInstRef = useRef<THREE.InstancedMesh>(null);

  // Plush rounded & organically sculpted furniture + architectural drapery geometries
  const suiteGeos = useMemo(() => {
    const mattress = new RoundedBoxGeometry(2.04, 0.24, 2.12, 4, 0.06);
    const duvet = new RoundedBoxGeometry(2.12, 0.16, 1.56, 4, 0.055);
    const throwBlanket = new RoundedBoxGeometry(2.14, 0.11, 0.56, 3, 0.04);
    const benchCushion = new RoundedBoxGeometry(1.62, 0.14, 0.46, 3, 0.045);
    const kingPillow = createSoftPillowGeo(0.82, 0.18, 0.44);
    const accentPillow = createSoftPillowGeo(0.62, 0.16, 0.36);
    const chairSeat = new RoundedBoxGeometry(0.68, 0.14, 0.68, 4, 0.045);
    const chairBack = new RoundedBoxGeometry(0.66, 0.42, 0.14, 4, 0.045);
    const deskChairSeat = new RoundedBoxGeometry(0.56, 0.12, 0.54, 4, 0.045);
    const deskChairBack = new RoundedBoxGeometry(0.56, 0.36, 0.11, 4, 0.045);
    const slat3D = new THREE.BoxGeometry(0.05, 2.65, 0.045);
    const sheerCurtainL = createPleatedCurtainGeo(1.75, 4.15, 10, 0.055);
    const sheerCurtainR = createPleatedCurtainGeo(1.15, 4.05, 7, 0.055);
    const blackoutDrapeL = createPleatedCurtainGeo(1.2, 4.15, 7, 0.09);
    const blackoutDrapeR = createPleatedCurtainGeo(0.85, 4.05, 5, 0.09);
    const planterShrub = createPlanterShrubGeo();

    return {
      mattress,
      duvet,
      throwBlanket,
      benchCushion,
      kingPillow,
      accentPillow,
      chairSeat,
      chairBack,
      deskChairSeat,
      deskChairBack,
      slat3D,
      sheerCurtainL,
      sheerCurtainR,
      blackoutDrapeL,
      blackoutDrapeR,
      planterShrub,
    };
  }, []);

  // Carved Monolithic Stone Soaking Tub via LatheGeometry profile
  const tubGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.55, 0.0),
      new THREE.Vector2(0.72, 0.14),
      new THREE.Vector2(0.78, 0.54),
      new THREE.Vector2(0.7, 0.56),
      new THREE.Vector2(0.64, 0.18),
      new THREE.Vector2(0.0, 0.12),
    ];
    const geo = new THREE.LatheGeometry(pts, 48);
    geo.scale(1.38, 1.0, 0.88);
    return geo;
  }, []);

  const suiteMaterials = useMemo(() => {
    const smokedGlass = new THREE.MeshPhysicalMaterial({
      color: "#1e2425",
      transparent: true,
      opacity: 0.38,
      roughness: 0.08,
      metalness: 0.12,
      clearcoat: 0.85,
      depthWrite: false,
    });
    const sheerFabric = new THREE.MeshStandardMaterial({
      color: "#ece6da",
      transparent: true,
      opacity: 0.58,
      roughness: 0.95,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const blackoutFabric = new THREE.MeshStandardMaterial({
      map: textures.boucle.map,
      normalMap: textures.boucle.normalMap,
      color: "#8f8373",
      roughness: 0.92,
      side: THREE.DoubleSide,
    });
    const shrubMat = new THREE.MeshStandardMaterial({
      map: textures.foliage.mapleBranch,
      alphaTest: 0.42,
      side: THREE.DoubleSide,
      color: "#43633c",
      roughness: 0.82,
    });
    return { smokedGlass, sheerFabric, blackoutFabric, shrubMat };
  }, [textures]);

  // 3D Headboard Vertical Oak Slats flanking stone center panel
  const slatMatrices = useMemo(() => {
    const dummy = new THREE.Object3D();
    const list: THREE.Matrix4[] = [];
    // Left flank (X in [-0.15, 1.08]) and Right flank (X in [4.12, 5.35]) at Z = -2.41
    for (let i = 0; i < 12; i++) {
      dummy.position.set(-0.12 + i * 0.11, 5.52, -2.41);
      dummy.updateMatrix();
      list.push(dummy.matrix.clone());
    }
    for (let i = 0; i < 12; i++) {
      dummy.position.set(4.12 + i * 0.11, 5.52, -2.41);
      dummy.updateMatrix();
      list.push(dummy.matrix.clone());
    }
    return list;
  }, []);

  useEffect(() => {
    if (!slatInstRef.current) return;
    slatMatrices.forEach((m, i) => slatInstRef.current!.setMatrixAt(i, m));
    slatInstRef.current.instanceMatrix.needsUpdate = true;
  }, [slatMatrices]);

  useEffect(() => {
    return () => {
      tubWaterMat.dispose();
      tubGeo.dispose();
      Object.values(suiteGeos).forEach((g) => g.dispose());
      Object.values(suiteMaterials).forEach((m) => m.dispose());
    };
  }, [tubWaterMat, tubGeo, suiteGeos, suiteMaterials]);

  useFrame((_, delta) => {
    const nightWeight = THREE.MathUtils.smoothstep(telemetry.dayPhase, 0.45, 0.92);
    const dawnWeight = 1 - THREE.MathUtils.smoothstep(telemetry.dayPhase, 0.0, 0.25);
    const softEvening = Math.max(nightWeight, dawnWeight * 0.45);

    tubWaterMat.uniforms.uTime.value += delta * 0.65;
    tubWaterMat.uniforms.uWarmLed.value = softEvening * 0.65;

    if (masterLightRef.current) masterLightRef.current.intensity = 6 + softEvening * 32;
    if (spaLightRef.current) spaLightRef.current.intensity = 7 + softEvening * 26;
    if (lamp1Ref.current) lamp1Ref.current.emissiveIntensity = 0.35 + softEvening * 0.85;
    if (lamp2Ref.current) lamp2Ref.current.emissiveIntensity = 0.35 + softEvening * 0.85;
    if (mirrorHaloRef.current) mirrorHaloRef.current.emissiveIntensity = 0.42 + softEvening * 0.88;
    if (vanityMirrorHaloRef.current) vanityMirrorHaloRef.current.emissiveIntensity = 0.45 + softEvening * 0.9;
    if (wardrobeLedMatRef.current) wardrobeLedMatRef.current.emissiveIntensity = 0.55 + softEvening * 1.15;
    if (headboardGlowMatRef.current) headboardGlowMatRef.current.emissiveIntensity = 0.38 + softEvening * 0.95;
    if (balconyCandleRef.current) balconyCandleRef.current.emissiveIntensity = 0.4 + softEvening * 1.3;
  });

  const leftCurtainTop = roofElevation(-0.1, -6.96) - 0.3;
  const rightCurtainTop = roofElevation(5.6, -6.96) - 0.3;

  return (
    <group>
      {/* ================= MASTER SUITE FLOORING & BORDERED RUG WITH FRINGE ================= */}
      <mesh position={[2.6, 4.17, -0.8]} receiveShadow>
        <boxGeometry args={[7.2, 0.03, 12.2]} />
        <meshStandardMaterial
          map={textures.oak.map}
          normalMap={textures.oak.normalMap}
          normalScale={[0.55, 0.55]}
          roughnessMap={textures.oak.roughnessMap}
          color="#a07853"
          roughness={0.64}
        />
      </mesh>
      {/* Master Sky Balcony Teak Decking (Z in [-8.6, -7.2]) */}
      <mesh position={[2.6, 4.175, -7.9]} receiveShadow>
        <boxGeometry args={[7.2, 0.035, 1.4]} />
        <meshStandardMaterial
          map={textures.teak.map}
          normalMap={textures.teak.normalMap}
          normalScale={[0.6, 0.6]}
          roughnessMap={textures.teak.roughnessMap}
          color="#9c6c45"
          roughness={0.7}
        />
      </mesh>
      {/* Slotted Bronze Balcony Linear Drainage Trench */}
      <mesh position={[2.6, 4.194, -8.48]} receiveShadow>
        <boxGeometry args={[6.9, 0.008, 0.075]} />
        <meshStandardMaterial color="#8f6e42" roughness={0.35} metalness={0.85} />
      </mesh>

      {/* Forest Spa Stone Flooring */}
      <mesh position={[8.35, 4.17, -1.6]} receiveShadow>
        <boxGeometry args={[4.3, 0.03, 13.8]} />
        <meshStandardMaterial
          map={textures.concrete.map}
          normalMap={textures.concrete.normalMap}
          normalScale={[0.45, 0.45]}
          color="#323735"
          roughness={0.5}
          metalness={0.08}
        />
      </mesh>

      {/* Woven Master Area Rug with Contrasting Border & Linen Edge Fringe */}
      <group position={[2.6, 4.202, -3.7]}>
        <mesh receiveShadow>
          <boxGeometry args={[4.36, 0.018, 3.76]} />
          <meshStandardMaterial map={textures.boucle.map} color="#8a7c68" roughness={0.96} />
        </mesh>
        <mesh position={[0, 0.006, 0]} receiveShadow>
          <boxGeometry args={[4.02, 0.022, 3.42]} />
          <meshStandardMaterial
            map={textures.boucle.map}
            normalMap={textures.boucle.normalMap}
            normalScale={[0.6, 0.6]}
            color="#cfc7b7"
            roughness={0.96}
          />
        </mesh>
        {/* Woven Tassel Fringe Strips on North & South Edges */}
        {[-1.93, 1.93].map((fz, fi) => (
          <mesh key={`fringe-${fi}`} position={[0, -0.004, fz]} receiveShadow>
            <boxGeometry args={[4.28, 0.008, 0.12]} />
            <meshStandardMaterial map={textures.boucle.map} color="#dcd3c2" roughness={0.98} />
          </mesh>
        ))}
      </group>

      {/* ================= 3D FLUTED SLAT + NATURAL STONE FEATURE HEADBOARD WALL ================= */}
      <group>
        {/* Acoustic Felt Backing Panel */}
        <mesh position={[2.6, 5.52, -2.45]} receiveShadow>
          <boxGeometry args={[5.65, 2.66, 0.05]} />
          <meshStandardMaterial color="#1f1e1c" roughness={0.95} />
        </mesh>
        {/* Central Natural Calacatta Stone Feature Slab */}
        <mesh position={[2.6, 5.52, -2.4]} castShadow receiveShadow>
          <boxGeometry args={[2.76, 2.48, 0.07]} />
          <meshStandardMaterial
            map={textures.marble.map}
            normalMap={textures.marble.normalMap}
            normalScale={[0.35, 0.35]}
            roughnessMap={textures.marble.roughnessMap}
            color="#dfd8cb"
            roughness={0.34}
          />
        </mesh>
        {/* Indirect Warm Backlit Stone Grazing Strip */}
        <mesh position={[2.6, 6.79, -2.41]}>
          <boxGeometry args={[2.8, 0.025, 0.03]} />
          <meshStandardMaterial ref={headboardGlowMatRef} color="#ffe3ba" emissive="#ffb966" emissiveIntensity={0.85} />
        </mesh>
        {/* 24 Vertical 3D Oak Fluted Slats */}
        <instancedMesh ref={slatInstRef} args={[suiteGeos.slat3D, undefined, slatMatrices.length]} castShadow receiveShadow>
          <meshStandardMaterial map={textures.oak.map} normalMap={textures.oak.normalMap} color="#8a5f3b" roughness={0.62} />
        </instancedMesh>
      </group>

      {/* ================= KING PLATFORM BED & PLUSH SCULPTED PILLOWS ================= */}
      <group position={[2.6, 4.22, -3.65]}>
        <mesh position={[0, 0.52, 1.18]} castShadow receiveShadow>
          <boxGeometry args={[3.8, 1.04, 0.16]} />
          <meshStandardMaterial map={textures.teak.map} normalMap={textures.teak.normalMap} normalScale={[0.5, 0.5]} color="#543722" roughness={0.68} />
        </mesh>
        <mesh position={[0, 0.5, 1.08]} castShadow receiveShadow>
          <boxGeometry args={[2.5, 0.85, 0.08]} />
          <meshStandardMaterial map={textures.boucle.map} normalMap={textures.boucle.normalMap} normalScale={[0.5, 0.5]} color="#cfc7b9" roughness={0.93} />
        </mesh>

        <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.28, 0.24, 2.32]} />
          <meshStandardMaterial map={textures.teak.map} normalMap={textures.teak.normalMap} color="#583a24" roughness={0.6} />
        </mesh>
        <mesh geometry={suiteGeos.mattress} position={[0, 0.34, 0]} castShadow receiveShadow>
          <meshStandardMaterial map={textures.boucle.map} normalMap={textures.boucle.normalMap} normalScale={[0.45, 0.45]} color="#d8d0c3" roughness={0.94} />
        </mesh>
        <mesh geometry={suiteGeos.duvet} position={[0, 0.42, -0.22]} castShadow receiveShadow>
          <meshStandardMaterial map={textures.boucle.map} normalMap={textures.boucle.normalMap} normalScale={[0.55, 0.55]} color="#cfc6b6" roughness={0.95} />
        </mesh>
        <mesh geometry={suiteGeos.throwBlanket} position={[0, 0.46, -0.68]} castShadow receiveShadow>
          <meshStandardMaterial map={textures.boucle.map} color="#825339" roughness={0.92} />
        </mesh>

        {[-0.52, 0.52].map((px, i) => (
          <group key={`pil-${i}`}>
            <mesh
              geometry={suiteGeos.kingPillow}
              position={[px, 0.53, 0.8]}
              rotation={[0.36, 0, 0]}
              castShadow
              receiveShadow
            >
              <meshStandardMaterial map={textures.boucle.map} normalMap={textures.boucle.normalMap} color="#dbd4c6" roughness={0.94} />
            </mesh>
            <mesh
              geometry={suiteGeos.accentPillow}
              position={[px, 0.53, 0.54]}
              rotation={[0.5, i === 0 ? 0.08 : -0.08, 0]}
              castShadow
              receiveShadow
            >
              <meshStandardMaterial map={textures.boucle.map} normalMap={textures.boucle.normalMap} color="#b59d82" roughness={0.92} />
            </mesh>
          </group>
        ))}

        {[-1.48, 1.48].map((nx, idx) => (
          <group key={`ns-${idx}`} position={[nx, 0.28, 0.82]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[0.56, 0.22, 0.44]} />
              <meshStandardMaterial map={textures.teak.map} normalMap={textures.teak.normalMap} color="#583a24" roughness={0.62} />
            </mesh>
            <mesh position={[0, 0.2, 0]}>
              <cylinderGeometry args={[0.045, 0.07, 0.18, 16]} />
              <meshStandardMaterial color="#b48e58" roughness={0.32} metalness={0.88} />
            </mesh>
            <mesh position={[0, 0.34, 0]}>
              <sphereGeometry args={[0.065, 14, 14]} />
              <meshStandardMaterial
                ref={idx === 0 ? lamp1Ref : lamp2Ref}
                color="#ffe5be"
                emissive="#ffbe73"
                emissiveIntensity={0.75}
                roughness={0.5}
              />
            </mesh>
            <mesh position={[0, 0.36, 0]} castShadow>
              <cylinderGeometry args={[0.135, 0.165, 0.2, 24, 1, true]} />
              <meshStandardMaterial
                color="#d8ccb8"
                emissive="#e6a862"
                emissiveIntensity={0.22}
                roughness={0.9}
                side={THREE.DoubleSide}
              />
            </mesh>
          </group>
        ))}

        <group position={[0, 0.2, -1.56]}>
          <mesh geometry={suiteGeos.benchCushion} position={[0, 0.14, 0]} castShadow receiveShadow>
            <meshStandardMaterial map={textures.boucle.map} normalMap={textures.boucle.normalMap} color="#cac1b2" roughness={0.92} />
          </mesh>
          {[-0.68, 0.68].map((lx) => (
            <mesh key={lx} position={[lx, -0.05, 0]} castShadow>
              <boxGeometry args={[0.06, 0.26, 0.38]} />
              <meshStandardMaterial color="#2a241f" roughness={0.45} metalness={0.7} />
            </mesh>
          ))}
        </group>
      </group>

      {/* ================= SMOKED-GLASS & BRONZE WARDROBE WITH SENSOR LEDS (NORTH WALL) ================= */}
      <group position={[2.6, 4.185, 4.95]}>
        {/* Walnut Carcass Back, Sides, Top & Plinth */}
        <mesh position={[0, 1.45, 0.32]} receiveShadow castShadow>
          <boxGeometry args={[4.4, 2.9, 0.06]} />
          <meshStandardMaterial map={textures.teak.map} normalMap={textures.teak.normalMap} color="#3b281b" roughness={0.68} />
        </mesh>
        <mesh position={[0, 0.05, 0]} receiveShadow>
          <boxGeometry args={[4.4, 0.1, 0.68]} />
          <meshStandardMaterial color="#1f1a17" roughness={0.7} />
        </mesh>
        <mesh position={[0, 2.86, 0]} castShadow>
          <boxGeometry args={[4.4, 0.08, 0.68]} />
          <meshStandardMaterial map={textures.teak.map} color="#47301f" roughness={0.64} />
        </mesh>
        {[-2.17, -0.72, 0.72, 2.17].map((vx) => (
          <mesh key={`wdiv-${vx}`} position={[vx, 1.45, 0]} castShadow>
            <boxGeometry args={[0.05, 2.82, 0.64]} />
            <meshStandardMaterial map={textures.teak.map} color="#47301f" roughness={0.64} />
          </mesh>
        ))}

        {/* Interior Shelves, Hanging Bronze Rods & Folded/Hung Attire */}
        {[0.55, 1.0, 2.28].map((sy) => (
          <mesh key={`wshelf-${sy}`} position={[0, sy, 0.02]}>
            <boxGeometry args={[4.3, 0.03, 0.56]} />
            <meshStandardMaterial map={textures.oak.map} color="#7d583a" roughness={0.65} />
          </mesh>
        ))}
        <mesh position={[0, 2.12, 0.02]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.015, 0.015, 4.28, 12]} />
          <meshStandardMaterial color="#c9a46c" roughness={0.28} metalness={0.9} />
        </mesh>
        {/* Hung Tailor Garments & Folded Cashmere Stacks */}
        {[-1.85, -1.55, -1.25, -0.35, -0.05, 0.25, 1.1, 1.4, 1.72].map((gx, gi) => (
          <mesh key={`garment-${gi}`} position={[gx, 1.62, 0.02]} castShadow>
            <boxGeometry args={[0.14, 0.92, 0.36]} />
            <meshStandardMaterial
              map={textures.boucle.map}
              color={gi % 3 === 0 ? "#2a2d2c" : gi % 3 === 1 ? "#cfc5b4" : "#6c523c"}
              roughness={0.88}
            />
          </mesh>
        ))}
        {[-1.55, 0.0, 1.45].map((sx, si) => (
          <mesh key={`stack-${si}`} position={[sx, 0.68, 0.04]} castShadow>
            <boxGeometry args={[0.42, 0.2, 0.34]} />
            <meshStandardMaterial map={textures.boucle.map} color={si === 1 ? "#b79f84" : "#dad2c4"} roughness={0.92} />
          </mesh>
        ))}

        {/* Interior Warm Motion-Sensor LED Strips */}
        {[-2.11, -0.66, 0.78, 2.11].map((lx, li) => (
          <mesh key={`wled-${li}`} position={[lx, 1.45, 0.26]}>
            <boxGeometry args={[0.024, 2.68, 0.02]} />
            <meshStandardMaterial
              ref={li === 0 ? wardrobeLedMatRef : undefined}
              color="#ffe5be"
              emissive="#ffb661"
              emissiveIntensity={1.1}
            />
          </mesh>
        ))}

        {/* Smoked-Glass Doors + Brushed Bronze Stiles & Tall Handles */}
        {[-1.45, 0, 1.45].map((dx, di) => (
          <group key={`wdoor-${di}`} position={[dx, 1.45, -0.33]}>
            <mesh material={suiteMaterials.smokedGlass}>
              <boxGeometry args={[1.4, 2.74, 0.022]} />
            </mesh>
            <mesh position={[0.64, 0, -0.022]}>
              <boxGeometry args={[0.02, 0.78, 0.028]} />
              <meshStandardMaterial color="#c49d64" roughness={0.28} metalness={0.9} />
            </mesh>
          </group>
        ))}
      </group>

      {/* ================= COMPACT DRESSING / WRITING DESK, VANITY MIRROR & ARMCHAIR ================= */}
      <group position={[4.75, 4.19, 1.45]} rotation={[0, -Math.PI / 2, 0]}>
        {/* Marble & Walnut Writing/Vanity Desk */}
        <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.48, 0.06, 0.56]} />
          <meshStandardMaterial map={textures.marble.map} normalMap={textures.marble.normalMap} color="#dfd8cb" roughness={0.34} />
        </mesh>
        <mesh position={[0, 0.63, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.42, 0.12, 0.52]} />
          <meshStandardMaterial map={textures.teak.map} color="#583a24" roughness={0.62} />
        </mesh>
        {[
          [-0.66, 0.3, -0.22],
          [0.66, 0.3, -0.22],
          [-0.66, 0.3, 0.22],
          [0.66, 0.3, 0.22],
        ].map(([lx, ly, lz], li) => (
          <mesh key={li} position={[lx, ly, lz]} castShadow>
            <cylinderGeometry args={[0.02, 0.014, 0.6, 10]} />
            <meshStandardMaterial color="#b48e58" roughness={0.28} metalness={0.9} />
          </mesh>
        ))}
        {/* Tabletop Illuminated Vanity Mirror */}
        <mesh position={[0, 0.85, 0.15]}>
          <cylinderGeometry args={[0.014, 0.075, 0.2, 16]} />
          <meshStandardMaterial color="#c49d64" roughness={0.28} metalness={0.9} />
        </mesh>
        <mesh position={[0, 1.12, 0.15]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.24, 0.24, 0.02, 28]} />
          <meshStandardMaterial color="#cad6d9" roughness={0.05} metalness={0.94} />
        </mesh>
        <mesh position={[0, 1.12, 0.145]}>
          <torusGeometry args={[0.245, 0.015, 8, 32]} />
          <meshStandardMaterial ref={vanityMirrorHaloRef} color="#ffe5be" emissive="#ffbd6b" emissiveIntensity={0.85} />
        </mesh>

        {/* Sculpted Upholstered Dressing Armchair */}
        <group position={[0, 0, -0.58]} rotation={[0, Math.PI, 0]}>
          {[
            [-0.22, 0.18, -0.2],
            [0.22, 0.18, -0.2],
            [-0.22, 0.18, 0.2],
            [0.22, 0.18, 0.2],
          ].map(([lx, ly, lz], li) => (
            <mesh key={li} position={[lx, ly, lz]} castShadow>
              <cylinderGeometry args={[0.02, 0.015, 0.36, 10]} />
              <meshStandardMaterial map={textures.teak.map} color="#583a24" roughness={0.62} />
            </mesh>
          ))}
          <mesh geometry={suiteGeos.deskChairSeat} position={[0, 0.38, 0]} castShadow receiveShadow>
            <meshStandardMaterial map={textures.boucle.map} color="#d6cebf" roughness={0.92} />
          </mesh>
          <mesh geometry={suiteGeos.deskChairBack} position={[0, 0.6, 0.22]} rotation={[-0.14, 0, 0]} castShadow>
            <meshStandardMaterial map={textures.boucle.map} color="#cfc6b6" roughness={0.92} />
          </mesh>
        </group>
      </group>

      {/* ================= FRAMED GALLERY WALL ARTWORK ON TIMBER PARTITION ================= */}
      <group position={[6.06, 5.65, 0.25]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh castShadow>
          <boxGeometry args={[1.65, 1.18, 0.05]} />
          <meshStandardMaterial color="#1f1c19" roughness={0.5} metalness={0.25} />
        </mesh>
        <mesh position={[0, 0, 0.03]}>
          <boxGeometry args={[1.5, 1.04, 0.02]} />
          <meshStandardMaterial color="#dfd8cb" roughness={0.9} />
        </mesh>
        <mesh position={[-0.18, 0.04, 0.045]}>
          <cylinderGeometry args={[0.32, 0.32, 0.018, 32]} />
          <meshStandardMaterial color="#b48a58" roughness={0.55} />
        </mesh>
        <mesh position={[0.25, -0.1, 0.045]}>
          <boxGeometry args={[0.42, 0.58, 0.016]} />
          <meshStandardMaterial color="#3c473e" roughness={0.78} />
        </mesh>
      </group>

      {/* ================= DUAL-LAYER SHEER & BLACKOUT CURTAINS IN RECESSED CEILING POCKET ================= */}
      {/* Recessed Ceiling Curtain Track Housing */}
      <mesh position={[2.6, Math.min(leftCurtainTop, rightCurtainTop) + 0.06, -6.96]}>
        <boxGeometry args={[7.15, 0.12, 0.22]} />
        <meshStandardMaterial color="#171918" roughness={0.6} />
      </mesh>
      {/* Left Stacked Curtains (X in [-0.9, +0.98], clear of 4m open doorway) */}
      <mesh
        geometry={suiteGeos.sheerCurtainL}
        material={suiteMaterials.sheerFabric}
        position={[0.05, 4.19 + (leftCurtainTop - 4.19) * 0.5, -6.94]}
      />
      <mesh
        geometry={suiteGeos.blackoutDrapeL}
        material={suiteMaterials.blackoutFabric}
        position={[-0.28, 4.19 + (leftCurtainTop - 4.19) * 0.5, -6.88]}
        castShadow
      />
      {/* Right Stacked Curtains (X in [5.02, 6.1]) */}
      <mesh
        geometry={suiteGeos.sheerCurtainR}
        material={suiteMaterials.sheerFabric}
        position={[5.55, 4.19 + (rightCurtainTop - 4.19) * 0.5, -6.94]}
      />
      <mesh
        geometry={suiteGeos.blackoutDrapeR}
        material={suiteMaterials.blackoutFabric}
        position={[5.72, 4.19 + (rightCurtainTop - 4.19) * 0.5, -6.88]}
        castShadow
      />

      {/* ================= DETAILED MASTER SKY BALCONY LOUNGE (Z in [-8.5, -7.2]) ================= */}
      {/* Woven Outdoor Area Rug */}
      <mesh position={[0.65, 4.196, -7.85]} receiveShadow>
        <boxGeometry args={[2.65, 0.012, 1.15]} />
        <meshStandardMaterial map={textures.boucle.map} color="#968a78" roughness={0.96} />
      </mesh>

      {/* Two Sculpted Rattan/Teak Balcony Armchairs */}
      {[
        { pos: [-0.25, 4.2, -7.85] as [number, number, number], rot: 0.55 },
        { pos: [1.55, 4.2, -7.95] as [number, number, number], rot: -0.48 },
      ].map((ch, idx) => (
        <group key={`balc-chair-${idx}`} position={ch.pos} rotation={[0, ch.rot, 0]}>
          {[
            [-0.28, 0.16, -0.26],
            [0.28, 0.16, -0.26],
            [-0.28, 0.16, 0.26],
            [0.28, 0.16, 0.26],
          ].map(([lx, ly, lz], li) => (
            <mesh key={li} position={[lx, ly, lz]} castShadow>
              <cylinderGeometry args={[0.025, 0.02, 0.32, 10]} />
              <meshStandardMaterial map={textures.teak.map} color="#583a24" roughness={0.65} />
            </mesh>
          ))}
          {/* Teak Armrest Rails */}
          {[-0.34, 0.34].map((ax, ai) => (
            <group key={`arm-${ai}`} position={[ax, 0.45, 0]}>
              <mesh position={[0, 0.08, 0]} castShadow>
                <boxGeometry args={[0.045, 0.035, 0.62]} />
                <meshStandardMaterial map={textures.teak.map} color="#68452c" roughness={0.58} />
              </mesh>
              <mesh position={[0, -0.04, -0.25]} castShadow>
                <cylinderGeometry args={[0.016, 0.016, 0.22, 8]} />
                <meshStandardMaterial map={textures.teak.map} color="#68452c" roughness={0.58} />
              </mesh>
            </group>
          ))}
          <mesh geometry={suiteGeos.chairSeat} position={[0, 0.34, 0]} castShadow receiveShadow>
            <meshStandardMaterial map={textures.boucle.map} color="#764930" roughness={0.78} />
          </mesh>
          <mesh geometry={suiteGeos.chairBack} position={[0, 0.58, 0.26]} rotation={[-0.18, 0, 0]} castShadow>
            <meshStandardMaterial map={textures.boucle.map} color="#764930" roughness={0.78} />
          </mesh>
        </group>
      ))}

      {/* Round Travertine Bistro Table + Espresso Cups + Warm Glass Lantern */}
      <group position={[0.65, 4.2, -7.78]}>
        <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.08, 0.16, 0.48, 20]} />
          <meshStandardMaterial map={textures.marble.map} color="#dad2c5" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.49, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.34, 0.34, 0.04, 28]} />
          <meshStandardMaterial map={textures.marble.map} normalMap={textures.marble.normalMap} color="#dfd8cb" roughness={0.34} />
        </mesh>
        <mesh position={[0.08, 0.61, 0]}>
          <cylinderGeometry args={[0.06, 0.065, 0.18, 16]} />
          <meshPhysicalMaterial color="#e8eceb" transparent opacity={0.38} roughness={0.1} depthWrite={false} />
        </mesh>
        <mesh position={[0.08, 0.56, 0]}>
          <sphereGeometry args={[0.025, 10, 10]} />
          <meshStandardMaterial ref={balconyCandleRef} color="#ffdf9a" emissive="#ff9f38" emissiveIntensity={1.1} />
        </mesh>
        <mesh position={[-0.11, 0.54, 0.08]} castShadow>
          <cylinderGeometry args={[0.036, 0.028, 0.06, 14]} />
          <meshStandardMaterial color="#2a2d2b" roughness={0.4} />
        </mesh>
      </group>

      {/* Architectural Balcony Botanical Planters with Crossed Alpha-Cutout Foliage Cards */}
      {[4.55, 5.65].map((px, idx) => (
        <group key={`bplant-${idx}`} position={[px, 4.2, -8.15]}>
          <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.85, 0.48, 0.52]} />
            <meshStandardMaterial map={textures.concrete.map} color="#343836" roughness={0.85} />
          </mesh>
          <mesh position={[-0.14, 0.48, 0]} geometry={suiteGeos.planterShrub} material={suiteMaterials.shrubMat} castShadow />
          <mesh position={[0.16, 0.48, 0.04]} rotation={[0, 1.1, 0]} scale={[0.9, 1.15, 0.9]} geometry={suiteGeos.planterShrub} material={suiteMaterials.shrubMat} castShadow />
        </group>
      ))}

      <pointLight ref={masterLightRef} position={[2.6, 6.7, -3.5]} color="#ffd59f" intensity={18} distance={14} decay={2} />

      {/* ================= FOREST SPA EN-SUITE (X in [6.4, 10.4]) ================= */}
      <group position={[8.4, 4.19, -6.3]} rotation={[0, -0.45, 0]}>
        <mesh geometry={tubGeo} castShadow receiveShadow>
          <meshStandardMaterial
            map={textures.marble.map}
            normalMap={textures.marble.normalMap}
            normalScale={[0.4, 0.4]}
            roughnessMap={textures.marble.roughnessMap}
            roughness={0.32}
            metalness={0.04}
            color="#d4cdc1"
          />
        </mesh>
        <mesh position={[0, 0.44, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.25, 0.8, 1]} material={tubWaterMat}>
          <circleGeometry args={[0.62, 32]} />
        </mesh>
        <mesh position={[-1.08, 0.48, 0]}>
          <cylinderGeometry args={[0.024, 0.03, 0.96, 12]} />
          <meshStandardMaterial color="#c9a46c" roughness={0.25} metalness={0.92} />
        </mesh>
        <mesh position={[-0.92, 0.94, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.016, 0.016, 0.34, 10]} />
          <meshStandardMaterial color="#c9a46c" roughness={0.25} metalness={0.92} />
        </mesh>
        <mesh position={[0.15, 0.56, 0]} castShadow>
          <boxGeometry args={[0.24, 0.03, 1.15]} />
          <meshStandardMaterial map={textures.teak.map} normalMap={textures.teak.normalMap} color="#8a5a36" roughness={0.62} />
        </mesh>
      </group>

      {/* Floating Double Stone Vanity + Backlit Circular Mirrors */}
      <group position={[6.64, 4.19, 0.55]}>
        <mesh position={[0, 0.65, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.62, 0.44, 2.5]} />
          <meshStandardMaterial map={textures.teak.map} normalMap={textures.teak.normalMap} color="#583a24" roughness={0.62} />
        </mesh>
        <mesh position={[0, 0.9, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.66, 0.06, 2.56]} />
          <meshStandardMaterial map={textures.marble.map} normalMap={textures.marble.normalMap} color="#dbd4c7" roughness={0.34} />
        </mesh>
        {[-0.68, 0.68].map((vz, idx) => (
          <group key={`vanity-${idx}`} position={[0, 0.95, vz]}>
            <mesh position={[0.05, 0.07, 0]} castShadow>
              <cylinderGeometry args={[0.22, 0.16, 0.14, 24]} />
              <meshStandardMaterial map={textures.marble.map} color="#ded7ca" roughness={0.3} />
            </mesh>
            <mesh position={[-0.31, 0.85, 0]} rotation={[0, Math.PI / 2, 0]}>
              <cylinderGeometry args={[0.44, 0.44, 0.03, 32]} />
              <meshStandardMaterial color="#cad6d9" roughness={0.06} metalness={0.94} />
            </mesh>
            <mesh position={[-0.3, 0.85, 0]} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[0.45, 0.022, 10, 36]} />
              <meshStandardMaterial
                ref={idx === 0 ? mirrorHaloRef : undefined}
                color="#ffe5be"
                emissive="#ffbd6b"
                emissiveIntensity={0.85}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* Walk-in Rain Shower Glass Divider */}
      <mesh position={[8.6, 5.45, 2.4]}>
        <boxGeometry args={[3.4, 2.5, 0.05]} />
        <meshPhysicalMaterial color="#cfe2df" transparent opacity={0.2} roughness={0.06} clearcoat={1} depthWrite={false} />
      </mesh>
      <mesh position={[8.6, 6.75, 3.6]}>
        <cylinderGeometry args={[0.24, 0.24, 0.04, 24]} />
        <meshStandardMaterial color="#c9a46c" roughness={0.25} metalness={0.9} />
      </mesh>

      <pointLight ref={spaLightRef} position={[8.4, 6.6, -4.5]} color="#ffd9a8" intensity={16} distance={12} decay={2} />
    </group>
  );
}
