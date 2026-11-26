import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import * as BufferGeometryUtils from "three/addons/utils/BufferGeometryUtils.js";
import { getProceduralLibrary } from "../../procedural/textures";
import { createFireMaterial } from "../../shaders/fireShader";
import { telemetry } from "../../state/useExperienceStore";
import {
  createBentwoodBackrestGeo,
  createCeramicAmphoraGeo,
  createFlutedColumnGeo,
  createSoftPillowGeo,
} from "./furniturePrimitives";

export function GreatRoomLiving() {
  const textures = useMemo(() => getProceduralLibrary(), []);
  const hearthFireMat = useMemo(() => createFireMaterial(), []);

  const hearthLightRef = useRef<THREE.PointLight>(null);
  const chandelierLightRef = useRef<THREE.PointLight>(null);
  const bulbMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const pictureLightRef = useRef<THREE.MeshStandardMaterial>(null);
  const credenzaLampRef = useRef<THREE.MeshStandardMaterial>(null);

  const geos = useMemo(() => {
    const sofaBase = new RoundedBoxGeometry(4.14, 0.24, 1.06, 4, 0.055);
    const sofaSeat = new RoundedBoxGeometry(0.92, 0.16, 0.96, 4, 0.055);
    const sofaBack = new RoundedBoxGeometry(4.12, 0.48, 0.24, 4, 0.065);
    const chaiseBase = new RoundedBoxGeometry(1.04, 0.24, 1.76, 4, 0.055);
    const chaiseSeat = new RoundedBoxGeometry(0.96, 0.16, 1.66, 4, 0.055);
    const chaiseBack = new RoundedBoxGeometry(0.24, 0.48, 1.74, 4, 0.065);
    const throwBlanket = new RoundedBoxGeometry(0.98, 0.07, 0.68, 3, 0.028);
    const throwPillow = createSoftPillowGeo(0.45, 0.36, 0.16);
    const chairShell = createBentwoodBackrestGeo(0.39, 0.055, 0.42, Math.PI * 1.02);
    const chairSeat = new RoundedBoxGeometry(0.68, 0.16, 0.64, 4, 0.055);
    const flutedLeg = createFlutedColumnGeo(0.24, 0.34, 18);
    const amphora = createCeramicAmphoraGeo(1.0);
    const credenzaBody = new RoundedBoxGeometry(3.6, 0.66, 0.56, 3, 0.03);
    // Multi-branch indoor olive tree canopy built from curved alpha-cutout branch cards (no blobs!)
    const oliveCardParts: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 9; i++) {
      const yaw = (i / 9) * Math.PI * 2;
      const tierY = 1.72 + (i % 3) * 0.24;
      const tilt = 0.45 + (i % 2) * 0.35;
      const card = new THREE.PlaneGeometry(0.65, 0.62, 2, 2);
      const pos = card.attributes.position as THREE.BufferAttribute;
      for (let k = 0; k < pos.count; k++) {
        pos.setZ(k, -0.08 * (pos.getX(k) * pos.getX(k) * 3));
      }
      card.translate(0, 0.28, 0);
      card.rotateX(tilt);
      card.rotateY(yaw);
      card.translate(Math.cos(yaw) * 0.14, tierY, Math.sin(yaw) * 0.14);
      card.computeVertexNormals();
      oliveCardParts.push(card);
    }
    const oliveCanopy = BufferGeometryUtils.mergeGeometries(oliveCardParts);
    oliveCardParts.forEach((p) => p.dispose());

    return {
      sofaBase,
      sofaSeat,
      sofaBack,
      chaiseBase,
      chaiseSeat,
      chaiseBack,
      throwBlanket,
      throwPillow,
      chairShell,
      chairSeat,
      flutedLeg,
      amphora,
      credenzaBody,
      oliveCanopy,
    };
  }, []);

  useEffect(() => {
    return () => {
      hearthFireMat.dispose();
      Object.values(geos).forEach((g) => g.dispose());
    };
  }, [hearthFireMat, geos]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const nightWeight = THREE.MathUtils.smoothstep(telemetry.dayPhase, 0.45, 0.92);
    const warmth = telemetry.interiorWarmth;

    hearthFireMat.uniforms.uTime.value += delta;
    hearthFireMat.uniforms.uIntensity.value = 0.85 + warmth * 0.6;

    if (hearthLightRef.current) {
      const flicker = Math.sin(t * 9.5) * 6 + Math.cos(t * 15.2) * 4;
      hearthLightRef.current.intensity = 34 + warmth * 62 + flicker;
    }

    if (chandelierLightRef.current) {
      chandelierLightRef.current.intensity = 14 + nightWeight * 65;
    }

    if (bulbMatRef.current) {
      bulbMatRef.current.emissiveIntensity = 0.45 + nightWeight * 0.9;
    }

    if (pictureLightRef.current) {
      pictureLightRef.current.emissiveIntensity = 0.45 + nightWeight * 0.85;
    }

    if (credenzaLampRef.current) {
      credenzaLampRef.current.emissiveIntensity = 0.4 + nightWeight * 0.85;
    }
  });

  return (
    <group>
      {/* ================= WOVEN WOOL AREA RUG (elevated cleanly to prevent Z-fighting) ================= */}
      <mesh position={[-4.8, 0.028, -1.4]} receiveShadow>
        <boxGeometry args={[5.8, 0.032, 4.6]} />
        <meshStandardMaterial
          map={textures.boucle.map}
          normalMap={textures.boucle.normalMap}
          normalScale={[0.65, 0.65]}
          roughness={0.95}
          color="#cfc7b9"
        />
      </mesh>

      {/* ================= BESPOKE CURVED BOUCLE L-SOFA ================= */}
      <group position={[-4.8, 0.045, 0.1]}>
        {/* Recessed Walnut Plinth Base */}
        <mesh position={[0, 0.045, 0.02]} castShadow>
          <boxGeometry args={[4.02, 0.07, 0.94]} />
          <meshStandardMaterial map={textures.teak.map} normalMap={textures.teak.normalMap} color="#583923" roughness={0.6} />
        </mesh>
        {/* Main Rounded Sofa Base */}
        <mesh geometry={geos.sofaBase} position={[0, 0.18, 0]} castShadow receiveShadow>
          <meshStandardMaterial map={textures.boucle.map} normalMap={textures.boucle.normalMap} normalScale={[0.55, 0.55]} color="#ddd6ca" roughness={0.93} />
        </mesh>
        {/* Plush Rounded Seat Cushions */}
        {[-1.42, -0.47, 0.47, 1.42].map((cx, i) => (
          <mesh key={`sc-${i}`} geometry={geos.sofaSeat} position={[cx, 0.34, -0.02]} castShadow receiveShadow>
            <meshStandardMaterial map={textures.boucle.map} normalMap={textures.boucle.normalMap} color="#e2dbd0" roughness={0.92} />
          </mesh>
        ))}
        {/* Curved Rounded Backrest */}
        <mesh geometry={geos.sofaBack} position={[0, 0.56, 0.42]} castShadow receiveShadow>
          <meshStandardMaterial map={textures.boucle.map} normalMap={textures.boucle.normalMap} color="#dad2c4" roughness={0.93} />
        </mesh>

        {/* Chaise / L-Wing facing Hearth (-X) */}
        <mesh geometry={geos.chaiseBase} position={[1.55, 0.18, -1.35]} castShadow receiveShadow>
          <meshStandardMaterial map={textures.boucle.map} normalMap={textures.boucle.normalMap} color="#ddd6ca" roughness={0.93} />
        </mesh>
        <mesh geometry={geos.chaiseSeat} position={[1.55, 0.34, -1.35]} castShadow receiveShadow>
          <meshStandardMaterial map={textures.boucle.map} normalMap={textures.boucle.normalMap} color="#e2dbd0" roughness={0.92} />
        </mesh>
        <mesh geometry={geos.chaiseBack} position={[1.98, 0.56, -1.35]} castShadow>
          <meshStandardMaterial map={textures.boucle.map} normalMap={textures.boucle.normalMap} color="#dad2c4" roughness={0.93} />
        </mesh>
        {/* Draped Cashmere Throw Blanket over Chaise Corner */}
        <mesh geometry={geos.throwBlanket} position={[1.55, 0.42, -1.92]} rotation={[0.14, 0, 0]} castShadow>
          <meshStandardMaterial map={textures.boucle.map} color="#8c5a3e" roughness={0.92} />
        </mesh>

        {/* Seamless Organically Sculpted Throw Pillows */}
        <mesh geometry={geos.throwPillow} position={[-1.55, 0.54, 0.2]} rotation={[0.28, 0.22, 0.12]} castShadow>
          <meshStandardMaterial map={textures.boucle.map} color="#8d583c" roughness={0.9} />
        </mesh>
        <mesh geometry={geos.throwPillow} position={[0.45, 0.54, 0.2]} rotation={[0.25, -0.18, -0.08]} castShadow>
          <meshStandardMaterial map={textures.boucle.map} color="#58695a" roughness={0.9} />
        </mesh>
        <mesh geometry={geos.throwPillow} position={[1.68, 0.54, -1.42]} rotation={[0.12, -1.42, 0.2]} castShadow>
          <meshStandardMaterial map={textures.boucle.map} color="#b98a5b" roughness={0.9} />
        </mesh>
      </group>

      {/* ================= CURVED BENTWOOD & COGNAC ACCENT LOUNGE CHAIRS ================= */}
      {[
        { pos: [-2.4, 0.045, -2.7] as [number, number, number], rot: -2.45 },
        { pos: [-6.4, 0.045, -3.1] as [number, number, number], rot: 2.35 },
      ].map((chair, idx) => (
        <group key={`lchair-${idx}`} position={chair.pos} rotation={[0, chair.rot, 0]}>
          {/* 4 Tapered Walnut Legs + Brass Ferrules */}
          {[
            [-0.28, 0.14, -0.24],
            [0.28, 0.14, -0.24],
            [-0.28, 0.14, 0.24],
            [0.28, 0.14, 0.24],
          ].map(([lx, ly, lz], li) => (
            <group key={li} position={[lx, ly, lz]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.025, 0.018, 0.28, 10]} />
                <meshStandardMaterial map={textures.teak.map} color="#543620" roughness={0.62} />
              </mesh>
              <mesh position={[0, -0.12, 0]}>
                <cylinderGeometry args={[0.019, 0.017, 0.045, 10]} />
                <meshStandardMaterial color="#c49d64" roughness={0.28} metalness={0.9} />
              </mesh>
            </group>
          ))}
          {/* Curved Rounded Seat Cushion */}
          <mesh geometry={geos.chairSeat} position={[0, 0.32, -0.02]} castShadow receiveShadow>
            <meshStandardMaterial map={textures.boucle.map} color="#76452b" roughness={0.74} />
          </mesh>
          {/* Bentwood Wrap-Around Shell Backrest */}
          <mesh geometry={geos.chairShell} position={[0, 0.56, 0.04]} castShadow>
            <meshStandardMaterial map={textures.teak.map} normalMap={textures.teak.normalMap} color="#633f25" roughness={0.55} />
          </mesh>
        </group>
      ))}

      {/* ================= FLUTED TRAVERTINE COFFEE TABLE & ART OBJECTS ================= */}
      <group position={[-4.7, 0.045, -1.85]}>
        {/* Dual Fluted Travertine Column Plinths */}
        <mesh geometry={geos.flutedLeg} position={[-0.48, 0.17, 0]} castShadow receiveShadow>
          <meshStandardMaterial map={textures.marble.map} normalMap={textures.marble.normalMap} color="#d6cfc2" roughness={0.52} />
        </mesh>
        <mesh geometry={geos.flutedLeg} position={[0.48, 0.17, 0]} castShadow receiveShadow>
          <meshStandardMaterial map={textures.marble.map} normalMap={textures.marble.normalMap} color="#d6cfc2" roughness={0.52} />
        </mesh>
        {/* Beveled Oval Stone Tabletop */}
        <mesh position={[0, 0.37, 0]} scale={[1.4, 1, 0.85]} castShadow receiveShadow>
          <cylinderGeometry args={[0.78, 0.76, 0.065, 48]} />
          <meshStandardMaterial
            map={textures.marble.map}
            normalMap={textures.marble.normalMap}
            normalScale={[0.35, 0.35]}
            roughnessMap={textures.marble.roughnessMap}
            roughness={0.34}
            color="#e2dcd0"
          />
        </mesh>

        {/* Open Architectural Monograph Book */}
        <group position={[-0.36, 0.42, 0.08]} rotation={[0, 0.22, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.42, 0.022, 0.3]} />
            <meshStandardMaterial color="#232624" roughness={0.75} />
          </mesh>
          <mesh position={[-0.1, 0.022, 0]} rotation={[0, 0, -0.09]} castShadow>
            <boxGeometry args={[0.19, 0.014, 0.27]} />
            <meshStandardMaterial color="#e5ded0" roughness={0.9} />
          </mesh>
          <mesh position={[0.1, 0.022, 0]} rotation={[0, 0, 0.09]} castShadow>
            <boxGeometry args={[0.19, 0.014, 0.27]} />
            <meshStandardMaterial color="#e5ded0" roughness={0.9} />
          </mesh>
        </group>

        {/* Sculpted Ceramic Amphora on Brass Tray */}
        <mesh position={[0.34, 0.41, -0.06]}>
          <cylinderGeometry args={[0.2, 0.19, 0.015, 28]} />
          <meshStandardMaterial color="#b9945d" roughness={0.28} metalness={0.88} />
        </mesh>
        <mesh geometry={geos.amphora} position={[0.34, 0.42, -0.06]} castShadow>
          <meshStandardMaterial color="#3c443f" roughness={0.62} />
        </mesh>
      </group>

      {/* ================= SUSPENDED STEEL HEARTH ================= */}
      <group position={[-8.0, 0.0, -1.6]}>
        <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.92, 0.98, 0.36, 40]} />
          <meshStandardMaterial color="#242726" roughness={0.78} metalness={0.08} />
        </mesh>
        <mesh position={[0, 0.38, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.52, 24]} />
          <meshStandardMaterial color="#1f0a04" emissive="#ff4c12" emissiveIntensity={1.35} />
        </mesh>
        <mesh position={[0.08, 0.44, 0.04]} rotation={[0.15, 0.6, 1.35]}>
          <cylinderGeometry args={[0.055, 0.065, 0.56, 8]} />
          <meshStandardMaterial color="#261913" roughness={0.95} />
        </mesh>
        <mesh position={[-0.08, 0.45, -0.05]} rotation={[-0.1, -0.5, 1.45]}>
          <cylinderGeometry args={[0.05, 0.06, 0.52, 8]} />
          <meshStandardMaterial color="#261913" roughness={0.95} />
        </mesh>
        <mesh position={[0, 0.72, 0]} material={hearthFireMat}>
          <planeGeometry args={[0.72, 0.72, 8, 8]} />
        </mesh>
        <mesh position={[0, 0.72, 0]} rotation={[0, Math.PI / 2, 0]} material={hearthFireMat}>
          <planeGeometry args={[0.72, 0.72, 8, 8]} />
        </mesh>
        <mesh position={[0, 1.55, 0]} castShadow>
          <cylinderGeometry args={[0.17, 0.76, 0.92, 36]} />
          <meshStandardMaterial color="#181a1a" roughness={0.45} metalness={0.78} />
        </mesh>
        <mesh position={[0, 4.95, 0]} castShadow>
          <cylinderGeometry args={[0.16, 0.16, 6.2, 24]} />
          <meshStandardMaterial color="#181a1a" roughness={0.45} metalness={0.78} />
        </mesh>
        <pointLight ref={hearthLightRef} position={[0, 0.88, 0]} color="#ff9345" intensity={58} distance={13} decay={2} />
      </group>

      {/* ================= ORBITAL BRASS & ALABASTER CHANDELIER ================= */}
      <group position={[-4.6, 5.15, -1.2]}>
        <mesh position={[0, 1.65, 0]}>
          <cylinderGeometry args={[0.018, 0.018, 3.3, 10]} />
          <meshStandardMaterial color="#b48e58" roughness={0.28} metalness={0.88} />
        </mesh>
        <mesh rotation={[Math.PI / 2 + 0.14, 0, 0]}>
          <torusGeometry args={[1.25, 0.026, 14, 64]} />
          <meshStandardMaterial color="#c9a46c" roughness={0.25} metalness={0.9} />
        </mesh>
        <mesh rotation={[Math.PI / 2 - 0.18, 0.25, 0]}>
          <torusGeometry args={[0.82, 0.022, 14, 56]} />
          <meshStandardMaterial color="#c9a46c" roughness={0.25} metalness={0.9} />
        </mesh>
        {[0, 1, 2, 3, 4, 5].map((idx) => {
          const a = (idx / 6) * Math.PI * 2;
          const r = idx % 2 === 0 ? 1.25 : 0.82;
          return (
            <mesh key={`globe-${idx}`} position={[Math.cos(a) * r, idx % 2 === 0 ? 0.08 : -0.06, Math.sin(a) * r]}>
              <sphereGeometry args={[0.095, 18, 18]} />
              <meshStandardMaterial
                ref={idx === 0 ? bulbMatRef : undefined}
                color="#fff1d6"
                emissive="#ffca84"
                emissiveIntensity={0.85}
                roughness={0.35}
              />
            </mesh>
          );
        })}
        <pointLight ref={chandelierLightRef} position={[0, -0.35, 0]} color="#ffd8a6" intensity={32} distance={18} decay={2} />
      </group>

      {/* ================= NORTH WALL ARTWORK, BEVELED CREDENZA & TABLE LAMP ================= */}
      <group position={[-5.6, 2.35, 5.26]}>
        <mesh castShadow>
          <boxGeometry args={[3.4, 2.0, 0.06]} />
          <meshStandardMaterial color="#1d1e1c" roughness={0.5} metalness={0.3} />
        </mesh>
        <mesh position={[0, 0, 0.035]}>
          <boxGeometry args={[3.22, 1.82, 0.02]} />
          <meshStandardMaterial color="#dcd5c6" roughness={0.88} />
        </mesh>
        <mesh position={[-0.35, 0.05, 0.052]}>
          <cylinderGeometry args={[0.56, 0.56, 0.02, 36]} />
          <meshStandardMaterial color="#b88e5a" roughness={0.55} />
        </mesh>
        {/* Sleek Flush Brass Gallery Frame Bar */}
        <mesh position={[0, 1.05, 0.075]}>
          <boxGeometry args={[1.65, 0.025, 0.055]} />
          <meshStandardMaterial color="#b8925a" roughness={0.3} metalness={0.88} />
        </mesh>
        <mesh position={[0, 1.035, 0.08]}>
          <boxGeometry args={[1.55, 0.012, 0.025]} />
          <meshStandardMaterial ref={pictureLightRef} color="#ffe0b2" emissive="#ffbe73" emissiveIntensity={0.85} />
        </mesh>
      </group>

      {/* Beveled Walnut Credenza with Brass Pulls & Ceramic Lamp */}
      <group position={[-5.6, 0, 4.92]}>
        <mesh geometry={geos.credenzaBody} position={[0, 0.42, 0]} castShadow receiveShadow>
          <meshStandardMaterial map={textures.teak.map} normalMap={textures.teak.normalMap} color="#583a24" roughness={0.6} />
        </mesh>
        {[-1.3, 1.3].map((lx) => (
          <mesh key={lx} position={[lx, 0.06, 0]} castShadow>
            <cylinderGeometry args={[0.024, 0.018, 0.12, 10]} />
            <meshStandardMaterial color="#b48e58" roughness={0.3} metalness={0.88} />
          </mesh>
        ))}
        {[-0.85, 0.85].map((px) => (
          <mesh key={px} position={[px, 0.5, -0.29]}>
            <boxGeometry args={[0.18, 0.018, 0.025]} />
            <meshStandardMaterial color="#c49d64" roughness={0.28} metalness={0.9} />
          </mesh>
        ))}
        {/* Credenza Shaded Table Lamp */}
        <group position={[1.25, 0.75, 0]}>
          <mesh position={[0, 0.1, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.09, 0.2, 16]} />
            <meshStandardMaterial color="#3c433e" roughness={0.65} />
          </mesh>
          <mesh position={[0, 0.28, 0]} castShadow>
            <cylinderGeometry args={[0.14, 0.17, 0.2, 24, 1, true]} />
            <meshStandardMaterial ref={credenzaLampRef} color="#ddd1be" emissive="#e8ad66" emissiveIntensity={0.6} roughness={0.9} side={THREE.DoubleSide} />
          </mesh>
        </group>
      </group>

      {/* Indoor Sculptural Olive/Ficus Planter with Multi-Stem Trunk & Botanical Foliage Cards */}
      <group position={[-9.3, 0, 4.35]}>
        <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.38, 0.3, 0.68, 28]} />
          <meshStandardMaterial color="#3c403d" roughness={0.85} />
        </mesh>
        <mesh position={[0, 1.25, 0]} castShadow>
          <cylinderGeometry args={[0.036, 0.068, 1.35, 10]} />
          <meshStandardMaterial map={textures.bark.map} color="#5e4736" roughness={0.9} />
        </mesh>
        <mesh position={[0.16, 1.58, 0.08]} rotation={[0.18, 0, -0.55]} castShadow>
          <cylinderGeometry args={[0.018, 0.03, 0.65, 8]} />
          <meshStandardMaterial map={textures.bark.map} color="#5e4736" roughness={0.9} />
        </mesh>
        <mesh position={[-0.14, 1.66, -0.1]} rotation={[-0.2, 0, 0.52]} castShadow>
          <cylinderGeometry args={[0.016, 0.028, 0.58, 8]} />
          <meshStandardMaterial map={textures.bark.map} color="#5e4736" roughness={0.9} />
        </mesh>
        <mesh geometry={geos.oliveCanopy} castShadow receiveShadow>
          <meshStandardMaterial
            map={textures.foliage.mapleBranch}
            alphaTest={0.42}
            side={THREE.DoubleSide}
            color="#556d4c"
            roughness={0.84}
          />
        </mesh>
      </group>
    </group>
  );
}
