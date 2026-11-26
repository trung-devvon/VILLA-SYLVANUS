import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import * as BufferGeometryUtils from "three/addons/utils/BufferGeometryUtils.js";
import { getProceduralLibrary } from "../../procedural/textures";
import { telemetry, useExperienceStore } from "../../state/useExperienceStore";

/**
 * Iconic sweeping double-curved parametric canopy roof elevation at world (x, z).
 * Exported so interior ceilings, partitions, and glazing match the underside 1:1.
 */
export function roofElevation(x: number, z: number): number {
  const nx = (x + 12.2) / 24.4; // 0 (West) -> 1 (East)
  const nz = (z + 9.8) / 16.8; // 0 (South) -> 1 (North)
  const westLift = Math.pow(Math.max(0, 1 - nx), 1.35) * 1.35;
  const southLift = Math.pow(Math.max(0, 1 - nz), 1.2) * 0.65;
  const wave = Math.sin(nx * Math.PI) * 0.22;
  return 7.82 + westLift + southLift + wave;
}

function buildParametricRoofGeometry(
  xMin: number,
  xMax: number,
  zMin: number,
  zMax: number,
  thickness: number,
  segX = 40,
  segZ = 28,
  yOffset = 0
): THREE.BufferGeometry {
  const cols = segX + 1;
  const rows = segZ + 1;
  const vertCount = cols * rows * 2;
  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices: number[] = [];

  for (let iz = 0; iz <= segZ; iz++) {
    const vz = iz / segZ;
    const z = THREE.MathUtils.lerp(zMin, zMax, vz);
    for (let ix = 0; ix <= segX; ix++) {
      const vx = ix / segX;
      const x = THREE.MathUtils.lerp(xMin, xMax, vx);
      const yTop = roofElevation(x, z) + thickness * 0.5 + yOffset;
      const yBot = yTop - thickness;

      const topIdx = iz * cols + ix;
      const botIdx = cols * rows + topIdx;

      positions[topIdx * 3] = x;
      positions[topIdx * 3 + 1] = yTop;
      positions[topIdx * 3 + 2] = z;
      uvs[topIdx * 2] = vx * 4;
      uvs[topIdx * 2 + 1] = vz * 3;

      positions[botIdx * 3] = x;
      positions[botIdx * 3 + 1] = yBot;
      positions[botIdx * 3 + 2] = z;
      uvs[botIdx * 2] = vx * 4;
      uvs[botIdx * 2 + 1] = vz * 3;
    }
  }

  for (let iz = 0; iz < segZ; iz++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = iz * cols + ix;
      const b = a + 1;
      const c = a + cols;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
      const off = cols * rows;
      indices.push(off + a, off + b, off + c, off + b, off + d, off + c);
    }
  }

  const off = cols * rows;
  for (let ix = 0; ix < segX; ix++) {
    const t0 = ix;
    const t1 = ix + 1;
    const b0 = off + t0;
    const b1 = off + t1;
    indices.push(t0, t1, b0, t1, b1, b0);

    const nt0 = segZ * cols + ix;
    const nt1 = nt0 + 1;
    const nb0 = off + nt0;
    const nb1 = off + nt1;
    indices.push(nt0, nb0, nt1, nt1, nb0, nb1);
  }
  for (let iz = 0; iz < segZ; iz++) {
    const t0 = iz * cols;
    const t1 = (iz + 1) * cols;
    const b0 = off + t0;
    const b1 = off + t1;
    indices.push(t0, b0, t1, t1, b0, b1);

    const et0 = iz * cols + segX;
    const et1 = (iz + 1) * cols + segX;
    const eb0 = off + et0;
    const eb1 = off + et1;
    indices.push(et0, et1, eb0, et1, eb1, eb0);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a vertical glazing/transom panel whose top edge tracks roofElevation(x, z)
 * so upper facades seal cleanly against the double-curved soffit.
 */
function buildRoofMatchedWallPanelGeo(
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  yBottom: number,
  yTopOffset = -0.15,
  thickness = 0.05,
  segs = 18
): THREE.BufferGeometry {
  const dx = x1 - x0;
  const dz = z1 - z0;
  const len = Math.hypot(dx, dz) || 1;
  const nx = (-dz / len) * (thickness * 0.5);
  const nz = (dx / len) * (thickness * 0.5);

  const cols = segs + 1;
  const positions = new Float32Array(cols * 4 * 3);
  const uvs = new Float32Array(cols * 4 * 2);
  const indices: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const x = THREE.MathUtils.lerp(x0, x1, u);
    const z = THREE.MathUtils.lerp(z0, z1, u);
    const yTop = Math.max(yBottom + 0.08, roofElevation(x, z) + yTopOffset);

    const bF = i * 4;
    const tF = i * 4 + 1;
    const bB = i * 4 + 2;
    const tB = i * 4 + 3;

    positions.set([x + nx, yBottom, z + nz], bF * 3);
    positions.set([x + nx, yTop, z + nz], tF * 3);
    positions.set([x - nx, yBottom, z - nz], bB * 3);
    positions.set([x - nx, yTop, z - nz], tB * 3);

    uvs.set([u, 0, u, 1, u, 0, u, 1], i * 4 * 2);
  }

  for (let i = 0; i < segs; i++) {
    const a = i * 4;
    const b = (i + 1) * 4;
    // Front, back, top, bottom
    indices.push(a, b, a + 1, b, b + 1, a + 1);
    indices.push(a + 2, a + 3, b + 2, b + 2, a + 3, b + 3);
    indices.push(a + 1, b + 1, a + 3, b + 1, b + 3, a + 3);
    indices.push(a, a + 2, b, b, a + 2, b + 2);
  }
  const last = segs * 4;
  indices.push(0, 1, 2, 1, 3, 2);
  indices.push(last, last + 2, last + 1, last + 1, last + 2, last + 3);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a realistic wide-flange steel H-column geometry of unit height (y in [0, 1]).
 */
function createUnitSteelHColumnGeo(): THREE.BufferGeometry {
  const f1 = new THREE.BoxGeometry(0.24, 1, 0.026);
  f1.translate(0, 0.5, 0.105);
  const f2 = new THREE.BoxGeometry(0.24, 1, 0.026);
  f2.translate(0, 0.5, -0.105);
  const web = new THREE.BoxGeometry(0.02, 1, 0.21);
  web.translate(0, 0.5, 0);
  const merged = BufferGeometryUtils.mergeGeometries([f1, f2, web]);
  f1.dispose();
  f2.dispose();
  web.dispose();
  return merged;
}

/**
 * Builds a flanged steel I-beam of unit length along Z (z in [-0.5, 0.5]).
 */
function createUnitSteelIBeamGeo(): THREE.BufferGeometry {
  const top = new THREE.BoxGeometry(0.24, 0.026, 1);
  top.translate(0, 0.125, 0);
  const bot = new THREE.BoxGeometry(0.24, 0.026, 1);
  bot.translate(0, -0.125, 0);
  const web = new THREE.BoxGeometry(0.022, 0.24, 1);
  const merged = BufferGeometryUtils.mergeGeometries([top, bot, web]);
  top.dispose();
  bot.dispose();
  web.dispose();
  return merged;
}

/**
 * Builds a tapered structural cantilever concrete haunch rib supporting the infinity pool overhang.
 */
function createPoolHaunchRibGeo(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-6.2, -0.25);
  shape.lineTo(-13.25, -0.25);
  shape.lineTo(-13.25, -1.55);
  shape.lineTo(-8.8, -2.85);
  shape.lineTo(-6.2, -3.55);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.42,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  // Rotate so shape X maps to World Z and extrude depth centers on X
  geo.rotateY(-Math.PI / 2);
  geo.translate(0.21, 0, 0);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Helper to create a swept TubeGeometry along a polyline following roofElevation(x, z).
 */
function buildRoofContourTube(
  pointsXZ: Array<[number, number]>,
  yOffset: number,
  radius: number,
  samples = 24
): THREE.TubeGeometry {
  const pts = pointsXZ.map(([x, z]) => new THREE.Vector3(x, roofElevation(x, z) + yOffset, z));
  const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal", 0.2);
  return new THREE.TubeGeometry(curve, samples, radius, 6, false);
}

export function ArchitectureShell() {
  const cutawayMode = useExperienceStore((s) => s.cutawayMode);
  const textures = useMemo(() => getProceduralLibrary(), []);

  const slatRef = useRef<THREE.InstancedMesh>(null);
  const columnInstRef = useRef<THREE.InstancedMesh>(null);
  const gussetInstRef = useRef<THREE.InstancedMesh>(null);
  const boltInstRef = useRef<THREE.InstancedMesh>(null);
  const spigotInstRef = useRef<THREE.InstancedMesh>(null);
  const downlightBezelRef = useRef<THREE.InstancedMesh>(null);
  const downlightGlowRef = useRef<THREE.InstancedMesh>(null);
  const roofPostRef = useRef<THREE.InstancedMesh>(null);

  const soffitStripMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const coveCeilMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const sconceGlowMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const isBlueprint = cutawayMode === "blueprint";
  const hideRoof = cutawayMode === "roof-cutaway";

  // Materials
  const materials = useMemo(() => {
    const concrete = new THREE.MeshStandardMaterial({
      map: textures.concrete.map,
      normalMap: textures.concrete.normalMap,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughnessMap: textures.concrete.roughnessMap,
      roughness: 0.88,
      metalness: 0.04,
      color: "#6b706d",
    });

    const concreteBlueprint = new THREE.MeshBasicMaterial({
      color: "#5eead4",
      wireframe: true,
      transparent: true,
      opacity: 0.24,
    });

    const charredTimber = new THREE.MeshStandardMaterial({
      map: textures.charredWood.map,
      normalMap: textures.charredWood.normalMap,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughnessMap: textures.charredWood.roughnessMap,
      roughness: 0.82,
      metalness: 0.06,
      color: "#332d29",
    });

    const zincRoof = new THREE.MeshStandardMaterial({
      color: "#222726",
      roughness: 0.42,
      metalness: 0.72,
      normalMap: textures.charredWood.normalMap,
      normalScale: new THREE.Vector2(0.3, 0.3),
    });

    const glass = new THREE.MeshPhysicalMaterial({
      color: "#cde2e0",
      transparent: true,
      opacity: 0.2,
      roughness: 0.1,
      metalness: 0.08,
      reflectivity: 0.75,
      clearcoat: 0.3,
      clearcoatRoughness: 0.12,
      depthWrite: false,
    });

    const mullion = new THREE.MeshStandardMaterial({
      color: "#151817",
      roughness: 0.35,
      metalness: 0.85,
    });

    const steel = new THREE.MeshStandardMaterial({
      color: "#1e2221",
      roughness: 0.32,
      metalness: 0.86,
    });

    const bronze = new THREE.MeshStandardMaterial({
      color: "#b48e58",
      roughness: 0.28,
      metalness: 0.9,
    });

    const plasterCeiling = new THREE.MeshStandardMaterial({
      color: "#ddd6c9",
      roughness: 0.88,
      metalness: 0.02,
    });

    const oakCeiling = new THREE.MeshStandardMaterial({
      map: textures.oak.map,
      normalMap: textures.oak.normalMap,
      normalScale: new THREE.Vector2(0.5, 0.5),
      roughnessMap: textures.oak.roughnessMap,
      color: "#9f764e",
      roughness: 0.65,
    });

    const basaltWall = new THREE.MeshStandardMaterial({
      map: textures.concrete.map,
      normalMap: textures.concrete.normalMap,
      normalScale: new THREE.Vector2(1.05, 1.05),
      color: "#343937",
      roughness: 0.92,
      metalness: 0.04,
    });

    const gasketMat = new THREE.MeshStandardMaterial({
      color: "#0e1010",
      roughness: 0.78,
      metalness: 0.15,
    });

    return {
      concrete,
      concreteBlueprint,
      charredTimber,
      zincRoof,
      glass,
      mullion,
      steel,
      bronze,
      plasterCeiling,
      oakCeiling,
      basaltWall,
      gasketMat,
    };
  }, [textures]);

  const activeConcreteMat = isBlueprint ? materials.concreteBlueprint : materials.concrete;

  // Parametric sculptural wing roof segments + 100% matched skylight + Master curved ceiling
  const roofGeos = useMemo(() => {
    const northWing = buildParametricRoofGeometry(-12.4, 12.2, 2.5, 7.0, 0.32, 34, 12);
    const southWing = buildParametricRoofGeometry(-12.4, 12.2, -9.8, -2.5, 0.32, 34, 14);
    const westCap = buildParametricRoofGeometry(-12.4, -7.2, -2.55, 2.55, 0.32, 12, 12);
    const eastMasterWing = buildParametricRoofGeometry(-1.6, 12.2, -2.55, 2.55, 0.32, 22, 12);

    const sedumNorth = buildParametricRoofGeometry(-11.4, 11.2, 3.1, 6.2, 0.08, 24, 8, 0.19);
    const sedumEast = buildParametricRoofGeometry(-0.8, 11.2, -8.8, -3.0, 0.08, 20, 12, 0.19);

    // 100% flush curved skylight glass following roofElevation(x, z) across opening X in [-7.2, -1.6], Z in [-2.55, 2.55]
    const skylightGlass = buildParametricRoofGeometry(-7.22, -1.58, -2.57, 2.57, 0.045, 22, 18, 0.02);

    // Master Suite & Forest Spa contoured acoustic oak + perimeter plaster ceiling underneath roof
    const masterPlasterCeiling = buildParametricRoofGeometry(-1.0, 10.42, -7.15, 5.4, 0.05, 22, 18, -0.24);
    const masterOakCeilingTray = buildParametricRoofGeometry(-0.35, 9.85, -6.5, 4.75, 0.055, 20, 16, -0.33);

    // Roof-matched upper glazing panels for balcony transom & Spa glass divider
    const balconyTransomGlass = buildRoofMatchedWallPanelGeo(-1.0, -7.2, 6.2, -7.2, 6.86, -0.15, 0.045, 20);
    const balconySpaGlass = buildRoofMatchedWallPanelGeo(6.2, -8.62, 6.2, -7.2, 4.18, -0.15, 0.05, 10);

    return {
      northWing,
      southWing,
      westCap,
      eastMasterWing,
      sedumNorth,
      sedumEast,
      skylightGlass,
      masterPlasterCeiling,
      masterOakCeilingTray,
      balconyTransomGlass,
      balconySpaGlass,
    };
  }, []);

  // Curved Glulam Ribs, Standing-Seam Zinc Fins, Cross-Purlins, Skylight Frame/Mullions, Gutters & Guardrail
  const structuralCurves = useMemo(() => {
    const ribXs = [-11.2, -9.0, -6.8, -4.6, -2.4, -0.2, 2.0, 4.2, 6.4, 8.6, 10.8];
    const ribs: THREE.TubeGeometry[] = [];
    const seams: THREE.TubeGeometry[] = [];

    for (const rx of ribXs) {
      const botPts: THREE.Vector3[] = [];
      const topPts: THREE.Vector3[] = [];
      for (let i = 0; i <= 14; i++) {
        const z = THREE.MathUtils.lerp(-9.75, 6.95, i / 14);
        const y = roofElevation(rx, z);
        botPts.push(new THREE.Vector3(rx, y - 0.24, z));
        topPts.push(new THREE.Vector3(rx, y + 0.19, z));
      }
      ribs.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(botPts), 24, 0.08, 6, false));
      seams.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(topPts), 24, 0.035, 5, false));
    }

    // Horizontal cross timber purlins connecting glulam ribs across Great Room & Master
    const purlinZs = [-5.5, -2.6, 2.6, 5.1];
    const purlins: THREE.TubeGeometry[] = [];
    for (const pz of purlinZs) {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 12; i++) {
        const x = THREE.MathUtils.lerp(-11.4, 11.2, i / 12);
        pts.push(new THREE.Vector3(x, roofElevation(x, pz) - 0.24, pz));
      }
      purlins.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 22, 0.055, 6, false));
    }

    // Skylight Aluminum Curb, Waterproof Gasket Rim & 3x3 Structural Mullions
    const skyEdges: Array<Array<[number, number]>> = [
      [[-7.22, -2.56], [-4.4, -2.56], [-1.58, -2.56]],
      [[-7.22, 2.56], [-4.4, 2.56], [-1.58, 2.56]],
      [[-7.22, -2.56], [-7.22, 0], [-7.22, 2.56]],
      [[-1.58, -2.56], [-1.58, 0], [-1.58, 2.56]],
    ];
    const skylightCurbs = skyEdges.map((pts) => buildRoofContourTube(pts, 0.06, 0.075, 16));
    const skylightGaskets = skyEdges.map((pts) => buildRoofContourTube(pts, -0.02, 0.05, 16));

    const skylightMullions: THREE.TubeGeometry[] = [
      // 2 East-West transoms
      buildRoofContourTube([[-7.2, -0.85], [-4.4, -0.85], [-1.6, -0.85]], 0.04, 0.04, 16),
      buildRoofContourTube([[-7.2, 0.85], [-4.4, 0.85], [-1.6, 0.85]], 0.04, 0.04, 16),
      // 2 North-South rafters
      buildRoofContourTube([[-5.33, -2.55], [-5.33, 0], [-5.33, 2.55]], 0.04, 0.045, 16),
      buildRoofContourTube([[-3.47, -2.55], [-3.47, 0], [-3.47, 2.55]], 0.04, 0.045, 16),
    ];

    // Perimeter Metal Drip-Edge Flashing & North Rainwater Gutter
    const flashingEaves: THREE.TubeGeometry[] = [
      buildRoofContourTube([[-12.4, -9.82], [0, -9.82], [12.2, -9.82]], 0.06, 0.07, 28),
      buildRoofContourTube([[-12.42, -9.8], [-12.42, -1.4], [-12.42, 7.0]], 0.06, 0.07, 22),
      buildRoofContourTube([[12.22, -9.8], [12.22, -1.4], [12.22, 7.0]], 0.06, 0.07, 22),
    ];
    const northGutter = buildRoofContourTube([[-12.45, 7.06], [0, 7.06], [12.25, 7.06]], -0.04, 0.09, 28);

    // Green Roof Technical Maintenance Safety Rails (North & East Sedum Roofs)
    const greenRoofRails: THREE.TubeGeometry[] = [
      buildRoofContourTube([[-11.4, 6.32], [0, 6.32], [11.2, 6.32]], 1.05, 0.022, 24),
      buildRoofContourTube([[-11.4, 6.32], [0, 6.32], [11.2, 6.32]], 0.62, 0.016, 24),
      buildRoofContourTube([[11.35, -8.85], [11.35, -5.9], [11.35, -3.0]], 1.05, 0.022, 16),
      buildRoofContourTube([[11.35, -8.85], [11.35, -5.9], [11.35, -3.0]], 0.62, 0.016, 16),
    ];

    // Master Suite Cove Ceiling Glow Ring matching sloped ceiling perimeter
    const masterCovePts: Array<[number, number]> = [
      [-0.4, -6.55],
      [9.88, -6.55],
      [9.88, 4.78],
      [-0.4, 4.78],
      [-0.4, -6.55],
    ];
    const masterCoveLightTube = buildRoofContourTube(masterCovePts, -0.29, 0.022, 48);

    return {
      ribs,
      seams,
      purlins,
      skylightCurbs,
      skylightGaskets,
      skylightMullions,
      flashingEaves,
      northGutter,
      greenRoofRails,
      masterCoveLightTube,
    };
  }, []);

  const unitGeos = useMemo(() => {
    const hColumn = createUnitSteelHColumnGeo();
    const iBeam = createUnitSteelIBeamGeo();
    const poolHaunch = createPoolHaunchRibGeo();
    const gusset = new THREE.BoxGeometry(0.36, 0.03, 0.36);
    const bolt = new THREE.CylinderGeometry(0.016, 0.016, 0.04, 6);
    const spigot = new THREE.BoxGeometry(0.06, 0.16, 0.085);
    const downlightBezel = new THREE.TorusGeometry(0.068, 0.014, 8, 20);
    downlightBezel.rotateX(Math.PI / 2);
    const downlightGlow = new THREE.CircleGeometry(0.056, 16);
    downlightGlow.rotateX(Math.PI / 2);
    const roofPost = new THREE.CylinderGeometry(0.02, 0.022, 0.92, 8);
    return {
      hColumn,
      iBeam,
      poolHaunch,
      gusset,
      bolt,
      spigot,
      downlightBezel,
      downlightGlow,
      roofPost,
    };
  }, []);

  // Cleanup every memoized geometry & material on unmount
  useEffect(() => {
    return () => {
      Object.values(materials).forEach((m) => m.dispose());
      Object.values(roofGeos).forEach((g) => g.dispose());
      structuralCurves.ribs.forEach((g) => g.dispose());
      structuralCurves.seams.forEach((g) => g.dispose());
      structuralCurves.purlins.forEach((g) => g.dispose());
      structuralCurves.skylightCurbs.forEach((g) => g.dispose());
      structuralCurves.skylightGaskets.forEach((g) => g.dispose());
      structuralCurves.skylightMullions.forEach((g) => g.dispose());
      structuralCurves.flashingEaves.forEach((g) => g.dispose());
      structuralCurves.northGutter.dispose();
      structuralCurves.greenRoofRails.forEach((g) => g.dispose());
      structuralCurves.masterCoveLightTube.dispose();
      Object.values(unitGeos).forEach((g) => g.dispose());
    };
  }, [materials, roofGeos, structuralCurves, unitGeos]);

  // Instance layouts
  const instanceLayouts = useMemo(() => {
    const dummy = new THREE.Object3D();

    // 1. Structural Steel H-Columns
    const colSpecs: Array<{ x: number; y0: number; y1: number; z: number; rotY?: number }> = [
      { x: -10.55, y0: 0, y1: roofElevation(-10.55, -5.95) - 0.12, z: -5.95 },
      { x: -10.55, y0: 0, y1: roofElevation(-10.55, -1.2) - 0.12, z: -1.2, rotY: Math.PI / 2 },
      { x: -10.55, y0: 0, y1: roofElevation(-10.55, 5.45) - 0.12, z: 5.45 },
      { x: -6.85, y0: 0, y1: roofElevation(-6.85, -6.0) - 0.12, z: -6.0 },
      { x: -1.15, y0: 0, y1: roofElevation(-1.15, -6.0) - 0.12, z: -6.0 },
      { x: 4.7, y0: 0, y1: 3.87, z: -6.0 },
      { x: 10.55, y0: 0, y1: 3.87, z: -6.0 },
      { x: 10.55, y0: 0, y1: 3.87, z: 5.45 },
      { x: -1.0, y0: 4.17, y1: roofElevation(-1.0, -7.2) - 0.12, z: -7.2 },
      { x: 6.2, y0: 4.17, y1: roofElevation(6.2, -7.2) - 0.12, z: -7.2 },
      { x: 10.55, y0: 4.17, y1: roofElevation(10.55, -2.55) - 0.12, z: -2.55, rotY: Math.PI / 2 },
    ];
    const columns = colSpecs.map((c) => {
      dummy.position.set(c.x, c.y0, c.z);
      dummy.rotation.set(0, c.rotY ?? 0, 0);
      dummy.scale.set(1, c.y1 - c.y0, 1);
      dummy.updateMatrix();
      return dummy.matrix.clone();
    });

    // 2. Steel Gusset Plates & Anchor Bolts at column bases, Floor 2 heads & Roof heads
    const gussets: THREE.Matrix4[] = [];
    const bolts: THREE.Matrix4[] = [];
    colSpecs.forEach((c) => {
      [c.y0 + 0.015, c.y1 - 0.02].forEach((gy) => {
        dummy.position.set(c.x, gy, c.z);
        dummy.rotation.set(0, c.rotY ?? 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        gussets.push(dummy.matrix.clone());
      });
      for (const bx of [-0.12, 0.12]) {
        for (const bz of [-0.12, 0.12]) {
          dummy.position.set(c.x + bx, c.y0 + 0.032, c.z + bz);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          bolts.push(dummy.matrix.clone());
        }
      }
    });

    // 3. Upper Cantilever Soffit Cedar Louvers
    const slats: THREE.Matrix4[] = [];
    for (let x = -0.7; x <= 10.2; x += 0.38) {
      dummy.position.set(x, 3.86, -7.25);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(0.08, 0.08, 2.5);
      dummy.updateMatrix();
      slats.push(dummy.matrix.clone());
    }

    // 4. Balcony Glass Clamp Spigots along South rail (Z=-8.62) & West return (X=-1.0)
    const spigots: THREE.Matrix4[] = [];
    for (const sx of [-0.6, 0.5, 1.6, 2.7, 3.8, 4.9, 5.85]) {
      dummy.position.set(sx, 4.26, -8.62);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      spigots.push(dummy.matrix.clone());
    }
    for (const sz of [-8.25, -7.55]) {
      dummy.position.set(-1.0, 4.26, sz);
      dummy.rotation.set(0, Math.PI / 2, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      spigots.push(dummy.matrix.clone());
    }

    // 5. Recessed Architectural Spotlights (Floor 1 Kitchen/Dining + Floor 2 Master/Spa)
    const downlightCoords: Array<[number, number, number]> = [
      // Floor 1 Kitchen & Dining (y = 3.728)
      [3.8, 3.728, 0.7],
      [5.9, 3.728, 0.7],
      [8.0, 3.728, 0.7],
      [4.2, 3.728, -2.7],
      [7.6, 3.728, -2.7],
      [9.2, 3.728, -1.2],
      [9.2, 3.728, 2.0],
      [1.2, 3.728, -1.5],
      [1.2, 3.728, 2.2],
      // Floor 2 Master & Forest Spa (matching contoured ceiling tray)
      ...[
        [1.1, -4.6],
        [4.1, -4.6],
        [1.1, -1.8],
        [4.1, -1.8],
        [2.6, 1.5],
        [7.8, -5.0],
        [8.6, 0.6],
      ].map(([x, z]): [number, number, number] => [x, roofElevation(x, z) - 0.365, z]),
    ];
    const downlights = downlightCoords.map(([x, y, z]) => {
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      return dummy.matrix.clone();
    });

    // 6. Green Roof Maintenance Guardrail Posts
    const postCoords: Array<[number, number]> = [
      [-11.4, 6.32],
      [-7.6, 6.32],
      [-3.8, 6.32],
      [0.0, 6.32],
      [3.8, 6.32],
      [7.6, 6.32],
      [11.2, 6.32],
      [11.35, -8.85],
      [11.35, -5.9],
      [11.35, -3.0],
    ];
    const roofPosts = postCoords.map(([x, z]) => {
      dummy.position.set(x, roofElevation(x, z) + 0.62, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      return dummy.matrix.clone();
    });

    return { columns, gussets, bolts, slats, spigots, downlights, roofPosts };
  }, []);

  useEffect(() => {
    const applyMatrices = (
      mesh: THREE.InstancedMesh | null,
      mats: THREE.Matrix4[]
    ) => {
      if (!mesh) return;
      mats.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.instanceMatrix.needsUpdate = true;
    };
    applyMatrices(columnInstRef.current, instanceLayouts.columns);
    applyMatrices(gussetInstRef.current, instanceLayouts.gussets);
    applyMatrices(boltInstRef.current, instanceLayouts.bolts);
    applyMatrices(slatRef.current, instanceLayouts.slats);
    applyMatrices(spigotInstRef.current, instanceLayouts.spigots);
    applyMatrices(downlightBezelRef.current, instanceLayouts.downlights);
    applyMatrices(downlightGlowRef.current, instanceLayouts.downlights);
    applyMatrices(roofPostRef.current, instanceLayouts.roofPosts);
  }, [instanceLayouts, hideRoof, isBlueprint]);

  useFrame(() => {
    const glow = 0.55 + telemetry.interiorWarmth * 1.85;
    if (soffitStripMatRef.current) soffitStripMatRef.current.emissiveIntensity = glow;
    if (coveCeilMatRef.current) coveCeilMatRef.current.emissiveIntensity = glow * 0.85;
    if (sconceGlowMatRef.current) sconceGlowMatRef.current.emissiveIntensity = glow * 0.95;
  });

  const westMullionZs = [-5.95, -3.6, -1.2, 1.2, 3.6, 5.45];
  const southLowerLeftXs = [-10.45, -8.6, -6.85];
  const southEastXs = [-1.15, 1.8, 4.7, 7.6, 10.45];

  return (
    <group>
      {/* ================= FOUNDATION, POOL CANTILEVER RIBS & TERRACED RETAINING WALLS ================= */}
      <mesh position={[0, -2.9, -0.5]} material={activeConcreteMat} receiveShadow castShadow>
        <boxGeometry args={[21.4, 5.1, 12.2]} />
      </mesh>

      {/* 5 Tapered Concrete/Steel Cantilever Ribs Under Infinity Pool Overhang */}
      {[-10.5, -5.5, -0.5, 4.5, 9.8].map((rx) => (
        <mesh
          key={`pool-haunch-${rx}`}
          position={[rx, 0, 0]}
          geometry={unitGeos.poolHaunch}
          material={activeConcreteMat}
          castShadow
          receiveShadow
        />
      ))}

      {/* Terraced Basalt Mountain Retaining Walls Anchoring Villa into Slope */}
      {[
        // West Flank Steps
        { pos: [-12.2, -0.8, 1.2] as [number, number, number], size: [1.1, 1.9, 13.4] as [number, number, number] },
        { pos: [-13.5, 0.25, 3.6] as [number, number, number], size: [1.1, 2.2, 10.4] as [number, number, number] },
        // East Flank Steps
        { pos: [12.1, -0.7, 0.8] as [number, number, number], size: [1.1, 1.9, 13.6] as [number, number, number] },
        { pos: [13.4, 0.35, 3.2] as [number, number, number], size: [1.1, 2.1, 10.2] as [number, number, number] },
        // North Slope Retaining Terraces (framing arrival court cleanly)
        { pos: [-6.4, 0.65, 6.7] as [number, number, number], size: [11.2, 2.4, 1.05] as [number, number, number] },
        { pos: [8.2, 0.65, 6.7] as [number, number, number], size: [8.8, 2.4, 1.05] as [number, number, number] },
        { pos: [-5.8, 1.65, 8.3] as [number, number, number], size: [10.4, 2.2, 0.95] as [number, number, number] },
        { pos: [8.5, 1.65, 8.3] as [number, number, number], size: [8.2, 2.2, 0.95] as [number, number, number] },
      ].map((rw, idx) => (
        <group key={`retaining-${idx}`} position={rw.pos}>
          <mesh material={isBlueprint ? materials.concreteBlueprint : materials.basaltWall} castShadow receiveShadow>
            <boxGeometry args={rw.size} />
          </mesh>
          <mesh
            position={[0, rw.size[1] * 0.5 + 0.04, 0]}
            material={activeConcreteMat}
            receiveShadow
          >
            <boxGeometry args={[rw.size[0] + 0.08, 0.08, rw.size[2] + 0.08]} />
          </mesh>
        </group>
      ))}

      {/* Main Ground Floor Slabs: ZERO coplanar overlap */}
      <mesh position={[-5.85, -0.15, -0.2]} material={isBlueprint ? materials.concreteBlueprint : undefined} receiveShadow>
        <boxGeometry args={[9.8, 0.3, 11.78]} />
        {!isBlueprint && (
          <meshStandardMaterial
            color="#cfc8bc"
            roughness={0.68}
            metalness={0.03}
            normalMap={textures.concrete.normalMap}
            normalScale={[0.25, 0.25]}
          />
        )}
      </mesh>

      <mesh position={[4.8, -0.151, -0.2]} material={isBlueprint ? materials.concreteBlueprint : undefined} receiveShadow>
        <boxGeometry args={[11.5, 0.3, 11.78]} />
        {!isBlueprint && (
          <meshStandardMaterial
            map={textures.oak.map}
            normalMap={textures.oak.normalMap}
            normalScale={[0.55, 0.55]}
            roughnessMap={textures.oak.roughnessMap}
            roughness={0.68}
            color="#b8946e"
          />
        )}
      </mesh>

      {/* ================= STRUCTURAL STEEL H-COLUMNS, GUSSETS & BOLTS ================= */}
      <instancedMesh
        ref={columnInstRef}
        args={[unitGeos.hColumn, isBlueprint ? materials.concreteBlueprint : materials.steel, instanceLayouts.columns.length]}
        castShadow
        receiveShadow
      />
      <instancedMesh
        ref={gussetInstRef}
        args={[unitGeos.gusset, isBlueprint ? materials.concreteBlueprint : materials.steel, instanceLayouts.gussets.length]}
      />
      <instancedMesh
        ref={boltInstRef}
        args={[unitGeos.bolt, isBlueprint ? materials.concreteBlueprint : materials.bronze, instanceLayouts.bolts.length]}
      />

      {/* ================= GROUND FLOOR STRUCTURAL WALLS ================= */}
      <mesh position={[-5.7, 4.15, 5.55]} material={activeConcreteMat} castShadow receiveShadow>
        <boxGeometry args={[10.2, 8.3, 0.45]} />
      </mesh>
      <mesh position={[6.8, 2.0, 5.55]} material={activeConcreteMat} castShadow receiveShadow>
        <boxGeometry args={[7.8, 4.0, 0.45]} />
      </mesh>
      <mesh position={[1.7, 2.0, 5.55]} material={materials.glass}>
        <boxGeometry args={[2.3, 3.9, 0.08]} />
      </mesh>
      <mesh position={[1.7, 4.0, 6.4]} material={isBlueprint ? materials.concreteBlueprint : materials.charredTimber} castShadow>
        <boxGeometry args={[4.2, 0.28, 2.2]} />
      </mesh>

      {/* East Feature Wall behind Wine Vault & Spa */}
      <mesh position={[10.55, 2.0, -0.2]} material={activeConcreteMat} castShadow receiveShadow>
        <boxGeometry args={[0.45, 4.0, 11.9]} />
      </mesh>

      {/* Great Room West Curtain Wall */}
      {!isBlueprint && (
        <mesh position={[-10.55, 4.2, -0.25]} material={materials.glass}>
          <boxGeometry args={[0.06, 8.3, 11.4]} />
        </mesh>
      )}
      {westMullionZs.map((z) => (
        <mesh key={`wm-${z}`} position={[-10.55, 4.2, z]} material={materials.mullion} castShadow>
          <boxGeometry args={[0.14, 8.35, 0.14]} />
        </mesh>
      ))}
      <mesh position={[-10.55, 3.95, -0.25]} material={materials.mullion}>
        <boxGeometry args={[0.16, 0.14, 11.5]} />
      </mesh>

      {/* Great Room South Curtain Wall with OPEN 5.6m Pocket Doorway (X in [-6.8, -1.2]) */}
      {!isBlueprint && (
        <>
          <mesh position={[-8.65, 1.95, -6.0]} material={materials.glass}>
            <boxGeometry args={[3.7, 3.9, 0.06]} />
          </mesh>
          <mesh position={[-7.35, 1.95, -5.88]} material={materials.glass}>
            <boxGeometry args={[1.45, 3.85, 0.05]} />
          </mesh>
          <mesh position={[-5.85, 6.0, -6.0]} material={materials.glass}>
            <boxGeometry args={[9.3, 4.1, 0.06]} />
          </mesh>
        </>
      )}
      {southLowerLeftXs.map((x) => (
        <mesh key={`sl-${x}`} position={[x, 4.15, -6.0]} material={materials.mullion} castShadow>
          <boxGeometry args={[0.14, 8.2, 0.14]} />
        </mesh>
      ))}
      <mesh position={[-5.85, 3.96, -6.0]} material={materials.mullion} castShadow>
        <boxGeometry args={[9.5, 0.18, 0.2]} />
      </mesh>
      <mesh position={[-3.9, 6.0, -6.0]} material={materials.mullion}>
        <boxGeometry args={[0.12, 4.1, 0.12]} />
      </mesh>

      {/* Ground East South Glazing */}
      {!isBlueprint && (
        <mesh position={[4.7, 1.95, -6.0]} material={materials.glass}>
          <boxGeometry args={[11.6, 3.9, 0.06]} />
        </mesh>
      )}
      {southEastXs.map((x) => (
        <mesh key={`se-${x}`} position={[x, 1.98, -6.0]} material={materials.mullion} castShadow>
          <boxGeometry args={[0.13, 3.95, 0.13]} />
        </mesh>
      ))}

      {/* ================= GROUND FLOOR STEPPED COVE CEILING (KITCHEN & DINING) ================= */}
      {!isBlueprint && (
        <group>
          {/* Gypsum Perimeter Ceiling Border */}
          <mesh position={[4.75, 3.83, -0.25]} material={materials.plasterCeiling} receiveShadow>
            <boxGeometry args={[11.2, 0.06, 11.2]} />
          </mesh>
          {/* Floating Acoustic Oak Slatted Ceiling Tray */}
          <mesh position={[4.75, 3.76, -0.25]} material={materials.oakCeiling} castShadow receiveShadow>
            <boxGeometry args={[10.1, 0.065, 9.95]} />
          </mesh>
          {/* 2700K Warm Recessed Cove LED Perimeter Rings */}
          <mesh position={[4.75, 3.805, -5.24]}>
            <boxGeometry args={[10.16, 0.024, 0.03]} />
            <meshStandardMaterial ref={coveCeilMatRef} color="#ffe3ba" emissive="#ffb966" emissiveIntensity={1.2} />
          </mesh>
          <mesh position={[4.75, 3.805, 4.74]}>
            <boxGeometry args={[10.16, 0.024, 0.03]} />
            <meshStandardMaterial color="#ffe3ba" emissive="#ffb966" emissiveIntensity={1.15} />
          </mesh>
          <mesh position={[-0.31, 3.805, -0.25]}>
            <boxGeometry args={[0.03, 0.024, 9.98]} />
            <meshStandardMaterial color="#ffe3ba" emissive="#ffb966" emissiveIntensity={1.15} />
          </mesh>
          <mesh position={[9.81, 3.805, -0.25]}>
            <boxGeometry args={[0.03, 0.024, 9.98]} />
            <meshStandardMaterial color="#ffe3ba" emissive="#ffb966" emissiveIntensity={1.15} />
          </mesh>
        </group>
      )}

      {/* ================= UPPER CANTILEVERED SANCTUARY SLAB, I-BEAMS & TIE GIRDERS ================= */}
      <mesh position={[4.8, 4.02, -1.48]} material={activeConcreteMat} castShadow receiveShadow>
        <boxGeometry args={[11.8, 0.3, 14.45]} />
      </mesh>

      {/* Primary Steel Cantilever I-Beams + Angled Haunch Struts */}
      {[-0.8, 2.8, 6.4, 10.2].map((bx) => (
        <group key={`beam-${bx}`}>
          <mesh
            position={[bx, 3.74, -7.25]}
            scale={[1, 1, 2.9]}
            geometry={unitGeos.iBeam}
            material={isBlueprint ? materials.concreteBlueprint : materials.steel}
            castShadow
          />
          <mesh
            position={[bx, 3.45, -6.55]}
            rotation={[0.52, 0, 0]}
            material={isBlueprint ? materials.concreteBlueprint : materials.steel}
            castShadow
          >
            <boxGeometry args={[0.14, 0.16, 1.35]} />
          </mesh>
        </group>
      ))}

      {/* Secondary Transverse Cantilever Tie & Balcony Edge Fascia I-Beams */}
      <mesh
        position={[4.75, 3.74, -6.0]}
        rotation={[0, Math.PI / 2, 0]}
        scale={[1, 1, 11.7]}
        geometry={unitGeos.iBeam}
        material={isBlueprint ? materials.concreteBlueprint : materials.steel}
        castShadow
      />
      <mesh
        position={[4.75, 3.75, -8.52]}
        rotation={[0, Math.PI / 2, 0]}
        scale={[0.85, 0.9, 11.7]}
        geometry={unitGeos.iBeam}
        material={isBlueprint ? materials.concreteBlueprint : materials.steel}
        castShadow
      />

      <mesh position={[4.8, 3.87, -8.35]}>
        <boxGeometry args={[11.2, 0.04, 0.08]} />
        <meshStandardMaterial
          ref={soffitStripMatRef}
          color="#ffe3ba"
          emissive="#ffbd6b"
          emissiveIntensity={1.4}
          roughness={0.2}
        />
      </mesh>

      {/* Upper North & East Walls */}
      <mesh position={[4.8, 5.95, 5.55]} material={activeConcreteMat} castShadow receiveShadow>
        <boxGeometry args={[11.8, 3.65, 0.4]} />
      </mesh>
      <mesh position={[10.55, 5.95, 1.55]} material={activeConcreteMat} castShadow receiveShadow>
        <boxGeometry args={[0.4, 3.65, 8.1]} />
      </mesh>
      {!isBlueprint && (
        <mesh position={[10.55, 5.95, -5.55]} material={materials.glass}>
          <boxGeometry args={[0.06, 3.65, 6.1]} />
        </mesh>
      )}
      {[-8.55, -5.55, -2.55].map((z) => (
        <mesh key={`uem-${z}`} position={[10.55, 5.95, z]} material={materials.mullion}>
          <boxGeometry args={[0.14, 3.65, 0.14]} />
        </mesh>
      ))}

      {/* Partial Partition separating Spa Vanity/Shower */}
      <mesh position={[6.2, 5.95, 0.9]} material={isBlueprint ? materials.concreteBlueprint : materials.charredTimber} castShadow receiveShadow>
        <boxGeometry args={[0.22, 3.65, 5.4]} />
      </mesh>

      {/* Mezzanine Overlook Glass Balustrade */}
      {!isBlueprint && (
        <mesh position={[-1.05, 4.68, -3.4]} material={materials.glass}>
          <boxGeometry args={[0.05, 1.02, 4.9]} />
        </mesh>
      )}
      <mesh position={[-1.05, 5.2, -3.4]} material={materials.mullion}>
        <boxGeometry args={[0.07, 0.04, 4.95]} />
      </mesh>

      {/* ================= MASTER SKY BALCONY COMPLETE GLAZING, POCKET DOORS, TRANSOM & SPIGOTS ================= */}
      {!isBlueprint && (
        <>
          {/* Fixed Flanking Side Glazing at Z = -7.2 */}
          <mesh position={[0.0, 5.52, -7.2]} material={materials.glass}>
            <boxGeometry args={[2.0, 2.68, 0.06]} />
          </mesh>
          <mesh position={[5.6, 5.52, -7.2]} material={materials.glass}>
            <boxGeometry args={[1.2, 2.68, 0.06]} />
          </mesh>
          {/* Upper Roof-Matched Transom Glass Spanning Above Doorway up to Curved Soffit */}
          <mesh geometry={roofGeos.balconyTransomGlass} material={materials.glass} />

          {/* Tucked Multi-Track Pocket Sliding Glass Door Leaves Parked Left & Right */}
          <mesh position={[0.05, 5.51, -7.1]} material={materials.glass}>
            <boxGeometry args={[1.75, 2.64, 0.045]} />
          </mesh>
          <mesh position={[5.55, 5.51, -7.1]} material={materials.glass}>
            <boxGeometry args={[1.0, 2.64, 0.045]} />
          </mesh>

          {/* Complete 3-Sided Sky Balcony Guardrail Glass: South (Z=-8.62), West Return (X=-1.0), East Spa Screen (X=6.2) */}
          <mesh position={[2.6, 4.68, -8.62]} material={materials.glass}>
            <boxGeometry args={[7.2, 1.0, 0.05]} />
          </mesh>
          <mesh position={[-1.0, 4.68, -7.91]} material={materials.glass}>
            <boxGeometry args={[0.05, 1.0, 1.42]} />
          </mesh>
          <mesh geometry={roofGeos.balconySpaGlass} material={materials.glass} />
          <mesh position={[8.38, 5.95, -8.6]} material={materials.glass}>
            <boxGeometry args={[4.3, 3.65, 0.06]} />
          </mesh>
        </>
      )}

      {/* Sliding Doorway Header Beam (y=6.85) & Pocket Door Frames / Handles */}
      <mesh position={[2.6, 6.86, -7.2]} material={materials.mullion} castShadow>
        <boxGeometry args={[7.25, 0.14, 0.18]} />
      </mesh>
      <mesh position={[2.6, 4.19, -7.2]} material={materials.bronze}>
        <boxGeometry args={[7.25, 0.025, 0.14]} />
      </mesh>
      {[0.88, 5.1].map((hx) => (
        <mesh key={`dhandle-${hx}`} position={[hx, 5.38, -7.07]} material={materials.bronze}>
          <boxGeometry args={[0.025, 0.65, 0.035]} />
        </mesh>
      ))}

      {/* Upper Balcony Mullions & Exterior Wall Sconces (height matched 1:1 to curved roof soffit) */}
      {[-1.0, 0.95, 5.05, 6.2, 10.55].map((x) => {
        const mz = x >= 8.0 ? -8.6 : -7.2;
        const h = Math.max(3.6, roofElevation(x, mz) - 0.14 - 4.17);
        return (
          <mesh
            key={`ubm-${x}`}
            position={[x, 4.17 + h * 0.5, mz]}
            material={materials.mullion}
          >
            <boxGeometry args={[0.13, h, 0.13]} />
          </mesh>
        );
      })}
      {[0.95, 5.05].map((sx) => (
        <group key={`sconce-${sx}`} position={[sx, 5.75, -7.31]}>
          <mesh material={materials.bronze} castShadow>
            <boxGeometry args={[0.075, 0.24, 0.08]} />
          </mesh>
          <mesh position={[0, 0.125, 0]}>
            <boxGeometry args={[0.06, 0.015, 0.06]} />
            <meshStandardMaterial ref={sconceGlowMatRef} color="#ffe4bd" emissive="#ffba66" emissiveIntensity={1.2} />
          </mesh>
          <mesh position={[0, -0.125, 0]}>
            <boxGeometry args={[0.06, 0.015, 0.06]} />
            <meshStandardMaterial color="#ffe4bd" emissive="#ffba66" emissiveIntensity={1.2} />
          </mesh>
        </group>
      ))}

      {/* Continuous Mitered Bronze Balcony Handrail & Base Channels + Machined Glass Spigots */}
      <mesh position={[2.6, 5.19, -8.62]} material={materials.bronze}>
        <boxGeometry args={[7.28, 0.045, 0.075]} />
      </mesh>
      <mesh position={[-1.0, 5.19, -7.91]} material={materials.bronze}>
        <boxGeometry args={[0.075, 0.045, 1.48]} />
      </mesh>
      <mesh position={[2.6, 4.2, -8.62]} material={materials.bronze}>
        <boxGeometry args={[7.28, 0.07, 0.1]} />
      </mesh>
      <mesh position={[-1.0, 4.2, -7.91]} material={materials.bronze}>
        <boxGeometry args={[0.1, 0.07, 1.48]} />
      </mesh>
      <instancedMesh
        ref={spigotInstRef}
        args={[unitGeos.spigot, isBlueprint ? materials.concreteBlueprint : materials.bronze, instanceLayouts.spigots.length]}
      />

      {/* Cantilever Soffit Cedar Louvers */}
      {!hideRoof && !isBlueprint && (
        <instancedMesh ref={slatRef} args={[undefined, undefined, instanceLayouts.slats.length]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial map={textures.teak.map} normalMap={textures.teak.normalMap} roughness={0.62} color="#8f5c38" />
        </instancedMesh>
      )}

      {/* Recessed Architectural Downlight Spotlights (Floor 1 & Floor 2) */}
      {!hideRoof && !isBlueprint && (
        <>
          <instancedMesh
            ref={downlightBezelRef}
            args={[unitGeos.downlightBezel, materials.bronze, instanceLayouts.downlights.length]}
          />
          <instancedMesh
            ref={downlightGlowRef}
            args={[unitGeos.downlightGlow, undefined, instanceLayouts.downlights.length]}
          >
            <meshStandardMaterial color="#fff0d4" emissive="#ffd28a" emissiveIntensity={1.35} />
          </instancedMesh>
        </>
      )}

      {/* ================= PARAMETRIC SCULPTURAL WING ROOF, CONT0URED CEILING & FLUSH CURVED SKYLIGHT ================= */}
      {!hideRoof && (
        <group>
          <mesh geometry={roofGeos.northWing} material={isBlueprint ? materials.concreteBlueprint : materials.zincRoof} castShadow receiveShadow />
          <mesh geometry={roofGeos.southWing} material={isBlueprint ? materials.concreteBlueprint : materials.zincRoof} castShadow receiveShadow />
          <mesh geometry={roofGeos.westCap} material={isBlueprint ? materials.concreteBlueprint : materials.zincRoof} castShadow receiveShadow />
          <mesh geometry={roofGeos.eastMasterWing} material={isBlueprint ? materials.concreteBlueprint : materials.zincRoof} castShadow receiveShadow />

          {/* Contoured Master Suite & Spa Stepped Ceiling + Warm Cove LED */}
          {!isBlueprint && (
            <>
              <mesh geometry={roofGeos.masterPlasterCeiling} material={materials.plasterCeiling} receiveShadow />
              <mesh geometry={roofGeos.masterOakCeilingTray} material={materials.oakCeiling} receiveShadow />
              <mesh geometry={structuralCurves.masterCoveLightTube}>
                <meshStandardMaterial color="#ffe4bd" emissive="#ffbd6b" emissiveIntensity={1.15} />
              </mesh>
            </>
          )}

          {/* Curved Glulam Structural Ribs, Cross Purlins & Standing-Seam Zinc Ridges */}
          {structuralCurves.ribs.map((geo, idx) => (
            <mesh key={`rib-${idx}`} geometry={geo} castShadow>
              <meshStandardMaterial
                map={textures.teak.map}
                normalMap={textures.teak.normalMap}
                color="#8c5834"
                roughness={0.58}
                wireframe={isBlueprint}
              />
            </mesh>
          ))}
          {structuralCurves.purlins.map((geo, idx) => (
            <mesh key={`purlin-${idx}`} geometry={geo} material={isBlueprint ? materials.concreteBlueprint : materials.oakCeiling} castShadow />
          ))}
          {!isBlueprint &&
            structuralCurves.seams.map((geo, idx) => (
              <mesh key={`seam-${idx}`} geometry={geo} material={materials.mullion} castShadow />
            ))}

          {/* 100% Flush Curved Skylight Glass + Aluminum Curb Frame + Waterproof Gaskets + 3x3 Mullions */}
          {!isBlueprint && (
            <>
              <mesh geometry={roofGeos.skylightGlass} material={materials.glass} />
              {structuralCurves.skylightCurbs.map((geo, idx) => (
                <mesh key={`sky-curb-${idx}`} geometry={geo} material={materials.mullion} castShadow />
              ))}
              {structuralCurves.skylightGaskets.map((geo, idx) => (
                <mesh key={`sky-gasket-${idx}`} geometry={geo} material={materials.gasketMat} />
              ))}
              {structuralCurves.skylightMullions.map((geo, idx) => (
                <mesh key={`sky-mullion-${idx}`} geometry={geo} material={materials.mullion} castShadow />
              ))}
            </>
          )}

          {/* Perimeter Metal Drip-Edge Flashing, North Rainwater Gutter & Downspouts */}
          {!isBlueprint && (
            <>
              {structuralCurves.flashingEaves.map((geo, idx) => (
                <mesh key={`flash-${idx}`} geometry={geo} material={materials.mullion} castShadow />
              ))}
              <mesh geometry={structuralCurves.northGutter} material={materials.mullion} castShadow />
              {[-12.15, 11.95].map((dx) => (
                <mesh
                  key={`downspout-${dx}`}
                  position={[dx, roofElevation(dx, 6.95) * 0.5 - 0.1, 6.85]}
                  material={materials.mullion}
                  castShadow
                >
                  <cylinderGeometry args={[0.045, 0.045, roofElevation(dx, 6.95), 10]} />
                </mesh>
              ))}
            </>
          )}

          {/* Curved Green Sedum Moss Roof Gardens + Technical Safety Guardrails */}
          {!isBlueprint && (
            <>
              <mesh geometry={roofGeos.sedumNorth} receiveShadow>
                <meshStandardMaterial color="#344a2f" roughness={0.95} />
              </mesh>
              <mesh geometry={roofGeos.sedumEast} receiveShadow>
                <meshStandardMaterial color="#32472d" roughness={0.95} />
              </mesh>
              {structuralCurves.greenRoofRails.map((geo, idx) => (
                <mesh key={`grail-${idx}`} geometry={geo} material={materials.steel} />
              ))}
              <instancedMesh
                ref={roofPostRef}
                args={[unitGeos.roofPost, materials.steel, instanceLayouts.roofPosts.length]}
              />
            </>
          )}
        </group>
      )}
    </group>
  );
}
