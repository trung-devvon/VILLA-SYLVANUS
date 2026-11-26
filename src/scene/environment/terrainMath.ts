export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function hash2(x: number, z: number): number {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function noise2(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

export function fbmTerrain(x: number, z: number): number {
  let v = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < 4; i++) {
    v += amp * noise2(x * freq, z * freq);
    freq *= 2.05;
    amp *= 0.5;
  }
  return v;
}

/**
 * Deterministic terrain elevation (1 unit = 1 meter).
 * Villa sits on a rocky forest promontory at y ~ -0.45,
 * dropping precipitously into a misty valley toward -Z.
 */
export function getTerrainHeight(x: number, z: number): number {
  // Base slope: rising ridge behind villa (+Z), deep ravine in front (-Z)
  const ridgeSlope = z * 0.24;
  const valleyDrop = z < -11 ? -Math.pow((-11 - z) * 0.22, 1.35) * 2.2 : 0;
  const flankRise = Math.pow(Math.max(0, Math.abs(x) - 14) * 0.055, 1.35) * 4.5;
  const undulation = (fbmTerrain(x * 0.045 + 10, z * 0.045 + 10) - 0.5) * 6.5;
  const fineDetail = (fbmTerrain(x * 0.16 + 3, z * 0.16 + 3) - 0.5) * 1.1;

  let raw = ridgeSlope + valleyDrop + flankRise + undulation + fineDetail;

  // Flatten main building pad smoothly (x in [-12.5, 12.5], z in [-7.5, 7.2])
  const dxPad = Math.max(0, Math.abs(x) - 12.0);
  const dzPad = z > 7.2 ? z - 7.2 : z < -7.5 ? -7.5 - z : 0;
  const distFromPad = Math.hypot(dxPad, dzPad);
  const padWeight = 1 - smoothstep(0.0, 7.5, distFromPad);

  // Carve cliff drop directly beneath South Infinity Pool (z < -7.8, x in [-12.5, 11.5])
  if (z < -7.6 && x > -13 && x < 12) {
    const cliffDrop = smoothstep(-7.6, -15.0, z) * 7.2;
    const poolSideWeight = 1 - smoothstep(0, 4.5, Math.max(0, Math.abs(x) - 11.5));
    raw -= cliffDrop * poolSideWeight;
  }

  return raw * (1 - padWeight) + -0.42 * padWeight;
}

export function isInsideVillaClearance(x: number, z: number): boolean {
  // Keep main structure, pool, arrival court, and open camera glide paths free of trees
  if (x > -15.5 && x < 14.5 && z > -16.5 && z < 11.5) return true;
  // Arrival motor court / stepping walkway corridor (+Z)
  if (Math.abs(x - 2.5) < 4.5 && z >= 8 && z <= 28) return true;
  // Camera Ch01 & Ch06 approach corridor over South-West & South-East valley
  if (z < -12 && z > -38 && Math.abs(x) < 16) return true;
  if (x < -11 && x > -26 && z < -14 && z > -35) return true;
  return false;
}
