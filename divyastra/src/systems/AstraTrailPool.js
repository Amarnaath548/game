import * as THREE from 'three';
import { IMPACT_TEX } from './ImpactDecalsZones.js';

const SKIP_DIST_SQ = 1444;

export class AstraTrailPool {
  constructor(scene, getRefPos) {
    this.scene = scene;
    this.getRefPos = getRefPos;

    // Pooled rock pillars (Prithvi erupt & fall back)
    const pillarGeo = new THREE.CylinderGeometry(0.28, 0.54, 2.7, 6);
    pillarGeo.translate(0, 1.35, 0);
    this.pillars = [];
    for (let i = 0; i < 16; i++) {
      const mat = new THREE.MeshLambertMaterial({ color: 0x7c6a53, flatShading: true });
      const mesh = new THREE.Mesh(pillarGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.pillars.push({ mesh, mat, active: false, elapsed: 0, dur: 0.95, maxH: 1.0 });
    }

    // Pooled ground trail strips (Agni 1.5s scorch / Prithvi cracks)
    const stripGeo = new THREE.PlaneGeometry(1.6, 2.6);
    stripGeo.rotateX(-Math.PI / 2);
    this.strips = [];
    for (let i = 0; i < 24; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: IMPACT_TEX.scorchLine(), color: 0xffffff, transparent: true, opacity: 0.85,
        depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2
      });
      const mesh = new THREE.Mesh(stripGeo, mat);
      mesh.visible = false;
      mesh.renderOrder = 5;
      this.scene.add(mesh);
      this.strips.push({ mesh, mat, active: false, elapsed: 0, dur: 1.5, baseOp: 0.85 });
    }

    // Pooled whirlpool swirls (Jala trail)
    const whirlGeo = new THREE.PlaneGeometry(2.8, 2.8);
    whirlGeo.rotateX(-Math.PI / 2);
    this.whirlpools = [];
    for (let i = 0; i < 12; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: IMPACT_TEX.whirlpool(), color: 0x7dd3fc, transparent: true, opacity: 0.8,
        blending: THREE.AdditiveBlending, toneMapped: false, depthWrite: false, side: THREE.DoubleSide
      });
      const mesh = new THREE.Mesh(whirlGeo, mat);
      mesh.visible = false;
      mesh.renderOrder = 6;
      this.scene.add(mesh);
      this.whirlpools.push({ mesh, mat, active: false, elapsed: 0, dur: 1.4, baseR: 1.0, baseOp: 0.8 });
    }

    // Pooled billowing steam/cloud puffs (STEAM variant finisher & trail)
    const cloudGeo = new THREE.SphereGeometry(0.85, 8, 6);
    this.clouds = [];
    for (let i = 0; i < 16; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xf1f5f9, transparent: true, opacity: 0.72, depthWrite: false
      });
      const mesh = new THREE.Mesh(cloudGeo, mat);
      mesh.visible = false;
      mesh.renderOrder = 34;
      this.scene.add(mesh);
      this.clouds.push({ mesh, mat, active: false, elapsed: 0, dur: 1.4, vx: 0, vy: 1.8, vz: 0, baseS: 1.0 });
    }
  }

  _inRange(x, z) {
    const ref = this.getRefPos();
    const dx = x - ref.x;
    const dz = z - ref.z;
    return dx * dx + dz * dz <= SKIP_DIST_SQ;
  }

  spawnRockPillar(x, z, scale = 1.0, isLava = false, isMud = false) {
    if (!this._inRange(x, z)) return;
    const p = this.pillars.find((s) => !s.active) || this.pillars[0];
    p.active = true; p.elapsed = 0; p.dur = 0.95; p.maxH = 0.9 + Math.random() * 0.65;
    p.mat.color.setHex(isLava ? 0x5c2b1c : (isMud ? 0x5c3c22 : 0x857158));
    p.mesh.position.set(x, 0, z);
    p.mesh.rotation.set((Math.random() - 0.5) * 0.18, Math.random() * Math.PI * 2, (Math.random() - 0.5) * 0.18);
    p.mesh.scale.set(scale, 0.05, scale);
    p.mesh.visible = true;
  }

  spawnTrailStrip(x, z, yaw, type = 'scorchLine', width = 1.2, duration = 1.5, colorHex = 0xffffff, opacity = 0.85) {
    if (!this._inRange(x, z)) return;
    const s = this.strips.find((item) => !item.active) || this.strips[0];
    const tex = IMPACT_TEX[type]?.() || IMPACT_TEX.scorchLine();
    const prevTone = s.mat.toneMapped;
    const nextTone = type !== 'lavaCrack';
    s.active = true; s.elapsed = 0; s.dur = duration; s.baseOp = opacity;
    s.mat.map = tex;
    s.mat.color.setHex(colorHex);
    s.mat.blending = type === 'lavaCrack' ? THREE.AdditiveBlending : THREE.NormalBlending;
    s.mat.toneMapped = nextTone;
    s.mat.opacity = opacity;
    if (prevTone !== nextTone) s.mat.needsUpdate = true;
    s.mesh.position.set(x, type === 'lavaCrack' ? 0.06 : 0.05, z);
    s.mesh.rotation.set(0, yaw, 0);
    s.mesh.scale.set(width, 1, Math.max(0.8, width * 0.85));
    s.mesh.visible = true;
  }

  spawnWhirlpool(x, z, radius = 1.1, colorHex = 0x7dd3fc, duration = 1.4) {
    if (!this._inRange(x, z)) return;
    const w = this.whirlpools.find((item) => !item.active) || this.whirlpools[0];
    w.active = true; w.elapsed = 0; w.dur = duration; w.baseR = radius; w.baseOp = 0.82;
    w.mat.color.setHex(colorHex);
    w.mat.opacity = w.baseOp;
    w.mesh.position.set(x, 0.07, z);
    w.mesh.rotation.set(0, Math.random() * Math.PI * 2, 0);
    w.mesh.scale.setScalar(radius * 0.5);
    w.mesh.visible = true;
  }

  spawnCloudPuff(x, y, z, scale = 1.0, colorHex = 0xf1f5f9, duration = 1.35) {
    if (!this._inRange(x, z)) return;
    const c = this.clouds.find((item) => !item.active) || this.clouds[0];
    c.active = true; c.elapsed = 0; c.dur = duration; c.baseS = scale;
    c.vx = (Math.random() - 0.5) * 1.6; c.vy = 1.4 + Math.random() * 1.6; c.vz = (Math.random() - 0.5) * 1.6;
    c.mat.color.setHex(colorHex); c.mat.opacity = 0.72;
    c.mesh.position.set(x, y, z); c.mesh.scale.setScalar(scale * 0.45); c.mesh.visible = true;
  }

  update(dt) {
    for (const p of this.pillars) {
      if (!p.active) continue;
      p.elapsed += dt;
      const t = p.elapsed / p.dur;
      if (t >= 1) { p.active = false; p.mesh.visible = false; continue; }
      const h = t < 0.2 ? (t / 0.2) : (t < 0.55 ? 1.0 : Math.max(0, 1.0 - (t - 0.55) / 0.45));
      p.mesh.scale.y = Math.max(0.02, p.maxH * h);
    }
    for (const s of this.strips) {
      if (!s.active) continue;
      s.elapsed += dt;
      const t = s.elapsed / s.dur;
      if (t >= 1) { s.active = false; s.mesh.visible = false; continue; }
      s.mat.opacity = s.baseOp * (t > 0.35 ? (1.0 - (t - 0.35) / 0.65) : 1.0);
    }
    for (const w of this.whirlpools) {
      if (!w.active) continue;
      w.elapsed += dt;
      const t = w.elapsed / w.dur;
      if (t >= 1) { w.active = false; w.mesh.visible = false; continue; }
      w.mesh.rotation.y += 5.5 * dt;
      w.mesh.scale.setScalar(w.baseR * (0.55 + Math.sqrt(t) * 0.65));
      w.mat.opacity = w.baseOp * (1.0 - t);
    }
    for (const c of this.clouds) {
      if (!c.active) continue;
      c.elapsed += dt;
      const t = c.elapsed / c.dur;
      if (t >= 1) { c.active = false; c.mesh.visible = false; continue; }
      c.mesh.position.x += c.vx * dt;
      c.mesh.position.y += c.vy * dt;
      c.mesh.position.z += c.vz * dt;
      c.mesh.scale.setScalar(c.baseS * (0.55 + t * 1.45));
      c.mat.opacity = 0.72 * (1.0 - t * t);
    }
  }

  reset() {
    for (const p of this.pillars) { p.active = false; p.mesh.visible = false; }
    for (const s of this.strips) { s.active = false; s.mesh.visible = false; }
    for (const w of this.whirlpools) { w.active = false; w.mesh.visible = false; }
    for (const c of this.clouds) { c.active = false; c.mesh.visible = false; }
  }
}
