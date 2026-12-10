import * as THREE from 'three';
import { part, merge, lambert, decalMat } from './geo.js';
import { PALETTE } from '../../config/palette.js';
import {
  finalizeStoneGeo,
  createStoneMaterial,
  createCarvedBandMaterial,
  createGoldMaterial,
  createBannerMaterial
} from './stoneMaterial.js';
import { buildCarvedPillarGeo, buildToranaGatewayGeo } from './templeParts.js';

export function buildPlaza(map) {
  const T = map.theme, P = T.plaza, L = map.layout.landmarks;
  const R = L.plazaR;

  [[R, P.rim, 0.02, 8], [14.2, P.mid, 0.024, 9], [12.8, P.inner, 0.028, 10]].forEach(([r, c, y, o]) => {
    map.flat(new THREE.CircleGeometry(r, 56).rotateX(-Math.PI / 2), decalMat(c), y, o);
  });

  const seamMat = decalMat(P.seam);
  const seamGeos = [];
  [6.4, 9.6, 12.8].forEach((r) => {
    seamGeos.push(new THREE.RingGeometry(r - 0.07, r + 0.07, 56).rotateX(-Math.PI / 2));
  });

  const seamPlane = new THREE.PlaneGeometry(0.14, 6.4).rotateX(-Math.PI / 2);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    seamGeos.push(part(seamPlane, [Math.cos(a) * 9.6, 0, Math.sin(a) * 9.6], [0, -a + Math.PI / 2, 0]));
  }
  const seamMesh = map.flat(merge(seamGeos), seamMat, 0.032, 11);
  seamMesh.matrixAutoUpdate = false;
  seamMesh.updateMatrix();

  if (T.plaza.snowRing) {
    map.flat(new THREE.RingGeometry(R - 0.9, R, 56).rotateX(-Math.PI / 2), decalMat(T.plaza.snowRing), 0.034, 12);
  }

  const [cx, cz] = map.layout.anchors.mythicChest;
  const d1 = new THREE.Mesh(new THREE.CylinderGeometry(4.0, 4.3, 0.2, 24), lambert(P.dais));
  d1.position.set(cx, 0.1, cz); d1.renderOrder = 12; d1.receiveShadow = true;
  d1.matrixAutoUpdate = false; d1.updateMatrix(); map.root.add(d1);

  const d2 = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.0, 0.2, 20), lambert(P.daisTop));
  d2.position.set(cx, 0.3, cz); d2.renderOrder = 12; d2.receiveShadow = true;
  d2.matrixAutoUpdate = false; d2.updateMatrix(); map.root.add(d2);

  const inlay = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.45, 24).rotateX(-Math.PI / 2), lambert(P.inlay));
  inlay.position.set(cx, 0.405, cz); inlay.renderOrder = 13;
  inlay.matrixAutoUpdate = false; inlay.updateMatrix(); map.root.add(inlay);

  const glow = new THREE.Mesh(
    new THREE.CircleGeometry(3.4, 24).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: P.glow ?? PALETTE.gold, transparent: true, opacity: 0.28, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  glow.position.set(cx, 0.42, cz); glow.renderOrder = 14;
  glow.matrixAutoUpdate = false; glow.updateMatrix(); map.root.add(glow);
}

function addStaticMesh(root, geo, mat, castShadow = true) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = castShadow;
  m.receiveShadow = true;
  m.matrixAutoUpdate = false;
  m.updateMatrix();
  root.add(m);
}

function addBanners(map, items, colorHex) {
  if (!items.length || map.qualityTier === 'LOW') return;
  const geo = new THREE.PlaneGeometry(0.55, 1.35).translate(0, 0.675, 0);
  const mat = createBannerMaterial(colorHex, map);
  const mesh = new THREE.InstancedMesh(geo, mat, items.length);
  mesh.matrixAutoUpdate = false;
  items.forEach(([x, y, z, ry], i) => {
    map.dummy.position.set(x, y, z);
    map.dummy.rotation.set(0, ry, Math.PI);
    map.dummy.scale.set(1, 1, 1);
    map.dummy.updateMatrix();
    mesh.setMatrixAt(i, map.dummy.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.updateMatrix();
  map.root.add(mesh);
}

export function buildMonuments(map) {
  const T = map.theme, L = map.layout.landmarks;
  const lowDetail = map.qualityTier === 'LOW';
  const stoneMat = createStoneMaterial(map.qualityTier);
  const goldMat = createGoldMaterial(map.qualityTier);
  const bandMat = lowDetail ? null : createCarvedBandMaterial(map.qualityTier);
  const snow = T.snowCap ? lambert(T.snowCap) : null;

  const geosStone = [], geosGold = [], geosBand = [], geosSnow = [];
  const shadows = [], saffronBanners = [], redBanners = [];

  // 4 carved corner pillars around the central plaza
  const angles = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];
  const heights = [2.4, 3.4, 2.7, 3.1];
  angles.forEach((a, i) => {
    const px = Math.cos(a) * 13.5, pz = Math.sin(a) * 13.5, h = heights[i];
    geosStone.push(part(buildCarvedPillarGeo({ height: h, radius: 0.56, lowDetail }), [px, 0, pz]));
    if (!lowDetail) {
      const bGeo = new THREE.BoxGeometry(1.18, 0.14, 1.18);
      geosBand.push(part(bGeo, [px, 0.54, pz]));
      geosBand.push(part(bGeo, [px, h - 0.42, pz]));
    }
    if (snow) {
      geosSnow.push(part(new THREE.BoxGeometry(1.3, 0.16, 1.3), [px, h + 0.08, pz]));
    }
    shadows.push([px, pz, 1.5, 1.5]);
    map.obstacles.push({ x: px, z: pz, radius: 0.8 });
  });

  // 8 Torana gateways (inner + outer rings)
  const A = L.innerToranaR, B = L.toranaR;
  const list = [
    { x: 0, z: -A, rot: 0, outer: false }, { x: 0, z: A, rot: Math.PI, outer: false },
    { x: -A, z: 0, rot: Math.PI / 2, outer: false }, { x: A, z: 0, rot: -Math.PI / 2, outer: false },
    { x: 0, z: -B, rot: 0, outer: true }, { x: 0, z: B, rot: Math.PI, outer: true },
    { x: -B, z: 0, rot: Math.PI / 2, outer: true }, { x: B, z: 0, rot: -Math.PI / 2, outer: true }
  ];
  const torana = buildToranaGatewayGeo({ span: 4.4, height: 4.4, lowDetail });
  const poleGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.9, 5);

  list.forEach((tp, idx) => {
    const c = Math.cos(tp.rot), s = Math.sin(tp.rot);
    const toWorld = (lx, ly, lz) => [tp.x + lx * c - lz * s, ly, tp.z + lx * s + lz * c];

    geosStone.push(part(torana.stone, [tp.x, 0, tp.z], [0, tp.rot, 0]));
    geosGold.push(part(torana.gold, [tp.x, 0, tp.z], [0, tp.rot, 0]));
    if (torana.bands) geosBand.push(part(torana.bands, [tp.x, 0, tp.z], [0, tp.rot, 0]));

    [-2.2, 2.2].forEach((ox) => {
      shadows.push([tp.x + ox * c, tp.z + ox * s, 1.2, 1.2]);
      map.obstacles.push({ x: tp.x + ox * c, z: tp.z + ox * s, radius: 0.7 });
      if (snow) {
        geosSnow.push(part(new THREE.BoxGeometry(1.15, 0.16, 1.15), toWorld(ox, 4.48, 0), [0, tp.rot, 0]));
      }
    });

    if (snow) {
      geosSnow.push(part(new THREE.BoxGeometry(5.6, 0.18, 0.85), toWorld(0, 5.2, 0), [0, tp.rot, 0]));
    }

    if (!lowDetail && (tp.outer || idx % 2 === 0)) {
      const bx = -1.65, bz = 0.48;
      const bp = toWorld(bx, 4.35, bz);
      geosGold.push(part(poleGeo, toWorld(bx, 4.4, bz * 0.5), [Math.PI / 2, tp.rot, 0]));
      if (idx % 2 === 0) saffronBanners.push([bp[0], bp[1], bp[2], tp.rot]);
      else redBanners.push([bp[0], bp[1], bp[2], tp.rot]);
    }
  });

  if (geosStone.length) addStaticMesh(map.root, finalizeStoneGeo(merge(geosStone)), stoneMat, true);
  if (geosGold.length) addStaticMesh(map.root, merge(geosGold), goldMat, true);
  if (geosBand.length && bandMat) addStaticMesh(map.root, merge(geosBand), bandMat, false);
  if (geosSnow.length && snow) addStaticMesh(map.root, merge(geosSnow), snow, false);
  addBanners(map, saffronBanners, 0xE8801C);
  addBanners(map, redBanners, 0xB3262B);

  if (shadows.length) map.addContactShadows(shadows, 'monuments');
}
