import * as THREE from "three";
import * as BufferGeometryUtils from "three/addons/utils/BufferGeometryUtils.js";
import type { ProceduralLibrary } from "../../procedural/textures";
import { applyWindFoliagePatch, WindUniformRef } from "../../shaders/windFoliagePatch";

/**
 * Modular botanical asset interface designed so procedural foliage cards can be swapped
 * cleanly with Draco-compressed .glb models loaded from /public/models/ in the future.
 */
export interface ForestBotanicalAssets {
  pineTrunkGeo: THREE.BufferGeometry;
  pineCrownGeo: THREE.BufferGeometry;
  mapleTrunkGeo: THREE.BufferGeometry;
  mapleCrownGeo: THREE.BufferGeometry;
  fernGeo: THREE.BufferGeometry;
  grassGeo: THREE.BufferGeometry;
  pineCrownMat: THREE.MeshStandardMaterial;
  pineDepthMat: THREE.MeshDepthMaterial;
  mapleCrownMat: THREE.MeshStandardMaterial;
  mapleDepthMat: THREE.MeshDepthMaterial;
  fernMat: THREE.MeshStandardMaterial;
  fernDepthMat: THREE.MeshDepthMaterial;
  grassMat: THREE.MeshStandardMaterial;
  dispose: () => void;
}

/**
 * Builds a tapered curved TubeGeometry branch or trunk segment with clean attributes.
 */
function buildTaperedBranchTube(
  points: THREE.Vector3[],
  radiusStart: number,
  radiusEnd: number,
  tubularSegs: number,
  radialSegs: number
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  const geo = new THREE.TubeGeometry(curve, tubularSegs, 1.0, radialSegs, false);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const ringVerts = radialSegs + 1;

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    const center = curve.getPointAt(t);
    // Slight buttress root flare near base when starting at ground
    const flare = t < 0.08 ? 1.0 + (1.0 - t / 0.08) * 0.28 : 1.0;
    const r = THREE.MathUtils.lerp(radiusStart, radiusEnd, Math.pow(t, 0.85)) * flare;
    for (let j = 0; j < ringVerts; j++) {
      const idx = i * ringVerts + j;
      const vx = pos.getX(idx) - center.x;
      const vy = pos.getY(idx) - center.y;
      const vz = pos.getZ(idx) - center.z;
      pos.setXYZ(idx, center.x + vx * r, center.y + vy * r, center.z + vz * r);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Hierarchical 3D Pine Trunk + 9 Spiraling Tapered Side Branches (golden-angle phyllotaxis).
 */
function createPineSkeletonGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  parts.push(
    buildTaperedBranchTube(
      [
        new THREE.Vector3(0, -0.04, 0),
        new THREE.Vector3(0.03, 0.3, 0.02),
        new THREE.Vector3(-0.02, 0.65, -0.015),
        new THREE.Vector3(0.01, 1.0, 0.01),
      ],
      0.24,
      0.035,
      10,
      7
    )
  );

  const branchCount = 9;
  for (let i = 0; i < branchCount; i++) {
    const frac = i / (branchCount - 1);
    const y0 = THREE.MathUtils.lerp(0.36, 0.88, frac);
    const yaw = i * 2.39996; // Golden angle 137.5 deg
    const reach = THREE.MathUtils.lerp(0.95, 0.36, frac);
    const droop = THREE.MathUtils.lerp(-0.05, 0.14, frac);

    const dx = Math.cos(yaw);
    const dz = Math.sin(yaw);
    const pts = [
      new THREE.Vector3(dx * 0.04, y0, dz * 0.04),
      new THREE.Vector3(dx * reach * 0.55, y0 + droop * 0.35 - 0.02, dz * reach * 0.55),
      new THREE.Vector3(dx * reach, y0 + droop + 0.03, dz * reach),
    ];
    parts.push(
      buildTaperedBranchTube(
        pts,
        THREE.MathUtils.lerp(0.052, 0.022, frac),
        0.01,
        5,
        5
      )
    );
  }

  const merged = BufferGeometryUtils.mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  merged.computeVertexNormals();
  return merged;
}

/**
 * Hierarchical 3D Forest Maple Trunk + 7 Ascending Fork Branches.
 */
function createMapleSkeletonGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  parts.push(
    buildTaperedBranchTube(
      [
        new THREE.Vector3(0, -0.04, 0),
        new THREE.Vector3(-0.04, 0.24, 0.03),
        new THREE.Vector3(0.03, 0.52, -0.02),
      ],
      0.22,
      0.09,
      7,
      7
    )
  );

  const forkCount = 7;
  for (let i = 0; i < forkCount; i++) {
    const yaw = i * 2.39996 + 0.4;
    const yStart = 0.34 + (i % 3) * 0.08;
    const reach = 0.65 + (i % 2) * 0.28;
    const dx = Math.cos(yaw);
    const dz = Math.sin(yaw);
    parts.push(
      buildTaperedBranchTube(
        [
          new THREE.Vector3(dx * 0.04, yStart, dz * 0.04),
          new THREE.Vector3(dx * reach * 0.52, yStart + 0.28, dz * reach * 0.52),
          new THREE.Vector3(dx * reach, yStart + 0.56 + (i % 2) * 0.12, dz * reach),
        ],
        0.068,
        0.016,
        6,
        5
      )
    );
  }

  const merged = BufferGeometryUtils.mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  merged.computeVertexNormals();
  return merged;
}

/**
 * Builds an arched, cupped botanical bough card whose base sits at (0,0,0) and
 * needle/leaf tip extends along +Y before orientation.
 */
function buildCurvedBoughCard(width: number, length: number, archDrop: number): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, length, 2, 3);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i) + length * 0.5; // shift origin to stem base (y in [0, length])
    const v = py / length;
    // Gentle longitudinal arch + slight lateral V-cupping for 3D leaf volume
    const cupZ = -archDrop * v * v + Math.abs(px) * 0.14;
    pos.setXYZ(i, px, py, cupZ);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Crossed Curved Pine Branch Cards: 5 radial bough fans per whorl, each composed of
 * two intersecting angled cards (horizontal fan + rolled cross-rib) so silhouettes
 * read organically from aerial, oblique, and ground viewpoints.
 */
function createPineCrownCardsGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const fanCount = 5;

  for (let i = 0; i < fanCount; i++) {
    const yaw = (i / fanCount) * Math.PI * 2 + (i % 2) * 0.18;
    const pitch = 1.18 + (i % 2) * 0.14; // sweep outward (~68-75 deg from vertical)

    // Primary horizontal-cupped needle bough card
    const c1 = buildCurvedBoughCard(1.02, 1.12, 0.18);
    c1.rotateZ((i % 2 === 0 ? 1 : -1) * 0.16);
    c1.rotateX(pitch);
    c1.rotateY(yaw);
    c1.translate(Math.sin(yaw) * 0.04, (i % 2) * 0.08 - 0.04, Math.cos(yaw) * 0.04);
    parts.push(c1);

    // Crossed rolled needle card at 62° roll for volumetric depth from side angles
    const c2 = buildCurvedBoughCard(0.86, 1.04, 0.14);
    c2.rotateY(1.08);
    c2.rotateX(pitch - 0.12);
    c2.rotateY(yaw);
    c2.translate(Math.sin(yaw) * 0.06, (i % 2) * 0.06 + 0.02, Math.cos(yaw) * 0.06);
    parts.push(c2);
  }

  // Upward leader shoot at apex of whorl
  const leader = buildCurvedBoughCard(0.76, 0.85, 0.06);
  leader.rotateX(0.28);
  leader.translate(0, 0.08, 0);
  parts.push(leader);

  const merged = BufferGeometryUtils.mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  merged.computeVertexNormals();
  return merged;
}

/**
 * Airy intersecting curved branch cards for deciduous forest maples.
 */
function createMapleCrownCardsGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const cardCount = 6;

  for (let i = 0; i < cardCount; i++) {
    const yaw = (i / cardCount) * Math.PI * 2;
    const tilt = 0.55 + (i % 3) * 0.26;
    const card = buildCurvedBoughCard(1.18, 1.16, 0.16);
    card.rotateY((i % 2 === 0 ? 0.55 : -0.55));
    card.rotateX(tilt);
    card.rotateY(yaw);
    card.translate(Math.sin(yaw) * 0.1, (i % 2) * 0.14 - 0.18, Math.cos(yaw) * 0.1);
    parts.push(card);
  }

  const merged = BufferGeometryUtils.mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  merged.computeVertexNormals();
  return merged;
}

/**
 * Arched serrated alpha-cutout Sword Fern rosette (9 fronds).
 */
function createFernRosetteCardsGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const frondCount = 9;
  for (let i = 0; i < frondCount; i++) {
    const yaw = (i / frondCount) * Math.PI * 2 + (i % 2) * 0.2;
    const pitch = 0.62 + (i % 3) * 0.17;
    const frond = buildCurvedBoughCard(0.42, 1.02, 0.34);
    frond.rotateX(pitch);
    frond.rotateY(yaw);
    parts.push(frond);
  }
  const merged = BufferGeometryUtils.mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  merged.computeVertexNormals();
  return merged;
}

/**
 * Crossed forest grass / mossy understory tuft cards (3 intersecting planes at 60°).
 */
function createGrassTuftCardsGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 3; i++) {
    const yaw = (i / 3) * Math.PI;
    const blade = buildCurvedBoughCard(0.95, 0.72, 0.12);
    blade.rotateX(0.14);
    blade.rotateY(yaw);
    parts.push(blade);
  }
  const merged = BufferGeometryUtils.mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  merged.computeVertexNormals();
  return merged;
}

export function createProceduralForestAssets(
  textures: ProceduralLibrary,
  windUniformRef: WindUniformRef
): ForestBotanicalAssets {
  const pineTrunkGeo = createPineSkeletonGeo();
  const pineCrownGeo = createPineCrownCardsGeo();
  const mapleTrunkGeo = createMapleSkeletonGeo();
  const mapleCrownGeo = createMapleCrownCardsGeo();
  const fernGeo = createFernRosetteCardsGeo();
  const grassGeo = createGrassTuftCardsGeo();

  const pineCrownMat = new THREE.MeshStandardMaterial({
    map: textures.foliage.pineBranch,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.85,
    metalness: 0.02,
  });
  applyWindFoliagePatch(pineCrownMat, windUniformRef, 0.18);

  const pineDepthMat = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: textures.foliage.pineBranch,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
  });
  applyWindFoliagePatch(pineDepthMat, windUniformRef, 0.18);

  const mapleCrownMat = new THREE.MeshStandardMaterial({
    map: textures.foliage.mapleBranch,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.82,
    metalness: 0.02,
  });
  applyWindFoliagePatch(mapleCrownMat, windUniformRef, 0.22);

  const mapleDepthMat = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: textures.foliage.mapleBranch,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
  });
  applyWindFoliagePatch(mapleDepthMat, windUniformRef, 0.22);

  const fernMat = new THREE.MeshStandardMaterial({
    map: textures.foliage.fernFrond,
    alphaTest: 0.4,
    side: THREE.DoubleSide,
    roughness: 0.82,
    metalness: 0.02,
  });
  applyWindFoliagePatch(fernMat, windUniformRef, 0.24);

  const fernDepthMat = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: textures.foliage.fernFrond,
    alphaTest: 0.4,
    side: THREE.DoubleSide,
  });
  applyWindFoliagePatch(fernDepthMat, windUniformRef, 0.24);

  const grassMat = new THREE.MeshStandardMaterial({
    map: textures.foliage.forestGrass,
    alphaTest: 0.4,
    side: THREE.DoubleSide,
    roughness: 0.88,
    metalness: 0.02,
  });
  applyWindFoliagePatch(grassMat, windUniformRef, 0.28);

  return {
    pineTrunkGeo,
    pineCrownGeo,
    mapleTrunkGeo,
    mapleCrownGeo,
    fernGeo,
    grassGeo,
    pineCrownMat,
    pineDepthMat,
    mapleCrownMat,
    mapleDepthMat,
    fernMat,
    fernDepthMat,
    grassMat,
    dispose: () => {
      pineTrunkGeo.dispose();
      pineCrownGeo.dispose();
      mapleTrunkGeo.dispose();
      mapleCrownGeo.dispose();
      fernGeo.dispose();
      grassGeo.dispose();
      pineCrownMat.dispose();
      pineDepthMat.dispose();
      mapleCrownMat.dispose();
      mapleDepthMat.dispose();
      fernMat.dispose();
      fernDepthMat.dispose();
      grassMat.dispose();
    },
  };
}
