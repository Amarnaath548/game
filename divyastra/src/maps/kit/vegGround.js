import * as THREE from 'three';
import { mulberry32, merge, partColor, put } from './geo.js';

const _col = new THREE.Color();

/**
 * Applies per-instance Y rotation, scale jitter, slight lean, and +/-8% hue/brightness tint
 * without touching map.rng so tree positions and collision radii stay unchanged.
 */
export function applyTreeVariation(map, mesh, items, {
  seedOffset = 901,
  leanMax = 0.065,
  scaleVar = [0.85, 1.2],
  hueShift = 0.08,
  brightShift = 0.08,
  keepBaseScale = false
} = {}) {
  const rng = mulberry32(((map.theme?.seed ?? 2026) + seedOffset) >>> 0);
  const occItems = [];
  const [sMin, sMax] = scaleVar;

  for (let i = 0; i < items.length; i++) {
    const t = items[i];
    const ry = t.ry ?? (rng() * Math.PI * 2);
    const rx = (rng() - 0.5) * 2 * leanMax;
    const rz = (rng() - 0.5) * 2 * leanMax;
    const sv = keepBaseScale ? 1.0 : (sMin + rng() * (sMax - sMin));
    const sx = (t.sx ?? t.s ?? 1) * sv;
    const sy = (t.sy ?? t.s ?? 1) * (sv * (0.95 + rng() * 0.1));
    const sz = (t.sz ?? t.s ?? 1) * sv;

    put(map, mesh, i, t.x, 0, t.z, sx, sy, sz, ry, rx, rz);

    // +/-8% hue & brightness variation
    const hDelta = (rng() - 0.5) * 2 * hueShift;
    const lDelta = (rng() - 0.5) * 2 * brightShift;
    _col.setRGB(1, 1, 1);
    _col.offsetHSL(hDelta, 0, lDelta);
    // Clamp slightly above 0 so no instance ever goes pure black
    _col.r = Math.max(0.75, Math.min(1.18, _col.r));
    _col.g = Math.max(0.75, Math.min(1.18, _col.g));
    _col.b = Math.max(0.75, Math.min(1.18, _col.b));
    mesh.setColorAt(i, _col);

    occItems.push({ x: t.x, z: t.z, sx, sy, sz, rx, ry, rz });
  }

  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.updateMatrix();
  return occItems;
}

function makeGroundTuftGeo(colors) {
  const blade = new THREE.ConeGeometry(0.14, 0.42, 3);
  const parts = [];
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2 + 0.2;
    const col = colors[k % colors.length];
    parts.push(partColor(blade, col, [Math.cos(a) * 0.1, 0.16, Math.sin(a) * 0.1], [Math.sin(a) * 0.45, a, -Math.cos(a) * 0.45], [1, 0.8 + (k % 2) * 0.25, 0.4]));
  }
  return merge(parts);
}

/**
 * Adds an instanced ring of fallen leaves / small grass tufts around tree trunks (MEDIUM/HIGH only).
 */
export function addTrunkGroundRing(map, trees, {
  trunkRadius = 1.1,
  perTree = 6,
  seedOffset = 313,
  colors = null
} = {}) {
  if (!trees?.length || map.qualityTier === 'LOW') return null;

  const themeId = map.theme?.id ?? 'grass';
  const palette = colors ?? (
    themeId === 'autumn' ? [0xB8532A, 0xD97034, 0x9A6A28]
      : themeId === 'desert' ? [0x9A8E44, 0xB89852, 0x7A7E38]
        : themeId === 'snow' ? [0x4E6E5E, 0x8AA098, 0xCBD8DE]
          : [0x4F8B32, 0x6AA83E, 0x89BD48]
  );

  const rng = mulberry32(((map.theme?.seed ?? 2026) + seedOffset) >>> 0);
  const geo = makeGroundTuftGeo(palette);
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, flatShading: true });
  const total = trees.length * perTree;
  const mesh = new THREE.InstancedMesh(geo, mat, total);
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  mesh.matrixAutoUpdate = false;

  const col = new THREE.Color();
  let idx = 0;
  for (let i = 0; i < trees.length; i++) {
    const t = trees[i];
    const s = t.s ?? 1;
    for (let k = 0; k < perTree; k++) {
      const a = (k / perTree) * Math.PI * 2 + (rng() - 0.5) * 0.7;
      const r = trunkRadius * s * (0.85 + rng() * 1.1);
      const x = t.x + Math.cos(a) * r;
      const z = t.z + Math.sin(a) * r;
      const ts = (0.75 + rng() * 0.6) * Math.min(1.3, s);
      const sy = themeId === 'autumn' ? ts * 0.35 : ts;
      put(map, mesh, idx, x, 0.02, z, ts, sy, ts, rng() * Math.PI * 2);
      const b = 0.88 + rng() * 0.24;
      col.setRGB(b, b, b);
      mesh.setColorAt(idx, col);
      idx++;
    }
  }

  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.updateMatrix();
  map.root.add(mesh);
  return mesh;
}
