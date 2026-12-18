import * as THREE from 'three';

function makeTex(size, drawFn) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  drawFn(ctx, size);
  const t = new THREE.CanvasTexture(c);
  t.needsUpdate = true;
  return t;
}

const _tex = {};

export const IMPACT_TEX = {
  crack: () => _tex.crack || (_tex.crack = makeTex(64, (ctx, s) => {
    const h = s / 2;
    ctx.strokeStyle = 'rgba(30, 22, 16, 0.9)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.2;
      ctx.beginPath();
      ctx.moveTo(h, h);
      ctx.lineTo(h + Math.cos(a) * 14, h + Math.sin(a) * 14);
      ctx.lineTo(h + Math.cos(a + 0.28) * 28, h + Math.sin(a + 0.28) * 28);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(217, 119, 6, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  })),
  scorch: () => _tex.scorch || (_tex.scorch = makeTex(64, (ctx, s) => {
    const h = s / 2, g = ctx.createRadialGradient(h, h, 2, h, h, h - 2);
    g.addColorStop(0, 'rgba(18, 10, 6, 0.92)');
    g.addColorStop(0.55, 'rgba(55, 22, 10, 0.65)');
    g.addColorStop(0.82, 'rgba(234, 88, 12, 0.25)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  })),
  frost: () => _tex.frost || (_tex.frost = makeTex(64, (ctx, s) => {
    const h = s / 2, g = ctx.createRadialGradient(h, h, 2, h, h, h - 2);
    g.addColorStop(0, 'rgba(224, 242, 254, 0.82)');
    g.addColorStop(0.65, 'rgba(125, 211, 252, 0.48)');
    g.addColorStop(1, 'rgba(186, 230, 253, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(h, h); ctx.lineTo(h + Math.cos(a) * 26, h + Math.sin(a) * 26); ctx.stroke();
    }
  })),
  astra: () => _tex.astra || (_tex.astra = makeTex(128, (ctx, s) => {
    const h = s / 2;
    const g = ctx.createRadialGradient(h, h, 6, h, h, h - 4);
    g.addColorStop(0, 'rgba(255,255,255,0.65)');
    g.addColorStop(0.7, 'rgba(255,255,255,0.22)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(h, h, 52, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(h, h, 36, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(h + Math.cos(a) * 22, h + Math.sin(a) * 22);
      ctx.lineTo(h + Math.cos(a) * 56, h + Math.sin(a) * 56);
      ctx.stroke();
    }
  })),
  lavaPool: () => _tex.lavaPool || (_tex.lavaPool = makeTex(64, (ctx, s) => {
    const h = s / 2, g = ctx.createRadialGradient(h, h, 4, h, h, h - 2);
    g.addColorStop(0, 'rgba(255, 160, 30, 0.95)');
    g.addColorStop(0.6, 'rgba(220, 60, 15, 0.85)');
    g.addColorStop(0.9, 'rgba(55, 20, 12, 0.75)');
    g.addColorStop(1, 'rgba(40, 12, 8, 0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(h - 6, h + 4, 14, 0, Math.PI * 1.4); ctx.stroke();
    ctx.beginPath(); ctx.arc(h + 8, h - 6, 10, 0.6, Math.PI * 2); ctx.stroke();
  })),
  steamPool: () => _tex.steamPool || (_tex.steamPool = makeTex(64, (ctx, s) => {
    const h = s / 2, g = ctx.createRadialGradient(h, h, 4, h, h, h - 2);
    g.addColorStop(0, 'rgba(241, 245, 249, 0.68)');
    g.addColorStop(0.6, 'rgba(203, 213, 225, 0.42)');
    g.addColorStop(1, 'rgba(148, 163, 184, 0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
  })),
  mudPool: () => _tex.mudPool || (_tex.mudPool = makeTex(64, (ctx, s) => {
    const h = s / 2, g = ctx.createRadialGradient(h, h, 4, h, h, h - 2);
    g.addColorStop(0, 'rgba(72, 44, 24, 0.92)');
    g.addColorStop(0.75, 'rgba(92, 58, 33, 0.8)');
    g.addColorStop(1, 'rgba(60, 38, 22, 0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = 'rgba(130, 92, 54, 0.45)';
    ctx.beginPath(); ctx.arc(h - 9, h - 7, 7, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(h + 10, h + 6, 5, 0, Math.PI * 2); ctx.fill();
  }))
};
