import * as THREE from 'three';
import { IMPACT_TEX } from './ImpactDecalsZones.js';

export { IMPACT_TEX };

export class ImpactDecals {
  constructor(scene) {
    this.scene = scene;
    const planeGeo = new THREE.PlaneGeometry(2, 2);
    planeGeo.rotateX(-Math.PI / 2);
    this.decals = [];
    for (let i = 0; i < 28; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false,
        side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2
      });
      const mesh = new THREE.Mesh(planeGeo, mat);
      mesh.visible = false; mesh.renderOrder = 5;
      this.scene.add(mesh);
      this.decals.push({ mesh, mat, active: false, elapsed: 0, duration: 1.0, baseOpacity: 0.8 });
    }

    const crownGeo = new THREE.CylinderGeometry(0.95, 0.45, 0.95, 10, 1, true);
    this.crowns = [];
    for (let i = 0; i < 10; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xbae6fd, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending,
        toneMapped: false, depthWrite: false, side: THREE.DoubleSide
      });
      const mesh = new THREE.Mesh(crownGeo, mat);
      mesh.visible = false; mesh.renderOrder = 35;
      this.scene.add(mesh);
      this.crowns.push({ mesh, mat, active: false, elapsed: 0, duration: 0.26, maxRadius: 1.3 });
    }

    const starGeo = new THREE.OctahedronGeometry(0.16, 0);
    this.stunStars = [];
    for (let i = 0; i < 8; i++) {
      const group = new THREE.Group();
      const mat = new THREE.MeshBasicMaterial({ color: 0xfacc15, toneMapped: false, transparent: true, opacity: 0.95 });
      for (let s = 0; s < 3; s++) {
        const ang = (s / 3) * Math.PI * 2;
        const m = new THREE.Mesh(starGeo, mat);
        m.position.set(Math.cos(ang) * 0.55, 0, Math.sin(ang) * 0.55);
        group.add(m);
      }
      group.visible = false;
      this.scene.add(group);
      this.stunStars.push({ group, mat, target: null, x: 0, z: 0, active: false, elapsed: 0, duration: 0.65 });
    }

    const tintGeo = new THREE.SphereGeometry(0.92, 10, 8);
    this.hitTints = [];
    for (let i = 0; i < 8; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xff6600, transparent: true, opacity: 0.45,
        blending: THREE.AdditiveBlending, toneMapped: false, depthWrite: false
      });
      const mesh = new THREE.Mesh(tintGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.hitTints.push({ mesh, mat, target: null, active: false, elapsed: 0, duration: 0.15 });
    }

    this.flashEl = null;
    this.flashTimer = 0;
    this.flashDur = 0.11;
    if (typeof document !== 'undefined') {
      const el = document.createElement('div');
      el.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9;display:none;mix-blend-mode:screen;';
      document.body.appendChild(el);
      this.flashEl = el;
    }
  }

  spawnDecal(x, z, type, radius = 1.6, duration = 1.1, colorHex = 0xffffff, opacity = 0.85) {
    const slot = this.decals.find((d) => !d.active) || this.decals.reduce((a, b) => (b.elapsed > a.elapsed ? b : a));
    const texFn = IMPACT_TEX[type];
    const tex = texFn ? texFn() : null;
    const mapChanged = Boolean(slot.mat.map) !== Boolean(tex);
    slot.active = true; slot.elapsed = 0; slot.duration = duration; slot.baseOpacity = opacity;
    slot.mat.map = tex;
    slot.mat.color.setHex(colorHex);
    const prevTone = slot.mat.toneMapped;
    const nextTone = type !== 'astra' && type !== 'mandala' && type !== 'lavaCrack';
    slot.mat.blending = (type === 'astra' || type === 'mandala' || type === 'whirlpool' || type === 'lavaCrack') ? THREE.AdditiveBlending : THREE.NormalBlending;
    slot.mat.toneMapped = nextTone;
    slot.mat.opacity = opacity;
    if (mapChanged || prevTone !== nextTone) slot.mat.needsUpdate = true;
    slot.mesh.position.set(x, 0.04, z);
    slot.mesh.rotation.set(0, Math.random() * Math.PI * 2, 0);
    slot.mesh.scale.set(radius, 1, radius);
    slot.mesh.visible = true;
  }

  spawnCrown(x, z, colorHex = 0x38bdf8, maxRadius = 1.3) {
    const slot = this.crowns.find((c) => !c.active) || this.crowns[0];
    slot.active = true; slot.elapsed = 0; slot.duration = 0.26; slot.maxRadius = maxRadius;
    slot.mat.color.setHex(colorHex).multiplyScalar(1.3);
    slot.mat.opacity = 0.85;
    slot.mesh.position.set(x, 0.45, z);
    slot.mesh.scale.set(0.4, 0.5, 0.4);
    slot.mesh.visible = true;
  }

  spawnStunStars(x, z, target = null, duration = 0.65) {
    const slot = this.stunStars.find((s) => !s.active) || this.stunStars[0];
    slot.active = true; slot.elapsed = 0; slot.duration = duration;
    slot.target = target; slot.x = x; slot.z = z;
    slot.mat.opacity = 0.95;
    slot.group.position.set(target ? target.x : x, 2.25, target ? target.z : z);
    slot.group.visible = true;
  }

  spawnHitTint(target, colorHex) {
    if (!target || target.isDead) return;
    let slot = this.hitTints.find((t) => t.active && t.target === target);
    if (!slot) slot = this.hitTints.find((t) => !t.active) || this.hitTints[0];
    slot.active = true; slot.elapsed = 0; slot.duration = 0.15; slot.target = target;
    slot.mat.color.setHex(colorHex);
    slot.mat.opacity = 0.45;
    slot.mesh.position.set(target.x, 1.05, target.z);
    slot.mesh.visible = true;
  }

  triggerScreenFlash(colorHex = 0xfef08a) {
    if (!this.flashEl) return;
    const r = (colorHex >> 16) & 255, g = (colorHex >> 8) & 255, b = colorHex & 255;
    this.flashEl.style.background = `radial-gradient(circle, rgba(${r},${g},${b},0.28) 0%, rgba(${r},${g},${b},0.08) 70%, transparent 100%)`;
    this.flashEl.style.opacity = '1';
    this.flashEl.style.display = 'block';
    this.flashTimer = this.flashDur;
  }

  update(dt) {
    if (this.flashTimer > 0 && this.flashEl) {
      this.flashTimer = Math.max(0, this.flashTimer - dt);
      if (this.flashTimer <= 0) this.flashEl.style.display = 'none';
      else this.flashEl.style.opacity = (this.flashTimer / this.flashDur).toFixed(2);
    }

    for (const d of this.decals) {
      if (!d.active) continue;
      d.elapsed += dt;
      const p = d.elapsed / d.duration;
      if (p >= 1) { d.active = false; d.mesh.visible = false; continue; }
      d.mat.opacity = p > 0.65 ? d.baseOpacity * (1 - (p - 0.65) / 0.35) : d.baseOpacity;
    }

    for (const c of this.crowns) {
      if (!c.active) continue;
      c.elapsed += dt;
      const p = c.elapsed / c.duration;
      if (p >= 1) { c.active = false; c.mesh.visible = false; continue; }
      const r = THREE.MathUtils.lerp(0.4, c.maxRadius, Math.sqrt(p));
      const h = THREE.MathUtils.lerp(0.45, 1.35, Math.sin(p * Math.PI));
      c.mesh.scale.set(r, h, r);
      c.mat.opacity = 0.85 * (1 - p);
    }

    for (const s of this.stunStars) {
      if (!s.active) continue;
      s.elapsed += dt;
      if (s.elapsed >= s.duration || s.target?.isDead) { s.active = false; s.group.visible = false; continue; }
      const tx = s.target ? s.target.x : s.x, tz = s.target ? s.target.z : s.z;
      s.group.position.set(tx, 2.25 + Math.sin(s.elapsed * 10) * 0.08, tz);
      s.group.rotation.y += 6.5 * dt;
      s.mat.opacity = s.elapsed > s.duration * 0.7 ? (1 - (s.elapsed - s.duration * 0.7) / (s.duration * 0.3)) : 0.95;
    }

    for (const t of this.hitTints) {
      if (!t.active) continue;
      t.elapsed += dt;
      if (t.elapsed >= t.duration || !t.target || t.target.isDead) { t.active = false; t.mesh.visible = false; continue; }
      t.mesh.position.set(t.target.x, 1.05, t.target.z);
      t.mat.opacity = 0.45 * (1 - t.elapsed / t.duration);
    }
  }

  reset() {
    if (this.flashEl) this.flashEl.style.display = 'none';
    this.flashTimer = 0;
    for (const d of this.decals) { d.active = false; d.mesh.visible = false; }
    for (const c of this.crowns) { c.active = false; c.mesh.visible = false; }
    for (const s of this.stunStars) { s.active = false; s.group.visible = false; }
    for (const t of this.hitTints) { t.active = false; t.mesh.visible = false; }
  }
}
