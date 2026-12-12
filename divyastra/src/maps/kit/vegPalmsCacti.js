import * as THREE from 'three';
import { part, partQ, withColor, merge, lambert, put } from './geo.js';
import { registerTreeMesh } from './treeOcclusion.js';
import { applyWindSway } from './vegWind.js';
import { applyTreeVariation, addTrunkGroundRing } from './vegGround.js';
import { buildTreeInstances, groupBySpecies } from './vegGlb.js';
import { assetLoader } from '../../core/AssetLoader.js';

function makePalmModel(trunkCol, frondColors) {
  const trunkParts = [];
  const SEG = 6;
  let prev = [0, 0];
  for (let i = 0; i < SEG; i++) {
    const t0 = i / SEG, t1 = (i + 1) / SEG;
    const x0 = 1.0 * t0 * t0, x1 = 1.0 * t1 * t1;
    const y0 = t0 * 10, y1 = t1 * 10;
    const len = Math.hypot(x1 - x0, y1 - y0);
    const r0 = 0.6 - 0.2 * t0, r1 = 0.6 - 0.2 * t1;
    const ang = Math.atan2(x1 - x0, y1 - y0);
    trunkParts.push(part(new THREE.CylinderGeometry(r1, r0, len * 1.04, 6), [(x0 + x1) / 2, (y0 + y1) / 2, 0], [0, 0, -ang]));
    prev = [x1, y1];
  }
  const crown = prev;
  trunkParts.push(part(new THREE.SphereGeometry(0.42, 6, 5), [crown[0], crown[1] - 0.1, 0], [0, 0, 0], [1, 0.8, 1]));
  const tGeo = withColor(merge(trunkParts), trunkCol);
  const blade = new THREE.ConeGeometry(0.55, 2.3, 4);
  const up = new THREE.Vector3(0, 1, 0);
  const frondParts = [];
  for (let k = 0; k < 14; k++) {
    const col = frondColors[k % frondColors.length];
    const a = (k / 14) * Math.PI * 2 + (k % 2) * 0.2;
    const e1 = 0.62 + (k % 3) * 0.08, e2 = -0.32 - (k % 2) * 0.12;
    const d1 = new THREE.Vector3(Math.cos(a) * Math.cos(e1), Math.sin(e1), Math.sin(a) * Math.cos(e1));
    const d2 = new THREE.Vector3(Math.cos(a) * Math.cos(e2), Math.sin(e2), Math.sin(a) * Math.cos(e2));
    const base1 = new THREE.Vector3(crown[0], crown[1], 0);
    const p1 = base1.clone().addScaledVector(d1, 1.15);
    frondParts.push(withColor(partQ(blade, [p1.x, p1.y, p1.z], new THREE.Quaternion().setFromUnitVectors(up, d1), [1, 1, 0.32]), col));
    const base2 = base1.clone().addScaledVector(d1, 2.25);
    const p2 = base2.clone().addScaledVector(d2, 1.2);
    frondParts.push(withColor(partQ(blade, [p2.x, p2.y, p2.z], new THREE.Quaternion().setFromUnitVectors(up, d2), [0.85, 1.05, 0.3]), col));
  }
  return merge([tGeo, ...frondParts]);
}

export function palms(map, { groves, trunk, fronds, minH = 8.5, maxH = 13, models = ['palm_coconut', 'palm_date'] }) {
  const spots = [];
  groves.forEach(([cx, cz, n, spread]) => {
    let tries = 0, added = 0;
    while (added < n && tries++ < 60) {
      const a = map.rng() * Math.PI * 2, d = Math.sqrt(map.rng()) * spread;
      const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
      if (!map.isClear(x, z, 1.6, { rim: 6 })) continue;
      if (spots.some((s) => Math.hypot(s[0] - x, s[1] - z) < 3.1)) continue;
      spots.push([x, z, minH + map.rng() * (maxH - minH), map.rng() * Math.PI * 2]);
      added++;
    }
  });
  if (!spots.length) return;

  const items = spots.map(([x, z, h, ry], idx) => {
    const species = models[idx % models.length];
    const s = h / 10;
    const colR = assetLoader.getTreeRadius(species, 0.5);
    map.placed.push([x, z, 1.8]);
    (map.treeSpots ??= []).push([x, z, 1.8, colR * s]);
    return { x, z, s, ry, species };
  });

  let gi = 0;
  for (const [species, group] of groupBySpecies(items)) {
    const glbGeo = assetLoader.getTreeGeometry(species);
    if (glbGeo) {
      buildTreeInstances(map, glbGeo, group, {
        key: species,
        variation: { seedOffset: 751 + gi * 13, leanMax: 0.06, keepBaseScale: true }
      });
    } else {
      const mat = applyWindSway(
        new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, flatShading: true }),
        map,
        { minY: 2.0, maxY: 10.0, amp: 0.08, freq: 1.5, key: 'palm', foliageMinY: 8.2 }
      );
      const mesh = new THREE.InstancedMesh(makePalmModel(trunk, fronds), mat, group.length);
      mesh.castShadow = map.qualityTier !== 'LOW';
      mesh.matrixAutoUpdate = false;
      registerTreeMesh(map, mesh, applyTreeVariation(map, mesh, group, { seedOffset: 751 + gi * 13, leanMax: 0.06, keepBaseScale: true }));
      map.root.add(mesh);
    }
    gi++;
  }
  map.addContactShadows(spots.map(([x, z, h]) => [x, z, h * 0.28, h * 0.28]), 'palms');
  addTrunkGroundRing(map, items, { trunkRadius: 0.85, perTree: 4, seedOffset: 757 });
}

function makeSaguaro() {
  return merge([
    part(new THREE.CylinderGeometry(0.32, 0.36, 3.2, 7), [0, 1.6, 0]),
    part(new THREE.SphereGeometry(0.32, 7, 5), [0, 3.2, 0], [0, 0, 0], [1, 0.85, 1]),
    part(new THREE.CylinderGeometry(0.2, 0.2, 0.75, 6), [-0.55, 1.9, 0], [0, 0, Math.PI / 2]),
    part(new THREE.CylinderGeometry(0.2, 0.22, 1.2, 6), [-0.92, 2.45, 0]),
    part(new THREE.SphereGeometry(0.2, 6, 5), [-0.92, 3.05, 0], [0, 0, 0], [1, 0.85, 1]),
    part(new THREE.CylinderGeometry(0.2, 0.2, 0.7, 6), [0.52, 1.45, 0], [0, 0, Math.PI / 2]),
    part(new THREE.CylinderGeometry(0.2, 0.22, 0.95, 6), [0.86, 1.9, 0]),
    part(new THREE.SphereGeometry(0.2, 6, 5), [0.86, 2.4, 0], [0, 0, 0], [1, 0.85, 1])
  ]);
}

export function cacti(map, { color, spots = [], solo = 0, scale = 1.6 }) {
  const list = [];
  spots.forEach(([x, z]) => { if (map.isClear(x, z, 1.4, { rim: 5 })) list.push([x, z, (1 + map.rng() * 0.5) * scale]); });
  for (let i = 0; i < solo; i++) {
    const s = map.findSpot(32, 108, 1.5, 30, { rim: 6 });
    if (s) list.push([s[0], s[1], (0.9 + map.rng() * 0.6) * scale]);
  }
  const mesh = new THREE.InstancedMesh(makeSaguaro(), lambert(0xffffff), list.length);
  mesh.castShadow = map.qualityTier !== 'LOW';
  mesh.matrixAutoUpdate = false;
  const base = new THREE.Color(color), alt = new THREE.Color(color).offsetHSL(0, 0, -0.06);
  const instances = [];
  list.forEach(([x, z, s], i) => {
    const ry = map.rng() * 6;
    put(map, mesh, i, x, 0, z, s, s, s, ry);
    mesh.setColorAt(i, i % 2 ? alt : base);
    map.placed.push([x, z, 1.2]);
    instances.push({ x, z, sx: s, sy: s, sz: s, ry });
  });
  registerTreeMesh(map, mesh, instances);
  mesh.instanceMatrix.needsUpdate = true;
  mesh.instanceColor.needsUpdate = true;
  mesh.updateMatrix();
  map.root.add(mesh);
  map.addContactShadows(list.map(([x, z, s]) => [x, z, s * 0.9, s * 0.9]), 'cacti');
}
