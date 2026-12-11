import * as THREE from 'three';

/**
 * Vertex-shader wind sway + fragment-shader 4x4 Bayer dithered foliage fade via onBeforeCompile
 * for MEDIUM and HIGH quality tiers. Zero per-frame allocations; LOW tier skips shader modification.
 */

export function applyWindSway(
  mat,
  map,
  { minY = 0.3, maxY = 4.0, amp = 0.08, freq = 1.5, key = 'wind', foliageMinY = null } = {}
) {
  if (!mat || !map || map.qualityTier === 'LOW') return mat;
  if (!map.windTime) map.windTime = { value: 0 };
  if (!map.windAmp) map.windAmp = { value: amp };
  const hasFade = foliageMinY !== null && foliageMinY !== undefined;
  if (hasFade) {
    if (!map.treeFadeCamPos) map.treeFadeCamPos = { value: new THREE.Vector3() };
    if (!map.treeFadePlayerPos) map.treeFadePlayerPos = { value: new THREE.Vector3() };
    if (!map.treeFadeEnabled) map.treeFadeEnabled = { value: 1.0 };
  }

  const omega = (Math.PI * 2 * freq).toFixed(6);
  const y0 = minY.toFixed(2);
  const y1 = maxY.toFixed(2);
  const folY = hasFade ? Number(foliageMinY).toFixed(2) : '0.00';

  mat.customProgramCacheKey = () => `${key}_${y0}_${y1}${hasFade ? `_f${folY}` : ''}`;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = map.windTime;
    shader.uniforms.uWindAmp = map.windAmp;
    if (hasFade) {
      shader.uniforms.uCamPos = map.treeFadeCamPos;
      shader.uniforms.uPlayerPos = map.treeFadePlayerPos;
      shader.uniforms.uTreeFadeEnabled = map.treeFadeEnabled;
    }

    const fadeVertCommon = hasFade
      ? `\nvarying vec3 vTreeWorldPos;\nvarying float vTreeLocalY;\nvarying float vTreeScale;`
      : '';
    const fadeVertBody = hasFade
      ? `\n          vTreeLocalY = transformed.y;
          vTreeScale = 1.0;
          #ifdef USE_INSTANCING
            vTreeScale = length(vec3(instanceMatrix[0][0], instanceMatrix[0][1], instanceMatrix[0][2]));
          #endif
          vec4 treeWPos = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            treeWPos = instanceMatrix * treeWPos;
          #endif
          vTreeWorldPos = (modelMatrix * treeWPos).xyz;`
      : '';

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\nuniform float uWindTime;\nuniform float uWindAmp;${fadeVertCommon}`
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
          transformed.z += wSwayZ * (uWindAmp * 0.5) * wFactor;${fadeVertBody}
        }`
      );

    if (hasFade) {
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
uniform vec3 uCamPos;
uniform vec3 uPlayerPos;
uniform float uTreeFadeEnabled;
varying vec3 vTreeWorldPos;
varying float vTreeLocalY;
varying float vTreeScale;
float bayer4x4(vec2 p) {
  vec2 c = floor(mod(p, 4.0));
  vec2 c0 = mod(c, 2.0);
  vec2 c1 = floor(c * 0.5);
  float b0 = mod(c0.x * 2.0 + c0.y * 3.0, 4.0);
  float b1 = mod(c1.x * 2.0 + c1.y * 3.0, 4.0);
  return (4.0 * b0 + b1 + 0.5) / 16.0;
}`
        )
        .replace(
          '#include <clipping_planes_fragment>',
          `#include <clipping_planes_fragment>
if (uTreeFadeEnabled > 0.5 && vTreeLocalY >= ${folY}) {
  float camDist = distance(uCamPos, vTreeWorldPos);
  float fadeCam = smoothstep(1.5, 5.0, camDist);

  vec3 camToPlayer = uPlayerPos - uCamPos;
  float segLenSq = dot(camToPlayer, camToPlayer);
  float t = dot(vTreeWorldPos - uCamPos, camToPlayer) / max(segLenSq, 0.0001);
  float fadeRay = 1.0;
  if (t > 0.0 && t < 1.0) {
    vec3 perp = vTreeWorldPos - (uCamPos + camToPlayer * t);
    float lineDist = length(perp);
    float rad = 3.5 * vTreeScale;
    float inSeg = smoothstep(0.0, 0.06, t) * (1.0 - smoothstep(0.88, 1.0, t));
    fadeRay = mix(1.0, smoothstep(rad * 0.25, rad, lineDist), inSeg);
  }
  float vis = min(fadeCam, fadeRay);
  if (vis < 0.999 && vis < bayer4x4(gl_FragCoord.xy)) discard;
}`
        );
    }
  };
  mat.needsUpdate = true;
  return mat;
}
