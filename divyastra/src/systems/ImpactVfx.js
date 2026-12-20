import * as THREE from 'three';
import { PALETTE } from '../config/palette.js';
import { ImpactDecals } from './ImpactDecals.js';
import { AstraCinematics } from './AstraCinematics.js';
import { AstraImpact } from './AstraImpact.js';

const DIST_SCALE_THRESHOLD_SQ = 625;
const SKIP_DIST_SQ = 1444;
const IMPACT_CAPS = { LOW: 6, MEDIUM: 12, HIGH: 20 };

export class ImpactVfx {
  constructor(scene, particleSys, player = null, sceneManager = null) {
    this.scene = scene;
    this.ps = particleSys;
    this.player = player;
    this.sceneManager = sceneManager;
    this.decals = new ImpactDecals(scene);
    this.astraCinematics = new AstraCinematics(scene, particleSys, sceneManager, player);
    this.astraImpact = new AstraImpact(scene, particleSys, this.decals, player, sceneManager);
    this.impactSlots = new Float32Array(20);
  }

  setPlayer(player) {
    this.player = player;
    this.astraCinematics.setPlayer(player);
    this.astraImpact.setPlayer(player);
  }

  setSceneManager(sm) {
    this.sceneManager = sm;
    this.astraCinematics.setSceneManager(sm);
    this.astraImpact.setSceneManager(sm);
  }

  _distSqFromCamera(x, z) {
    const camT = this.scene?.userData?.cameraTarget;
    const refX = camT ? camT.x : (this.player?.x ?? 0);
    const refZ = camT ? camT.z : (this.player?.z ?? 0);
    const dx = x - refX, dz = z - refZ;
    return dx * dx + dz * dz;
  }

  getDistScale(x, z) {
    const distSq = this._distSqFromCamera(x, z);
    if (distSq <= DIST_SCALE_THRESHOLD_SQ) return 1.0;
    return Math.max(0.35, 25 / Math.sqrt(distSq));
  }

  _tryAcquireImpactSlot(isPriority = false) {
    const cap = IMPACT_CAPS[this.ps?.qualityTier || 'HIGH'] || 20;
    let active = 0, freeIdx = -1;
    for (let i = 0; i < cap; i++) {
      if (this.impactSlots[i] > 0) active++;
      else if (freeIdx < 0) freeIdx = i;
    }
    if (active >= cap && !isPriority) return false;
    const idx = freeIdx >= 0 ? freeIdx : 0;
    this.impactSlots[idx] = 0.25;
    return true;
  }

  _resolveElement(elementsOrStyle, colorHex) {
    if (Array.isArray(elementsOrStyle) && elementsOrStyle.length > 0) return elementsOrStyle[0];
    if (typeof elementsOrStyle === 'string') {
      if (elementsOrStyle === 'F' || elementsOrStyle === 'EMBER') return 'F';
      if (elementsOrStyle === 'W' || elementsOrStyle === 'DROPLET') return 'W';
      if (elementsOrStyle === 'E' || elementsOrStyle === 'SHARD') return 'E';
    }
    if (colorHex === PALETTE.elements.PRITHVI || colorHex === 0x8b5a2b || colorHex === 0x785535 || colorHex === 0x854d0e || colorHex === 0x888899) return 'E';
    if (colorHex === PALETTE.elements.JALA || colorHex === 0x06b6d4 || colorHex === 0x0284c7 || colorHex === 0x0ea5e9 || colorHex === 0x38bdf8) return 'W';
    return 'F';
  }

  _resolveSideEffect(cfg) {
    if (cfg?.sideEffect?.id) return cfg.sideEffect.id;
    const id = cfg?.id || '';
    if (id.includes('LAVA')) return 'LAVA';
    if (id.includes('MUD')) return 'MUD';
    if (id.includes('STEAM')) return 'STEAM';
    return null;
  }

  spawnHitTint(target, cfg) {
    if (!target || target.isDead) return;
    if (this._distSqFromCamera(target.x, target.z) > SKIP_DIST_SQ) return;
    const elem = this._resolveElement(cfg?.elements || cfg?.school, cfg?.color);
    const tint = elem === 'F' ? 0xff6600 : (elem === 'W' ? 0x00d8ff : 0x8b5a2b);
    target.hitTintColor = tint;
    target.hitTimer = 0.15;
    target.setHeroEmissive?.(tint);
    this.decals.spawnHitTint(target, tint);
  }

  spawnSpellImpact(x, z, cfg, target = null) {
    if (!this.ps) return;
    const distSq = this._distSqFromCamera(x, z);
    if (distSq > SKIP_DIST_SQ) return;
    const id = cfg?.id || '';
    const isAstra = cfg?.tier === 3 || id.includes('ASTRA') || id === 'E_E_E' || id === 'F_F_F' || id === 'W_W_W';
    if (!this._tryAcquireImpactSlot(isAstra)) return;

    if (isAstra) {
      this.astraImpact.spawnImpact(x, z, cfg, this._resolveSideEffect(cfg));
      return;
    }

    const dScale = this.getDistScale(x, z);
    const elem = this._resolveElement(cfg?.elements || cfg?.school, cfg?.color);
    const col = cfg?.color || PALETTE.elements.AGNI;

    if (id === 'F_JWALA') {
      const aoe = cfg?.aoeRadius || 3.2;
      this.ps.spawnBurst(x, 0.75, z, 0xff6b00, Math.round(18 * dScale), 11, 1.2 * dScale, 'EMBER');
      this.ps.spawnRing(x, z, 0xff7b00, aoe, 0.34, 0.06);
      this.ps.spawnRing(x, z, 0xfef08a, aoe * 0.6, 0.22, 0.08);
      this.ps.spawnFlash(x, 0.85, z, 0xffaa33, 2.2 * dScale, 0.14);
      this.decals.spawnDecal(x, z, 'scorch', aoe * 0.8, 1.5, 0xffffff, 0.8);
    } else if (id === 'F_DAHA') {
      const burnR = cfg?.burnRadius || 5.0;
      this.ps.spawnBurst(x, 0.75, z, 0xdc2626, Math.round(14 * dScale), 10, 1.0 * dScale, 'EMBER');
      this.ps.spawnRing(x, z, 0xef4444, burnR, 0.42, 0.05);
      const count = Math.max(4, Math.round(10 * (this.ps.particleScale || 1)));
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        this.ps.spawnTrailParticle?.(x, 0.55, z, Math.cos(a) * burnR * 2.2, 2.2, Math.sin(a) * burnR * 2.2, 0xff5500, 0.85, 'EMBER', 0.45);
      }
      this.decals.spawnDecal(x, z, 'scorch', 2.1, 1.5, 0xffffff, 0.78);
    } else if (id === 'W_HIMKANA') {
      this.ps.spawnBurst(x, 0.75, z, 0xe0f2fe, Math.round(12 * dScale), 8.5, 0.95 * dScale, 'SHARD');
      this.ps.spawnRing(x, z, 0xbae6fd, 2.3, 0.3, 0.05);
      this.ps.spawnFlash(x, 0.75, z, 0xe0f2fe, 1.2 * dScale, 0.12);
      this.decals.spawnDecal(x, z, 'frost', 2.2, cfg?.slowDuration || 2.2, 0xe0f2fe, 0.72);
    } else if (id === 'E_PARVAT') {
      this.ps.spawnBurst(x, 0.65, z, 0x8c7b65, Math.round(14 * dScale), 9, 1.2 * dScale, 'SHARD');
      this.ps.spawnBurst(x, 0.45, z, 0xd6b88d, Math.round(10 * dScale), 4.5, 1.4 * dScale, 'EMBER');
      this.ps.spawnRing(x, z, 0xd97706, 3.0, 0.38, 0.05);
      this.ps.spawnRing(x, z, 0xc2a378, 2.0, 0.25, 0.06);
      this.decals.spawnDecal(x, z, 'crack', 2.1, 1.3, 0xffffff, 0.85);
      this.decals.spawnStunStars(x, z, target, cfg?.stunDuration || 0.65);
    } else if (id === 'W_PRAVAHA' || elem === 'W') {
      this.spawnImpact(x, z, col, cfg?.radius || 0.6, cfg?.aoeRadius || 0, ['W']);
      this.decals.spawnCrown(x, z, 0x7dd3fc, id === 'W_PRAVAHA' ? 2.0 : 1.25);
    } else if (elem === 'E') {
      this.spawnImpact(x, z, col, cfg?.radius || 0.7, cfg?.aoeRadius || 0, ['E']);
      this.decals.spawnDecal(x, z, 'crack', 1.45, 1.0, 0xffffff, 0.78);
    } else {
      this.spawnImpact(x, z, col, cfg?.radius || 0.6, cfg?.aoeRadius || 0, ['F']);
      this.decals.spawnDecal(x, z, 'scorch', 1.5, 1.35, 0xffffff, 0.75);
    }
  }

  spawnImpact(x, z, colorHex = PALETTE.elements.AGNI, radius = 2.5, aoeRadius = 0, elementsOrStyle = null) {
    if (!this.ps || this._distSqFromCamera(x, z) > SKIP_DIST_SQ) return;
    const dScale = this.getDistScale(x, z);
    const isAoE = aoeRadius > 0;
    const targetRadius = (isAoE ? aoeRadius : Math.max(1.8, radius * 3.0)) * dScale;
    const count = Math.max(3, Math.round((isAoE ? 22 : 11) * dScale));
    const flashBase = isAoE ? Math.min(3.0, aoeRadius * 0.52) : Math.max(0.9, radius * 0.85);
    const elem = this._resolveElement(elementsOrStyle, colorHex);

    if (elem === 'F') {
      this.ps.spawnBurst(x, 0.75, z, colorHex || PALETTE.elements.AGNI, Math.max(2, Math.round(count * 0.6)), isAoE ? 11 : 7.5, (isAoE ? 1.35 : 0.95) * dScale, 'EMBER');
      this.ps.spawnBurst(x, 0.85, z, 0xfef08a, Math.max(2, Math.round(count * 0.45)), isAoE ? 15 : 11, 0.55 * dScale, 'EMBER');
      this.ps.spawnRing(x, z, 0xff7b00, targetRadius * 1.05, 0.26, 0.06);
      this.ps.spawnFlash(x, 0.8, z, 0xffaa33, flashBase * dScale, 0.12);
    } else if (elem === 'W') {
      this.ps.spawnBurst(x, 0.7, z, colorHex || PALETTE.elements.JALA, Math.max(2, Math.round(count * 0.6)), isAoE ? 11 : 7.5, (isAoE ? 1.25 : 0.9) * dScale, 'DROPLET');
      this.ps.spawnBurst(x, 0.9, z, 0xbae6fd, Math.max(2, Math.round(count * 0.45)), isAoE ? 13 : 9, 0.5 * dScale, 'DROPLET');
      this.ps.spawnRing(x, z, 0x38bdf8, targetRadius, 0.34, 0.05);
      this.ps.spawnFlash(x, 0.75, z, 0x7dd3fc, flashBase * 0.88 * dScale, 0.13);
    } else {
      this.ps.spawnBurst(x, 0.65, z, colorHex || PALETTE.elements.PRITHVI, Math.max(2, Math.round(count * 0.6)), isAoE ? 11 : 7.5, (isAoE ? 1.3 : 0.95) * dScale, 'SHARD');
      this.ps.spawnBurst(x, 0.5, z, 0xd6b88d, Math.max(2, Math.round(count * 0.45)), isAoE ? 5.2 : 3.5, (isAoE ? 1.5 : 1.1) * dScale, 'EMBER');
      this.ps.spawnRing(x, z, 0xc2a378, targetRadius * 0.95, 0.42, 0.04);
      this.ps.spawnFlash(x, 0.65, z, 0xd97706, flashBase * 0.82 * dScale, 0.11);
    }
  }

  spawnAstraCast(x, z, colorHex = PALETTE.gold, spellCfg = null, caster = null, duration = 0.65) {
    return this.astraCinematics.spawnCast(x, z, colorHex, duration, caster, this._resolveSideEffect(spellCfg));
  }

  triggerAstraRelease(caster = null, colorHex = PALETTE.gold) {
    this.astraCinematics.triggerRelease(caster, colorHex);
  }

  update(dt) {
    for (let i = 0; i < this.impactSlots.length; i++) {
      if (this.impactSlots[i] > 0) this.impactSlots[i] = Math.max(0, this.impactSlots[i] - dt);
    }
    this.decals.update(dt);
    this.astraCinematics.update(dt);
    this.astraImpact.update(dt);
  }

  reset() {
    this.impactSlots.fill(0);
    this.decals.reset();
    this.astraCinematics.reset();
    this.astraImpact.reset();
  }
}
