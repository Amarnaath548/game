import * as THREE from 'three';

function makeTex(size, drawFn) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function jitterGeo(geo, amp, sx = 1, sy = 1, sz = 1) {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const hash = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453;
    const n = 1.0 + ((hash - Math.floor(hash)) - 0.5) * 2.0 * amp;
    pos.setXYZ(i, x * n * sx, y * n * sy, z * n * sz);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function makeTeardropGeo() {
  const geo = new THREE.SphereGeometry(0.42, 10, 10);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const t = THREE.MathUtils.clamp((z + 0.42) / 0.84, 0, 1);
    const taper = z > 0 ? Math.max(0.08, 1.0 - t * 0.78) : 1.0;
    const zStretch = z > 0 ? z * 1.9 : z * 0.95;
    pos.setXYZ(i, x * taper, y * taper, zStretch);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

const texCache = {};

export const TEX = {
  glow: () => texCache.glow || (texCache.glow = makeTex(64, (ctx, s) => {
    const h = s / 2, g = ctx.createRadialGradient(h, h, 2, h, h, h);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.4, 'rgba(255,255,255,0.65)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  })),
  rock: () => texCache.rock || (texCache.rock = makeTex(64, (ctx, s) => {
    ctx.fillStyle = '#8b7d6b';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = i % 5 === 0 ? 'rgba(250, 204, 21, 0.55)' : (i % 2 === 0 ? 'rgba(40,32,26,0.35)' : 'rgba(190,175,155,0.28)');
      ctx.fillRect((i * 19) % s, (i * 29) % s, 4 + (i % 4), 4 + (i % 3));
    }
    ctx.strokeStyle = 'rgba(35, 28, 22, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(8, 12); ctx.lineTo(30, 34); ctx.lineTo(54, 22);
    ctx.moveTo(24, 58); ctx.lineTo(38, 36);
    ctx.stroke();
  })),
  crackGlow: () => texCache.crackGlow || (texCache.crackGlow = makeTex(64, (ctx, s) => {
    ctx.fillStyle = '#2d1c16';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = '#ff7b00';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(6, 10); ctx.lineTo(28, 28); ctx.lineTo(58, 18);
    ctx.moveTo(28, 28); ctx.lineTo(18, 56);
    ctx.moveTo(36, 44); ctx.lineTo(56, 54);
    ctx.stroke();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  })),
  flame: () => texCache.flame || (texCache.flame = makeTex(64, (ctx, s) => {
    const g = ctx.createLinearGradient(0, s, 0, 0);
    g.addColorStop(0, 'rgba(255, 255, 210, 1)');
    g.addColorStop(0.5, 'rgba(255, 130, 30, 0.9)');
    g.addColorStop(1, 'rgba(220, 45, 20, 0.25)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  })),
  water: () => texCache.water || (texCache.water = makeTex(64, (ctx, s) => {
    ctx.fillStyle = 'rgba(180, 245, 255, 0.55)';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.lineWidth = 2.5;
    for (let y = 10; y < s; y += 14) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(16, y - 6, 48, y + 6, s, y);
      ctx.stroke();
    }
  })),
  foam: () => texCache.foam || (texCache.foam = makeTex(64, (ctx, s) => {
    const g = ctx.createLinearGradient(0, 0, 0, s);
    g.addColorStop(0, 'rgba(255, 255, 255, 1.0)');
    g.addColorStop(0.24, 'rgba(224, 247, 255, 0.9)');
    g.addColorStop(0.55, 'rgba(47, 181, 201, 0.65)');
    g.addColorStop(1, 'rgba(14, 116, 144, 0.15)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  })),
  smoke: () => texCache.smoke || (texCache.smoke = makeTex(64, (ctx, s) => {
    const h = s / 2, g = ctx.createRadialGradient(h, h, 4, h, h, h - 2);
    g.addColorStop(0, 'rgba(255,255,255,0.9)');
    g.addColorStop(0.55, 'rgba(255,255,255,0.45)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  })),
  rune: () => texCache.rune || (texCache.rune = makeTex(128, (ctx, s) => {
    const h = s / 2;
    ctx.strokeStyle = 'rgba(255, 235, 150, 0.95)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(h, h, 52, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(h, h, 40, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(h + Math.cos(a) * 40, h + Math.sin(a) * 40);
      ctx.lineTo(h + Math.cos(a) * 52, h + Math.sin(a) * 52);
      ctx.stroke();
    }
  })),
  frost: () => texCache.frost || (texCache.frost = makeTex(64, (ctx, s) => {
    const h = s / 2;
    ctx.fillStyle = 'rgba(224, 242, 254, 0.75)';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI;
      ctx.beginPath();
      ctx.moveTo(h - Math.cos(a) * 26, h - Math.sin(a) * 26);
      ctx.lineTo(h + Math.cos(a) * 26, h + Math.sin(a) * 26);
      ctx.stroke();
    }
  }))
};

const flatRingGeo = new THREE.RingGeometry(0.68, 1.0, 28);
flatRingGeo.rotateX(-Math.PI / 2);

const trailRibbonGeo = new THREE.PlaneGeometry(0.42, 0.95);
trailRibbonGeo.rotateX(-Math.PI / 2);

const spearGeo = new THREE.ConeGeometry(0.24, 1.35, 6);
spearGeo.rotateX(Math.PI / 2);

const wingGeo = new THREE.ConeGeometry(0.32, 1.05, 4);
wingGeo.scale(0.22, 1.0, 1.0);
wingGeo.rotateX(-Math.PI / 2);

const crescentFlatGeo = new THREE.RingGeometry(0.34, 0.56, 16, 1, -Math.PI * 0.42, Math.PI * 0.84);
crescentFlatGeo.rotateX(-Math.PI / 2);

export const GEO = {
  sphere: new THREE.SphereGeometry(0.48, 12, 10),
  rockShard: jitterGeo(new THREE.DodecahedronGeometry(0.44, 0), 0.22, 0.85, 0.85, 1.4),
  boulder: jitterGeo(new THREE.DodecahedronGeometry(0.56, 0), 0.24, 1.05, 0.95, 1.05),
  glint: new THREE.OctahedronGeometry(0.22, 0),
  teardrop: makeTeardropGeo(),
  spear: spearGeo,
  wing: wingGeo,
  crescent: new THREE.CylinderGeometry(0.5, 0.56, 0.85, 14, 1, false, -Math.PI * 0.38, Math.PI * 0.76),
  crescentFlat: crescentFlatGeo,
  ring: new THREE.TorusGeometry(0.58, 0.085, 6, 20),
  flatRing: flatRingGeo,
  trailBox: new THREE.OctahedronGeometry(0.22, 0),
  trailSphere: new THREE.SphereGeometry(0.24, 8, 6),
  trailRibbon: trailRibbonGeo,
  trailSpark: new THREE.TetrahedronGeometry(0.24, 0)
};
