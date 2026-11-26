import * as THREE from "three";

/**
 * Seamless squircle-sculpted plush pillow from continuous SphereGeometry
 * (eliminates BoxGeometry split-edge shading creases).
 */
export function createSoftPillowGeo(w: number, h: number, d: number): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.5, 36, 24);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i) * 2;
    const uy = pos.getY(i) * 2;
    const uz = pos.getZ(i) * 2;
    const sqx = ux * Math.sqrt(Math.max(0.18, 1 - 0.28 * uz * uz));
    const sqz = uz * Math.sqrt(Math.max(0.18, 1 - 0.28 * ux * ux));
    const edgeTaper = 0.55 + 0.45 * Math.cos(ux * 1.15) * Math.cos(uz * 1.15);
    pos.setXYZ(i, sqx * (w * 0.54), uy * (h * 0.52) * edgeTaper, sqz * (d * 0.56));
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Architectural fluted travertine cylinder column with subtle reed grooves.
 */
export function createFlutedColumnGeo(
  radius: number,
  height: number,
  flutes = 18
): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(radius, radius * 1.04, height, flutes * 4, 1);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > radius * 0.6) {
      const ang = Math.atan2(z, x);
      const fluteWave = 1 + 0.042 * Math.cos(ang * flutes);
      pos.setX(i, x * fluteWave);
      pos.setZ(i, z * fluteWave);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Curved wrap-around bentwood backrest shell built with beveled ExtrudeGeometry.
 */
export function createBentwoodBackrestGeo(
  radius = 0.34,
  thickness = 0.045,
  height = 0.32,
  arcSpan = Math.PI * 0.88
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const rOut = radius + thickness * 0.5;
  const rIn = radius - thickness * 0.5;
  const start = -arcSpan * 0.5;
  const end = arcSpan * 0.5;

  shape.absarc(0, 0, rOut, start, end, false);
  shape.absarc(0, 0, rIn, end, start, true);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 3,
    curveSegments: 24,
  });
  // Rotate so the arc opens forward (-Z) and extrudes upward (+Y)
  geo.rotateX(-Math.PI / 2);
  geo.rotateY(Math.PI / 2);
  geo.translate(0, -height * 0.5, 0);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Ergonomic S-curve poolside sun lounger cushion profile.
 */
export function createCurvedLoungerGeo(width = 0.76, thickness = 0.085): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(-0.98, 0.02),
    new THREE.Vector2(-0.48, 0.14),
    new THREE.Vector2(-0.08, 0.03),
    new THREE.Vector2(0.32, 0.08),
    new THREE.Vector2(0.76, 0.42),
    new THREE.Vector2(0.95, 0.52),
  ];

  const topCurve = new THREE.SplineCurve(pts);
  const sampled = topCurve.getPoints(32);

  const shape = new THREE.Shape();
  shape.moveTo(sampled[0].x, sampled[0].y);
  for (let i = 1; i < sampled.length; i++) {
    shape.lineTo(sampled[i].x, sampled[i].y);
  }
  for (let i = sampled.length - 1; i >= 0; i--) {
    shape.lineTo(sampled[i].x, sampled[i].y - thickness);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.018,
    bevelSegments: 3,
  });
  // Orient length along Z and width centered on X
  geo.rotateY(Math.PI / 2);
  geo.translate(-width * 0.5, 0, 0);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpted LatheGeometry ceramic amphora vessel.
 */
export function createCeramicAmphoraGeo(scale = 1): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.075 * scale, 0.0),
    new THREE.Vector2(0.14 * scale, 0.12 * scale),
    new THREE.Vector2(0.11 * scale, 0.24 * scale),
    new THREE.Vector2(0.045 * scale, 0.32 * scale),
    new THREE.Vector2(0.062 * scale, 0.36 * scale),
    new THREE.Vector2(0.052 * scale, 0.36 * scale),
    new THREE.Vector2(0.038 * scale, 0.31 * scale),
  ];
  return new THREE.LatheGeometry(pts, 28);
}

export function createWineGlassGeo(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.036, 0.0),
    new THREE.Vector2(0.006, 0.012),
    new THREE.Vector2(0.005, 0.1),
    new THREE.Vector2(0.042, 0.135),
    new THREE.Vector2(0.044, 0.185),
    new THREE.Vector2(0.033, 0.225),
    new THREE.Vector2(0.031, 0.225),
    new THREE.Vector2(0.04, 0.185),
    new THREE.Vector2(0.004, 0.105),
  ];
  return new THREE.LatheGeometry(pts, 20);
}

export function createDecanterGeo(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.085, 0.0),
    new THREE.Vector2(0.11, 0.065),
    new THREE.Vector2(0.055, 0.17),
    new THREE.Vector2(0.025, 0.25),
    new THREE.Vector2(0.032, 0.29),
    new THREE.Vector2(0.028, 0.29),
    new THREE.Vector2(0.021, 0.24),
  ];
  return new THREE.LatheGeometry(pts, 24);
}
