import * as THREE from 'three';
import { part, partColor, withColor, merge, put } from './geo.js';
import { registerTreeMesh, updateTreeOcclusion } from './treeOcclusion.js';
import { applyWindSway } from './vegWind.js';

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

function makeBanyanTrunk(trunkBot, trunkTop) {
  const parts = [part(new THREE.CylinderGeometry(0.95, 1.5, 4.6, 7), [0, 2.3, 0])];
  const flareGeo = new THREE.CylinderGeometry(0.32, 0.72, 2.2, 5);
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + 0.35;
    parts.push(part(flareGeo, [Math.cos(a) * 1.38, 1.0, Math.sin(a) * 1.38], [Math.sin(a) * 0.36, a, -Math.cos(a) * 0.36]));
  }
  return withVerticalGradient(merge(parts), trunkBot, trunkTop, null, 0, 4.6);
}

function makeAerialRoots(count, rootBot, rootTop) {
  const parts = [];
  const upperGeo = new THREE.CylinderGeometry(0.18, 0.13, 2.25, 5);
  const lowerGeo = new THREE.CylinderGeometry(0.13, 0.09, 2.15, 5);
  for (let k = 0; k < count; k++) {
    const a = (k / count) * Math.PI * 2 + 0.25;
    const rad = 2.15 + ((k * 3) % 3) * 0.38;
    const cx = Math.cos(a) * rad;
    const cz = Math.sin(a) * rad;
    const leanX = Math.sin(a) * 0.14;
    const leanZ = -Math.cos(a) * 0.14;
    parts.push(part(upperGeo, [cx * 0.92, 3.15, cz * 0.92], [leanX, 0, leanZ]));
    parts.push(part(lowerGeo, [cx, 1.05, cz], [-leanX * 0.35, 0, -leanZ * 0.35]));
  }
  return withVerticalGradient(merge(parts), rootBot, rootTop, null, 0, 4.3);
}

function makeBanyanModel(pal, { isLow = false, withRoots = true } = {}) {
  const trunkBot = pal.trunkBot ?? pal.trunk ?? 0x7A5230;
  const trunkTop = pal.trunkTop ?? 0x9A6B3C;
  const parts = [makeBanyanTrunk(trunkBot, trunkTop)];

  if (withRoots) {
    const rootCount = isLow ? 4 : 6;
    parts.push(makeAerialRoots(rootCount, pal.rootBot ?? trunkBot, pal.rootTop ?? trunkTop));
  }

  const botCol = pal.dark ?? 0x2F6B2A;
  const topCol = pal.hi ?? 0x7DB843;
  const tipCol = pal.tip ?? 0xB5D35A;
  const lobeGeo = withVerticalGradient(new THREE.IcosahedronGeometry(1, 1), botCol, topCol, tipCol, -0.9, 0.95);

  const lobes = isLow
    ? [
        [0.0, 2.3, 4.5, 2.6, 1.25, 2.6],
        [2.1, 2.4, 4.7, 2.5, 1.2, 2.5],
        [4.2, 2.2, 4.6, 2.6, 1.25, 2.6],
        [1.1, 0.9, 5.9, 2.4, 1.15, 2.4],
        [4.0, 0.6, 6.3, 2.1, 1.05, 2.1]
      ]
    : [
        [0.0, 2.4, 4.5, 2.55, 1.25, 2.55],
        [1.57, 2.3, 4.7, 2.5, 1.2, 2.5],
        [3.14, 2.4, 4.55, 2.55, 1.25, 2.55],
        [4.71, 2.25, 4.75, 2.45, 1.2, 2.45],
        [0.8, 1.3, 5.75, 2.35, 1.15, 2.35],
        [3.8, 1.2, 5.9, 2.3, 1.15, 2.3],
        [2.2, 0.35, 6.75, 2.05, 1.05, 2.05]
      ];

  for (const [ang, rad, y, sx, sy, sz] of lobes) {
    parts.push(part(lobeGeo, [Math.cos(ang) * rad, y, Math.sin(ang) * rad], [0, ang, 0], [sx, sy, sz]));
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

  const col = new THREE.Color();
  const buildGroup = (group, pal, withRoots) => {
    if (!group.length) return;
    const treeGeo = makeBanyanModel(pal, { isLow, withRoots });
    const mat = applyWindSway(
      new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, flatShading: true }),
      map,
      { minY: 1.5, maxY: 6.5, amp: 0.08, freq: 1.5, key: 'banyan' }
    );
    const mesh = new THREE.InstancedMesh(treeGeo, mat, group.length);
    mesh.castShadow = !isLow;
    mesh.matrixAutoUpdate = false;
    group.forEach((t, i) => {
      const ry = (t.x * 0.13 + t.z * 0.29) % (Math.PI * 2);
      put(map, mesh, i, t.x, 0, t.z, t.s, t.s, t.s, ry);
      const bright = 0.92 + map.rng() * 0.16;
      const olive = map.rng();
      col.setRGB(
        bright * (0.94 + olive * 0.12),
        bright * (1.03 - olive * 0.05),
        bright * (0.94 - olive * 0.06)
      );
      mesh.setColorAt(i, col);
    });
    registerTreeMesh(map, mesh, group.map((t) => ({
      x: t.x, z: t.z, sx: t.s, sy: t.s, sz: t.s, ry: (t.x * 0.13 + t.z * 0.29) % (Math.PI * 2)
    })));
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.updateMatrix();
    map.root.add(mesh);
  };

  palettes.forEach((pal, pi) => {
    const group = trees.filter((t) => t.p === pi);
    if (!group.length) return;
    if (isLow) {
      buildGroup(group.filter((t) => t.landmark), pal, true);
      buildGroup(group.filter((t) => !t.landmark), pal, false);
    } else {
      buildGroup(group, pal, true);
    }
  });

  map.addContactShadows(trees.map(({ x, z, s }) => [x, z, s * 3.0, s * 3.0]), 'trees');
}

function makePineModel(green, white, trunk, tiers) {
  const parts = [withColor(new THREE.CylinderGeometry(0.32, 0.46, 2.2, 6).translate(0, 1.1, 0), trunk)];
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

  const treeGeo = makePineModel(green, white, trunk, tiers);
  const mat = applyWindSway(
    new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }),
    map,
    { minY: 1.5, maxY: 7.5, amp: 0.08, freq: 1.5, key: 'pine' }
  );
  const mesh = new THREE.InstancedMesh(treeGeo, mat, trees.length);
  mesh.castShadow = map.qualityTier !== 'LOW';
  mesh.matrixAutoUpdate = false;
  trees.forEach(([x, z, s], i) => {
    put(map, mesh, i, x, 0, z, s, s, s);
    map.placed.push([x, z, 2.4 * s]);
    (map.treeSpots ??= []).push([x, z, 2.4 * s, 0.5]);
  });
  registerTreeMesh(map, mesh, trees.map(([x, z, s]) => ({ x, z, sx: s, sy: s, sz: s, ry: 0 })));
  mesh.instanceMatrix.needsUpdate = true;
  mesh.updateMatrix();
  map.root.add(mesh);
  map.addContactShadows(trees.map(([x, z, s]) => [x, z, s * 2.4, s * 2.4]), 'pines');
}
