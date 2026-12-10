import * as THREE from 'three';
import { part, merge } from './geo.js';

let _flameTex = null;

function getFlameTexture() {
  if (_flameTex) return _flameTex;
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 32;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(16, 18, 1, 16, 16, 15);
  g.addColorStop(0, 'rgba(255, 250, 200, 1)');
  g.addColorStop(0.35, 'rgba(255, 175, 45, 0.9)');
  g.addColorStop(0.75, 'rgba(235, 90, 20, 0.35)');
  g.addColorStop(1, 'rgba(235, 60, 10, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 32);
  _flameTex = new THREE.CanvasTexture(c);
  return _flameTex;
}

/** Creates an emissive diya flame sprite (no real Three.js light). */
export function createFlameSprite(x, y, z, scale = 0.55) {
  const mat = new THREE.SpriteMaterial({
    map: getFlameTexture(),
    color: 0xFFCC55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true
  });
  const sp = new THREE.Sprite(mat);
  sp.position.set(x, y, z);
  sp.scale.set(scale, scale * 1.35, 1);
  return sp;
}

/** Lotus-petal capital (8 small wedges + bracket) or simplified collar on LOW. */
export function buildLotusCapitalParts(radius = 0.52, yTop = 3.2, lowDetail = false) {
  const out = [];
  if (lowDetail) {
    out.push(part(new THREE.CylinderGeometry(radius * 1.15, radius * 0.88, 0.24, 8), [0, yTop - 0.26, 0]));
  } else {
    const petal = new THREE.ConeGeometry(radius * 0.34, 0.32, 4);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r = radius * 0.82;
      out.push(part(petal, [Math.cos(a) * r, yTop - 0.24, Math.sin(a) * r], [Math.sin(a) * 0.55, a, -Math.cos(a) * 0.55]));
    }
  }
  out.push(part(new THREE.BoxGeometry(radius * 2.2, 0.2, radius * 2.2), [0, yTop - 0.08, 0]));
  return out;
}

/** Carved pillar: square stepped base, octagonal shaft, lotus-petal capital, top bracket. */
export function buildCarvedPillarGeo({ height = 3.2, radius = 0.52, lowDetail = false } = {}) {
  const parts = [];
  const baseH = 0.44;
  const shaftH = Math.max(0.6, height - baseH - 0.34);
  parts.push(part(new THREE.BoxGeometry(radius * 2.6, 0.28, radius * 2.6), [0, 0.14, 0]));
  parts.push(part(new THREE.BoxGeometry(radius * 2.1, 0.16, radius * 2.1), [0, 0.36, 0]));
  parts.push(part(new THREE.CylinderGeometry(radius * 0.86, radius, shaftH, 8), [0, baseH + shaftH * 0.5, 0]));
  parts.push(...buildLotusCapitalParts(radius, height, lowDetail));
  return merge(parts);
}

/** Small kalasha finial geometry (pot + spire). */
export function buildKalashaGeo(scale = 1) {
  return merge([
    part(new THREE.CylinderGeometry(0.16 * scale, 0.24 * scale, 0.22 * scale, 6), [0, 0.11 * scale, 0]),
    part(new THREE.ConeGeometry(0.14 * scale, 0.36 * scale, 6), [0, 0.38 * scale, 0])
  ]);
}

/** Small brass bell geometry. */
export function buildBellGeo(scale = 1) {
  return merge([
    part(new THREE.CylinderGeometry(0.08 * scale, 0.22 * scale, 0.28 * scale, 6), [0, -0.14 * scale, 0]),
    part(new THREE.SphereGeometry(0.07 * scale, 5, 4), [0, -0.28 * scale, 0])
  ]);
}

/** Torana gateway: 2 carved pillars, curved double-beam arch, kalasha finial, bell, carved bands. */
export function buildToranaGatewayGeo({ span = 4.4, height = 4.4, lowDetail = false } = {}) {
  const stoneParts = [];
  const bandParts = [];
  const goldParts = [];
  const half = span * 0.5;
  const pillarGeo = buildCarvedPillarGeo({ height, radius: 0.48, lowDetail });

  stoneParts.push(part(pillarGeo, [-half, 0, 0]));
  stoneParts.push(part(pillarGeo, [half, 0, 0]));

  // Curved double-beam arch
  stoneParts.push(part(new THREE.BoxGeometry(span + 1.1, 0.36, 0.86), [0, height + 0.18, 0]));
  stoneParts.push(part(new THREE.BoxGeometry(span + 1.6, 0.3, 0.76), [0, height + 0.6, 0]));
  const archSegs = lowDetail ? 8 : 10;
  const archRad = lowDetail ? 4 : 5;
  stoneParts.push(part(new THREE.TorusGeometry(span * 0.44, 0.19, archRad, archSegs, Math.PI), [0, height + 0.72, 0]));

  const fin = new THREE.ConeGeometry(0.22, 0.65, 4);
  stoneParts.push(part(fin, [-half - 0.55, height + 0.95, 0]));
  stoneParts.push(part(fin, [half + 0.55, height + 0.95, 0]));

  // Gold kalasha finial & hanging brass bell
  goldParts.push(part(buildKalashaGeo(1.15), [0, height + span * 0.44 + 0.85, 0]));
  goldParts.push(part(buildBellGeo(0.95), [0, height - 0.02, 0]));

  if (!lowDetail) {
    const bandP = new THREE.BoxGeometry(1.06, 0.14, 1.06);
    for (const px of [-half, half]) {
      bandParts.push(part(bandP, [px, 0.56, 0]));
      bandParts.push(part(bandP, [px, height - 0.46, 0]));
    }
    bandParts.push(part(new THREE.BoxGeometry(span + 1.16, 0.12, 0.92), [0, height + 0.18, 0]));
  }

  return {
    stone: merge(stoneParts),
    gold: merge(goldParts),
    bands: bandParts.length ? merge(bandParts) : null
  };
}

/** Shikhara-topped shrine for gazebo: stepped tiers shrinking upward, kalasha, doorway recess. */
export function buildShikharaShrineGeo({ lowDetail = false } = {}) {
  const stoneParts = [];
  const bandParts = [];
  const goldParts = [];

  // Stepped base plinth
  stoneParts.push(part(new THREE.BoxGeometry(3.2, 0.34, 3.2), [0, 0.17, 0]));
  stoneParts.push(part(new THREE.BoxGeometry(2.5, 0.32, 2.5), [0, 0.5, 0]));

  // 4 corner pillars
  const col = buildCarvedPillarGeo({ height: 1.65, radius: 0.22, lowDetail });
  for (const [cx, cz] of [[-0.88, -0.88], [0.88, -0.88], [-0.88, 0.88], [0.88, 0.88]]) {
    stoneParts.push(part(col, [cx, 0.66, cz]));
  }

  // Recessed sanctuary walls with front (+Z) doorway recess
  stoneParts.push(part(new THREE.BoxGeometry(1.8, 1.55, 0.28), [0, 1.44, -0.78]));
  stoneParts.push(part(new THREE.BoxGeometry(0.28, 1.55, 1.5), [-0.78, 1.44, 0]));
  stoneParts.push(part(new THREE.BoxGeometry(0.28, 1.55, 1.5), [0.78, 1.44, 0]));
  stoneParts.push(part(new THREE.BoxGeometry(0.45, 1.55, 0.26), [-0.55, 1.44, 0.78]));
  stoneParts.push(part(new THREE.BoxGeometry(0.45, 1.55, 0.26), [0.55, 1.44, 0.78]));
  stoneParts.push(part(new THREE.BoxGeometry(1.1, 0.34, 0.28), [0, 2.05, 0.78]));

  // Shikhara stepped tiers shrinking upward + amalaka disc
  const tiers = [
    [2.45, 0.32, 2.42],
    [1.95, 0.34, 2.74],
    [1.45, 0.34, 3.06],
    [0.98, 0.32, 3.38]
  ];
  for (const [w, h, y] of tiers) {
    stoneParts.push(part(new THREE.BoxGeometry(w, h, w), [0, y, 0]));
  }
  stoneParts.push(part(new THREE.CylinderGeometry(0.42, 0.42, 0.16, 8), [0, 3.62, 0]));

  // Gold kalasha on top + doorway bell
  goldParts.push(part(buildKalashaGeo(0.95), [0, 3.7, 0]));
  goldParts.push(part(buildBellGeo(0.75), [0, 1.88, 0.8]));

  if (!lowDetail) {
    bandParts.push(part(new THREE.BoxGeometry(2.56, 0.12, 2.56), [0, 0.6, 0]));
    bandParts.push(part(new THREE.BoxGeometry(2.5, 0.12, 2.5), [0, 2.34, 0]));
  }

  return {
    stone: merge(stoneParts),
    gold: merge(goldParts),
    bands: bandParts.length ? merge(bandParts) : null
  };
}

/** Stepped platform with proper step proportions. */
export function buildSteppedPlatformGeo({ width = 5.2, depth = 0.75, steps = 4, stepHeight = 0.14, stepRun = 0.75 } = {}) {
  const parts = [];
  for (let i = 0; i < steps; i++) {
    const w = Math.max(0.8, width - i * 0.25);
    const h = stepHeight;
    parts.push(part(new THREE.BoxGeometry(w, h, depth), [0, h * 0.5 + i * stepHeight, -i * stepRun]));
  }
  return merge(parts);
}

/** Deepastambha (stone lamp pillar) with diya bowl; attach createFlameSprite at flamePos. */
export function buildDeepastambhaGeo({ height = 3.0, lowDetail = false } = {}) {
  const parts = [];
  parts.push(part(new THREE.BoxGeometry(0.9, 0.26, 0.9), [0, 0.13, 0]));
  parts.push(part(new THREE.BoxGeometry(0.66, 0.2, 0.66), [0, 0.36, 0]));
  const shaftH = Math.max(1.0, height - 0.72);
  parts.push(part(new THREE.CylinderGeometry(0.18, 0.26, shaftH, 8), [0, 0.46 + shaftH * 0.5, 0]));
  if (!lowDetail) {
    parts.push(part(new THREE.BoxGeometry(0.72, 0.1, 0.22), [0, 0.46 + shaftH * 0.65, 0]));
    parts.push(part(new THREE.BoxGeometry(0.22, 0.1, 0.72), [0, 0.46 + shaftH * 0.65, 0]));
  }
  const bowlY = 0.46 + shaftH + 0.11;
  parts.push(part(new THREE.CylinderGeometry(0.34, 0.18, 0.22, 8), [0, bowlY, 0]));
  return { stone: merge(parts), flamePos: [0, bowlY + 0.24, 0] };
}

/** Nandi-style resting bull statue simplified to ~200 triangles. */
export function buildNandiGeo({ scale = 1 } = {}) {
  const s = scale;
  const parts = [
    part(new THREE.BoxGeometry(1.1 * s, 0.24 * s, 1.65 * s), [0, 0.12 * s, 0]),
    part(new THREE.CylinderGeometry(0.36 * s, 0.4 * s, 1.02 * s, 8), [0, 0.56 * s, -0.08 * s], [Math.PI / 2, 0, 0]),
    part(new THREE.ConeGeometry(0.27 * s, 0.36 * s, 6), [0, 0.96 * s, 0.24 * s]),
    part(new THREE.CylinderGeometry(0.2 * s, 0.27 * s, 0.42 * s, 6), [0, 0.78 * s, 0.48 * s], [0.55, 0, 0]),
    part(new THREE.BoxGeometry(0.28 * s, 0.25 * s, 0.44 * s), [0, 0.88 * s, 0.74 * s], [0.15, 0, 0]),
    part(new THREE.ConeGeometry(0.055 * s, 0.32 * s, 4), [-0.14 * s, 1.06 * s, 0.66 * s], [-0.35, 0, 0.45]),
    part(new THREE.ConeGeometry(0.055 * s, 0.32 * s, 4), [0.14 * s, 1.06 * s, 0.66 * s], [-0.35, 0, -0.45]),
    part(new THREE.ConeGeometry(0.05 * s, 0.16 * s, 4), [-0.18 * s, 0.92 * s, 0.62 * s], [0, 0, 1.1]),
    part(new THREE.ConeGeometry(0.05 * s, 0.16 * s, 4), [0.18 * s, 0.92 * s, 0.62 * s], [0, 0, -1.1]),
    part(new THREE.BoxGeometry(0.16 * s, 0.14 * s, 0.42 * s), [-0.32 * s, 0.3 * s, 0.28 * s]),
    part(new THREE.BoxGeometry(0.16 * s, 0.14 * s, 0.42 * s), [0.32 * s, 0.3 * s, 0.28 * s]),
    part(new THREE.BoxGeometry(0.16 * s, 0.14 * s, 0.42 * s), [-0.32 * s, 0.3 * s, -0.36 * s]),
    part(new THREE.BoxGeometry(0.16 * s, 0.14 * s, 0.42 * s), [0.32 * s, 0.3 * s, -0.36 * s]),
    part(new THREE.BoxGeometry(0.08 * s, 0.08 * s, 0.44 * s), [0.14 * s, 0.42 * s, -0.66 * s], [0.25, 0.2, 0]),
    part(new THREE.CylinderGeometry(0.24 * s, 0.26 * s, 0.08 * s, 6), [0, 0.78 * s, 0.48 * s], [0.55, 0, 0])
  ];
  return merge(parts);
}
