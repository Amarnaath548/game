/**
 * Vertex-shader wind sway via onBeforeCompile for MEDIUM and HIGH quality tiers.
 * Zero per-frame allocations; LOW tier skips shader modification completely.
 */

export function applyWindSway(mat, map, { minY = 0.3, maxY = 4.0, amp = 0.08, freq = 1.5, key = 'wind' } = {}) {
  if (!mat || !map || map.qualityTier === 'LOW') return mat;
  if (!map.windTime) map.windTime = { value: 0 };
  if (!map.windAmp) map.windAmp = { value: amp };

  const omega = (Math.PI * 2 * freq).toFixed(6);
  const y0 = minY.toFixed(2);
  const y1 = maxY.toFixed(2);

  mat.customProgramCacheKey = () => `${key}_${y0}_${y1}`;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = map.windTime;
    shader.uniforms.uWindAmp = map.windAmp;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\nuniform float uWindTime;\nuniform float uWindAmp;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        {
          vec3 wInstPos = vec3(0.0);
          #ifdef USE_INSTANCING
            wInstPos = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
          #endif
          float wFactor = smoothstep(${y0}, ${y1}, transformed.y);
          float wPhase = wInstPos.x * 0.37 + wInstPos.z * 0.53;
          float wSway = sin(uWindTime * ${omega} + wPhase);
          float wSwayZ = cos(uWindTime * ${omega} * 0.8 + wPhase * 1.3);
          transformed.x += wSway * uWindAmp * wFactor;
          transformed.z += wSwayZ * (uWindAmp * 0.5) * wFactor;
        }`
      );
  };
  mat.needsUpdate = true;
  return mat;
}
