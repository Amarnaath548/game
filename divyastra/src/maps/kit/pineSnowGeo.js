import * as THREE from 'three';
import { mulberry32 } from './geo.js';

function pushTri(pos, col, a, b, c, color) {
  pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  col.push(color.r, color.g, color.b, color.r, color.g, color.b, color.r, color.g, color.b);
}

function addTrunk(pos, col, trunkBotHex, trunkTopHex) {
  const cBot = new THREE.Color(trunkBotHex);
  const cTop = new THREE.Color(trunkTopHex);
  const segs = 8;
  const rings = [
    { y: 0.0, r: 0.56, c: cBot },
    { y: 0.55, r: 0.38, c: cBot },
    { y: 2.2, r: 0.30, c: cTop },
    { y: 5.5, r: 0.16, c: cTop }
  ];
  for (let s = 0; s < rings.length - 1; s++) {
    const r0 = rings[s], r1 = rings[s + 1];
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      const p00 = [Math.cos(a0) * r0.r, r0.y, Math.sin(a0) * r0.r];
      const p01 = [Math.cos(a1) * r0.r, r0.y, Math.sin(a1) * r0.r];
      const p10 = [Math.cos(a0) * r1.r, r1.y, Math.sin(a0) * r1.r];
      const p11 = [Math.cos(a1) * r1.r, r1.y, Math.sin(a1) * r1.r];
      pushTri(pos, col, p00, p10, p11, r0.c);
      pushTri(pos, col, p00, p11, p01, r1.c);
    }
  }
}

function addPineTier(pos, col, opts) {
  const { yBase, yTop, radius, droop, rotOffset, green, under, snow, rng } = opts;
  const n = 16;
  const midPts = [];
  const outerPts = [];
  const snowMidPts = [];
  const snowTopPts = [];
  const snowBotPts = [];

  for (let i = 0; i < n; i++) {
    const isTip = i % 2 === 0;
    const ang = rotOffset + (i / n) * Math.PI * 2 + (rng() - 0.5) * 0.04;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const tipScale = isTip ? (0.94 + rng() * 0.12) : (0.67 + rng() * 0.06);
    const rOut = radius * tipScale;
    const rMid = rOut * 0.56;
    const yOut = yBase - (isTip ? droop : droop * 0.42) + (rng() - 0.5) * 0.03 * radius;
    const yMid = yBase + (yTop - yBase) * 0.48;

    midPts.push([ca * rMid, yMid, sa * rMid]);
    outerPts.push([ca * rOut, yOut, sa * rOut]);

    // Snow rests strictly on the top surface of the boughs, extending further on tips
    const snowFrac = isTip ? (0.86 + rng() * 0.05) : (0.74 + rng() * 0.05);
    const u = Math.max(0.15, (snowFrac - 0.56) / 0.44);
    const rSEdge = rMid + (rOut - rMid) * u;
    const ySEdge = yMid + (yOut - yMid) * u;

    snowMidPts.push([ca * (rMid * 0.97), yMid + 0.055, sa * (rMid * 0.97)]);
    snowTopPts.push([ca * rSEdge, ySEdge + 0.055, sa * rSEdge]);
    snowBotPts.push([ca * (rSEdge * 1.01), ySEdge - 0.005, sa * (rSEdge * 1.01)]);
  }

  const apex = [0, yTop, 0];
  const underCenter = [0, yBase + (yTop - yBase) * 0.14, 0];
  const snowApex = [0, yTop + 0.05, 0];

  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    // Green upper cone + drooping skirt + shaded underside
    pushTri(pos, col, apex, midPts[j], midPts[i], green);
    pushTri(pos, col, midPts[i], midPts[j], outerPts[j], green);
    pushTri(pos, col, midPts[i], outerPts[j], outerPts[i], green);
    pushTri(pos, col, underCenter, outerPts[i], outerPts[j], under);

    // Snow cap on upper surface + thin crisp rim lip
    pushTri(pos, col, snowApex, snowMidPts[j], snowMidPts[i], snow);
    pushTri(pos, col, snowMidPts[i], snowMidPts[j], snowTopPts[j], snow);
    pushTri(pos, col, snowMidPts[i], snowTopPts[j], snowTopPts[i], snow);
    pushTri(pos, col, snowTopPts[i], snowTopPts[j], snowBotPts[j], snow);
    pushTri(pos, col, snowTopPts[i], snowBotPts[j], snowBotPts[i], snow);
  }
}

/**
 * Builds the 7-tier drooping jagged snow pine geometry (height 10m, <2000 tris)
 * with snow strictly on the top surface of the tiers and a short visible trunk.
 */
export function buildPineSnowGeometry(palette = {}) {
  const dark = new THREE.Color(palette.dark ?? 0x2F6B4A);
  const mid = new THREE.Color(palette.mid ?? 0x3E8A5C);
  const top = new THREE.Color(palette.top ?? 0x5FAE76);
  const snow = new THREE.Color(palette.snow ?? 0xF2F7FB);
  const rng = mulberry32(4309);

  const pos = [];
  const col = [];
  addTrunk(pos, col, palette.trunkBot ?? 0x4A3322, palette.trunkTop ?? 0x62452E);

  const tiers = [
    { yBase: 1.85, yTop: 3.70, radius: 2.75, droop: 0.36, green: dark, under: dark },
    { yBase: 2.85, yTop: 4.65, radius: 2.38, droop: 0.32, green: dark, under: dark },
    { yBase: 3.85, yTop: 5.60, radius: 2.02, droop: 0.28, green: mid, under: dark },
    { yBase: 4.85, yTop: 6.55, radius: 1.66, droop: 0.24, green: mid, under: dark },
    { yBase: 5.85, yTop: 7.55, radius: 1.30, droop: 0.20, green: mid, under: dark },
    { yBase: 6.85, yTop: 8.55, radius: 0.94, droop: 0.16, green: top, under: mid },
    { yBase: 7.85, yTop: 9.95, radius: 0.58, droop: 0.12, green: top, under: mid }
  ];

  tiers.forEach((t, k) => {
    addPineTier(pos, col, { ...t, rotOffset: k * 0.43, snow, rng });
  });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  return geo;
}
