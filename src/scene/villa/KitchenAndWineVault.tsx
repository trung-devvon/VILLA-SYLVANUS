import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { getProceduralLibrary } from "../../procedural/textures";
import { telemetry } from "../../state/useExperienceStore";
import {
  createBentwoodBackrestGeo,
  createDecanterGeo,
  createFlutedColumnGeo,
  createWineGlassGeo,
} from "./furniturePrimitives";

export function KitchenAndWineVault() {
  const textures = useMemo(() => getProceduralLibrary(), []);
  const wineBottlesRef = useRef<THREE.InstancedMesh>(null);
  const kitchenLightRef = useRef<THREE.PointLight>(null);
  const wineLightRef = useRef<THREE.PointLight>(null);
  const coveMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const geos = useMemo(() => {
    const islandTop = new RoundedBoxGeometry(4.52, 0.085, 1.18, 4, 0.028);
    const islandSide = new RoundedBoxGeometry(0.085, 0.92, 1.18, 4, 0.025);
    const diningTop = new RoundedBoxGeometry(3.24, 0.08, 1.2, 4, 0.028);
    const diningPedestal = createFlutedColumnGeo(0.27, 0.72, 20);
    const chairSeat = new RoundedBoxGeometry(0.46, 0.075, 0.45, 4, 0.028);
    const chairBack = createBentwoodBackrestGeo(0.24, 0.036, 0.3, Math.PI * 0.92);
    const stoolSeat = new RoundedBoxGeometry(0.38, 0.08, 0.36, 4, 0.03);
    const stoolBack = createBentwoodBackrestGeo(0.2, 0.032, 0.18, Math.PI * 0.85);
    const wineGlass = createWineGlassGeo();
    const decanter = createDecanterGeo();
    return {
      islandTop,
      islandSide,
      diningTop,
      diningPedestal,
      chairSeat,
      chairBack,
      stoolSeat,
      stoolBack,
      wineGlass,
      decanter,
    };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(geos).forEach((g) => g.dispose());
    };
  }, [geos]);

  // 108 Wine Bottles in Backlit Climate Wine Vault
  const bottleTransforms = useMemo(() => {
    const list: Array<{ matrix: THREE.Matrix4; color: string }> = [];
    const dummy = new THREE.Object3D();
    const shades = ["#1f3a25", "#2b1616", "#1a2f1f", "#3a1e16", "#273f2c"];

    let idx = 0;
    for (let row = 0; row < 6; row++) {
      const y = 0.52 + row * 0.48;
      for (let col = 0; col < 18; col++) {
        const z = -3.2 + col * 0.37;
        dummy.position.set(10.02, y, z);
        dummy.rotation.set(0, 0, Math.PI / 2.6);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        list.push({ matrix: dummy.matrix.clone(), color: shades[idx % shades.length] });
        idx++;
      }
    }
    return list;
  }, []);

  useEffect(() => {
    if (!wineBottlesRef.current) return;
    const col = new THREE.Color();
    bottleTransforms.forEach((b, i) => {
      wineBottlesRef.current!.setMatrixAt(i, b.matrix);
      wineBottlesRef.current!.setColorAt(i, col.set(b.color));
    });
    wineBottlesRef.current.instanceMatrix.needsUpdate = true;
    if (wineBottlesRef.current.instanceColor) wineBottlesRef.current.instanceColor.needsUpdate = true;
  }, [bottleTransforms]);

  useFrame(() => {
    const nightWeight = THREE.MathUtils.smoothstep(telemetry.dayPhase, 0.45, 0.92);
    const warmth = telemetry.interiorWarmth;
    if (kitchenLightRef.current) kitchenLightRef.current.intensity = 16 + nightWeight * 55;
    if (wineLightRef.current) wineLightRef.current.intensity = 12 + warmth * 36;
    if (coveMatRef.current) coveMatRef.current.emissiveIntensity = 0.5 + nightWeight * 1.4;
  });

  return (
    <group>
      {/* ================= 4.5M BULLNOSE CALACATTA WATERFALL ISLAND ================= */}
      <group position={[5.9, 0.0, 0.7]}>
        {/* Walnut Core + Vertical Fluted Slats */}
        <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.35, 0.88, 1.02]} />
          <meshStandardMaterial map={textures.teak.map} normalMap={textures.teak.normalMap} color="#583a24" roughness={0.62} />
        </mesh>
        {Array.from({ length: 19 }, (_, si) => (
          <mesh key={`slat-${si}`} position={[-1.98 + si * 0.22, 0.45, -0.52]}>
            <cylinderGeometry args={[0.022, 0.022, 0.86, 8]} />
            <meshStandardMaterial map={textures.teak.map} color="#68452c" roughness={0.58} />
          </mesh>
        ))}

        {/* Bullnose Rounded Marble Top & Waterfall Ends */}
        <mesh geometry={geos.islandTop} position={[0, 0.92, 0]} castShadow receiveShadow>
          <meshStandardMaterial
            map={textures.marble.map}
            normalMap={textures.marble.normalMap}
            normalScale={[0.4, 0.4]}
            roughnessMap={textures.marble.roughnessMap}
            roughness={0.28}
            color="#e7e1d6"
          />
        </mesh>
        <mesh geometry={geos.islandSide} position={[-2.22, 0.46, 0]} castShadow receiveShadow>
          <meshStandardMaterial map={textures.marble.map} normalMap={textures.marble.normalMap} roughness={0.28} color="#e7e1d6" />
        </mesh>
        <mesh geometry={geos.islandSide} position={[2.22, 0.46, 0]} castShadow receiveShadow>
          <meshStandardMaterial map={textures.marble.map} normalMap={textures.marble.normalMap} roughness={0.28} color="#e7e1d6" />
        </mesh>

        {/* Under-Counter Warm LED Toe-Kick Strip */}
        <mesh position={[0, 0.87, -0.55]}>
          <boxGeometry args={[4.2, 0.03, 0.03]} />
          <meshStandardMaterial ref={coveMatRef} color="#ffe4bd" emissive="#ffb966" emissiveIntensity={1.1} />
        </mesh>

        {/* Glass Induction Cooktop */}
        <mesh position={[-0.95, 0.965, 0]}>
          <boxGeometry args={[0.92, 0.012, 0.56]} />
          <meshStandardMaterial color="#111314" roughness={0.14} metalness={0.5} />
        </mesh>

        {/* Flush Sink Basin & Brass Gooseneck Faucet */}
        <mesh position={[1.05, 0.955, 0.05]}>
          <boxGeometry args={[0.72, 0.02, 0.46]} />
          <meshStandardMaterial color="#2a2d2c" roughness={0.35} metalness={0.7} />
        </mesh>
        <mesh position={[1.05, 1.12, 0.34]}>
          <cylinderGeometry args={[0.018, 0.022, 0.32, 12]} />
          <meshStandardMaterial color="#c9a46c" roughness={0.25} metalness={0.92} />
        </mesh>
        <mesh position={[1.05, 1.28, 0.25]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.09, 0.015, 8, 20, Math.PI]} />
          <meshStandardMaterial color="#c9a46c" roughness={0.25} metalness={0.92} />
        </mesh>

        {/* Travertine Fruit Bowl */}
        <mesh position={[0.05, 0.99, 0.02]} castShadow>
          <cylinderGeometry args={[0.19, 0.1, 0.08, 24]} />
          <meshStandardMaterial map={textures.marble.map} color="#dad2c5" roughness={0.4} />
        </mesh>

        {/* 4 Sculpted Curved-Back Barstools with Brass Footrests */}
        {[-1.5, -0.5, 0.5, 1.5].map((bx, i) => (
          <group key={`stool-${i}`} position={[bx, 0, -0.92]}>
            {[
              [-0.14, 0.33, -0.13],
              [0.14, 0.33, -0.13],
              [-0.14, 0.33, 0.13],
              [0.14, 0.33, 0.13],
            ].map(([lx, ly, lz], li) => (
              <mesh key={li} position={[lx, ly, lz]} castShadow>
                <cylinderGeometry args={[0.014, 0.011, 0.66, 8]} />
                <meshStandardMaterial color="#1b1c1b" roughness={0.4} metalness={0.85} />
              </mesh>
            ))}
            {/* Brass Footrest Ring */}
            <mesh position={[0, 0.24, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.17, 0.009, 8, 24]} />
              <meshStandardMaterial color="#c49d64" roughness={0.28} metalness={0.9} />
            </mesh>
            <mesh geometry={geos.stoolSeat} position={[0, 0.68, 0]} castShadow receiveShadow>
              <meshStandardMaterial color="#6e3e27" roughness={0.7} />
            </mesh>
            <mesh geometry={geos.stoolBack} position={[0, 0.8, 0.02]} rotation={[0, Math.PI, 0]} castShadow>
              <meshStandardMaterial map={textures.teak.map} color="#583923" roughness={0.58} />
            </mesh>
          </group>
        ))}
      </group>

      {/* ================= BACK CHEF CABINETRY WALL (Z = +4.85) ================= */}
      <group position={[6.1, 0, 4.95]}>
        <mesh position={[0, 1.85, 0]} castShadow receiveShadow>
          <boxGeometry args={[6.4, 3.7, 0.72]} />
          <meshStandardMaterial map={textures.charredWood.map} normalMap={textures.charredWood.normalMap} color="#2e2722" roughness={0.68} />
        </mesh>
        <mesh position={[0, 1.55, -0.28]}>
          <boxGeometry args={[4.4, 1.15, 0.25]} />
          <meshStandardMaterial map={textures.marble.map} normalMap={textures.marble.normalMap} color="#e2dbd0" roughness={0.35} />
        </mesh>
        <mesh position={[0, 2.08, -0.22]}>
          <boxGeometry args={[4.2, 0.03, 0.04]} />
          <meshStandardMaterial color="#ffe4bc" emissive="#ffc073" emissiveIntensity={1.0} />
        </mesh>
      </group>

      {/* ================= 8-SEAT BEVELED WALNUT DINING SUITE & GLASSWARE ================= */}
      <group position={[5.9, 0.0, -2.7]}>
        <mesh geometry={geos.diningPedestal} position={[-1.0, 0.36, 0]} castShadow receiveShadow>
          <meshStandardMaterial map={textures.marble.map} normalMap={textures.marble.normalMap} color="#d6cfc1" roughness={0.5} />
        </mesh>
        <mesh geometry={geos.diningPedestal} position={[1.0, 0.36, 0]} castShadow receiveShadow>
          <meshStandardMaterial map={textures.marble.map} normalMap={textures.marble.normalMap} color="#d6cfc1" roughness={0.5} />
        </mesh>
        <mesh geometry={geos.diningTop} position={[0, 0.75, 0]} castShadow receiveShadow>
          <meshStandardMaterial
            map={textures.teak.map}
            normalMap={textures.teak.normalMap}
            normalScale={[0.55, 0.55]}
            roughnessMap={textures.teak.roughnessMap}
            color="#5e3d26"
            roughness={0.5}
          />
        </mesh>

        {/* Crystal Decanter & Wine Glasses on Dining Table */}
        <mesh geometry={geos.decanter} position={[0.12, 0.79, 0.02]}>
          <meshPhysicalMaterial color="#dce6e4" transparent opacity={0.42} roughness={0.05} metalness={0.1} clearcoat={1} />
        </mesh>
        {[-0.32, 0.38, -0.28, 0.42].map((gx, gi) => (
          <mesh
            key={`wg-${gi}`}
            geometry={geos.wineGlass}
            position={[gx, 0.79, gi < 2 ? -0.26 : 0.26]}
          >
            <meshPhysicalMaterial color="#e2ebe9" transparent opacity={0.4} roughness={0.04} clearcoat={1} />
          </mesh>
        ))}

        {/* 8 Sculpted Curved-Back Dining Chairs */}
        {[-1.05, -0.35, 0.35, 1.05].map((cx) =>
          [-0.78, 0.78].map((cz, sideIdx) => (
            <group
              key={`dchair-${cx}-${sideIdx}`}
              position={[cx, 0, cz]}
              rotation={[0, cz < 0 ? 0 : Math.PI, 0]}
            >
              {[
                [-0.18, 0.22, -0.17],
                [0.18, 0.22, -0.17],
                [-0.18, 0.22, 0.17],
                [0.18, 0.22, 0.17],
              ].map(([lx, ly, lz], li) => (
                <mesh key={li} position={[lx, ly, lz]} castShadow>
                  <cylinderGeometry args={[0.017, 0.013, 0.44, 8]} />
                  <meshStandardMaterial color="#2a2826" roughness={0.62} />
                </mesh>
              ))}
              <mesh geometry={geos.chairSeat} position={[0, 0.46, 0]} castShadow receiveShadow>
                <meshStandardMaterial map={textures.boucle.map} normalMap={textures.boucle.normalMap} color="#d9d1c3" roughness={0.92} />
              </mesh>
              <mesh geometry={geos.chairBack} position={[0, 0.65, 0.02]} rotation={[0, Math.PI, 0]} castShadow>
                <meshStandardMaterial map={textures.teak.map} normalMap={textures.teak.normalMap} color="#5b3a24" roughness={0.58} />
              </mesh>
            </group>
          ))
        )}

        {/* Linear Bronze Pendant Light */}
        <mesh position={[0, 2.55, 0]}>
          <boxGeometry args={[2.3, 0.045, 0.065]} />
          <meshStandardMaterial color="#c49e66" roughness={0.25} metalness={0.9} />
        </mesh>
        <mesh position={[0, 2.51, 0]}>
          <boxGeometry args={[2.2, 0.02, 0.04]} />
          <meshStandardMaterial color="#fff0d4" emissive="#ffc87d" emissiveIntensity={1.1} />
        </mesh>
        <mesh position={[-0.75, 3.25, 0]}>
          <cylinderGeometry args={[0.008, 0.008, 1.4, 8]} />
          <meshStandardMaterial color="#1f201f" />
        </mesh>
        <mesh position={[0.75, 3.25, 0]}>
          <cylinderGeometry args={[0.008, 0.008, 1.4, 8]} />
          <meshStandardMaterial color="#1f201f" />
        </mesh>
        <pointLight ref={kitchenLightRef} position={[0, 2.25, 0.8]} color="#ffd7a2" intensity={34} distance={15} decay={2} />
      </group>

      {/* ================= BACKLIT CLIMATE WINE GALLERY (X = +10.0) ================= */}
      <group>
        <mesh position={[10.22, 1.95, -0.1]} receiveShadow>
          <boxGeometry args={[0.14, 3.6, 7.0]} />
          <meshStandardMaterial color="#1b1817" roughness={0.6} />
        </mesh>
        {[-3.3, -1.1, 1.1, 3.2].map((wz, i) => (
          <mesh key={`wled-${i}`} position={[10.12, 1.95, wz]}>
            <boxGeometry args={[0.03, 3.35, 0.04]} />
            <meshStandardMaterial color="#ffe2ba" emissive="#ffaf52" emissiveIntensity={1.25} />
          </mesh>
        ))}
        {/* Bronze Door Mullions & Glass Enclosure */}
        {[-3.5, -1.75, 0, 1.75, 3.4].map((mz) => (
          <mesh key={`wm-${mz}`} position={[9.75, 1.95, mz]}>
            <boxGeometry args={[0.05, 3.6, 0.04]} />
            <meshStandardMaterial color="#b48e58" roughness={0.3} metalness={0.88} />
          </mesh>
        ))}
        <mesh position={[9.75, 1.95, -0.1]}>
          <boxGeometry args={[0.035, 3.6, 7.0]} />
          <meshPhysicalMaterial color="#d8e3e0" transparent opacity={0.18} roughness={0.05} clearcoat={1} depthWrite={false} />
        </mesh>
        <instancedMesh ref={wineBottlesRef} args={[undefined, undefined, bottleTransforms.length]}>
          <cylinderGeometry args={[0.036, 0.042, 0.28, 10]} />
          <meshStandardMaterial roughness={0.22} metalness={0.18} />
        </instancedMesh>
        <pointLight ref={wineLightRef} position={[9.2, 2.1, -0.1]} color="#ffbf70" intensity={26} distance={10} decay={2} />
      </group>
    </group>
  );
}
