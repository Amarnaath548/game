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
    ctx.strokeStyle = 'rgba(30, 22, 16, 0.92)';
    ctx.lineWidth = 3.2;
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.15;
      ctx.beginPath();
      ctx.moveTo(h, h);
      ctx.lineTo(h + Math.cos(a) * 14, h + Math.sin(a) * 14);
      ctx.lineTo(h + Math.cos(a + 0.25) * 29, h + Math.sin(a + 0.25) * 29);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(217, 119, 6, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  })),
  crackLine: () => _tex.crackLine || (_tex.crackLine = makeTex(64, (ctx, s) => {
    const h = s / 2;
    ctx.strokeStyle = 'rgba(26, 18, 12, 0.95)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(h, 2);
    ctx.lineTo(h - 6, 18);
    ctx.lineTo(h + 7, 34);
    ctx.lineTo(h - 5, 49);
    ctx.lineTo(h + 2, 62);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(217, 119, 6, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(38, 28, 20, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(h - 6, 18); ctx.lineTo(h - 20, 24);
    ctx.moveTo(h + 7, 34); ctx.lineTo(h + 22, 40);
    ctx.moveTo(h - 5, 49); ctx.lineTo(h - 19, 54);
    ctx.stroke();
  })),
  scorch: () => _tex.scorch || (_tex.scorch = makeTex(64, (ctx, s) => {
    const h = s / 2, g = ctx.createRadialGradient(h, h, 2, h, h, h - 2);
    g.addColorStop(0, 'rgba(18, 10, 6, 0.95)');
    g.addColorStop(0.5, 'rgba(70, 26, 10, 0.7)');
    g.addColorStop(0.8, 'rgba(234, 88, 12, 0.32)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  })),
  scorchLine: () => _tex.scorchLine || (_tex.scorchLine = makeTex(64, (ctx, s) => {
    const h = s / 2, g = ctx.createRadialGradient(h, h, 2, h, h, h);
    g.addColorStop(0, 'rgba(20, 10, 6, 0.9)');
    g.addColorStop(0.45, 'rgba(140, 42, 10, 0.65)');
    g.addColorStop(0.75, 'rgba(255, 110, 20, 0.35)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  })),
  whirlpool: () => _tex.whirlpool || (_tex.whirlpool = makeTex(128, (ctx, s) => {
    const h = s / 2;
    const g = ctx.createRadialGradient(h, h, 4, h, h, h - 4);
    g.addColorStop(0, 'rgba(14, 116, 144, 0.8)');
    g.addColorStop(0.55, 'rgba(56, 189, 248, 0.45)');
    g.addColorStop(1, 'rgba(186, 230, 253, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(240, 249, 255, 0.9)';
    ctx.lineWidth = 4;
    for (let arm = 0; arm < 3; arm++) {
      ctx.beginPath();
      const base = (arm / 3) * Math.PI * 2;
      for (let t = 0; t <= 1.0; t += 0.05) {
        const ang = base + t * Math.PI * 2.1;
        const r = 8 + t * 48;
        const px = h + Math.cos(ang) * r, py = h + Math.sin(ang) * r;
        if (t === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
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
    g.addColorStop(0, 'rgba(255,255,255,0.68)');
    g.addColorStop(0.7, 'rgba(255,255,255,0.22)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(h, h, 54, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(h, h, 38, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(h, h, 20, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(h + Math.cos(a) * 20, h + Math.sin(a) * 20);
      ctx.lineTo(h + Math.cos(a) * 56, h + Math.sin(a) * 56);
      ctx.stroke();
    }
  })),
  mandala: () => _tex.mandala || (_tex.mandala = makeTex(256, (ctx, s) => {
    const h = s / 2;
    const g = ctx.createRadialGradient(h, h, 10, h, h, h - 6);
    g.addColorStop(0, 'rgba(255,255,255,0.55)');
    g.addColorStop(0.55, 'rgba(255,255,255,0.18)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(255,255,255,0.96)';
    [114, 102, 74, 42].forEach((r, idx) => {
      ctx.lineWidth = idx === 0 ? 5 : 3;
      ctx.beginPath(); ctx.arc(h, h, r, 0, Math.PI * 2); ctx.stroke();
    });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.save(); ctx.translate(h, h); ctx.rotate(a);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -42); ctx.quadraticCurveTo(22, -74, 0, -102); ctx.quadraticCurveTo(-22, -74, 0, -42);
      ctx.stroke();
      ctx.restore();
    }
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(h + Math.cos(a) * 102, h + Math.sin(a) * 102);
      ctx.lineTo(h + Math.cos(a) * 114, h + Math.sin(a) * 114);
      ctx.stroke();
    }
  })),
  lavaCrack: () => _tex.lavaCrack || (_tex.lavaCrack = makeTex(128, (ctx, s) => {
    const h = s / 2, g = ctx.createRadialGradient(h, h, 8, h, h, h - 4);
    g.addColorStop(0, 'rgba(255, 110, 15, 0.92)');
    g.addColorStop(0.55, 'rgba(55, 22, 12, 0.92)');
    g.addColorStop(0.88, 'rgba(30, 14, 10, 0.72)');
    g.addColorStop(1, 'rgba(20, 10, 8, 0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(255, 120, 10, 0.98)'; ctx.lineWidth = 6;
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.1;
      ctx.beginPath(); ctx.moveTo(h, h);
      ctx.lineTo(h + Math.cos(a) * 28, h + Math.sin(a) * 28);
      ctx.lineTo(h + Math.cos(a + 0.25) * 56, h + Math.sin(a + 0.25) * 56);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.95)'; ctx.lineWidth = 2.2;
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.1;
      ctx.beginPath(); ctx.moveTo(h, h);
      ctx.lineTo(h + Math.cos(a) * 28, h + Math.sin(a) * 28);
      ctx.lineTo(h + Math.cos(a + 0.25) * 56, h + Math.sin(a + 0.25) * 56);
      ctx.stroke();
    }
  })),
  mudSplash: () => _tex.mudSplash || (_tex.mudSplash = makeTex(128, (ctx, s) => {
    const h = s / 2, g = ctx.createRadialGradient(h, h, 8, h, h, h - 10);
    g.addColorStop(0, 'rgba(66, 38, 18, 0.96)');
    g.addColorStop(0.7, 'rgba(92, 56, 28, 0.88)');
    g.addColorStop(1, 'rgba(56, 32, 16, 0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = 'rgba(72, 42, 20, 0.92)';
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2, d = 38 + (i % 3) * 8, r = 6 + (i % 4) * 2.5;
      ctx.beginPath(); ctx.arc(h + Math.cos(a) * d, h + Math.sin(a) * d, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(138, 98, 56, 0.5)';
    ctx.beginPath(); ctx.arc(h - 14, h - 12, 12, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(h + 18, h + 14, 9, 0, Math.PI * 2); ctx.fill();
  })),
  steamCloud: () => _tex.steamCloud || (_tex.steamCloud = makeTex(128, (ctx, s) => {
    const h = s / 2;
    const blobs = [[0, 0, 36], [-22, 8, 26], [24, 6, 24], [-10, -18, 24], [14, -14, 22], [0, 18, 22]];
    blobs.forEach(([ox, oy, r]) => {
      const g = ctx.createRadialGradient(h + ox, h + oy, 2, h + ox, h + oy, r);
      g.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
      g.addColorStop(0.55, 'rgba(226, 232, 240, 0.42)');
      g.addColorStop(1, 'rgba(203, 213, 225, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(h + ox, h + oy, r, 0, Math.PI * 2); ctx.fill();
    });
  })),
  lavaPool: () => IMPACT_TEX.lavaCrack(),
  steamPool: () => IMPACT_TEX.steamCloud(),
  mudPool: () => IMPACT_TEX.mudSplash()
};
