import * as THREE from 'three';
import { part, partQ, merge } from './geo.js';
import { registerTreeMesh, withVerticalGradient } from './vegTrees.js';
import { applyWindSway } from './vegWind.js';
import { applyTreeVariation, addTrunkGroundRing } from './vegGround.js';
import { buildTreeInstances } from './vegGlb.js';
import { assetLoader } from '../../core/AssetLoader.js';

function makeBananaModel(isLow) {
  const stems = isLow ? 3 : 4;
  const parts = [];
  const stemGeo = withVerticalGradient(new THREE.CylinderGeometry(0.12, 0.19, 1.9, 5, 1, true), 0x627434, 0x8BA248, null, -0.95, 0.95);
  const innerLeaf = new THREE.ConeGeometry(0.45, 1.35, 4);
  const outerLeaf = new THREE.ConeGeometry(0.55, 1.55, 4);
  const up = new THREE.Vector3(0, 1, 0);

  for (let s = 0; s < stems; s++) {
    const a = (s / stems) * Math.PI * 2 + 0.3;
    const h = 0.85 + (s % 2) * 0.25;
    const cx = Math.cos(a) * 0.34, cz = Math.sin(a) * 0.34;
    parts.push(part(stemGeo, [cx, 0.95 * h, cz], [Math.sin(a) * 0.14, 0, -Math.cos(a) * 0.14], [1, h, 1]));

    const leavesPerStem = isLow ? 3 : 4;
    for (let l = 0; l < leavesPerStem; l++) {
      const la = a + (l - (leavesPerStem - 1) * 0.5) * 1.05;
      const botCol = 0x3D7A2A;
      const topCol = l % 2 === 0 ? 0x68B03C : 0x88CA4E;
      const d1 = new THREE.Vector3(Math.cos(la) * 0.82, 0.57, Math.sin(la) * 0.82).normalize();
      const d2 = new THREE.Vector3(Math.cos(la) * 0.86, -0.51, Math.sin(la) * 0.86).normalize();
      const q1 = new THREE.Quaternion().setFromUnitVectors(up, d1);
      const q2 = new THREE.Quaternion().setFromUnitVectors(up, d2);
      const base = new THREE.Vector3(cx, 1.8 * h, cz);
      const p1 = base.clone().addScaledVector(d1, 0.65);
      const p2 = base.clone().addScaledVector(d1, 1.25).addScaledVector(d2, 0.72);

      parts.push(withVerticalGradient(partQ(innerLeaf, [p1.x, p1.y, p1.z], q1, [1.25, 1.0, 0.18]), botCol, topCol, null, -0.6, 0.6));
      parts.push(withVerticalGradient(partQ(outerLeaf, [p2.x, p2.y, p2.z], q2, [1.35, 1.0, 0.16]), botCol, topCol, 0xAEDB5A, -0.7, 0.7));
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
    list.push({ x: spot[0], z: spot[1], s });
    map.placed.push([spot[0], spot[1], 1.4 * s]);
  }
  if (!list.length) return;
  const glbGeo = assetLoader.getTreeGeometry('banana');
  if (glbGeo) {
    buildTreeInstances(map, glbGeo, list, {
      key: 'banana',
      castShadow: false,
      registerOcclusion: false,
      variation: { seedOffset: 809, leanMax: 0.05 }
    });
  } else {
    const mat = applyWindSway(
      new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, flatShading: true }),
      map, { minY: 0.4, maxY: 2.5, amp: 0.08, freq: 1.5, key: 'banana', foliageMinY: 0.8 }
    );
    const mesh = new THREE.InstancedMesh(makeBananaModel(isLow), mat, list.length);
    mesh.matrixAutoUpdate = false;
    applyTreeVariation(map, mesh, list, { seedOffset: 809, leanMax: 0.05 });
    map.root.add(mesh);
  }
  map.addContactShadows(list.map((t) => [t.x, t.z, t.s * 1.5, t.s * 1.5]), 'banana');
  addTrunkGroundRing(map, list, { trunkRadius: 0.75, perTree: 4, seedOffset: 811 });
}

function makeBambooModel(isLow) {
  const parts = [];
  const culmCount = isLow ? 6 : 8;
  const culmGeo = withVerticalGradient(new THREE.CylinderGeometry(0.065, 0.1, 6.2, 5, 1, true), 0x5A7E32, 0x9AC058, null, -3.1, 3.1);
  const tuftGeo = withVerticalGradient(new THREE.ConeGeometry(0.5, 1.55, 4), 0x3E7A2C, 0x7EC04A, 0xA8D858, -0.75, 0.75);
  for (let k = 0; k < culmCount; k++) {
    const a = (k / culmCount) * Math.PI * 2 + (k % 2) * 0.15;
    const r = 0.22 + (k % 3) * 0.24;
    const h = 0.85 + (k % 3) * 0.16;
    const cx = Math.cos(a) * r, cz = Math.sin(a) * r;
    parts.push(part(culmGeo, [cx, 3.1 * h, cz], [Math.sin(a) * 0.09, 0, -Math.cos(a) * 0.09], [1, h, 1]));
    parts.push(part(tuftGeo, [cx * 1.45, 5.8 * h, cz * 1.45], [Math.sin(a) * 0.35, a, -Math.cos(a) * 0.35], [1.05, 1, 0.4]));
    if (!isLow) {
      parts.push(part(tuftGeo, [cx * 1.25, 4.4 * h, cz * 1.25], [Math.sin(a) * 0.45, a + 0.8, -Math.cos(a) * 0.45], [0.85, 0.85, 0.35]));
    }
  }
  return merge(parts);
}

export function bamboos(map, { count = 6 } = {}) {
  const sw = map.layout.landmarks.stepwell;
  const isLow = map.qualityTier === 'LOW';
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
    list.push({ x, z, s });
    map.placed.push([x, z, 1.3 * s]);
  }
  if (!list.length) return;
  const glbGeo = assetLoader.getTreeGeometry('bamboo');
  if (glbGeo) {
    buildTreeInstances(map, glbGeo, list, {
      key: 'bamboo',
      castShadow: true,
      registerOcclusion: true,
      variation: { seedOffset: 823, leanMax: 0.04 }
    });
  } else {
    const mat = applyWindSway(
      new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, flatShading: true }),
      map, { minY: 1.0, maxY: 6.5, amp: 0.08, freq: 1.5, key: 'bamboo', foliageMinY: 3.8 }
    );
    const mesh = new THREE.InstancedMesh(makeBambooModel(isLow), mat, list.length);
    mesh.castShadow = !isLow;
    mesh.matrixAutoUpdate = false;
    registerTreeMesh(map, mesh, applyTreeVariation(map, mesh, list, { seedOffset: 823, leanMax: 0.04 }));
    map.root.add(mesh);
  }
  map.addContactShadows(list.map((t) => [t.x, t.z, t.s * 1.4, t.s * 1.4]), 'bamboo');
  addTrunkGroundRing(map, list, { trunkRadius: 0.7, perTree: 5, seedOffset: 829 });
}
