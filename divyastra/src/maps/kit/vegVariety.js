import * as THREE from 'three';
import { part, merge, lambert, put } from './geo.js';
import { registerTreeMesh, withVerticalGradient, jitterGeo } from './vegTrees.js';
import { applyWindSway } from './vegWind.js';
import { applyTreeVariation, addTrunkGroundRing } from './vegGround.js';

export { bananas, bamboos } from './vegClumps.js';

function makePeepalModel(isLow, pal = {}) {
  const trunkBot = pal.trunkBot ?? 0x6E4E32;
  const trunkTop = pal.trunkTop ?? 0x926B44;
  const trunkParts = [
    part(new THREE.CylinderGeometry(0.4, 0.85, 4.0, 6, 1, true), [0, 2.0, 0]),
    part(new THREE.CylinderGeometry(0.2, 0.32, 1.8, 5, 1, true), [0.42, 4.2, 0.15], [0.12, 0, -0.35]),
    part(new THREE.CylinderGeometry(0.2, 0.32, 1.8, 5, 1, true), [-0.4, 4.3, -0.18], [-0.14, 0, 0.32])
  ];
  const trunk = withVerticalGradient(merge(trunkParts), trunkBot, trunkTop, null, 0, 5.0);

  const botCol = pal.dark ?? 0x3A7A2E;
  const topCol = pal.hi ?? 0x84C84A;
  const tipCol = pal.tip ?? 0xC4E468;
  const warmTop = new THREE.Color(topCol).offsetHSL(-0.04, 0.05, 0.04).getHex();
  const baseIco = new THREE.IcosahedronGeometry(1, 1);
  const lobeA = withVerticalGradient(jitterGeo(baseIco, 0.12, 11), botCol, topCol, tipCol, -0.9, 0.95);
  const lobeB = withVerticalGradient(jitterGeo(baseIco, 0.14, 12), botCol, warmTop, tipCol, -0.9, 0.95);

  const lobes = isLow
    ? [[0, 0, 5.5, 1.85, 2.55, 1.85], [1.2, 0.9, 4.7, 1.45, 1.85, 1.45], [4.1, 0.9, 4.8, 1.45, 1.85, 1.45]]
    : [
        [0, 0, 5.6, 1.85, 2.65, 1.85],
        [0.4, 1.0, 4.7, 1.45, 1.9, 1.45],
        [2.5, 1.0, 4.85, 1.5, 1.95, 1.5],
        [4.6, 0.95, 4.65, 1.4, 1.85, 1.4],
        [1.5, 0.3, 6.95, 1.35, 1.75, 1.35]
      ];
  const parts = [trunk, ...lobes.map(([a, r, y, sx, sy, sz], i) =>
    part(i % 2 ? lobeB : lobeA, [Math.cos(a) * r, y, Math.sin(a) * r], [0, a, 0], [sx, sy, sz])
  )];

  // Heart-leaf cluster accents around outer oval edge
  const leafGeo = withVerticalGradient(new THREE.ConeGeometry(0.44, 0.88, 4), botCol, tipCol, tipCol, -0.44, 0.44);
  const leafCount = isLow ? 4 : 6;
  for (let k = 0; k < leafCount; k++) {
    const a = (k / leafCount) * Math.PI * 2 + 0.4;
    const r = 1.95 + (k % 2) * 0.35;
    const y = 4.5 + (k % 3) * 0.85;
    parts.push(part(leafGeo, [Math.cos(a) * r, y, Math.sin(a) * r], [Math.sin(a) * 0.7, a, -Math.cos(a) * 0.7], [1.1, 1.0, 0.45]));
  }
  return merge(parts);
}

export function peepalNeem(map, { count = 6, range = [32, 110], palette = {} } = {}) {
  const isLow = map.qualityTier === 'LOW';
  const list = [];
  for (let i = 0; i < count; i++) {
    const s = 0.85 + map.rng() * 0.4;
    const spot = map.findSpot(range[0], range[1], 2.8 * s, 24);
    if (!spot) continue;
    list.push({ x: spot[0], z: spot[1], s });
    map.placed.push([spot[0], spot[1], 2.8 * s]);
    (map.treeSpots ??= []).push([spot[0], spot[1], 2.8 * s, 0.55 * s]);
  }
  if (!list.length) return;

  const mat = applyWindSway(
    new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, flatShading: true }),
    map, { minY: 1.5, maxY: 7.5, amp: 0.08, freq: 1.5, key: 'peepal', foliageMinY: 3.0 }
  );
  const mesh = new THREE.InstancedMesh(makePeepalModel(isLow, palette), mat, list.length);
  mesh.castShadow = !isLow;
  mesh.matrixAutoUpdate = false;
  registerTreeMesh(map, mesh, applyTreeVariation(map, mesh, list, { seedOffset: 503 }));
  map.root.add(mesh);
  map.addContactShadows(list.map((t) => [t.x, t.z, t.s * 2.5, t.s * 2.5]), 'peepal');
  addTrunkGroundRing(map, list, { trunkRadius: 1.0, perTree: 5, seedOffset: 509 });
}

const GULMOHAR_LOBES_HI = [
  [0.0, 2.35, 4.25, 2.55, 0.78, 2.55],
  [1.57, 2.25, 4.35, 2.45, 0.75, 2.45],
  [3.14, 2.35, 4.25, 2.5, 0.78, 2.5],
  [4.71, 2.25, 4.4, 2.4, 0.75, 2.4],
  [0.8, 0.35, 4.85, 2.65, 0.72, 2.65]
];

function makeGulmoharModel(isLow, pal = {}) {
  const trunkParts = [
    part(new THREE.CylinderGeometry(0.42, 0.78, 3.5, 6, 1, true), [0, 1.75, 0]),
    part(new THREE.CylinderGeometry(0.22, 0.34, 2.1, 5, 1, true), [0.75, 3.55, 0.25], [0.15, 0, -0.62]),
    part(new THREE.CylinderGeometry(0.22, 0.34, 2.1, 5, 1, true), [-0.75, 3.55, -0.2], [-0.15, 0, 0.62]),
    part(new THREE.CylinderGeometry(0.2, 0.32, 1.9, 5, 1, true), [0.1, 3.6, -0.75], [-0.58, 0, -0.08])
  ];
  const trunk = withVerticalGradient(merge(trunkParts), pal.trunkBot ?? 0x6A4A2E, pal.trunkTop ?? 0x8C633E, null, 0, 4.4);
  const botCol = pal.dark ?? 0x3B7830;
  const topCol = pal.hi ?? 0x72B042;
  const tipCol = pal.tip ?? 0x9CD054;
  const lobeGeo = withVerticalGradient(
    jitterGeo(new THREE.IcosahedronGeometry(1, 1), 0.12, 21),
    botCol, topCol, tipCol, -0.8, 0.9
  );
  const lobes = isLow ? GULMOHAR_LOBES_HI.slice(0, 4) : GULMOHAR_LOBES_HI;
  const parts = [trunk, ...lobes.map(([a, r, y, sx, sy, sz]) => part(lobeGeo, [Math.cos(a) * r, y, Math.sin(a) * r], [0, a, 0], [sx, sy, sz]))];

  if (isLow) {
    const dotGeo = withVerticalGradient(new THREE.IcosahedronGeometry(0.42, 0), 0xD93814, 0xFF6B2B, 0xFF8C24, -0.4, 0.4);
    lobes.forEach(([a, r, y, , sy]) => {
      parts.push(part(dotGeo, [Math.cos(a) * r * 0.9, y + sy * 0.72, Math.sin(a) * r * 0.9], [0, a, 0], [1.3, 0.65, 1.3]));
    });
  }
  return merge(parts);
}

export function gulmohars(map, { count = 5, range = [34, 108], palette = {} } = {}) {
  const isLow = map.qualityTier === 'LOW';
  const list = [];
  for (let i = 0; i < count; i++) {
    const s = 0.9 + map.rng() * 0.35;
    const spot = map.findSpot(range[0], range[1], 3.2 * s, 24);
    if (!spot) continue;
    list.push({ x: spot[0], z: spot[1], s });
    map.placed.push([spot[0], spot[1], 3.2 * s]);
    (map.treeSpots ??= []).push([spot[0], spot[1], 3.2 * s, 0.55 * s]);
  }
  if (!list.length) return;

  const mat = applyWindSway(
    new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, flatShading: true }),
    map, { minY: 1.5, maxY: 5.5, amp: 0.08, freq: 1.5, key: 'gulmohar', foliageMinY: 3.4 }
  );
  const mesh = new THREE.InstancedMesh(makeGulmoharModel(isLow, palette), mat, list.length);
  mesh.castShadow = !isLow;
  mesh.matrixAutoUpdate = false;
  const occ = applyTreeVariation(map, mesh, list, { seedOffset: 607 });
  registerTreeMesh(map, mesh, occ);
  map.root.add(mesh);
  map.addContactShadows(list.map((t) => [t.x, t.z, t.s * 3.0, t.s * 3.0]), 'gulmohar');
  addTrunkGroundRing(map, list, { trunkRadius: 1.1, perTree: 5, seedOffset: 613 });

  if (!isLow) {
    const blossomCols = palette.blossoms ?? [0xE8451E, 0xFF6B2B, 0xFF8C24];
    const blobsPerTree = 10;
    const bMesh = new THREE.InstancedMesh(
      new THREE.IcosahedronGeometry(0.45, 0),
      applyWindSway(lambert(0xffffff), map, { minY: 0.0, maxY: 1.0, amp: 0.08, freq: 1.5, key: 'blossom', foliageMinY: -10.0 }),
      list.length * blobsPerTree
    );
    bMesh.matrixAutoUpdate = false;
    const col = new THREE.Color();
    const occItems = [];
    let idx = 0;
    occ.forEach((t) => {
      const cosR = Math.cos(t.ry), sinR = Math.sin(t.ry);
      for (let k = 0; k < blobsPerTree; k++) {
        const lobe = GULMOHAR_LOBES_HI[k % GULMOHAR_LOBES_HI.length];
        const lx = Math.cos(lobe[0]) * lobe[1] + (map.rng() - 0.5) * 1.8;
        const lz = Math.sin(lobe[0]) * lobe[1] + (map.rng() - 0.5) * 1.8;
        const ly = (lobe[2] + lobe[4] * 0.72) * t.sy;
        const wx = t.x + (lx * cosR + lz * sinR) * t.sx;
        const wz = t.z + (-lx * sinR + lz * cosR) * t.sz;
        const bs = (0.75 + map.rng() * 0.55) * t.sx;
        put(map, bMesh, idx, wx, ly, wz, bs * 1.35, bs * 0.65, bs * 1.35, map.rng() * 3);
        col.setHex(blossomCols[idx % blossomCols.length]);
        bMesh.setColorAt(idx, col);
        occItems.push({ x: wx, z: wz, ax: t.x, az: t.z, baseY: ly, sx: bs * 1.35, sy: bs * 0.65, sz: bs * 1.35, ry: 0 });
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
