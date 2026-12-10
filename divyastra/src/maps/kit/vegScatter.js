import * as THREE from 'three';
import { part, merge, lambert } from './geo.js';
import { applyWindSway } from './vegWind.js';

function put(map, mesh, i, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0) {
  const d = map.dummy;
  d.position.set(x, y, z);
  d.rotation.set(rx, ry, rz);
  d.scale.set(sx, sy, sz);
  d.updateMatrix();
  mesh.setMatrixAt(i, d.matrix);
}

function finish(mesh) {
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.updateMatrix();
}

export function leafPiles(map, { colors, piles }) {
  const blobs = [];
  piles.forEach(([px, pz, pr]) => {
    for (let i = 0; i < 9; i++) {
      const a = map.rng() * Math.PI * 2, d = Math.sqrt(map.rng()) * pr;
      blobs.push([px + Math.cos(a) * d, pz + Math.sin(a) * d, 0.9 + map.rng() * 1.3, map.rng() * 3]);
    }
  });
  const mesh = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), lambert(0xffffff), blobs.length);
  mesh.receiveShadow = true; mesh.matrixAutoUpdate = false;
  const col = new THREE.Color();
  blobs.forEach(([x, z, r, rot], i) => {
    put(map, mesh, i, x, 0.1, z, r, 0.2, r * 0.8, rot, 0.1, 0.1);
    col.setHex(colors[i % colors.length]);
    mesh.setColorAt(i, col);
  });
  finish(mesh);
  map.root.add(mesh);
}

export function pebbles(map, { clusters, color }) {
  const list = [];
  clusters.forEach(([cx, cz, n, spread]) => {
    for (let k = 0; k < n; k++) {
      const a = map.rng() * Math.PI * 2, d = Math.sqrt(map.rng()) * spread;
      const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
      if (map.isClear(x, z, 0.4, { rim: 4 })) list.push([x, z, 0.16 + map.rng() * 0.2]);
    }
  });
  const mesh = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), lambert(color), list.length);
  mesh.matrixAutoUpdate = false;
  list.forEach(([x, z, r], i) => put(map, mesh, i, x, r * 0.3, z, r * 1.2, r * 0.6, r, map.rng() * 3));
  finish(mesh);
  map.root.add(mesh);
}

export function ringWalls(map, { color, darkColor }) {
  const L = map.layout.landmarks, R = L.ringRoad[1] + 2.0, pieces = [];
  for (let k = 0; k < 14; k++) {
    const deg = k * (360 / 14) + 9, a = (deg * Math.PI) / 180;
    if ([0, 90, 180, 270].some((g) => Math.abs(((deg - g + 540) % 360) - 180) > 172)) continue;
    for (let j = 0; j < 3; j++) {
      const aa = a + (j - 1) * 0.07, x = Math.cos(aa) * R, z = Math.sin(aa) * R;
      if (map.isClear(x, z, 1.2, { paths: false })) pieces.push([x, z, -aa + Math.PI / 2 + (map.rng() - 0.5) * 0.15, 0.45 + map.rng() * 0.6]);
    }
  }
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(3.4, 1, 0.9), lambert(0xffffff), pieces.length);
  mesh.receiveShadow = true; mesh.matrixAutoUpdate = false;
  const c1 = new THREE.Color(color), c2 = new THREE.Color(darkColor);
  pieces.forEach(([x, z, ry, h], i) => {
    put(map, mesh, i, x, h / 2, z, 1, h, 1, ry);
    mesh.setColorAt(i, i % 2 ? c1 : c2);
  });
  finish(mesh);
  map.root.add(mesh);
}

function makeFlowerGeo() {
  const petal = new THREE.ConeGeometry(0.11, 0.22, 4);
  const parts = [];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    parts.push(part(petal, [Math.cos(a) * 0.14, 0.2, Math.sin(a) * 0.14], [Math.PI * 0.85, a, 0], [1, 0.7, 1]));
  }
  return merge(parts);
}

export function flowers(map, { count = 90, colors = [0xF7D046, 0xFFF8E7, 0xF28BA8] } = {}) {
  const tierScale = map.qualityTier === 'LOW' ? 0.4 : (map.qualityTier === 'MEDIUM' ? 0.7 : 1.0);
  const target = Math.max(1, Math.round(count * tierScale));
  const spots = [];
  const trees = map.treeSpots || [];
  const L = map.layout.landmarks;

  const treeTarget = Math.floor(target * 0.5);
  for (let i = 0; i < treeTarget && trees.length; i++) {
    const [tx, tz, tr] = trees[i % trees.length];
    const a = map.rng() * Math.PI * 2;
    const d = Math.max(1.5, tr * 0.6) + map.rng() * 2.5;
    const x = tx + Math.cos(a) * d, z = tz + Math.sin(a) * d;
    if (map.isClear(x, z, 0.3, { rim: 3 })) spots.push([x, z, 0.8 + map.rng() * 0.5]);
  }

  while (spots.length < target) {
    const side = map.rng() < 0.5 ? -1 : 1;
    const along = L.ringRoad[1] + 2 + map.rng() * (L.pathEndR - L.ringRoad[1] - 4);
    const offset = side * (L.pathHalfW + 0.8 + map.rng() * 1.9);
    const useX = spots.length % 2 === 0;
    const x = useX ? offset : (map.rng() < 0.5 ? along : -along);
    const z = useX ? (map.rng() < 0.5 ? along : -along) : offset;
    if (map.isClear(x, z, 0.3, { paths: false, rim: 3 })) spots.push([x, z, 0.8 + map.rng() * 0.5]);
    else {
      const s = map.findSpot(24, 112, 0.4, 8, { rim: 4 });
      if (s) spots.push([s[0], s[1], 0.8 + map.rng() * 0.5]);
      else break;
    }
  }
  if (!spots.length) return;

  const mat = applyWindSway(lambert(0xffffff), map, { minY: 0.04, maxY: 0.35, amp: 0.06, freq: 1.5, key: 'flower' });
  const mesh = new THREE.InstancedMesh(makeFlowerGeo(), mat, spots.length);
  mesh.matrixAutoUpdate = false;
  const col = new THREE.Color();
  spots.forEach(([x, z, s], i) => {
    put(map, mesh, i, x, 0, z, s, s, s, map.rng() * 6);
    col.setHex(colors[i % colors.length]);
    mesh.setColorAt(i, col);
  });
  finish(mesh);
  map.root.add(mesh);
}
