import * as THREE from 'three';
import { merge } from './geo.js';
import { applyWindSway } from './vegWind.js';
import { applyTreeVariation } from './vegGround.js';
import { registerTreeMesh } from './treeOcclusion.js';

function normalizeColorAttr(geo, fallbackColor) {
  const count = geo.attributes.position.count;
  const src = geo.attributes.color;
  const out = new Float32Array(count * 3);
  if (src) {
    for (let i = 0; i < count; i++) {
      out[i * 3] = src.getX(i);
      out[i * 3 + 1] = src.getY(i);
      out[i * 3 + 2] = src.getZ(i);
    }
  } else {
    const c = fallbackColor || new THREE.Color(0xffffff);
    for (let i = 0; i < count; i++) {
      out[i * 3] = c.r;
      out[i * 3 + 1] = c.g;
      out[i * 3 + 2] = c.b;
    }
  }
  geo.setAttribute('color', new THREE.BufferAttribute(out, 3));
}

/**
 * Extracts a single merged BufferGeometry (non-indexed, position/normal/RGB color)
 * from a loaded tree GLB scene with node transforms baked in.
 */
export function extractTreeGeometry(scene) {
  if (!scene) return null;
  scene.updateMatrixWorld(true);
  const parts = [];
  scene.traverse((node) => {
    if (!node.isMesh || !node.geometry) return;
    const base = node.geometry.index ? node.geometry.toNonIndexed() : node.geometry.clone();
    base.applyMatrix4(node.matrixWorld);
    if (!base.attributes.normal) base.computeVertexNormals();
    const mat = Array.isArray(node.material) ? node.material[0] : node.material;
    normalizeColorAttr(base, mat?.color);
    for (const k of Object.keys(base.attributes)) {
      if (k !== 'position' && k !== 'normal' && k !== 'color') base.deleteAttribute(k);
    }
    parts.push(base);
  });
  if (!parts.length) return null;
  const geo = parts.length === 1 ? parts[0] : merge(parts);
  geo.computeBoundingBox();
  geo.userData.height = geo.boundingBox ? geo.boundingBox.max.y : 8;
  return geo;
}

const WIND_PROFILES = {
  pine_snow:    [0.15, 0.85, 0.22],
  palm_coconut: [0.20, 0.92, 0.70],
  palm_date:    [0.20, 0.92, 0.70],
  banana:       [0.15, 0.95, 0.30],
  bamboo:       [0.15, 0.95, 0.55]
};

/**
 * Builds an InstancedMesh for a tree group with vertexColors, flatShading,
 * wind sway + dithered foliage fade, per-instance variation, and occlusion registration.
 */
export function buildTreeInstances(map, geo, items, {
  key = 'tree',
  castShadow = true,
  registerOcclusion = true,
  variation = {}
} = {}) {
  if (!items?.length || !geo) return null;
  if (!geo.boundingBox) geo.computeBoundingBox();
  const h = Math.max(2, geo.userData.height ?? geo.boundingBox?.max.y ?? 8);
  const [fMin, fMax, fFol] = WIND_PROFILES[key] ?? [0.20, 0.90, 0.38];

  const mat = applyWindSway(
    new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, flatShading: true }),
    map,
    { minY: h * fMin, maxY: h * fMax, amp: 0.08, freq: 1.5, key, foliageMinY: h * fFol }
  );
  const mesh = new THREE.InstancedMesh(geo, mat, items.length);
  mesh.castShadow = castShadow && map.qualityTier !== 'LOW';
  mesh.matrixAutoUpdate = false;
  const occ = applyTreeVariation(map, mesh, items, variation);
  if (registerOcclusion) registerTreeMesh(map, mesh, occ, getTreeMeta(key));
  map.root.add(mesh);
  return occ;
}

/** Groups items by species key, preserving insertion order. */
export function groupBySpecies(items) {
  const groups = new Map();
  for (const item of items) {
    const sp = item.species;
    if (!groups.has(sp)) groups.set(sp, []);
    groups.get(sp).push(item);
  }
  return groups;
}

let _manifestPromise = null;
const _treeMeta = new Map();

export function loadTreeManifest() {
  if (_manifestPromise) return _manifestPromise;
  _manifestPromise = fetch('./models/manifest.json')
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => {
      for (const entry of data?.assets || []) {
        if (entry.category !== 'trees') continue;
        _treeMeta.set(entry.name, entry);
        if (entry.name.endsWith('_clump')) {
          _treeMeta.set(entry.name.replace(/_clump$/, ''), entry);
        }
      }
      return _treeMeta;
    })
    .catch(() => null);
  return _manifestPromise;
}

export function getTreeRadius(treeId, fallback = 0.5) {
  return _treeMeta.get(treeId)?.collisionRadius ?? fallback;
}

export function getTreeMeta(treeId) {
  return _treeMeta.get(treeId) ?? null;
}
