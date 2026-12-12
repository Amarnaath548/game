import * as THREE from 'three';
import { partQ, merge, mulberry32 } from './geo.js';

const _cBot = new THREE.Color();
const _cMid = new THREE.Color();
const _cTop = new THREE.Color();
const _cTip = new THREE.Color();
const _cDark = new THREE.Color();
const _cTmp = new THREE.Color();
const _up = new THREE.Vector3(0, 1, 0);
const _dir = new THREE.Vector3();
const _mid = new THREE.Vector3();
const _quat = new THREE.Quaternion();

/**
 * Applies a 3-green vertical canopy gradient (dark underside -> mid -> bright top)
 * with optional sun-facing accent tips (yellow leaf tips or blossom tint).
 */
export function withVerticalGradient(geo, botHex, topHex, tipHex = null, yMin = -1, yMax = 1, midHex = null) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  const pos = g.attributes.position;
  const count = pos.count;
  const colors = new Float32Array(count * 3);
  _cBot.setHex(botHex);
  _cTop.setHex(topHex);
  if (midHex !== null) _cMid.setHex(midHex);
  else _cMid.copy(_cBot).lerp(_cTop, 0.52);
  if (tipHex !== null) _cTip.setHex(tipHex);
  const invSpan = 1 / Math.max(0.001, yMax - yMin);

  for (let i = 0; i < count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const t = Math.max(0, Math.min(1, (y - yMin) * invSpan));
    if (t < 0.48) _cTmp.copy(_cBot).lerp(_cMid, t / 0.48);
    else _cTmp.copy(_cMid).lerp(_cTop, (t - 0.48) / 0.52);

    if (tipHex !== null && t > 0.55) {
      const sunDot = Math.max(0, x * 0.35 + z * 0.25 + y * 0.65);
      const tipMix = Math.min(1, Math.max(0, (t - 0.55) * 1.45 + sunDot * 0.35));
      _cTmp.lerp(_cTip, tipMix);
    }
    colors[i * 3] = _cTmp.r;
    colors[i * 3 + 1] = _cTmp.g;
    colors[i * 3 + 2] = _cTmp.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return g;
}

/**
 * Applies bark vertical gradient plus subtle darker vertical/twisted bark stripes via vertex color.
 */
export function withBarkStripes(geo, botHex, topHex, yMin = 0, yMax = 5) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  const pos = g.attributes.position;
  const count = pos.count;
  const colors = new Float32Array(count * 3);
  _cBot.setHex(botHex);
  _cTop.setHex(topHex);
  _cDark.copy(_cBot).multiplyScalar(0.84);
  const invSpan = 1 / Math.max(0.001, yMax - yMin);

  for (let i = 0; i < count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const t = Math.max(0, Math.min(1, (y - yMin) * invSpan));
    _cTmp.copy(_cBot).lerp(_cTop, t);
    const ang = Math.atan2(z, x);
    const stripe = 0.5 + 0.5 * Math.sin(ang * 5.0 + y * 0.85);
    if (stripe > 0.58) {
      const mix = (stripe - 0.58) * 1.65;
      _cTmp.lerp(_cDark, Math.min(0.85, mix));
    }
    colors[i * 3] = _cTmp.r;
    colors[i * 3 + 1] = _cTmp.g;
    colors[i * 3 + 2] = _cTmp.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return g;
}

/**
 * Deterministically jitters vertices by quantized position so welded vertices stay connected.
 */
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

/**
 * Builds 5-sided tapered cylinder branches connecting `from` -> `to` points.
 */
export function buildBranches(specs, trunkBot, trunkTop, yMax = 5.5) {
  const parts = specs.map(({ from, to, rBot = 0.24, rTop = 0.1 }) => {
    _dir.set(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    const len = Math.max(0.1, _dir.length());
    _dir.normalize();
    _quat.setFromUnitVectors(_up, _dir);
    _mid.set((from[0] + to[0]) * 0.5, (from[1] + to[1]) * 0.5, (from[2] + to[2]) * 0.5);
    const cyl = new THREE.CylinderGeometry(rTop, rBot, len, 5, 1, true);
    return partQ(cyl, [_mid.x, _mid.y, _mid.z], _quat);
  });
  return withBarkStripes(merge(parts), trunkBot, trunkTop, 0, yMax);
}

/**
 * Creates 3 jittered icosahedron leaf-cluster variants with 3-green + accent vertex colors.
 */
export function makeLeafVariants({ detail = 0, dark, mid, hi, tip, seed = 1, jitter = 0.16 }) {
  const base = new THREE.IcosahedronGeometry(1, detail);
  const warmHi = new THREE.Color(hi).offsetHSL(-0.04, 0.06, 0.04).getHex();
  return [
    withVerticalGradient(jitterGeo(base, jitter, seed), dark, hi, tip, -0.9, 0.95, mid),
    withVerticalGradient(jitterGeo(base, jitter + 0.02, seed + 1), dark, hi, tip, -0.9, 0.95, mid),
    withVerticalGradient(jitterGeo(base, jitter + 0.01, seed + 2), dark, warmHi, tip, -0.9, 0.95, mid)
  ];
}

/**
 * Places 12-20 small leaf-cluster blobs (scale 0.6-1.2) around branch tips in layers.
 */
export function buildCanopyBlobs(clusters, variants, { seed = 101, scaleRange = [0.6, 1.2], flatY = 1.0 } = {}) {
  const rng = mulberry32(seed);
  const [sMin, sMax] = scaleRange;
  return clusters.map(([x, y, z, sMult = 1, yMult = 1], idx) => {
    const sc = (sMin + rng() * (sMax - sMin)) * sMult;
    const geo = variants[idx % variants.length];
    const q = new THREE.Quaternion().setFromEuler(
      new THREE.Euler((rng() - 0.5) * 0.35, rng() * Math.PI * 2, (rng() - 0.5) * 0.35)
    );
    return partQ(geo, [x, y, z], q, [sc, sc * flatY * yMult, sc]);
  });
}
