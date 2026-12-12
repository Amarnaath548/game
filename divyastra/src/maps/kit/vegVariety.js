import * as THREE from 'three';
import { part, merge, lambert, put, mulberry32 } from './geo.js';
import { registerTreeMesh } from './vegTrees.js';
import {
  withVerticalGradient, withBarkStripes,
  buildBranches, makeLeafVariants, buildCanopyBlobs
} from './vegTreeHelpers.js';
import { applyWindSway } from './vegWind.js';
import { applyTreeVariation, addTrunkGroundRing } from './vegGround.js';
import { buildTreeInstances, groupBySpecies } from './vegGlb.js';
import { assetLoader } from '../../core/AssetLoader.js';

export { bananas, bamboos } from './vegClumps.js';

const PEEPAL_BY_BIOME = {
  grass: ['peepal', 'neem', 'mango', 'tamarind'],
  autumn: ['peepal', 'tree_autumn', 'tree_dead'],
  snow: ['tree_dead'],
  desert: ['neem', 'tree_dead']
};

const GULMOHAR_BY_BIOME = {
  grass: ['gulmohar', 'acacia'],
  autumn: ['gulmohar', 'tree_autumn']
};

function makePeepalModel(isLow, pal = {}) {
  const trunkBot = pal.trunkBot ?? 0x6E4E32;
  const trunkTop = pal.trunkTop ?? 0x926B44;
  const trunk = withBarkStripes(
    part(new THREE.CylinderGeometry(0.38, 0.82, 3.8, 6, 1, true), [0, 1.9, 0]),
    trunkBot, trunkTop, 0, 4.0
  );

  const branchCount = isLow ? 5 : 6;
  const branchSpecs = [];
  const clusters = [];
  const rng = mulberry32(isLow ? 711 : 721);

  for (let k = 0; k < branchCount; k++) {
    const a = (k / branchCount) * Math.PI * 2 + 0.2;
    const rTip = 1.85 + (k % 2) * 0.35;
    const yTip = 4.65 + (k % 2) * 0.45;
    const tx = Math.cos(a) * rTip, tz = Math.sin(a) * rTip;
    branchSpecs.push({ from: [0, 3.25, 0], to: [tx, yTip, tz], rBot: 0.25, rTop: 0.1 });
    // Layer 1: drooping edge clusters
    clusters.push([tx * 1.24, yTip - 0.32, tz * 1.24, 1.0, 1.24]);
    // Layer 2: mid dome clusters
    clusters.push([tx * 0.72, yTip + 0.88, tz * 0.72, 1.08, 0.95]);
  }
  // Layer 3: round dome top cap
  const topCount = isLow ? 3 : 6;
  for (let k = 0; k < topCount; k++) {
    const a = (k / topCount) * Math.PI * 2 + 0.4;
    const r = k === 0 ? 0.2 : 0.78 + rng() * 0.35;
    clusters.push([Math.cos(a) * r, 6.45 + (k % 2) * 0.48, Math.sin(a) * r, 1.05, 0.96]);
  }

  const dark = pal.dark ?? 0x2E6626;
  const mid = pal.mid ?? 0x529A38;
  const hi = pal.hi ?? 0x84C84A;
  const tip = pal.tip ?? 0xD2EA6A;
  const vLo = makeLeafVariants({ detail: 0, dark, mid, hi, tip, seed: 31, jitter: 0.16 });
  const vHi = isLow ? vLo : makeLeafVariants({ detail: 1, dark, mid, hi, tip, seed: 41, jitter: 0.14 });

  const parts = [trunk, buildBranches(branchSpecs, trunkBot, trunkTop, 5.4)];
  const hiCount = isLow ? 0 : Math.min(10, clusters.length);
  if (hiCount > 0) parts.push(...buildCanopyBlobs(clusters.slice(0, hiCount), vHi, { seed: 731, scaleRange: [1.3, 1.9] }));
  if (hiCount < clusters.length) parts.push(...buildCanopyBlobs(clusters.slice(hiCount), vLo, { seed: 741, scaleRange: [1.25, 1.85] }));
  return merge(parts);
}

export function peepalNeem(map, { count = 6, range = [32, 110], palette = {}, models = null } = {}) {
  const isLow = map.qualityTier === 'LOW';
  const speciesList = models?.length ? models : (PEEPAL_BY_BIOME[map.theme?.id] ?? ['peepal']);
  const list = [];
  for (let i = 0; i < count; i++) {
    const s = 0.85 + map.rng() * 0.4;
    const spot = map.findSpot(range[0], range[1], 2.8 * s, 24);
    if (!spot) continue;
    const species = speciesList[list.length % speciesList.length];
    const colR = assetLoader.getTreeRadius(species, 0.55);
    list.push({ x: spot[0], z: spot[1], s, species });
    map.placed.push([spot[0], spot[1], 2.8 * s]);
    (map.treeSpots ??= []).push([spot[0], spot[1], 2.8 * s, colR * s]);
  }
  if (!list.length) return;

  let gi = 0;
  for (const [species, group] of groupBySpecies(list)) {
    const glbGeo = assetLoader.getTreeGeometry(species);
    if (glbGeo) {
      buildTreeInstances(map, glbGeo, group, { key: species, variation: { seedOffset: 503 + gi * 13 } });
    } else {
      const mat = applyWindSway(
        new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, flatShading: true }),
        map, { minY: 1.5, maxY: 7.5, amp: 0.08, freq: 1.5, key: 'peepal', foliageMinY: 3.0 }
      );
      const mesh = new THREE.InstancedMesh(makePeepalModel(isLow, palette), mat, group.length);
      mesh.castShadow = !isLow;
      mesh.matrixAutoUpdate = false;
      registerTreeMesh(map, mesh, applyTreeVariation(map, mesh, group, { seedOffset: 503 + gi * 13 }));
      map.root.add(mesh);
    }
    gi++;
  }
  map.addContactShadows(list.map((t) => [t.x, t.z, t.s * 2.5, t.s * 2.5]), 'peepal');
  addTrunkGroundRing(map, list, { trunkRadius: 1.0, perTree: 5, seedOffset: 509 });
}

const ACACIA_LAYERS = [
  // Layer 1 (low, ragged outer shelf)
  [0.15, 3.05, 4.25], [1.45, 3.35, 4.35], [2.95, 2.85, 4.2], [4.35, 3.25, 4.3], [5.45, 2.75, 4.4],
  // Layer 2 (mid offset shelf)
  [0.65, 2.25, 4.85], [2.05, 2.55, 4.95], [3.55, 2.05, 4.8], [4.95, 2.4, 4.9], [5.85, 1.85, 4.95],
  // Layer 3 (upper shelf)
  [0.95, 1.45, 5.45], [2.55, 1.65, 5.55], [4.1, 1.35, 5.45], [5.3, 1.55, 5.55],
  // Layer 4 (top cap)
  [1.2, 0.55, 6.0], [3.8, 0.75, 5.95], [5.1, 0.45, 6.05]
];

function makeGulmoharModel(isLow, pal = {}) {
  const trunkBot = pal.trunkBot ?? 0x6A4A2E;
  const trunkTop = pal.trunkTop ?? 0x8C633E;
  const trunk = withBarkStripes(
    part(new THREE.CylinderGeometry(0.38, 0.76, 3.2, 6, 1, true), [0, 1.6, 0]),
    trunkBot, trunkTop, 0, 3.4
  );

  // Visible forked branches: 4 primary -> 8 secondary
  const branchSpecs = [];
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + 0.35;
    const jx = Math.cos(a) * 1.35, jy = 3.75 + (k % 2) * 0.25, jz = Math.sin(a) * 1.35;
    branchSpecs.push({ from: [0, 2.75, 0], to: [jx, jy, jz], rBot: 0.28, rTop: 0.16 });
    const aL = a - 0.42, aR = a + 0.42;
    branchSpecs.push({ from: [jx, jy, jz], to: [Math.cos(aL) * 2.85, jy + 0.72, Math.sin(aL) * 2.85], rBot: 0.15, rTop: 0.07 });
    branchSpecs.push({ from: [jx, jy, jz], to: [Math.cos(aR) * 2.55, jy + 1.08, Math.sin(aR) * 2.55], rBot: 0.15, rTop: 0.07 });
  }

  const dark = pal.dark ?? 0x336B28;
  const mid = pal.mid ?? 0x56963A;
  const hi = pal.hi ?? 0x7EC048;
  const tip = pal.tip ?? 0xB4D85A;
  const vLo = makeLeafVariants({ detail: 0, dark, mid, hi, tip, seed: 51, jitter: 0.18 });
  const vHi = isLow ? vLo : makeLeafVariants({ detail: 1, dark, mid, hi, tip, seed: 61, jitter: 0.15 });

  const layerList = isLow ? ACACIA_LAYERS.slice(0, 14) : ACACIA_LAYERS;
  const clusters = layerList.map(([a, r, y]) => [Math.cos(a) * r, y, Math.sin(a) * r, 1.08, 0.56]);
  const parts = [trunk, buildBranches(branchSpecs, trunkBot, trunkTop, 5.2)];
  const hiCount = isLow ? 0 : 9;
  if (hiCount > 0) parts.push(...buildCanopyBlobs(clusters.slice(0, hiCount), vHi, { seed: 811, scaleRange: [1.4, 2.0], flatY: 0.6 }));
  if (hiCount < clusters.length) parts.push(...buildCanopyBlobs(clusters.slice(hiCount), vLo, { seed: 821, scaleRange: [1.35, 1.95], flatY: 0.6 }));

  if (isLow) {
    const dotGeo = withVerticalGradient(new THREE.IcosahedronGeometry(0.4, 0), 0xD93814, 0xFF8C24, 0xFFB040, -0.4, 0.4, 0xFF6B2B);
    layerList.slice(0, 5).forEach(([a, r, y]) => {
      parts.push(part(dotGeo, [Math.cos(a) * r * 0.92, y + 0.42, Math.sin(a) * r * 0.92], [0, a, 0], [1.1, 0.55, 1.1]));
    });
  }
  return merge(parts);
}

export function gulmohars(map, { count = 5, range = [34, 108], palette = {}, models = null } = {}) {
  const isLow = map.qualityTier === 'LOW';
  const speciesList = models?.length ? models : (GULMOHAR_BY_BIOME[map.theme?.id] ?? ['gulmohar']);
  const list = [];
  for (let i = 0; i < count; i++) {
    const s = 0.9 + map.rng() * 0.35;
    const spot = map.findSpot(range[0], range[1], 3.2 * s, 24);
    if (!spot) continue;
    const species = speciesList[list.length % speciesList.length];
    const colR = assetLoader.getTreeRadius(species, 0.55);
    list.push({ x: spot[0], z: spot[1], s, species });
    map.placed.push([spot[0], spot[1], 3.2 * s]);
    (map.treeSpots ??= []).push([spot[0], spot[1], 3.2 * s, colR * s]);
  }
  if (!list.length) return;

  let gi = 0;
  for (const [species, group] of groupBySpecies(list)) {
    const glbGeo = assetLoader.getTreeGeometry(species);
    if (glbGeo) {
      buildTreeInstances(map, glbGeo, group, { key: species, variation: { seedOffset: 607 + gi * 13 } });
    } else {
      const mat = applyWindSway(
        new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, flatShading: true }),
        map, { minY: 1.5, maxY: 5.5, amp: 0.08, freq: 1.5, key: 'gulmohar', foliageMinY: 3.4 }
      );
      const mesh = new THREE.InstancedMesh(makeGulmoharModel(isLow, palette), mat, group.length);
      mesh.castShadow = !isLow;
      mesh.matrixAutoUpdate = false;
      const occ = applyTreeVariation(map, mesh, group, { seedOffset: 607 + gi * 13 });
      registerTreeMesh(map, mesh, occ);
      map.root.add(mesh);
      if (!isLow) addFallbackBlossoms(map, occ, palette);
    }
    gi++;
  }
  map.addContactShadows(list.map((t) => [t.x, t.z, t.s * 3.0, t.s * 3.0]), 'gulmohar');
  addTrunkGroundRing(map, list, { trunkRadius: 1.1, perTree: 5, seedOffset: 613 });
}

function addFallbackBlossoms(map, occ, palette) {
  const blossomCols = palette.blossoms ?? [0xE8451E, 0xFF6B2B, 0xFF8C24];
  const blobsPerTree = 10;
  const bMesh = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(0.4, 0),
    applyWindSway(lambert(0xffffff), map, { minY: 0.0, maxY: 1.0, amp: 0.08, freq: 1.5, key: 'blossom', foliageMinY: -10.0 }),
    occ.length * blobsPerTree
  );
  bMesh.matrixAutoUpdate = false;
  const col = new THREE.Color();
  const occItems = [];
  let idx = 0;
  occ.forEach((t) => {
    const cosR = Math.cos(t.ry), sinR = Math.sin(t.ry);
    for (let k = 0; k < blobsPerTree; k++) {
      const [a, r, y] = ACACIA_LAYERS[k % ACACIA_LAYERS.length];
      const lx = Math.cos(a) * r + (map.rng() - 0.5) * 1.1;
      const lz = Math.sin(a) * r + (map.rng() - 0.5) * 1.1;
      const ly = (y + 0.42) * t.sy;
      const wx = t.x + (lx * cosR + lz * sinR) * t.sx;
      const wz = t.z + (-lx * sinR + lz * cosR) * t.sz;
      const bs = (0.7 + map.rng() * 0.45) * t.sx;
      put(map, bMesh, idx, wx, ly, wz, bs * 1.25, bs * 0.58, bs * 1.25, map.rng() * 3);
      col.setHex(blossomCols[idx % blossomCols.length]);
      bMesh.setColorAt(idx, col);
      occItems.push({ x: wx, z: wz, ax: t.x, az: t.z, baseY: ly, sx: bs * 1.25, sy: bs * 0.58, sz: bs * 1.25, ry: 0 });
      idx++;
    }
  });
  registerTreeMesh(map, bMesh, occItems);
  bMesh.instanceMatrix.needsUpdate = true;
  if (bMesh.instanceColor) bMesh.instanceColor.needsUpdate = true;
  bMesh.updateMatrix();
  map.root.add(bMesh);
}
