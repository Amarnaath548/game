import * as THREE from 'three';
import { part, withColor, partColor, merge, mulberry32 } from './geo.js';
import { registerTreeMesh, updateTreeOcclusion } from './treeOcclusion.js';
import { applyWindSway } from './vegWind.js';
import { applyTreeVariation, addTrunkGroundRing } from './vegGround.js';
import { buildTreeInstances } from './vegGlb.js';
import { assetLoader } from '../../core/AssetLoader.js';
import {
  withVerticalGradient, withBarkStripes, jitterGeo,
  buildBranches, makeLeafVariants, buildCanopyBlobs
} from './vegTreeHelpers.js';

export { registerTreeMesh, updateTreeOcclusion, withVerticalGradient, jitterGeo };
export { palms, cacti } from './vegPalmsCacti.js';

function makeBanyanTrunk(trunkBot, trunkTop, isLow) {
  const parts = [];
  const trunkCount = isLow ? 3 : 4;
  const trunkGeo = new THREE.CylinderGeometry(0.42, 0.72, 4.1, 5, 1, true);
  for (let k = 0; k < trunkCount; k++) {
    const a = (k / trunkCount) * Math.PI * 2 + 0.4;
    const r = 0.55 + (k % 2) * 0.14;
    parts.push(part(trunkGeo, [Math.cos(a) * r, 1.95, Math.sin(a) * r], [Math.sin(a) * 0.16, a, -Math.cos(a) * 0.16]));
  }
  // Buttress flares around the fused base
  const flareGeo = new THREE.CylinderGeometry(0.28, 0.78, 2.0, 5, 1, true);
  const flareCount = isLow ? 5 : 6;
  for (let k = 0; k < flareCount; k++) {
    const a = (k / flareCount) * Math.PI * 2 + 0.25;
    parts.push(part(flareGeo, [Math.cos(a) * 1.32, 0.92, Math.sin(a) * 1.32], [Math.sin(a) * 0.44, a, -Math.cos(a) * 0.44]));
  }
  return withBarkStripes(merge(parts), trunkBot, trunkTop, 0, 4.2);
}

function makeAerialRoots(count, rootBot, rootTop, isLow) {
  const specs = [];
  for (let k = 0; k < count; k++) {
    const isPillar = k % 3 === 0;
    const a = (k / count) * Math.PI * 2 + (k % 2) * 0.19;
    const radTop = 2.05 + (k % 3) * 0.42;
    const radBot = radTop + (isPillar ? 0.18 : 0.28);
    const yTop = 4.15 + (k % 2) * 0.45;
    const rBot = isPillar ? 0.21 : 0.09;
    const rTop = isPillar ? 0.17 : 0.11;
    if (isLow) {
      specs.push({ from: [Math.cos(a) * radBot, 0, Math.sin(a) * radBot], to: [Math.cos(a) * radTop, yTop, Math.sin(a) * radTop], rBot, rTop });
    } else {
      const midA = a + ((k % 2) ? 0.06 : -0.06);
      const midR = (radTop + radBot) * 0.52;
      const midY = yTop * 0.52;
      specs.push({ from: [Math.cos(a) * radBot, 0, Math.sin(a) * radBot], to: [Math.cos(midA) * midR, midY, Math.sin(midA) * midR], rBot, rTop: (rBot + rTop) * 0.5 });
      specs.push({ from: [Math.cos(midA) * midR, midY, Math.sin(midA) * midR], to: [Math.cos(a) * radTop, yTop, Math.sin(a) * radTop], rBot: (rBot + rTop) * 0.5, rTop });
    }
  }
  return buildBranches(specs, rootBot, rootTop, 4.6);
}

function makeBanyanModel(pal, { isLow = false, withRoots = true } = {}) {
  const trunkBot = pal.trunkBot ?? pal.trunk ?? 0x8E6238;
  const trunkTop = pal.trunkTop ?? 0xB0804A;
  const parts = [makeBanyanTrunk(trunkBot, trunkTop, isLow)];

  if (withRoots) {
    parts.push(makeAerialRoots(isLow ? 10 : 12, pal.rootBot ?? trunkBot, pal.rootTop ?? trunkTop, isLow));
  }

  // Visible 5-sided tapered branches from fused trunk out to canopy clusters
  const branchCount = isLow ? 6 : 8;
  const branchSpecs = [];
  const tips = [];
  for (let k = 0; k < branchCount; k++) {
    const a = (k / branchCount) * Math.PI * 2 + (k % 2) * 0.18;
    const rTip = 2.85 + (k % 2) * 0.65;
    const yTip = 4.65 + (k % 3) * 0.38;
    const tx = Math.cos(a) * rTip, tz = Math.sin(a) * rTip;
    branchSpecs.push({ from: [Math.cos(a) * 0.45, 3.35, Math.sin(a) * 0.45], to: [tx, yTip, tz], rBot: 0.34, rTop: 0.14 });
    tips.push([tx, yTip, tz, a]);
  }
  parts.push(buildBranches(branchSpecs, trunkBot, trunkTop, 5.8));

  const dark = pal.dark ?? 0x295224;
  const mid = pal.mid ?? 0x4E8A36;
  const hi = pal.hi ?? 0x7DB843;
  const tip = pal.tip ?? 0xC8DC58;
  const vLo = makeLeafVariants({ detail: 0, dark, mid, hi, tip, seed: 11, jitter: 0.18 });
  const vHi = isLow ? vLo : makeLeafVariants({ detail: 1, dark, mid, hi, tip, seed: 21, jitter: 0.15 });

  // 2-3 canopy layers of small jittered leaf-cluster blobs (scale 0.6-1.2)
  const clusters = [];
  const rng = mulberry32(isLow ? 301 : 401);
  // Layer 1: outer ring around branch tips
  tips.forEach(([tx, ty, tz, a]) => {
    clusters.push([tx * 1.15, ty + 0.35, tz * 1.15, 1.05, 0.78]);
    clusters.push([tx * 0.85 + Math.cos(a + 0.6) * 0.75, ty + 0.75, tz * 0.85 + Math.sin(a + 0.6) * 0.75, 0.95, 0.82]);
  });
  // Layer 2 & 3: upper mid & crown cap
  const topCount = isLow ? 2 : 4;
  for (let k = 0; k < topCount; k++) {
    const a = (k / topCount) * Math.PI * 2 + 0.5;
    const r = k === 0 ? 0.35 : 1.35 + rng() * 0.55;
    clusters.push([Math.cos(a) * r, 6.05 + (k % 2) * 0.55, Math.sin(a) * r, 1.05, 0.82]);
  }

  const innerCount = Math.min(clusters.length, isLow ? 0 : 10);
  if (innerCount > 0) {
    parts.push(...buildCanopyBlobs(clusters.slice(0, innerCount), vHi, { seed: 501, scaleRange: [1.55, 2.25], flatY: 0.8 }));
  }
  if (innerCount < clusters.length) {
    parts.push(...buildCanopyBlobs(clusters.slice(innerCount), vLo, { seed: 601, scaleRange: [1.45, 2.15], flatY: 0.8 }));
  }
  return merge(parts);
}

export function banyans(map, { palettes, feature = [], scatter = 0, scatterPalettes = [0], scatterRange = [34, 112], model = null }) {
  const isLow = map.qualityTier === 'LOW';
  const species = model ?? (map.theme?.id === 'snow' ? 'banyan_snow' : 'banyan');
  const colR = assetLoader.getTreeRadius(species, 0.9);
  const trees = feature.map(([x, z, s, p = 0]) => ({ x, z, s, p, landmark: true }));
  trees.forEach((t) => {
    map.placed.push([t.x, t.z, 3.6 * t.s]);
    (map.treeSpots ??= []).push([t.x, t.z, 3.6 * t.s, colR * t.s]);
  });

  let guard = 0, added = 0;
  while (added < scatter && guard++ < 800) {
    const s = 0.95 + map.rng() * 0.5;
    const spot = map.findSpot(scatterRange[0], scatterRange[1], 3.4 * s, 12);
    if (!spot) continue;
    const p = scatterPalettes[Math.floor(map.rng() * scatterPalettes.length)];
    trees.push({ x: spot[0], z: spot[1], s, p, landmark: false });
    map.placed.push([spot[0], spot[1], 3.6 * s]);
    (map.treeSpots ??= []).push([spot[0], spot[1], 3.6 * s, colR * s]);
    added++;
  }
  map.banyanData = trees;

  const glbGeo = assetLoader.getTreeGeometry(species);
  if (glbGeo) {
    buildTreeInstances(map, glbGeo, trees, {
      key: species,
      variation: { seedOffset: 901, scaleVar: [0.85, 1.2] }
    });
  } else {
    const buildGroup = (group, pal, withRoots, seedOff) => {
      if (!group.length) return;
      const mat = applyWindSway(
        new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, flatShading: true }),
        map, { minY: 1.5, maxY: 6.5, amp: 0.08, freq: 1.5, key: 'banyan', foliageMinY: 3.1 }
      );
      const mesh = new THREE.InstancedMesh(makeBanyanModel(pal, { isLow, withRoots }), mat, group.length);
      mesh.castShadow = !isLow;
      mesh.matrixAutoUpdate = false;
      registerTreeMesh(map, mesh, applyTreeVariation(map, mesh, group, { seedOffset: seedOff, scaleVar: [0.85, 1.2] }));
      map.root.add(mesh);
    };

    palettes.forEach((pal, pi) => {
      const group = trees.filter((t) => t.p === pi);
      if (!group.length) return;
      if (isLow) {
        buildGroup(group.filter((t) => t.landmark), pal, true, 901 + pi * 17);
        buildGroup(group.filter((t) => !t.landmark), pal, false, 951 + pi * 17);
      } else {
        buildGroup(group, pal, true, 901 + pi * 17);
      }
    });
  }

  map.addContactShadows(trees.map(({ x, z, s }) => [x, z, s * 3.4, s * 3.4]), 'trees');
  addTrunkGroundRing(map, trees, { trunkRadius: 1.65, perTree: 7, seedOffset: 401 });
}

function makePineModel(green, white, trunk, tiers) {
  const parts = [withColor(new THREE.CylinderGeometry(0.32, 0.52, 2.2, 6, 1, true).translate(0, 1.1, 0), trunk)];
  const coneGeo = new THREE.ConeGeometry(1.9, 3.1, 8);
  for (let k = 0; k < tiers; k++) {
    const r = 1 - k * 0.2, y = 2.5 + k * 2.2, sy = 1 - k * 0.05, rot = k * 0.7;
    parts.push(partColor(coneGeo, green, [0, y, 0], [0, rot, 0], [r, sy, r]));
    parts.push(partColor(coneGeo, white, [0, y + 0.34, 0], [0, rot, 0], [r * 0.86, 0.92 - k * 0.05, r * 0.86]));
  }
  return merge(parts);
}

export function pines(map, { groves, green, white, trunk, solo = 0, tiers = 4, scale = [0.95, 1.55], model = 'pine_snow' }) {
  const trees = [];
  groves.forEach(([cx, cz, n, spread]) => {
    let tries = 0, added = 0;
    while (added < n && tries++ < 120) {
      const a = map.rng() * Math.PI * 2, d = Math.sqrt(map.rng()) * spread;
      const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
      const s = scale[0] + map.rng() * (scale[1] - scale[0]);
      if (!map.isClear(x, z, 2.2 * s, { rim: 6 })) continue;
      if (trees.some((t) => Math.hypot(t[0] - x, t[1] - z) < 3.6)) continue;
      trees.push([x, z, s]);
      added++;
    }
  });
  for (let i = 0; i < solo; i++) {
    const s = 0.85 + map.rng() * 0.5;
    const spot = map.findSpot(30, 110, 2.4 * s, 20, { rim: 6 });
    if (spot) trees.push([spot[0], spot[1], s]);
  }
  if (!trees.length) return;

  const colR = assetLoader.getTreeRadius(model, 0.5);
  const items = trees.map(([x, z, s]) => {
    map.placed.push([x, z, 2.4 * s]);
    (map.treeSpots ??= []).push([x, z, 2.4 * s, colR * s]);
    return { x, z, s };
  });
  const glbGeo = assetLoader.getTreeGeometry(model);
  if (glbGeo) {
    buildTreeInstances(map, glbGeo, items, { key: model, variation: { seedOffset: 701, leanMax: 0.05 } });
  } else {
    const mat = applyWindSway(
      new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, flatShading: true }),
      map, { minY: 1.5, maxY: 7.5, amp: 0.08, freq: 1.5, key: 'pine', foliageMinY: 2.2 }
    );
    const mesh = new THREE.InstancedMesh(makePineModel(green, white, trunk, tiers), mat, trees.length);
    mesh.castShadow = map.qualityTier !== 'LOW';
    mesh.matrixAutoUpdate = false;
    registerTreeMesh(map, mesh, applyTreeVariation(map, mesh, items, { seedOffset: 701, leanMax: 0.05 }));
    map.root.add(mesh);
  }
  map.addContactShadows(trees.map(([x, z, s]) => [x, z, s * 2.4, s * 2.4]), 'pines');
  addTrunkGroundRing(map, items, { trunkRadius: 0.9, perTree: 5, seedOffset: 709 });
}
