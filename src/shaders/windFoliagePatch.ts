import * as THREE from "three";

export interface WindUniformRef {
  uWindTime: { value: number };
}

/**
 * Patches a MeshStandardMaterial or MeshDepthMaterial to apply gentle world-space
 * wind sway on instanced foliage. Uses customProgramCacheKey per material type & amp.
 */
export function applyWindFoliagePatch(
  material: THREE.Material,
  uniformRef: WindUniformRef,
  swayAmplitude = 0.14
): void {
  material.customProgramCacheKey = () =>
    `wind_foliage_${material.type}_${swayAmplitude.toFixed(2)}`;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = uniformRef.uWindTime;
    shader.uniforms.uSwayAmp = { value: swayAmplitude };

    shader.vertexShader =
      `uniform float uWindTime;\nuniform float uSwayAmp;\n` + shader.vertexShader;

    shader.vertexShader = shader.vertexShader.replace(
      "#include <begin_vertex>",
      `
      #include <begin_vertex>
      #ifdef USE_INSTANCING
        vec4 instWorld = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float phase = instWorld.x * 0.25 + instWorld.z * 0.19;
      #else
        float phase = 0.0;
      #endif
      float heightFactor = max(0.0, transformed.y + 0.35);
      float gust = sin(uWindTime * 1.15 + phase) * 0.65 + sin(uWindTime * 2.35 + phase * 1.7) * 0.35;
      transformed.x += gust * uSwayAmp * heightFactor * 0.35;
      transformed.z += cos(uWindTime * 0.95 + phase * 1.3) * uSwayAmp * heightFactor * 0.25;
      `
    );
  };
  material.needsUpdate = true;
}
