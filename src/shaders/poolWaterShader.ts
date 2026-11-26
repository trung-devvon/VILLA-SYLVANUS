import * as THREE from "three";

export function createPoolWaterMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uSunDirection: { value: new THREE.Vector3(0.4, 0.7, -0.5).normalize() },
      uSkyColor: { value: new THREE.Color("#9ec4d8") },
      uSunColor: { value: new THREE.Color("#fff3d6") },
      uDeepColor: { value: new THREE.Color("#063b42") },
      uShallowColor: { value: new THREE.Color("#1a8b94") },
      uWarmLed: { value: 0.25 },
      uOpacity: { value: 0.44 },
      uBoundsSize: { value: new THREE.Vector2(17.0, 5.4) },
      uCornerRadius: { value: 1.05 },
      uDampEdges: { value: 1.0 },
      uWeirEdge: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform vec2 uBoundsSize;
      uniform float uDampEdges;
      uniform float uWeirEdge;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;

      float waveHeight(vec2 p, float t) {
        float w1 = sin(dot(p, vec2(1.85, 0.92)) + t * 1.4) * 0.012;
        float w2 = cos(dot(p, vec2(-1.42, 2.15)) - t * 1.85) * 0.008;
        float w3 = sin(dot(p, vec2(3.1, -2.4)) + t * 2.5) * 0.004;
        return w1 + w2 + w3;
      }

      float boundaryDamp(vec2 uvCoord) {
        if (uDampEdges < 0.5) return 1.0;
        float distWest = uvCoord.x * uBoundsSize.x;
        float distEast = (1.0 - uvCoord.x) * uBoundsSize.x;
        float distNorth = uvCoord.y * uBoundsSize.y;
        float distSouth = (1.0 - uvCoord.y) * uBoundsSize.y;

        // Smoothly damp waves to 0 at solid West, East & North pool walls to prevent straight-line clipping
        float solidWalls =
          smoothstep(0.0, 0.58, distWest) *
          smoothstep(0.0, 0.58, distEast) *
          smoothstep(0.0, 0.58, distNorth);

        // Keep subtle gentle overflow motion along the South Infinity Weir (Z = -13.2)
        float weirMask = mix(1.0, 0.22 + 0.78 * smoothstep(0.0, 0.42, distSouth), uWeirEdge);
        return solidWalls * weirMask;
      }

      void main() {
        vUv = uv;
        vec3 pos = position;
        vec4 worldBase = modelMatrix * vec4(pos, 1.0);
        float eps = 0.05;
        vec2 duvX = vec2(eps / max(0.01, uBoundsSize.x), 0.0);
        vec2 duvZ = vec2(0.0, eps / max(0.01, uBoundsSize.y));

        float d0 = boundaryDamp(uv);
        float dx = boundaryDamp(clamp(uv + duvX, 0.0, 1.0));
        float dz = boundaryDamp(clamp(uv - duvZ, 0.0, 1.0));

        float h = waveHeight(worldBase.xz, uTime) * d0;
        float hx = waveHeight(worldBase.xz + vec2(eps, 0.0), uTime) * dx;
        float hz = waveHeight(worldBase.xz + vec2(0.0, eps), uTime) * dz;

        pos.z += h;
        vec4 worldPos = modelMatrix * vec4(pos, 1.0);
        vWorldPos = worldPos.xyz;
        vWorldNormal = normalize(vec3(-(hx - h) / eps, 1.0, -(hz - h) / eps));

        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSunDirection;
      uniform vec3 uSkyColor;
      uniform vec3 uSunColor;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform float uWarmLed;
      uniform float uOpacity;
      uniform vec2 uBoundsSize;
      uniform float uCornerRadius;
      uniform float uWeirEdge;

      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;

      // Exact Euclidean Rounded-Box SDF (eliminates 45-degree corner creases completely)
      float sdRoundedBox(vec2 p, vec2 b, float r) {
        vec2 q = abs(p) - b + r;
        return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
      }

      // Rotated golden-angle directional ripples
      float capillary(vec2 p, float t) {
        float a = sin(dot(p, vec2(8.2, 5.7)) + t * 2.1) * 0.36;
        float b = cos(dot(p, vec2(-6.9, 9.1)) - t * 2.5) * 0.28;
        float c = sin(dot(p, vec2(4.4, -12.6)) + t * 3.1) * 0.20;
        float d = cos(dot(p, vec2(-13.8, -5.8)) - t * 3.8) * 0.16;
        return a + b + c + d;
      }

      void main() {
        vec2 p = vWorldPos.xz;
        float e = 0.022;
        float cx = capillary(p + vec2(e, 0.0), uTime) - capillary(p - vec2(e, 0.0), uTime);
        float cz = capillary(p + vec2(0.0, e), uTime) - capillary(p - vec2(0.0, e), uTime);
        vec3 N = normalize(vWorldNormal + vec3(cx * 0.2, 0.0, cz * 0.2));

        vec3 V = normalize(cameraPosition - vWorldPos);
        float NdotV = max(dot(N, V), 0.0);
        float fresnel = clamp(0.02 + 0.98 * pow(1.0 - NdotV, 5.2), 0.0, 1.0);

        // Beer-Lambert depth absorption: shallow lounge shelf (-11.0 to -7.4) vs deep lane
        float shallowMask = 1.0 - smoothstep(-7.8, -6.9, vWorldPos.x);
        float depthFactor = mix(1.0, 0.2, shallowMask);
        vec3 transmittedTint = mix(uShallowColor * 1.32, uDeepColor, depthFactor);

        // Sharp sun sparkle & subtle surface sheen
        vec3 H = normalize(uSunDirection + V);
        float crispGlint = pow(max(dot(N, H), 0.0), 380.0) * 2.4;
        float midSpec = pow(max(dot(N, H), 0.0), 48.0) * 0.18;

        // Smooth rounded-box SDF underwater glow & true South infinity weir ribbon (uv.y -> 1.0)
        vec2 halfSize = uBoundsSize * 0.5;
        float r = min(uCornerRadius, min(halfSize.x, halfSize.y));
        vec2 localMeters = (vUv - 0.5) * uBoundsSize;
        float wallDist = max(0.0, -sdRoundedBox(localMeters, halfSize, r));
        float softEdgeFade = smoothstep(0.0, 0.22, wallDist);
        float ledGlow = exp(-wallDist * 1.35) * (0.35 + 0.65 * softEdgeFade) * uWarmLed;

        float distSouth = (1.0 - vUv.y) * uBoundsSize.y;
        float weirRibbon = uWeirEdge * smoothstep(0.24, 0.0, distSouth) * (0.58 + 0.42 * sin(p.x * 9.5 + uTime * 3.2));

        // Balanced sky reflection so underwater mosaic & caustics remain crystal-clear
        vec3 reflected = mix(uSkyColor * 0.8, uSunColor, 0.12);
        vec3 col = mix(transmittedTint, reflected, fresnel * 0.44);

        col += uSunColor * (crispGlint + midSpec);
        col += vec3(0.20, 0.72, 0.78) * ledGlow * 0.5;
        col += vec3(0.95, 0.74, 0.45) * ledGlow * 0.18;
        col = mix(col, vec3(0.88, 0.96, 0.97), clamp(weirRibbon * 0.42, 0.0, 0.48));

        float baseAlpha = mix(uOpacity, 0.24, shallowMask);
        float alpha = clamp(baseAlpha + fresnel * 0.26 + crispGlint * 0.2, 0.22, 0.76);

        gl_FragColor = vec4(col, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}
