import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { getTerrainHeight, fbmTerrain } from "./terrainMath";

export function TerrainAndCreek() {
  const boulderRef = useRef<THREE.InstancedMesh>(null);

  const terrainGeometry = useMemo(() => {
    const size = 185;
    const segs = 136;
    const geo = new THREE.PlaneGeometry(size, size, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);

    const colMoss = new THREE.Color("#233324");
    const colPineFloor = new THREE.Color("#29251e");
    const colGranite = new THREE.Color("#454a48");
    const tmpColor = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getTerrainHeight(x, z);
      pos.setY(i, y);

      // Estimate local slope for rock vs moss coloring
      const hx = getTerrainHeight(x + 0.8, z);
      const hz = getTerrainHeight(x, z + 0.8);
      const slope = Math.hypot(hx - y, hz - y) / 0.8;
      const patch = fbmTerrain(x * 0.14 + 50, z * 0.14 + 50);

      tmpColor.copy(colMoss).lerp(colPineFloor, Math.min(1, patch * 1.15));
      const rockMix = Math.min(1, Math.max(0, (slope - 0.42) * 1.45));
      tmpColor.lerp(colGranite, rockMix);

      colors[i * 3] = tmpColor.r;
      colors[i * 3 + 1] = tmpColor.g;
      colors[i * 3 + 2] = tmpColor.b;
    }

    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, []);

  const boulderGeo = useMemo(() => {
    const geo = new THREE.DodecahedronGeometry(1, 1);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const n = 0.82 + 0.34 * Math.sin(vx * 3.1 + vy * 2.7 + vz * 4.3);
      pos.setXYZ(i, vx * n, vy * n * 0.72, vz * n);
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  const boulders = useMemo(() => {
    const list: Array<{ pos: [number, number, number]; scale: [number, number, number]; rot: number; tint: string }> = [];
    // Strategic granite outcrops around cliff overhang, arrival court, and pine slopes
    const seeds = [
      [-13.8, -11.5, 2.2], [-15.2, -8.5, 1.7], [-13.4, -14.8, 2.5],
      [12.4, -12.6, 2.1], [14.1, -9.2, 1.6], [11.8, -16.2, 2.8],
      [-14.5, 4.5, 1.9], [13.5, 6.0, 2.0], [-7.5, -16.8, 2.6],
      [6.2, -17.5, 2.9], [-18.5, 11.0, 3.1], [17.0, 12.5, 2.6],
      [-1.5, -18.2, 2.4], [15.5, -2.5, 1.8], [-16.0, -2.2, 2.1],
    ];
    for (let i = 0; i < seeds.length; i++) {
      const [bx, bz, s] = seeds[i];
      const by = getTerrainHeight(bx, bz) - s * 0.25;
      list.push({
        pos: [bx, by, bz],
        scale: [s * 1.15, s * 0.75, s * 0.95],
        rot: (i * 1.37) % (Math.PI * 2),
        tint: i % 3 === 0 ? "#4c544f" : i % 3 === 1 ? "#3a453b" : "#555956",
      });
    }
    return list;
  }, []);

  useEffect(() => {
    return () => {
      terrainGeometry.dispose();
      boulderGeo.dispose();
    };
  }, [terrainGeometry, boulderGeo]);

  useEffect(() => {
    if (!boulderRef.current) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    boulders.forEach((b, idx) => {
      dummy.position.set(...b.pos);
      dummy.rotation.set(0.15 * (idx % 3), b.rot, 0.08 * (idx % 2));
      dummy.scale.set(...b.scale);
      dummy.updateMatrix();
      boulderRef.current!.setMatrixAt(idx, dummy.matrix);
      boulderRef.current!.setColorAt(idx, color.set(b.tint));
    });
    boulderRef.current.instanceMatrix.needsUpdate = true;
    if (boulderRef.current.instanceColor) boulderRef.current.instanceColor.needsUpdate = true;
  }, [boulders]);

  // Basalt arrival stepping slabs (+Z entrance walkway)
  const steppingSlabs = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => ({
      x: 2.2 + Math.sin(i * 0.45) * 0.45,
      z: 7.4 + i * 1.65,
    }));
  }, []);

  return (
    <group>
      <mesh geometry={terrainGeometry} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.95} metalness={0.02} />
      </mesh>

      <instancedMesh
        ref={boulderRef}
        args={[boulderGeo, undefined, boulders.length]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial roughness={0.9} metalness={0.05} />
      </instancedMesh>

      {/* Basalt arrival stepping pavers */}
      {steppingSlabs.map((slab, idx) => (
        <mesh
          key={idx}
          position={[slab.x, -0.34 + idx * 0.08, slab.z]}
          receiveShadow
          castShadow
        >
          <boxGeometry args={[2.1, 0.14, 1.05]} />
          <meshStandardMaterial color="#343937" roughness={0.85} metalness={0.05} />
        </mesh>
      ))}
    </group>
  );
}
