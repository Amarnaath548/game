import * as THREE from 'three';
import { projectileDeflect, destroyProjectilesInRotatedRect } from './ProjectileDeflect.js';
import { damageObjectsInCircle, damageObjectsInWave } from '../core/EnvironmentDamage.js';
import { PALETTE } from '../config/palette.js';
import {
  getSpellVisual, getSpellVisualQuality, getSpellTextures, getSpellGeos,
  buildRadialAstraPoolSlot, setupRadialAstraVisual, updateRadialAstraVisual, emitWaveFoamParticles
} from './SpellVisuals.js';

export class SpellEffects {
  constructor(scene, particleSys, astraVisuals = null) {
    this.scene = scene;
    this.particleSys = particleSys;
    this.astraVisuals = astraVisuals;
    this.resolver = null;

    // 1. Radials (HDR additive shock rings + pooled T3 Astra visuals)
    const GEO = getSpellGeos(), TEX = getSpellTextures();
    this.maxRadials = 4;
    this.radials = [];
    const radGeo = new THREE.RingGeometry(0.82, 1.0, 32);
    radGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < this.maxRadials; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: PALETTE.gold, transparent: true, opacity: 0.9,
        blending: THREE.AdditiveBlending, toneMapped: false,
        side: THREE.DoubleSide, depthWrite: false
      });
      const mesh = new THREE.Mesh(radGeo, mat);
      mesh.position.y = 0.08; mesh.visible = false;
      this.scene.add(mesh);
      const astraSlot = buildRadialAstraPoolSlot(this.scene, GEO);
      this.radials.push({ mesh, mat, astraSlot, visual: null, active: false, x: 0, z: 0, curRadius: 0, maxRadius: 6, duration: 0.4, elapsed: 0, config: null, owner: null, hitTargets: new Set() });
    }

    // 2. Waves (sculpted crescent arc + flat foam-edge crescent mesh)
    this.maxWaves = 4;
    this.waves = [];
    const waveGeo = new THREE.CylinderGeometry(0.5, 0.56, 0.9, 12, 1, false, -Math.PI * 0.38, Math.PI * 0.76);
    for (let i = 0; i < this.maxWaves; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: PALETTE.elements.JALA, map: TEX.foam(), transparent: true, opacity: 0.85,
        blending: THREE.AdditiveBlending, toneMapped: false,
        side: THREE.DoubleSide, depthWrite: false
      });
      const mesh = new THREE.Mesh(waveGeo, mat);
      const foamArc = new THREE.Mesh(GEO.crescentFlat, new THREE.MeshBasicMaterial({
        color: 0xe0f2fe, map: TEX.foam(), transparent: true, opacity: 0.9,
        blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide, depthWrite: false
      }));
      foamArc.position.y = -0.15;
      foamArc.scale.set(1.15, 1, 1.15);
      mesh.add(foamArc);
      mesh.position.y = 0.48; mesh.visible = false;
      this.scene.add(mesh);
      this.waves.push({ mesh, mat, active: false, x: 0, z: 0, dirX: 0, dirZ: 1, angle: 0, speed: 20, distanceTraveled: 0, maxRange: 24, width: 8, depth: 2, config: null, owner: null, hitTargets: new Set(), particleTimer: 0 });
    }

    // 3. Hazard Zones
    this.maxHazards = 6;
    this.hazards = [];
    const hazGeo = new THREE.RingGeometry(0.05, 1.0, 32);
    hazGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < this.maxHazards; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: PALETTE.elements.AGNI, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false });
      const mesh = new THREE.Mesh(hazGeo, mat);
      mesh.position.y = 0.03; mesh.visible = false;
      this.scene.add(mesh);
      this.hazards.push({ mesh, mat, active: false, x: 0, z: 0, radius: 5, dps: 20, duration: 3.5, elapsed: 0, config: null, owner: null, tickTimer: 0, isPoison: false, bubbleTimer: 0 });
    }

    // 4. Beams (outer plasma sheath + inner white-hot HDR core)
    this.maxBeams = 4;
    this.beams = [];
    const beamGeo = new THREE.CylinderGeometry(0.28, 0.58, 24, 6);
    const beamCoreGeo = new THREE.CylinderGeometry(0.11, 0.22, 24, 6);
    for (let i = 0; i < this.maxBeams; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: PALETTE.gold, transparent: true, opacity: 0.9,
        blending: THREE.AdditiveBlending, toneMapped: false, depthWrite: false
      });
      const coreMat = new THREE.MeshBasicMaterial({
        color: 0xffffff, transparent: true, opacity: 1.0,
        blending: THREE.AdditiveBlending, toneMapped: false, depthWrite: false
      });
      const mesh = new THREE.Mesh(beamGeo, mat);
      const core = new THREE.Mesh(beamCoreGeo, coreMat);
      mesh.add(core);
      mesh.position.y = 12; mesh.visible = false;
      this.scene.add(mesh);
      this.beams.push({ mesh, mat, coreMat, active: false, elapsed: 0, duration: 0.2 });
    }
  }

  spawnRadial(x, z, config, owner) {
    const r = this.radials.find((item) => !item.active);
    if (!r) return;
    r.active = true; r.x = x; r.z = z; r.maxRadius = config.radius || 6.0;
    r.duration = 0.42; r.elapsed = 0; r.config = config; r.owner = owner;
    r.hitTargets.clear(); r.mat.color.setHex(config.color || PALETTE.gold);
    r.mesh.position.set(x, 0.08, z); r.mesh.scale.set(0.1, 1, 0.1); r.mesh.visible = true;
    r.visual = getSpellVisual(config);
    setupRadialAstraVisual(r.astraSlot, x, z, r.visual, getSpellVisualQuality(), getSpellGeos());
    if (this.particleSys) this.particleSys.spawnBurst(x, 0.5, z, config.color, 12, 6);
    if (config.deflectsProjectiles) projectileDeflect.addBarrier(x, z, config, owner, r);
  }

  spawnWave(x, z, dirX, dirZ, config, owner) {
    const w = this.waves.find((item) => !item.active);
    if (!w) return;
    w.active = true; w.x = x; w.z = z;
    const len = Math.hypot(dirX, dirZ) || 1;
    w.dirX = dirX / len; w.dirZ = dirZ / len;
    w.angle = Math.atan2(w.dirX, w.dirZ);
    w.speed = config.speed || 20; w.distanceTraveled = 0;
    w.maxRange = config.range || 24; w.width = config.width || 8.0; w.depth = config.depth || 2.0;
    w.config = config; w.owner = owner; w.hitTargets.clear();
    w.mat.color.setHex(config.color || PALETTE.elements.JALA);
    w.mesh.scale.set(w.width, 0.8, w.depth);
    w.mesh.rotation.y = w.angle; w.mesh.position.set(x, 0.45, z); w.mesh.visible = true;
  }

  spawnHazardZone(x, z, config, owner) {
    const hz = this.hazards.find((item) => !item.active);
    if (!hz) return;
    const cfg = config.hazardZone || {};
    hz.active = true; hz.x = x; hz.z = z;
    hz.radius = cfg.radius || config.aoeRadius || 5.0;
    hz.dps = cfg.dps || 22; hz.duration = cfg.duration || 3.5;
    hz.elapsed = 0; hz.tickTimer = 0; hz.bubbleTimer = 0;
    hz.config = config; hz.owner = owner;
    hz.isPoison = !!(cfg.poison || config.poison);
    hz.mat.color.setHex(config.color || PALETTE.elements.PRITHVI);
    hz.mesh.position.set(x, 0.03, z);
    hz.mesh.scale.set(hz.radius, 1, hz.radius);
    hz.mesh.visible = true;
    if (this.particleSys) this.particleSys.spawnBurst(x, 0.4, z, config.color, 10, 4);
  }

  spawnLightningBeam(x, z, colorHex = PALETTE.gold) {
    const b = this.beams.find((item) => !item.active);
    if (!b) return;
    b.active = true; b.elapsed = 0;
    b.mat.color.setHex(colorHex); b.mat.opacity = 0.95;
    b.mesh.position.set(x, 12, z); b.mesh.visible = true;
    if (this.particleSys) this.particleSys.spawnBurst(x, 1.0, z, colorHex, 20, 10);
  }

  update(dt, targets = [], onHitCallback = null) {
    this.radials.forEach((r) => {
      if (!r.active) return;
      r.elapsed += dt;
      const expandDur = r.duration, holdDur = r.config?.deflectHold || 0, totalDur = expandDur + holdDur;
      if (r.elapsed >= totalDur) {
        r.active = false; r.mesh.visible = false;
        if (r.astraSlot) r.astraSlot.group.visible = false;
        return;
      }
      const progress = Math.min(1.0, r.elapsed / expandDur);
      r.curRadius = progress < 1.0 ? THREE.MathUtils.lerp(0.5, r.maxRadius, Math.sqrt(progress)) : r.maxRadius;
      r.mesh.scale.set(r.curRadius, 1, r.curRadius);
      r.mat.opacity = 0.85 * (1.0 - r.elapsed / totalDur);
      updateRadialAstraVisual(r.astraSlot, r, dt, this.particleSys, r.visual, getSpellVisualQuality());
      targets.forEach((t) => {
        if (t.isDead || t === r.owner || r.hitTargets.has(t)) return;
        const d = Math.hypot(t.x - r.x, t.z - r.z);
        if (d <= r.curRadius + t.radius && d >= r.curRadius - 1.4) {
          r.hitTargets.add(t);
          if (onHitCallback) onHitCallback(t, r.config, r.owner, r.x, r.z);
        }
      });
      if (this.resolver && r.config?.damage > 0) damageObjectsInCircle(this.resolver, r.x, r.z, r.curRadius, r.config.damage, r.hitTargets);
    });

    this.waves.forEach((w) => {
      if (!w.active) return;
      const dist = w.speed * dt;
      w.x += w.dirX * dist; w.z += w.dirZ * dist; w.distanceTraveled += dist;
      w.mesh.position.set(w.x, 0.45, w.z);
      emitWaveFoamParticles(w, dt, this.particleSys, getSpellVisualQuality());
      if (w.config?.deflectsProjectiles && this.resolver) destroyProjectilesInRotatedRect(w.x, w.z, w.angle, w.width, w.depth, w.owner, w.config, this.resolver.projectiles, this.particleSys, this.resolver.sound);
      const cos = Math.cos(-w.angle), sin = Math.sin(-w.angle);
      const halfW = w.width * 0.5, halfD = w.depth * 0.5;
      targets.forEach((t) => {
        if (t.isDead || t === w.owner || w.hitTargets.has(t)) return;
        const dx = t.x - w.x, dz = t.z - w.z;
        const lx = dx * cos - dz * sin, lz = dx * sin + dz * cos;
        if (Math.abs(lx) <= halfW + t.radius && Math.abs(lz) <= halfD + t.radius) {
          w.hitTargets.add(t);
          if (onHitCallback) onHitCallback(t, w.config, w.owner, w.x, w.z, w.dirX, w.dirZ);
        }
      });
      if (this.resolver && w.config?.damage > 0) damageObjectsInWave(this.resolver, w);
      if (w.distanceTraveled >= w.maxRange) { w.active = false; w.mesh.visible = false; }
    });

    this.hazards.forEach((hz) => {
      if (!hz.active) return;
      hz.elapsed += dt; hz.tickTimer += dt;
      const pulse = 1.0 + Math.sin(hz.elapsed * 6) * 0.05;
      hz.mesh.scale.set(hz.radius * pulse, 1, hz.radius * pulse);

      if (hz.isPoison) {
        hz.bubbleTimer += dt;
        if (hz.bubbleTimer >= 0.18 && this.particleSys) {
          hz.bubbleTimer = 0;
          const ba = Math.random() * Math.PI * 2, br = Math.random() * hz.radius * 0.85;
          this.particleSys.spawnBurst(hz.x + Math.cos(ba) * br, 0.2, hz.z + Math.sin(ba) * br, PALETTE.elements.PRITHVI, 2, 2, 0.7, 'DROPLET');
        }
      }

      if (hz.tickTimer >= 0.25) {
        hz.tickTimer = 0;
        const tickDmg = Math.round(hz.dps * 0.25);
        targets.forEach((t) => {
          if (t.isDead || t === hz.owner) return;
          if (Math.hypot(t.x - hz.x, t.z - hz.z) <= hz.radius) {
            if (hz.isPoison && t.applyPoison) t.applyPoison(hz.dps, 1.5);
            if (onHitCallback) onHitCallback(t, { ...hz.config, damage: tickDmg, isDoT: true }, hz.owner, hz.x, hz.z);
          }
        });
        if (this.resolver && tickDmg > 0) damageObjectsInCircle(this.resolver, hz.x, hz.z, hz.radius, tickDmg);
      }
      if (hz.elapsed >= hz.duration) { hz.active = false; hz.mesh.visible = false; }
    });

    this.beams.forEach((b) => {
      if (!b.active) return;
      b.elapsed += dt;
      const fade = 1.0 - b.elapsed / b.duration;
      b.mat.opacity = 0.9 * fade;
      if (b.coreMat) b.coreMat.opacity = fade;
      if (b.elapsed >= b.duration) { b.active = false; b.mesh.visible = false; }
    });
  }

  reset() {
    [...this.radials, ...this.waves, ...this.hazards, ...this.beams].forEach((e) => {
      e.active = false;
      if (e.mesh) e.mesh.visible = false;
      if (e.astraSlot) e.astraSlot.group.visible = false;
    });
  }
}
