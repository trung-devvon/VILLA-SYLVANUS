import * as THREE from "three";

export function createCausticsMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uSunStrength: { value: 0.75 },
      uWarmLed: { value: 0.25 },
      uTint: { value: new THREE.Color("#7af0f7") },
      uBoundsSize: { value: new THREE.Vector2(16.8, 5.2) },
      uCornerRadius: { value: 0.95 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uSunStrength;
      uniform float uWarmLed;
      uniform vec3 uTint;
      uniform vec2 uBoundsSize;
      uniform float uCornerRadius;
      varying vec3 vWorldPos;
      varying vec2 vUv;

      float sdRoundedBox(vec2 p, vec2 b, float r) {
        vec2 q = abs(p) - b + r;
        return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
      }

      float causticLayer(vec2 p, float t) {
        vec2 i = p;
        float c = 1.0;
        float inten = 0.0052;
        for (int n = 0; n < 4; n++) {
          float time = t * (1.0 - (2.8 / float(n + 1)));
          i = p + vec2(
            cos(time - i.x) + sin(time + i.y),
            sin(time - i.y) + cos(time + i.x)
          );
          c += 1.0 / max(0.001, length(vec2(p.x / (sin(i.x + time) / inten), p.y / (cos(i.y + time) / inten))));
        }
        c /= 4.0;
        c = 1.18 - pow(c, 1.36);
        return clamp(pow(abs(c), 8.2), 0.0, 1.0);
      }

      void main() {
        vec2 p = vWorldPos.xz * 0.54;
        float c1 = causticLayer(p, uTime * 0.42);
        float c2 = causticLayer(p * 1.28 + vec2(2.3, -1.7), uTime * 0.36);
        float net = (c1 * 1.3 + c2 * 0.85) * (0.4 + uSunStrength * 1.05 + uWarmLed * 0.52);

        // Smooth Euclidean rounded-box SDF (zero 45-degree corner diagonals)
        vec2 halfSize = uBoundsSize * 0.5;
        float r = min(uCornerRadius, min(halfSize.x, halfSize.y));
        vec2 localMeters = (vUv - 0.5) * uBoundsSize;
        float wallDist = max(0.0, -sdRoundedBox(localMeters, halfSize, r));

        float edgeMask = smoothstep(0.0, 0.45, wallDist);
        float poolLedRim = exp(-wallDist * 1.35) * smoothstep(0.0, 0.12, wallDist) * uWarmLed;

        vec3 sunGold = vec3(1.0, 0.96, 0.82);
        vec3 col = mix(uTint, sunGold, clamp(c1 * 0.5, 0.0, 0.6)) * net + vec3(0.26, 0.80, 0.86) * poolLedRim * 0.45;
        gl_FragColor = vec4(col * edgeMask, clamp(net * 0.88 + poolLedRim * 0.38, 0.0, 0.92));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}
