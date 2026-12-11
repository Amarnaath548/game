import * as THREE from 'three';
import { part, withColor, partColor, merge, mulberry32 } from './geo.js';
import { registerTreeMesh, updateTreeOcclusion } from './treeOcclusion.js';
import { applyWindSway } from './vegWind.js';
import { applyTreeVariation, addTrunkGroundRing } from './vegGround.js';

export { registerTreeMesh, updateTreeOcclusion };
export { palms, cacti } from './vegPalmsCacti.js';

const _cBot = new THREE.Color();
const _cTop = new THREE.Color();
const _cTip = new THREE.Color();
const _cTmp = new THREE.Color();

export function withVerticalGradient(geo, botHex, topHex, tipHex = null, yMin = -1, yMax = 1) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  const pos = g.attributes.position;
  const count = pos.count;
  const colors = new Float32Array(count * 3);
  _cBot.setHex(botHex);
  _cTop.setHex(topHex);
  if (tipHex !== null) _cTip.setHex(tipHex);
  const invSpan = 1 / Math.max(0.001, yMax - yMin);

  for (let i = 0; i < count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const t = Math.max(0, Math.min(1, (y - yMin) * invSpan));
    _cTmp.copy(_cBot).lerp(_cTop, t);
    if (tipHex !== null && t > 0.52) {
      const sunDot = Math.max(0, x * 0.35 + z * 0.25 + y * 0.65);
      const tipMix = Math.min(1, Math.max(0, (t - 0.52) * 1.4 + sunDot * 0.35));
      _cTmp.lerp(_cTip, tipMix);
    }
    colors[i * 3] = _cTmp.r;
    colors[i * 3 + 1] = _cTmp.g;
    colors[i * 3 + 2] = _cTmp.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return g;
}

export function jitterGeo(geo, amount, seed = 1) {
  const g = geo.clone();
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const qx = Math.round(x * 100), qy = Math.round(y * 100), qz = Math.round(z * 100);
    const h = Math.sin(qx * 12.9898 + qy * 78.233 + qz * 37.719 + seed * 19.31) * 43758.5453;
    const f = 1 + ((h - Math.floor(h)) * 2 - 1) * amount;
    pos.setXYZ(i, x * f, y * f, z * f);
  }
  pos.needsUpdate = true;
  g.computeVertexNormals();
  return g;
}

function makeBanyanTrunk(trunkBot, trunkTop, isLow) {
  const parts = [part(new THREE.CylinderGeometry(1.15, 1.85, 4.6, 7, 1, true), [0, 2.3, 0])];
  const flareGeo = new THREE.CylinderGeometry(0.4, 0.92, 2.3, 5, 1, true);
  const flareCount = isLow ? 4 : 5;
  for (let k = 0; k < flareCount; k++) {
    const a = (k / flareCount) * Math.PI * 2 + 0.35;
    parts.push(part(flareGeo, [Math.cos(a) * 1.55, 1.05, Math.sin(a) * 1.55], [Math.sin(a) * 0.38, a, -Math.cos(a) * 0.38]));
  }
  // 2-3 twisted sub-trunks merging upward
  const subCount = isLow ? 2 : 3;
  const subLo = new THREE.CylinderGeometry(0.38, 0.56, 2.3, 5, 1, true);
  const subHi = new THREE.CylinderGeometry(0.28, 0.38, 2.2, 5, 1, true);
  for (let k = 0; k < subCount; k++) {
    const a = (k / subCount) * Math.PI * 2 + 0.9;
    const aTwist = a + 0.45;
    parts.push(part(subLo, [Math.cos(a) * 1.05, 1.15, Math.sin(a) * 1.05], [Math.sin(a) * 0.18, a, -Math.cos(a) * 0.18]));
    parts.push(part(subHi, [Math.cos(aTwist) * 0.72, 3.1, Math.sin(aTwist) * 0.72], [-Math.sin(aTwist) * 0.22, aTwist, Math.cos(aTwist) * 0.22]));
  }
  return withVerticalGradient(merge(parts), trunkBot, trunkTop, null, 0, 4.6);
}

function makeAerialRoots(count, rootBot, rootTop) {
  const parts = [];
  const thinUp = new THREE.CylinderGeometry(0.14, 0.1, 2.3, 5, 1, true);
  const thinDn = new THREE.CylinderGeometry(0.1, 0.08, 2.2, 5, 1, true);
  const pillarUp = new THREE.CylinderGeometry(0.26, 0.22, 2.3, 5, 1, true);
  const pillarDn = new THREE.CylinderGeometry(0.22, 0.28, 2.2, 5, 1, true);
  for (let k = 0; k < count; k++) {
    const isPillar = k % 3 === 0;
    const a = (k / count) * Math.PI * 2 + (k % 2) * 0.18;
    const rad = (isPillar ? 2.15 : 2.35) + ((k * 3) % 3) * 0.38;
    const cx = Math.cos(a) * rad, cz = Math.sin(a) * rad;
    const leanX = Math.sin(a) * 0.12, leanZ = -Math.cos(a) * 0.12;
    parts.push(part(isPillar ? pillarUp : thinUp, [cx * 0.92, 3.25, cz * 0.92], [leanX, 0, leanZ]));
    parts.push(part(isPillar ? pillarDn : thinDn, [cx, 1.08, cz], [-leanX * 0.35, 0, -leanZ * 0.35]));
  }
  return withVerticalGradient(merge(parts), rootBot, rootTop, null, 0, 4.4);
}

const BANYAN_LOBES_10 = [
  [0.0, 2.7, 4.4, 2.6, 1.35, 2.6],
  [1.26, 2.6, 4.75, 2.45, 1.3, 2.45],
  [2.51, 2.8, 4.35, 2.65, 1.35, 2.65],
  [3.77, 2.55, 4.65, 2.5, 1.25, 2.5],
  [5.03, 2.75, 4.5, 2.55, 1.35, 2.55],
  [0.65, 1.45, 5.75, 2.45, 1.35, 2.45],
  [2.75, 1.5, 5.9, 2.4, 1.3, 2.4],
  [4.8, 1.35, 5.65, 2.35, 1.3, 2.35],
  [1.7, 0.45, 6.85, 2.2, 1.25, 2.2],
  [4.2, 0.35, 7.1, 1.95, 1.15, 1.95]
];

function makeBanyanModel(pal, { isLow = false, withRoots = true } = {}) {
  const trunkBot = pal.trunkBot ?? pal.trunk ?? 0x7A5230;
  const trunkTop = pal.trunkTop ?? 0x9A6B3C;
  const parts = [makeBanyanTrunk(trunkBot, trunkTop, isLow)];

  if (withRoots) {
    parts.push(makeAerialRoots(isLow ? 6 : 9, pal.rootBot ?? trunkBot, pal.rootTop ?? trunkTop));
  }

  const botCol = pal.dark ?? 0x2F5A2A;
  const topCol = pal.hi ?? 0x7DB843;
  const tipCol = pal.tip ?? 0xB5D35A;
  const warmTop = new THREE.Color(topCol).offsetHSL(-0.04, 0.06, 0.04).getHex();
  const warmTip = new THREE.Color(tipCol).offsetHSL(-0.05, 0.08, 0.05).getHex();

  const baseIco = new THREE.IcosahedronGeometry(1, 1);
  const lobeVariants = [
    withVerticalGradient(jitterGeo(baseIco, 0.13, 1), botCol, topCol, tipCol, -0.9, 0.95),
    withVerticalGradient(jitterGeo(baseIco, 0.15, 2), botCol, topCol, tipCol, -0.9, 0.95),
    withVerticalGradient(jitterGeo(baseIco, 0.14, 3), botCol, warmTop, warmTip, -0.9, 0.95)
  ];

  const rng = mulberry32(isLow ? 101 : 202);
  const lobes = isLow ? BANYAN_LOBES_10.slice(0, 8) : BANYAN_LOBES_10;
  lobes.forEach(([ang, rad, y, sx, sy, sz], idx) => {
    const sc = 0.8 + rng() * 0.4; // per-lobe random scale 0.8-1.2
    const geo = idx % 3 === 2 ? lobeVariants[2] : lobeVariants[idx % 2];
    parts.push(part(geo, [Math.cos(ang) * rad, y, Math.sin(ang) * rad], [0, ang, 0], [sx * sc, sy * (0.9 + rng() * 0.2), sz * sc]));
  });

  if (!isLow) {
    const clumpGeo = withVerticalGradient(new THREE.IcosahedronGeometry(0.55, 0), botCol, topCol, warmTip, -0.5, 0.5);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + 0.3;
      const r = 4.1 + (k % 2) * 0.65;
      const y = 4.4 + (k % 3) * 0.85;
      const s = 0.8 + rng() * 0.5;
      parts.push(part(clumpGeo, [Math.cos(a) * r, y, Math.sin(a) * r], [rng(), a, rng()], [s * 1.2, s * 0.85, s]));
    }
  }
  return merge(parts);
}

export function banyans(map, { palettes, feature = [], scatter = 0, scatterPalettes = [0], scatterRange = [34, 112] }) {
  const isLow = map.qualityTier === 'LOW';
  const trees = feature.map(([x, z, s, p = 0]) => ({ x, z, s, p, landmark: true }));
  trees.forEach((t) => {
    map.placed.push([t.x, t.z, 3.6 * t.s]);
    (map.treeSpots ??= []).push([t.x, t.z, 3.6 * t.s, 0.9 * t.s]);
  });

  let guard = 0, added = 0;
  while (added < scatter && guard++ < 800) {
    const s = 0.95 + map.rng() * 0.5;
    const spot = map.findSpot(scatterRange[0], scatterRange[1], 3.4 * s, 12);
    if (!spot) continue;
    const p = scatterPalettes[Math.floor(map.rng() * scatterPalettes.length)];
    trees.push({ x: spot[0], z: spot[1], s, p, landmark: false });
    map.placed.push([spot[0], spot[1], 3.6 * s]);
    (map.treeSpots ??= []).push([spot[0], spot[1], 3.6 * s, 0.9 * s]);
    added++;
  }
  map.banyanData = trees;

  const buildGroup = (group, pal, withRoots, seedOff) => {
    if (!group.length) return;
    const mat = applyWindSway(
      new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, flatShading: true }),
      map, { minY: 1.5, maxY: 6.5, amp: 0.08, freq: 1.5, key: 'banyan', foliageMinY: 3.1 }
    );
    const mesh = new THREE.InstancedMesh(makeBanyanModel(pal, { isLow, withRoots }), mat, group.length);
    mesh.castShadow = !isLow;
    mesh.matrixAutoUpdate = false;
    const occ = applyTreeVariation(map, mesh, group, { seedOffset: seedOff, scaleVar: [0.85, 1.2] });
    registerTreeMesh(map, mesh, occ);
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

export function pines(map, { groves, green, white, trunk, solo = 0, tiers = 4, scale = [0.95, 1.55] }) {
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

  const mat = applyWindSway(
    new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, flatShading: true }),
    map, { minY: 1.5, maxY: 7.5, amp: 0.08, freq: 1.5, key: 'pine', foliageMinY: 2.2 }
  );
  const mesh = new THREE.InstancedMesh(makePineModel(green, white, trunk, tiers), mat, trees.length);
  mesh.castShadow = map.qualityTier !== 'LOW';
  mesh.matrixAutoUpdate = false;
  const items = trees.map(([x, z, s]) => {
    map.placed.push([x, z, 2.4 * s]);
    (map.treeSpots ??= []).push([x, z, 2.4 * s, 0.5]);
    return { x, z, s };
  });
  registerTreeMesh(map, mesh, applyTreeVariation(map, mesh, items, { seedOffset: 701, leanMax: 0.05 }));
  map.root.add(mesh);
  map.addContactShadows(trees.map(([x, z, s]) => [x, z, s * 2.4, s * 2.4]), 'pines');
  addTrunkGroundRing(map, items, { trunkRadius: 0.9, perTree: 5, seedOffset: 709 });
}
