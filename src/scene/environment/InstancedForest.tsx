import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { getTerrainHeight, isInsideVillaClearance } from "./terrainMath";
import { WindUniformRef } from "../../shaders/windFoliagePatch";
import { getProceduralLibrary } from "../../procedural/textures";
import { createProceduralForestAssets } from "./foliageFactory";

function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function InstancedForest() {
  const pineTrunkRef = useRef<THREE.InstancedMesh>(null);
  const pineCrownRef = useRef<THREE.InstancedMesh>(null);
  const mapleTrunkRef = useRef<THREE.InstancedMesh>(null);
  const mapleCrownRef = useRef<THREE.InstancedMesh>(null);
  const fernRef = useRef<THREE.InstancedMesh>(null);
  const grassRef = useRef<THREE.InstancedMesh>(null);

  const windUniformRef = useRef<WindUniformRef>({ uWindTime: { value: 0 } });
  const textures = useMemo(() => getProceduralLibrary(), []);

  const assets = useMemo(
    () => createProceduralForestAssets(textures, windUniformRef.current),
    [textures]
  );

  useEffect(() => {
    return () => {
      assets.dispose();
    };
  }, [assets]);

  const { pineData, mapleData, fernData, grassData } = useMemo(() => {
    const rand = seeded(20261127);

    const pines: Array<{
      x: number;
      y: number;
      z: number;
      height: number;
      radius: number;
      tiltX: number;
      tiltZ: number;
      yaw: number;
      hueShift: number;
    }> = [];

    let attempts = 0;
    while (pines.length < 210 && attempts < 3200) {
      attempts++;
      const angle = rand() * Math.PI * 2;
      const dist = 14.5 + Math.pow(rand(), 0.72) * 66;
      const x = Math.cos(angle) * dist;
      const z = Math.sin(angle) * dist;
      if (isInsideVillaClearance(x, z)) continue;

      const y = getTerrainHeight(x, z);
      const height = 9.0 + rand() * 11.5;
      const radius = 1.9 + (height / 18) * 1.45;
      pines.push({
        x,
        y,
        z,
        height,
        radius,
        tiltX: (rand() - 0.5) * 0.06,
        tiltZ: (rand() - 0.5) * 0.06,
        yaw: rand() * Math.PI * 2,
        hueShift: rand(),
      });
    }

    // 48 Mid-Story Forest Maples & Silver Birches for botanical diversity
    const maples: Array<{
      x: number;
      y: number;
      z: number;
      height: number;
      radius: number;
      yaw: number;
      warmLeaf: boolean;
    }> = [];
    let mAttempts = 0;
    while (maples.length < 48 && mAttempts < 1200) {
      mAttempts++;
      const angle = rand() * Math.PI * 2;
      const dist = 12.8 + rand() * 28;
      const x = Math.cos(angle) * dist;
      const z = Math.sin(angle) * dist;
      if (isInsideVillaClearance(x, z)) continue;
      maples.push({
        x,
        y: getTerrainHeight(x, z),
        z,
        height: 4.6 + rand() * 3.8,
        radius: 1.55 + rand() * 0.9,
        yaw: rand() * Math.PI * 2,
        warmLeaf: rand() > 0.45,
      });
    }

    // 260 Understory Sword Ferns
    const ferns: Array<{ x: number; y: number; z: number; scale: number; yaw: number; tint: number }> = [];
    for (let i = 0; i < 260; i++) {
      const angle = rand() * Math.PI * 2;
      const dist = 11.8 + rand() * 32;
      const x = Math.cos(angle) * dist;
      const z = Math.sin(angle) * dist;
      if (x > -12.4 && x < 11.8 && z > -14.0 && z < 6.4) continue;
      const y = getTerrainHeight(x, z);
      ferns.push({
        x,
        y: y + 0.02,
        z,
        scale: 0.78 + rand() * 0.85,
        yaw: rand() * Math.PI * 2,
        tint: rand(),
      });
    }

    // 320 Woodland Grass & Mossy Rock-Edge Tufts
    const grasses: Array<{ x: number; y: number; z: number; scale: number; yaw: number; tint: number }> = [];
    for (let i = 0; i < 320; i++) {
      const angle = rand() * Math.PI * 2;
      const dist = 10.6 + rand() * 30;
      const x = Math.cos(angle) * dist;
      const z = Math.sin(angle) * dist;
      if (x > -12.4 && x < 11.8 && z > -14.0 && z < 6.4) continue;
      const y = getTerrainHeight(x, z);
      grasses.push({
        x,
        y: y - 0.02,
        z,
        scale: 0.7 + rand() * 0.9,
        yaw: rand() * Math.PI * 2,
        tint: rand(),
      });
    }

    return { pineData: pines, mapleData: maples, fernData: ferns, grassData: grasses };
  }, []);

  const tiersPerPine = 5;
  const clustersPerMaple = 3;

  useEffect(() => {
    if (
      !pineTrunkRef.current ||
      !pineCrownRef.current ||
      !mapleTrunkRef.current ||
      !mapleCrownRef.current ||
      !fernRef.current ||
      !grassRef.current
    )
      return;

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const pineShades = ["#2d4e36", "#375c3e", "#28442f", "#3f6544", "#315439"];

    pineData.forEach((t, idx) => {
      const trunkH = t.height * 0.9;
      dummy.position.set(t.x, t.y - 0.25, t.z);
      dummy.rotation.set(t.tiltX, t.yaw, t.tiltZ);
      dummy.scale.set(t.radius * 0.52, trunkH, t.radius * 0.52);
      dummy.updateMatrix();
      pineTrunkRef.current!.setMatrixAt(idx, dummy.matrix);

      for (let l = 0; l < tiersPerPine; l++) {
        const frac = l / (tiersPerPine - 1);
        const tierY = t.y + t.height * (0.34 + frac * 0.54);
        const tierRadius = t.radius * (1.18 - frac * 0.62);
        const tierH = t.height * (0.18 - frac * 0.035);
        dummy.position.set(t.x, tierY, t.z);
        dummy.rotation.set(t.tiltX, t.yaw + l * 1.15, t.tiltZ);
        dummy.scale.set(tierRadius, tierH, tierRadius);
        dummy.updateMatrix();

        const instIdx = idx * tiersPerPine + l;
        pineCrownRef.current!.setMatrixAt(instIdx, dummy.matrix);
        color
          .set(pineShades[(idx + l) % pineShades.length])
          .offsetHSL((t.hueShift - 0.5) * 0.03, 0, frac * 0.07);
        pineCrownRef.current!.setColorAt(instIdx, color);
      }
    });

    pineTrunkRef.current.instanceMatrix.needsUpdate = true;
    pineCrownRef.current.instanceMatrix.needsUpdate = true;
    if (pineCrownRef.current.instanceColor) pineCrownRef.current.instanceColor.needsUpdate = true;

    mapleData.forEach((m, idx) => {
      dummy.position.set(m.x, m.y - 0.15, m.z);
      dummy.rotation.set(0.03, m.yaw, -0.02);
      dummy.scale.set(m.radius * 0.42, m.height * 0.85, m.radius * 0.42);
      dummy.updateMatrix();
      mapleTrunkRef.current!.setMatrixAt(idx, dummy.matrix);

      for (let c = 0; c < clustersPerMaple; c++) {
        const ang = m.yaw + c * 2.1;
        dummy.position.set(
          m.x + Math.cos(ang) * 0.48,
          m.y + m.height * (0.62 + c * 0.14),
          m.z + Math.sin(ang) * 0.48
        );
        dummy.rotation.set(0.08, ang, 0.05);
        const s = m.radius * (1.12 - c * 0.14);
        dummy.scale.set(s, s * 0.88, s);
        dummy.updateMatrix();
        const instIdx = idx * clustersPerMaple + c;
        mapleCrownRef.current!.setMatrixAt(instIdx, dummy.matrix);
        color.set(m.warmLeaf ? (c % 2 === 0 ? "#9c6d39" : "#b36f3c") : "#4e7548");
        mapleCrownRef.current!.setColorAt(instIdx, color);
      }
    });

    mapleTrunkRef.current.instanceMatrix.needsUpdate = true;
    mapleCrownRef.current.instanceMatrix.needsUpdate = true;
    if (mapleCrownRef.current.instanceColor) mapleCrownRef.current.instanceColor.needsUpdate = true;

    fernData.forEach((f, idx) => {
      dummy.position.set(f.x, f.y, f.z);
      dummy.rotation.set(0, f.yaw, 0);
      dummy.scale.set(f.scale, f.scale, f.scale);
      dummy.updateMatrix();
      fernRef.current!.setMatrixAt(idx, dummy.matrix);
      color.set(idx % 2 === 0 ? "#466e3d" : "#587f47").offsetHSL(0, 0, (f.tint - 0.5) * 0.06);
      fernRef.current!.setColorAt(idx, color);
    });
    fernRef.current.instanceMatrix.needsUpdate = true;
    if (fernRef.current.instanceColor) fernRef.current.instanceColor.needsUpdate = true;

    grassData.forEach((g, idx) => {
      dummy.position.set(g.x, g.y, g.z);
      dummy.rotation.set(0, g.yaw, 0);
      dummy.scale.set(g.scale, g.scale, g.scale);
      dummy.updateMatrix();
      grassRef.current!.setMatrixAt(idx, dummy.matrix);
      color.set(idx % 3 === 0 ? "#3f5f35" : idx % 3 === 1 ? "#516e3c" : "#677d45").offsetHSL(0, 0, (g.tint - 0.5) * 0.05);
      grassRef.current!.setColorAt(idx, color);
    });
    grassRef.current.instanceMatrix.needsUpdate = true;
    if (grassRef.current.instanceColor) grassRef.current.instanceColor.needsUpdate = true;
  }, [pineData, mapleData, fernData, grassData]);

  useFrame((_, delta) => {
    windUniformRef.current.uWindTime.value += delta;
  });

  return (
    <group>
      <instancedMesh ref={pineTrunkRef} args={[assets.pineTrunkGeo, undefined, pineData.length]} castShadow receiveShadow>
        <meshStandardMaterial
          map={textures.bark.map}
          normalMap={textures.bark.normalMap}
          normalScale={[0.85, 0.85]}
          roughnessMap={textures.bark.roughnessMap}
          roughness={0.94}
          color="#5c4738"
        />
      </instancedMesh>

      <instancedMesh
        ref={pineCrownRef}
        args={[assets.pineCrownGeo, assets.pineCrownMat, pineData.length * tiersPerPine]}
        customDepthMaterial={assets.pineDepthMat}
        castShadow
        receiveShadow
        frustumCulled={false}
      />

      <instancedMesh ref={mapleTrunkRef} args={[assets.mapleTrunkGeo, undefined, mapleData.length]} castShadow receiveShadow>
        <meshStandardMaterial
          map={textures.bark.map}
          normalMap={textures.bark.normalMap}
          roughness={0.88}
          color="#8f8679"
        />
      </instancedMesh>

      <instancedMesh
        ref={mapleCrownRef}
        args={[assets.mapleCrownGeo, assets.mapleCrownMat, mapleData.length * clustersPerMaple]}
        customDepthMaterial={assets.mapleDepthMat}
        castShadow
        receiveShadow
        frustumCulled={false}
      />

      <instancedMesh
        ref={fernRef}
        args={[assets.fernGeo, assets.fernMat, fernData.length]}
        customDepthMaterial={assets.fernDepthMat}
        castShadow
        receiveShadow
        frustumCulled={false}
      />

      <instancedMesh
        ref={grassRef}
        args={[assets.grassGeo, assets.grassMat, grassData.length]}
        receiveShadow
        frustumCulled={false}
      />
    </group>
  );
}
