import * as THREE from "three";

export interface PBRTextureSet {
  map: THREE.DataTexture;
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
}

export interface ProceduralLibrary {
  marble: PBRTextureSet;
  teak: PBRTextureSet;
  oak: PBRTextureSet;
  concrete: PBRTextureSet;
  mosaic: PBRTextureSet;
  boucle: PBRTextureSet;
  charredWood: PBRTextureSet;
  bark: PBRTextureSet;
  foliage: {
    pineBranch: THREE.CanvasTexture;
    mapleBranch: THREE.CanvasTexture;
    fernFrond: THREE.CanvasTexture;
    forestGrass: THREE.CanvasTexture;
  };
}

let cachedLibrary: ProceduralLibrary | null = null;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Fast integer-bit-hash 2D value noise (much faster than Math.sin in 2K loops).
 */
function fastHash(ix: number, iy: number, seed: number): number {
  let h = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function fastNoise(x: number, y: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const xf = x - ix;
  const yf = y - iy;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = fastHash(ix, iy, seed);
  const b = fastHash(ix + 1, iy, seed);
  const c = fastHash(ix, iy + 1, seed);
  const d = fastHash(ix + 1, iy + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fastFbm(x: number, y: number, seed: number, octaves = 4): number {
  let val = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    val += amp * fastNoise(x * freq, y * freq, seed + i * 31);
    freq *= 2.03;
    amp *= 0.5;
  }
  return val;
}

function createDataTex(
  data: Uint8Array,
  size: number,
  isColor: boolean,
  repeatX: number,
  repeatY: number
): THREE.DataTexture {
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 16;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a crisp tangent-space RGB Normal Map from a scalar height buffer [0..1]
 * using a wrapping 3x3 Sobel filter.
 */
function buildNormalFromHeight(
  height: Float32Array,
  size: number,
  strength: number
): Uint8Array {
  const out = new Uint8Array(size * size * 4);
  const mask = size - 1; // size is power of 2 (1024 or 2048)

  for (let y = 0; y < size; y++) {
    const ym = (y - 1) & mask;
    const yp = (y + 1) & mask;
    const row = y * size;
    const rowM = ym * size;
    const rowP = yp * size;

    for (let x = 0; x < size; x++) {
      const xm = (x - 1) & mask;
      const xp = (x + 1) & mask;

      const tl = height[rowM + xm];
      const t = height[rowM + x];
      const tr = height[rowM + xp];
      const l = height[row + xm];
      const r = height[row + xp];
      const bl = height[rowP + xm];
      const b = height[rowP + x];
      const br = height[rowP + xp];

      const dX = tr + 2 * r + br - (tl + 2 * l + bl);
      const dY = bl + 2 * b + br - (tl + 2 * t + tr);

      let nx = -dX * strength;
      let ny = -dY * strength;
      let nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const idx = (row + x) * 4;
      out[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      out[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      out[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      out[idx + 3] = 255;
    }
  }
  return out;
}

function buildMarbleSet(size = 2048): PBRTextureSet {
  const col = new Uint8Array(size * size * 4);
  const rgh = new Uint8Array(size * size * 4);
  const hgt = new Float32Array(size * size);

  const cosTable = new Float32Array(size);
  const sinTable = new Float32Array(size);
  for (let x = 0; x < size; x++) {
    const ang = (x / size) * Math.PI * 2;
    cosTable[x] = Math.cos(ang) * 1.45 + 1.85;
    sinTable[x] = Math.sin(ang) * 1.45 + 1.85;
  }

  for (let y = 0; y < size; y++) {
    const v = (y / size) * 4.5;
    const row = y * size;
    for (let x = 0; x < size; x++) {
      const u = cosTable[x];
      const w = sinTable[x];
      const n = fastFbm(u + w * 0.45, v, 11, 4);
      const micro = fastNoise(u * 6.0, v * 6.0, 41);

      const veinRaw = Math.abs(Math.sin((u * 1.25 + v * 0.92 + n * 4.6) * Math.PI));
      const vein = Math.pow(1 - veinRaw, 8.0);
      const secondary = Math.pow(
        1 - Math.abs(Math.sin((w * 1.95 - v * 1.35 + n * 3.2) * Math.PI)),
        11.0
      );

      const idx = (row + x) * 4;
      const r = Math.min(255, Math.max(0, 236 - vein * 138 - secondary * 80 + (n - 0.5) * 14 + (micro - 0.5) * 6));
      const g = Math.min(255, Math.max(0, 231 - vein * 154 - secondary * 94 + (n - 0.5) * 12 + (micro - 0.5) * 6));
      const b = Math.min(255, Math.max(0, 222 - vein * 142 - secondary * 88 + (n - 0.5) * 10 + (micro - 0.5) * 6));

      col[idx] = r;
      col[idx + 1] = g;
      col[idx + 2] = b;
      col[idx + 3] = 255;

      const rough = Math.min(255, Math.round(32 + vein * 82 + secondary * 46 + micro * 12));
      rgh[idx] = rgh[idx + 1] = rgh[idx + 2] = rough;
      rgh[idx + 3] = 255;

      hgt[row + x] = 0.72 - vein * 0.28 - secondary * 0.16 + (micro - 0.5) * 0.08;
    }
  }

  const norm = buildNormalFromHeight(hgt, size, 2.2);
  return {
    map: createDataTex(col, size, true, 1, 1),
    normalMap: createDataTex(norm, size, false, 1, 1),
    roughnessMap: createDataTex(rgh, size, false, 1, 1),
  };
}

function buildWoodPlankSet(
  baseRgb: [number, number, number],
  grainDelta: number,
  plankCount: number,
  repeatX: number,
  repeatY: number,
  seed: number,
  roughBase: number,
  size: number,
  normalStrength = 2.6
): PBRTextureSet {
  const col = new Uint8Array(size * size * 4);
  const rgh = new Uint8Array(size * size * 4);
  const hgt = new Float32Array(size * size);
  const rand = mulberry32(seed);

  const plankOffsets = Array.from({ length: plankCount }, () => (rand() - 0.5) * 26);
  const plankH = size / plankCount;
  const seamPx = Math.max(2, Math.round(size / 256));

  for (let y = 0; y < size; y++) {
    const plankIdx = Math.min(plankCount - 1, Math.floor(y / plankH));
    const localY = y - plankIdx * plankH;
    const isSeamY = localY < seamPx || localY > plankH - seamPx;
    const jointX = (plankIdx * Math.round(size * 0.34)) % size;
    const toneShift = plankOffsets[plankIdx];
    const row = y * size;

    for (let x = 0; x < size; x++) {
      const isSeamX = Math.abs(x - jointX) < seamPx;
      const isSeam = isSeamY || isSeamX;
      const idx = (row + x) * 4;

      if (isSeam) {
        col[idx] = Math.max(8, baseRgb[0] * 0.28);
        col[idx + 1] = Math.max(6, baseRgb[1] * 0.28);
        col[idx + 2] = Math.max(5, baseRgb[2] * 0.28);
        col[idx + 3] = 255;

        rgh[idx] = rgh[idx + 1] = rgh[idx + 2] = 238;
        rgh[idx + 3] = 255;
        hgt[row + x] = 0.08;
      } else {
        const u = (x / size) * 2.5;
        const v = (y / size) * 32.0 + plankIdx * 4.1;
        const warp = fastFbm(u * 2.8, v * 0.22, seed, 3);
        const grain = Math.sin(v * 2.8 + warp * 8.5) * 0.5 + 0.5;
        const pore = fastNoise((x / size) * 90, (y / size) * 22, seed + 17);

        const delta = (grain - 0.5) * grainDelta + (pore - 0.5) * 18 + toneShift;
        col[idx] = Math.min(255, Math.max(0, baseRgb[0] + delta));
        col[idx + 1] = Math.min(255, Math.max(0, baseRgb[1] + delta * 0.84));
        col[idx + 2] = Math.min(255, Math.max(0, baseRgb[2] + delta * 0.65));
        col[idx + 3] = 255;

        const rghVal = Math.min(255, Math.max(28, Math.round(roughBase + (1 - grain) * 46 + pore * 14)));
        rgh[idx] = rgh[idx + 1] = rgh[idx + 2] = rghVal;
        rgh[idx + 3] = 255;

        hgt[row + x] = 0.58 + grain * 0.26 + (pore - 0.5) * 0.14;
      }
    }
  }

  const norm = buildNormalFromHeight(hgt, size, normalStrength);
  return {
    map: createDataTex(col, size, true, repeatX, repeatY),
    normalMap: createDataTex(norm, size, false, repeatX, repeatY),
    roughnessMap: createDataTex(rgh, size, false, repeatX, repeatY),
  };
}

function buildConcreteSet(size = 2048): PBRTextureSet {
  const col = new Uint8Array(size * size * 4);
  const rgh = new Uint8Array(size * size * 4);
  const hgt = new Float32Array(size * size);

  const panelH = size / 4;
  const seamPx = Math.max(2, Math.round(size / 256));
  const tieR = size * 0.011;

  for (let y = 0; y < size; y++) {
    const seamY = y % panelH < seamPx;
    const py = (y % panelH) - panelH * 0.5;
    const row = y * size;

    for (let x = 0; x < size; x++) {
      const n = fastFbm((x / size) * 7.5, (y / size) * 7.5, 37, 3);
      const fine = fastNoise((x / size) * 42, (y / size) * 20, 91);
      const px1 = x - size * 0.25;
      const px2 = x - size * 0.75;
      const isTie = Math.hypot(px1, py) < tieR || Math.hypot(px2, py) < tieR;

      const idx = (row + x) * 4;
      const shade =
        112 +
        (n - 0.5) * 32 +
        (fine - 0.5) * 20 -
        (seamY ? 30 : 0) -
        (isTie ? 44 : 0);

      col[idx] = Math.min(255, Math.max(0, shade * 0.96));
      col[idx + 1] = Math.min(255, Math.max(0, shade * 0.98));
      col[idx + 2] = Math.min(255, Math.max(0, shade * 0.95));
      col[idx + 3] = 255;

      const rVal = Math.min(255, Math.max(105, Math.round(182 + (n - 0.5) * 58)));
      rgh[idx] = rgh[idx + 1] = rgh[idx + 2] = rVal;
      rgh[idx + 3] = 255;

      hgt[row + x] =
        0.65 +
        (fine - 0.5) * 0.22 +
        (n - 0.5) * 0.1 -
        (seamY ? 0.35 : 0) -
        (isTie ? 0.45 : 0);
    }
  }

  const norm = buildNormalFromHeight(hgt, size, 2.8);
  return {
    map: createDataTex(col, size, true, 3, 2),
    normalMap: createDataTex(norm, size, false, 3, 2),
    roughnessMap: createDataTex(rgh, size, false, 3, 2),
  };
}

function buildMosaicSet(size = 1024): PBRTextureSet {
  const tiles = 16;
  const tilePx = size / tiles;
  const groutPx = Math.max(2, Math.round(size / 170));
  const col = new Uint8Array(size * size * 4);
  const rgh = new Uint8Array(size * size * 4);
  const hgt = new Float32Array(size * size);
  const rand = mulberry32(404);

  const tileColors: Array<[number, number, number, number]> = [];
  for (let i = 0; i < tiles * tiles; i++) {
    const jitter = (rand() - 0.5) * 18;
    tileColors.push([
      Math.round(20 + jitter * 0.5),
      Math.round(52 + jitter * 0.8),
      Math.round(56 + jitter),
      Math.round(44 + rand() * 34),
    ]);
  }

  for (let y = 0; y < size; y++) {
    const ty = Math.min(tiles - 1, Math.floor(y / tilePx));
    const ly = y - ty * tilePx;
    const isGroutY = ly < groutPx || ly >= tilePx - groutPx;
    const row = y * size;

    for (let x = 0; x < size; x++) {
      const tx = Math.min(tiles - 1, Math.floor(x / tilePx));
      const lx = x - tx * tilePx;
      const isGroutX = lx < groutPx || lx >= tilePx - groutPx;
      const idx = (row + x) * 4;

      if (isGroutX || isGroutY) {
        col[idx] = 14;
        col[idx + 1] = 24;
        col[idx + 2] = 25;
        col[idx + 3] = 255;
        rgh[idx] = rgh[idx + 1] = rgh[idx + 2] = 215;
        rgh[idx + 3] = 255;
        hgt[row + x] = 0.15;
      } else {
        const [tr, tg, tb, rough] = tileColors[ty * tiles + tx];
        const glaze = fastNoise(x * 0.08, y * 0.08, 701) * 10 - 5;
        col[idx] = Math.min(255, Math.max(0, tr + glaze));
        col[idx + 1] = Math.min(255, Math.max(0, tg + glaze));
        col[idx + 2] = Math.min(255, Math.max(0, tb + glaze));
        col[idx + 3] = 255;
        rgh[idx] = rgh[idx + 1] = rgh[idx + 2] = rough;
        rgh[idx + 3] = 255;
        hgt[row + x] = 0.85 + glaze * 0.008;
      }
    }
  }

  const norm = buildNormalFromHeight(hgt, size, 3.0);
  return {
    map: createDataTex(col, size, true, 6, 3),
    normalMap: createDataTex(norm, size, false, 6, 3),
    roughnessMap: createDataTex(rgh, size, false, 6, 3),
  };
}

function buildBoucleSet(size = 1024): PBRTextureSet {
  const col = new Uint8Array(size * size * 4);
  const rgh = new Uint8Array(size * size * 4);
  const hgt = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const row = y * size;
    for (let x = 0; x < size; x++) {
      const weave =
        Math.sin(x * 0.72) * Math.cos(y * 0.72) * 0.5 +
        fastFbm((x / size) * 44, (y / size) * 44, 88, 3);
      const idx = (row + x) * 4;
      const base = 208 + (weave - 0.5) * 28;
      col[idx] = Math.min(255, Math.max(0, base));
      col[idx + 1] = Math.min(255, Math.max(0, base * 0.96));
      col[idx + 2] = Math.min(255, Math.max(0, base * 0.9));
      col[idx + 3] = 255;

      rgh[idx] = rgh[idx + 1] = rgh[idx + 2] = 238;
      rgh[idx + 3] = 255;
      hgt[row + x] = 0.5 + (weave - 0.5) * 0.48;
    }
  }

  const norm = buildNormalFromHeight(hgt, size, 3.2);
  return {
    map: createDataTex(col, size, true, 6, 6),
    normalMap: createDataTex(norm, size, false, 6, 6),
    roughnessMap: createDataTex(rgh, size, false, 6, 6),
  };
}

function createBotanicalCanvasTex(
  canvas: HTMLCanvasElement,
  clampEdge = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = clampEdge ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = clampEdge ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function buildPineBranchCardTexture(size = 1024): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, size, size);
  const rand = mulberry32(918273);

  const drawNeedleShoot = (
    x0: number,
    y0: number,
    angle: number,
    len: number,
    thickness: number,
    depth: number
  ) => {
    const x1 = x0 + Math.cos(angle) * len;
    const y1 = y0 + Math.sin(angle) * len;

    // Woody stem
    ctx.strokeStyle = depth === 0 ? "#6b503c" : "#785a43";
    ctx.lineWidth = thickness;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();

    // Dense radiating pine needle fascicles along the shoot
    const steps = Math.floor(len / (size * 0.011));
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const bx = x0 + (x1 - x0) * t;
      const by = y0 + (y1 - y0) * t;

      for (const side of [-1, 1]) {
        const fascicleCount = 2 + (rand() > 0.55 ? 1 : 0);
        for (let f = 0; f < fascicleCount; f++) {
          const spread = (0.48 + rand() * 0.58 + f * 0.16) * side;
          const nAng = angle + spread;
          const nLen = size * (0.055 + rand() * 0.055) * (1.0 - t * 0.28);
          const nx = bx + Math.cos(nAng) * nLen;
          const ny = by + Math.sin(nAng) * nLen;

          // Brighter sunlit outer tips so instanceColor tints cleanly without muddying
          const shade = rand();
          ctx.strokeStyle =
            shade < 0.35
              ? "#6b8c6b"
              : shade < 0.72
                ? "#88ab7e"
                : "#a8c796";
          ctx.lineWidth = Math.max(2.6, size * 0.0042);
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(nx, ny);
          ctx.stroke();
        }
      }
    }

    // Tip needle rosette
    for (let k = -3; k <= 3; k++) {
      const nAng = angle + k * 0.22 + (rand() - 0.5) * 0.1;
      const nLen = size * (0.048 + rand() * 0.036);
      ctx.strokeStyle = k % 2 === 0 ? "#9ec08d" : "#b8d4a2";
      ctx.lineWidth = Math.max(2.5, size * 0.0038);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1 + Math.cos(nAng) * nLen, y1 + Math.sin(nAng) * nLen);
      ctx.stroke();
    }

    if (depth < 2) {
      const subBranches = depth === 0 ? 7 : 3;
      for (let b = 0; b < subBranches; b++) {
        const bt = 0.2 + (b / Math.max(1, subBranches - 1)) * 0.68;
        const side = b % 2 === 0 ? -1 : 1;
        const sx = x0 + (x1 - x0) * bt;
        const sy = y0 + (y1 - y0) * bt;
        const subAng = angle + side * (0.48 + rand() * 0.36);
        drawNeedleShoot(sx, sy, subAng, len * (0.46 - bt * 0.14), thickness * 0.62, depth + 1);
      }
    }
  };

  drawNeedleShoot(size * 0.5, size * 0.94, -Math.PI / 2, size * 0.78, size * 0.015, 0);
  return createBotanicalCanvasTex(canvas, true);
}

function buildMapleBranchCardTexture(size = 1024): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, size, size);
  const rand = mulberry32(445566);

  const drawPalmateLeaf = (
    cx: number,
    cy: number,
    leafSize: number,
    rot: number,
    fill: string,
    vein: string
  ) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);

    // 5-lobed palmate maple silhouette
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-leafSize * 0.42, -leafSize * 0.08);
    ctx.lineTo(-leafSize * 0.78, -leafSize * 0.32);
    ctx.lineTo(-leafSize * 0.52, -leafSize * 0.42);
    ctx.lineTo(-leafSize * 0.88, -leafSize * 0.76);
    ctx.lineTo(-leafSize * 0.36, -leafSize * 0.68);
    ctx.lineTo(-leafSize * 0.44, -leafSize * 1.05);
    ctx.lineTo(-leafSize * 0.16, -leafSize * 0.84);
    ctx.lineTo(0, -leafSize * 1.24);
    ctx.lineTo(leafSize * 0.16, -leafSize * 0.84);
    ctx.lineTo(leafSize * 0.44, -leafSize * 1.05);
    ctx.lineTo(leafSize * 0.36, -leafSize * 0.68);
    ctx.lineTo(leafSize * 0.88, -leafSize * 0.76);
    ctx.lineTo(leafSize * 0.52, -leafSize * 0.42);
    ctx.lineTo(leafSize * 0.78, -leafSize * 0.32);
    ctx.lineTo(leafSize * 0.42, -leafSize * 0.08);
    ctx.closePath();

    ctx.fillStyle = fill;
    ctx.fill();

    // Central & lateral leaf veins
    ctx.strokeStyle = vein;
    ctx.lineWidth = Math.max(1.5, leafSize * 0.032);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -leafSize * 1.06);
    ctx.moveTo(0, -leafSize * 0.18);
    ctx.lineTo(-leafSize * 0.7, -leafSize * 0.65);
    ctx.moveTo(0, -leafSize * 0.18);
    ctx.lineTo(leafSize * 0.7, -leafSize * 0.65);
    ctx.moveTo(0, -leafSize * 0.1);
    ctx.lineTo(-leafSize * 0.58, -leafSize * 0.28);
    ctx.moveTo(0, -leafSize * 0.1);
    ctx.lineTo(leafSize * 0.58, -leafSize * 0.28);
    ctx.stroke();

    ctx.restore();
  };

  // Draw branching woody stems first
  const twigs: Array<{ x0: number; y0: number; x1: number; y1: number }> = [];
  const mainEnd = { x: size * 0.5, y: size * 0.24 };
  ctx.strokeStyle = "#6c5440";
  ctx.lineWidth = size * 0.013;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(size * 0.5, size * 0.95);
  ctx.quadraticCurveTo(size * 0.47, size * 0.58, mainEnd.x, mainEnd.y);
  ctx.stroke();

  const branchDefs = [
    [0.5, 0.82, 0.24, 0.62],
    [0.5, 0.76, 0.76, 0.56],
    [0.49, 0.6, 0.2, 0.38],
    [0.5, 0.54, 0.81, 0.34],
    [0.5, 0.42, 0.3, 0.18],
    [0.5, 0.38, 0.7, 0.16],
  ];
  for (const [x0, y0, x1, y1] of branchDefs) {
    ctx.lineWidth = size * 0.008;
    ctx.beginPath();
    ctx.moveTo(x0 * size, y0 * size);
    ctx.lineTo(x1 * size, y1 * size);
    ctx.stroke();
    twigs.push({ x0: x0 * size, y0: y0 * size, x1: x1 * size, y1: y1 * size });
  }

  // Scatter overlapping palmate leaves at natural orientations
  const leafPalette = [
    ["#a2ba8f", "#c2d4b0"],
    ["#b9cc9e", "#d5e2bd"],
    ["#91ab7e", "#b0c69c"],
    ["#cdd9b0", "#e4ebd0"],
  ];

  for (let i = 0; i < 42; i++) {
    const t = rand();
    const tw = twigs[i % twigs.length];
    const lx = tw.x0 + (tw.x1 - tw.x0) * (0.25 + t * 0.75) + (rand() - 0.5) * size * 0.15;
    const ly = tw.y0 + (tw.y1 - tw.y0) * (0.25 + t * 0.75) + (rand() - 0.5) * size * 0.15;
    const lSize = size * (0.085 + rand() * 0.065);
    const rot = (rand() - 0.5) * 2.2;
    const [fill, vein] = leafPalette[i % leafPalette.length];

    // Petiole stem
    ctx.strokeStyle = "#7a644c";
    ctx.lineWidth = size * 0.004;
    ctx.beginPath();
    ctx.moveTo(lx - Math.sin(rot) * size * 0.025, ly + Math.cos(rot) * size * 0.025);
    ctx.lineTo(lx, ly);
    ctx.stroke();

    drawPalmateLeaf(lx, ly, lSize, rot, fill, vein);
  }

  return createBotanicalCanvasTex(canvas, true);
}

function buildFernFrondCardTexture(size = 512): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, size, size);
  const rand = mulberry32(778899);

  // Central rachis stem
  ctx.strokeStyle = "#7c9460";
  ctx.lineWidth = size * 0.014;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(size * 0.5, size * 0.98);
  ctx.lineTo(size * 0.5, size * 0.06);
  ctx.stroke();

  const pairs = 22;
  for (let i = 0; i < pairs; i++) {
    const t = i / (pairs - 1);
    const y = THREE.MathUtils.lerp(size * 0.9, size * 0.08, t);
    const envelope = Math.sin(Math.pow(t, 0.72) * Math.PI * 0.96);
    const pinnaLen = size * (0.04 + 0.34 * envelope);

    for (const side of [-1, 1]) {
      const tipX = size * 0.5 + side * pinnaLen;
      const tipY = y - pinnaLen * 0.24;
      const teeth = Math.max(3, Math.floor(pinnaLen / (size * 0.032)));

      ctx.beginPath();
      ctx.moveTo(size * 0.5, y);
      for (let k = 1; k <= teeth; k++) {
        const u = k / teeth;
        const px = THREE.MathUtils.lerp(size * 0.5, tipX, u);
        const py = THREE.MathUtils.lerp(y, tipY, u);
        const w = size * 0.026 * (1 - u * 0.65) * (k % 2 === 0 ? 1.15 : 0.72);
        ctx.lineTo(px, py - w);
      }
      ctx.lineTo(tipX, tipY);
      for (let k = teeth; k >= 1; k--) {
        const u = k / teeth;
        const px = THREE.MathUtils.lerp(size * 0.5, tipX, u);
        const py = THREE.MathUtils.lerp(y, tipY, u);
        const w = size * 0.024 * (1 - u * 0.65) * (k % 2 === 0 ? 1.1 : 0.7);
        ctx.lineTo(px, py + w);
      }
      ctx.closePath();

      ctx.fillStyle = rand() > 0.45 ? "#8fb376" : "#a9c88a";
      ctx.fill();
    }
  }

  return createBotanicalCanvasTex(canvas, true);
}

function buildForestGrassCardTexture(size = 512): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, size, size);
  const rand = mulberry32(135791);

  for (let i = 0; i < 46; i++) {
    const bx = size * (0.12 + rand() * 0.76);
    const by = size * 0.99;
    const h = size * (0.35 + rand() * 0.58);
    const lean = (rand() - 0.5) * size * 0.36;
    const w = size * (0.01 + rand() * 0.012);

    ctx.beginPath();
    ctx.moveTo(bx - w, by);
    ctx.quadraticCurveTo(bx + lean * 0.35 - w * 0.4, by - h * 0.55, bx + lean, by - h);
    ctx.quadraticCurveTo(bx + lean * 0.35 + w * 0.4, by - h * 0.55, bx + w, by);
    ctx.closePath();

    const g = rand();
    ctx.fillStyle = g < 0.35 ? "#6d8c57" : g < 0.75 ? "#87a96d" : "#a8c182";
    ctx.fill();
  }

  return createBotanicalCanvasTex(canvas, true);
}

export function getProceduralLibrary(): ProceduralLibrary {
  if (cachedLibrary) return cachedLibrary;
  cachedLibrary = {
    // Selective 2K (2048x2048) for large & close-up surfaces
    marble: buildMarbleSet(2048),
    teak: buildWoodPlankSet([136, 92, 54], 36, 12, 4, 3, 21, 128, 2048, 2.8),
    oak: buildWoodPlankSet([176, 134, 90], 28, 10, 3, 3, 55, 112, 2048, 2.5),
    concrete: buildConcreteSet(2048),
    // Crisp 1K (1024x1024) for high-frequency tiling & tree bark
    mosaic: buildMosaicSet(1024),
    boucle: buildBoucleSet(1024),
    charredWood: buildWoodPlankSet([38, 35, 32], 20, 14, 4, 2, 77, 175, 1024, 2.6),
    bark: buildWoodPlankSet([58, 44, 36], 38, 6, 2, 4, 109, 220, 1024, 3.4),
    // Alpha-cutout Botanical Foliage Cards for realistic trees, ferns & understory
    foliage: {
      pineBranch: buildPineBranchCardTexture(1024),
      mapleBranch: buildMapleBranchCardTexture(1024),
      fernFrond: buildFernFrondCardTexture(512),
      forestGrass: buildForestGrassCardTexture(512),
    },
  };
  return cachedLibrary;
}
