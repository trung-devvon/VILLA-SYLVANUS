import * as THREE from "three";

export function createFireMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;

      void main() {
        vUv = uv;
        vec3 pos = position;
        float sway = sin(uTime * 5.2 + pos.y * 6.0 + pos.x * 4.0) * 0.035 * uv.y;
        pos.x += sway;
        pos.z += cos(uTime * 4.6 + pos.y * 5.0) * 0.025 * uv.y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uIntensity;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p *= 2.05;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 uvCentered = vec2((vUv.x - 0.5) * 2.0, vUv.y);
        float n = fbm(vec2(vUv.x * 4.5, vUv.y * 3.8 - uTime * 2.8));
        float shape = (1.0 - abs(uvCentered.x)) * (1.0 - pow(vUv.y, 1.35));
        float flame = smoothstep(0.24, 0.72, shape + (n - 0.45) * 0.55);

        vec3 core = vec3(1.0, 0.93, 0.68);
        vec3 mid = vec3(1.0, 0.46, 0.08);
        vec3 tip = vec3(0.75, 0.14, 0.03);
        vec3 col = mix(tip, mid, smoothstep(0.15, 0.55, flame));
        col = mix(col, core, smoothstep(0.55, 0.92, flame * (1.0 - vUv.y * 0.6)));

        float alpha = flame * smoothstep(0.0, 0.12, vUv.y) * uIntensity;
        gl_FragColor = vec4(col * 1.45 * uIntensity, clamp(alpha, 0.0, 0.95));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}
