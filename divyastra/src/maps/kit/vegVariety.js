import * as THREE from 'three';
import { part, merge, lambert, put } from './geo.js';
import { registerTreeMesh, withVerticalGradient } from './vegTrees.js';
import { applyWindSway } from './vegWind.js';

export { bananas, bamboos } from './vegClumps.js';

function applyTint(map, mesh, i, col) {
  const bright = 0.92 + map.rng() * 0.16;
  const olive = map.rng();
  col.setRGB(
    bright * (0.94 + olive * 0.12),
    bright * (1.03 - olive * 0.05),
    bright * (0.94 - olive * 0.06)
  );
  mesh.setColorAt(i, col);
}

function makePeepalModel(isLow) {
  const trunk = withVerticalGradient(
    new THREE.CylinderGeometry(0.45, 0.78, 3.8, 6).translate(0, 1.9, 0),
    0x6E4E32, 0x926B44, null, 0, 3.8
  );
  const lobeGeo = withVerticalGradient(
    new THREE.IcosahedronGeometry(1, 1),
    0x4E9434, 0x8FCC52, 0xBEE06A, -0.9, 0.95
  );
  const lobes = isLow
    ? [[0, 0, 4.9, 2.5, 2.1, 2.5], [1.4, 1.1, 4.4, 1.8, 1.5, 1.8], [4.2, 1.1, 4.5, 1.8, 1.5, 1.8]]
    : [[0, 0, 5.0, 2.4, 2.1, 2.4], [0.5, 1.3, 4.4, 1.75, 1.45, 1.75], [2.6, 1.2, 4.5, 1.8, 1.5, 1.8], [4.7, 1.3, 4.35, 1.7, 1.4, 1.7]];
  const parts = [trunk, ...lobes.map(([a, r, y, sx, sy, sz]) => part(lobeGeo, [Math.cos(a) * r, y, Math.sin(a) * r], [0, a, 0], [sx, sy, sz]))];
  return merge(parts);
}

export function peepalNeem(map, { count = 6, range = [32, 110] } = {}) {
  const isLow = map.qualityTier === 'LOW';
  const list = [];
  for (let i = 0; i < count; i++) {
    const s = 0.85 + map.rng() * 0.4;
    const spot = map.findSpot(range[0], range[1], 2.8 * s, 24);
    if (!spot) continue;
    list.push({ x: spot[0], z: spot[1], s, ry: map.rng() * Math.PI * 2 });
    map.placed.push([spot[0], spot[1], 2.8 * s]);
    (map.treeSpots ??= []).push([spot[0], spot[1], 2.8 * s, 0.55 * s]);
  }
  if (!list.length) return;

  const mat = applyWindSway(
    new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, flatShading: true }),
    map, { minY: 1.5, maxY: 6.5, amp: 0.08, freq: 1.5, key: 'peepal' }
  );
  const mesh = new THREE.InstancedMesh(makePeepalModel(isLow), mat, list.length);
  mesh.castShadow = !isLow;
  mesh.matrixAutoUpdate = false;
  const col = new THREE.Color();
  list.forEach((t, i) => {
    put(map, mesh, i, t.x, 0, t.z, t.s, t.s, t.s, t.ry);
    applyTint(map, mesh, i, col);
  });
  registerTreeMesh(map, mesh, list.map((t) => ({ x: t.x, z: t.z, sx: t.s, sy: t.s, sz: t.s, ry: t.ry })));
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.updateMatrix();
  map.root.add(mesh);
  map.addContactShadows(list.map((t) => [t.x, t.z, t.s * 2.5, t.s * 2.5]), 'peepal');
}

const GULMOHAR_LOBES_HI = [
  [0.0, 2.2, 4.3, 2.4, 0.9, 2.4],
  [1.57, 2.1, 4.4, 2.3, 0.88, 2.3],
  [3.14, 2.2, 4.3, 2.35, 0.9, 2.35],
  [4.71, 2.1, 4.45, 2.25, 0.88, 2.25],
  [0.8, 0.3, 4.95, 2.3, 0.85, 2.3]
];
const GULMOHAR_LOBES_LO = GULMOHAR_LOBES_HI.slice(0, 4);

function makeGulmoharModel(isLow) {
  const trunkParts = [
    part(new THREE.CylinderGeometry(0.42, 0.72, 3.6, 6), [0, 1.8, 0]),
    part(new THREE.CylinderGeometry(0.22, 0.32, 1.9, 5), [0.65, 3.6, 0.2], [0.1, 0, -0.55]),
    part(new THREE.CylinderGeometry(0.22, 0.32, 1.9, 5), [-0.65, 3.6, -0.2], [-0.1, 0, 0.55])
  ];
  const trunk = withVerticalGradient(merge(trunkParts), 0x6A4A2E, 0x8C633E, null, 0, 4.4);
  const lobeGeo = withVerticalGradient(
    new THREE.IcosahedronGeometry(1, 1),
    0x3B7830, 0x72B042, 0x9CD054, -0.8, 0.9
  );
  const lobes = isLow ? GULMOHAR_LOBES_LO : GULMOHAR_LOBES_HI;
  return merge([trunk, ...lobes.map(([a, r, y, sx, sy, sz]) => part(lobeGeo, [Math.cos(a) * r, y, Math.sin(a) * r], [0, a, 0], [sx, sy, sz]))]);
}

export function gulmohars(map, { count = 5, range = [34, 108] } = {}) {
  const isLow = map.qualityTier === 'LOW';
  const list = [];
  for (let i = 0; i < count; i++) {
    const s = 0.9 + map.rng() * 0.35;
    const spot = map.findSpot(range[0], range[1], 3.2 * s, 24);
    if (!spot) continue;
    list.push({ x: spot[0], z: spot[1], s, ry: map.rng() * Math.PI * 2 });
    map.placed.push([spot[0], spot[1], 3.2 * s]);
    (map.treeSpots ??= []).push([spot[0], spot[1], 3.2 * s, 0.55 * s]);
  }
  if (!list.length) return;

  const mat = applyWindSway(
    new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, flatShading: true }),
    map, { minY: 1.5, maxY: 5.5, amp: 0.08, freq: 1.5, key: 'gulmohar' }
  );
  const mesh = new THREE.InstancedMesh(makeGulmoharModel(isLow), mat, list.length);
  mesh.castShadow = !isLow;
  mesh.matrixAutoUpdate = false;
  const col = new THREE.Color();
  list.forEach((t, i) => {
    put(map, mesh, i, t.x, 0, t.z, t.s, t.s, t.s, t.ry);
    applyTint(map, mesh, i, col);
  });
  registerTreeMesh(map, mesh, list.map((t) => ({ x: t.x, z: t.z, sx: t.s, sy: t.s, sz: t.s, ry: t.ry })));
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.updateMatrix();
  map.root.add(mesh);
  map.addContactShadows(list.map((t) => [t.x, t.z, t.s * 2.8, t.s * 2.8]), 'gulmohar');

  if (!isLow) {
    const blossomCols = [0xE8451E, 0xFF6B2B, 0xD93814];
    const blobsPerTree = 8;
    const bMesh = new THREE.InstancedMesh(
      new THREE.IcosahedronGeometry(0.45, 0),
      applyWindSway(lambert(0xffffff), map, { minY: 0.0, maxY: 1.0, amp: 0.08, freq: 1.5, key: 'blossom' }),
      list.length * blobsPerTree
    );
    bMesh.matrixAutoUpdate = false;
    const occItems = [];
    let idx = 0;
    list.forEach((t) => {
      const cosR = Math.cos(t.ry), sinR = Math.sin(t.ry);
      for (let k = 0; k < blobsPerTree; k++) {
        const lobe = GULMOHAR_LOBES_HI[k % GULMOHAR_LOBES_HI.length];
        const lx = Math.cos(lobe[0]) * lobe[1] + (map.rng() - 0.5) * 1.6;
        const lz = Math.sin(lobe[0]) * lobe[1] + (map.rng() - 0.5) * 1.6;
        const ly = (lobe[2] + lobe[4] * 0.72) * t.s;
        const wx = t.x + (lx * cosR + lz * sinR) * t.s;
        const wz = t.z + (-lx * sinR + lz * cosR) * t.s;
        const bs = (0.75 + map.rng() * 0.55) * t.s;
        put(map, bMesh, idx, wx, ly, wz, bs * 1.3, bs * 0.65, bs * 1.3, map.rng() * 3);
        col.setHex(blossomCols[idx % blossomCols.length]);
        bMesh.setColorAt(idx, col);
        occItems.push({ x: wx, z: wz, ax: t.x, az: t.z, baseY: ly, sx: bs * 1.3, sy: bs * 0.65, sz: bs * 1.3, ry: 0 });
        idx++;
      }
    });
    registerTreeMesh(map, bMesh, occItems);
    bMesh.instanceMatrix.needsUpdate = true;
    if (bMesh.instanceColor) bMesh.instanceColor.needsUpdate = true;
    bMesh.updateMatrix();
    map.root.add(bMesh);
  }
}
