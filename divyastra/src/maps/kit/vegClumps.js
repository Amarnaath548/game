import * as THREE from 'three';
import { part, merge, put } from './geo.js';
import { registerTreeMesh, withVerticalGradient } from './vegTrees.js';
import { applyWindSway } from './vegWind.js';

function makeBananaModel(isLow) {
  const stems = isLow ? 3 : 4;
  const parts = [];
  const stemGeo = new THREE.CylinderGeometry(0.11, 0.16, 1.8, 5);
  const leafGeo = new THREE.ConeGeometry(0.32, 1.7, 4);
  for (let s = 0; s < stems; s++) {
    const a = (s / stems) * Math.PI * 2 + 0.3;
    const h = 0.85 + (s % 2) * 0.25;
    const cx = Math.cos(a) * 0.35, cz = Math.sin(a) * 0.35;
    parts.push(part(withVerticalGradient(stemGeo, 0x6A7A3A, 0x8BA248, null, -0.9, 0.9), [cx, 0.9 * h, cz], [Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12], [1, h, 1]));
    for (let l = 0; l < 3; l++) {
      const la = a + (l - 1) * 1.1;
      const col = l % 2 === 0 ? 0x62A83A : 0x82C24A;
      parts.push(part(withVerticalGradient(leafGeo, 0x4E8E2E, col, null, -0.8, 0.8), [cx + Math.cos(la) * 0.65, 1.75 * h, cz + Math.sin(la) * 0.65], [Math.sin(la) * 1.15, la, -Math.cos(la) * 1.15], [1.1, 1.0, 0.28]));
    }
  }
  return merge(parts);
}

export function bananas(map, { count = 8, range = [26, 110] } = {}) {
  const isLow = map.qualityTier === 'LOW';
  const list = [];
  for (let i = 0; i < count; i++) {
    const s = 0.85 + map.rng() * 0.4;
    const spot = map.findSpot(range[0], range[1], 1.5 * s, 20);
    if (!spot) continue;
    list.push([spot[0], spot[1], s, map.rng() * Math.PI * 2]);
    map.placed.push([spot[0], spot[1], 1.4 * s]);
  }
  if (!list.length) return;
  const mat = applyWindSway(
    new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, flatShading: true }),
    map, { minY: 0.4, maxY: 2.2, amp: 0.08, freq: 1.5, key: 'banana' }
  );
  const mesh = new THREE.InstancedMesh(makeBananaModel(isLow), mat, list.length);
  mesh.matrixAutoUpdate = false;
  list.forEach(([x, z, s, ry], i) => put(map, mesh, i, x, 0, z, s, s, s, ry));
  mesh.instanceMatrix.needsUpdate = true;
  mesh.updateMatrix();
  map.root.add(mesh);
  map.addContactShadows(list.map(([x, z, s]) => [x, z, s * 1.3, s * 1.3]), 'banana');
}

function makeBambooModel() {
  const parts = [];
  const culmGeo = withVerticalGradient(new THREE.CylinderGeometry(0.075, 0.11, 5.6, 5), 0x6A8E3A, 0x9AC058, null, -2.8, 2.8);
  const tuftGeo = withVerticalGradient(new THREE.ConeGeometry(0.55, 1.6, 4), 0x4E8632, 0x7AB848, null, -0.8, 0.8);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    const r = 0.25 + (k % 2) * 0.35;
    const h = 0.85 + (k % 3) * 0.14;
    const cx = Math.cos(a) * r, cz = Math.sin(a) * r;
    parts.push(part(culmGeo, [cx, 2.8 * h, cz], [Math.sin(a) * 0.08, 0, -Math.cos(a) * 0.08], [1, h, 1]));
    parts.push(part(tuftGeo, [cx * 1.4, 5.4 * h, cz * 1.4], [Math.sin(a) * 0.25, a, -Math.cos(a) * 0.25], [1, 1, 0.5]));
  }
  return merge(parts);
}

export function bamboos(map, { count = 6 } = {}) {
  const sw = map.layout.landmarks.stepwell;
  const list = [];
  let tries = 0;
  while (list.length < count && tries++ < 120) {
    const a = map.rng() * Math.PI * 2;
    const d = sw.r + 2.2 + map.rng() * 7.5;
    const x = sw.x + Math.cos(a) * d;
    const z = sw.z + Math.sin(a) * d;
    if (!map.isClear(x, z, 1.3, { rim: 4 })) continue;
    if (map.placed.some(([px, pz, pr]) => Math.hypot(x - px, z - pz) < pr + 1.3)) continue;
    const s = 0.85 + map.rng() * 0.35;
    list.push({ x, z, s, ry: map.rng() * Math.PI * 2 });
    map.placed.push([x, z, 1.3 * s]);
  }
  if (!list.length) return;
  const mat = applyWindSway(
    new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, flatShading: true }),
    map, { minY: 1.0, maxY: 6.0, amp: 0.08, freq: 1.5, key: 'bamboo' }
  );
  const mesh = new THREE.InstancedMesh(makeBambooModel(), mat, list.length);
  mesh.castShadow = map.qualityTier !== 'LOW';
  mesh.matrixAutoUpdate = false;
  list.forEach((t, i) => put(map, mesh, i, t.x, 0, t.z, t.s, t.s, t.s, t.ry));
  registerTreeMesh(map, mesh, list.map((t) => ({ x: t.x, z: t.z, sx: t.s, sy: t.s, sz: t.s, ry: t.ry })));
  mesh.instanceMatrix.needsUpdate = true;
  mesh.updateMatrix();
  map.root.add(mesh);
  map.addContactShadows(list.map((t) => [t.x, t.z, t.s * 1.4, t.s * 1.4]), 'bamboo');
}
