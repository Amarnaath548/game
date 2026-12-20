import { PALETTE } from '../config/palette.js';
import { HitFeedback } from './HitFeedback.js';
import { getAstraQualityScale } from './AstraHelpers.js';
import { AstraTrailPool } from './AstraTrailPool.js';

const SKIP_DIST_SQ = 1444;
const SHAKE_DIST_SQ = 400; // Strong shake only within 20 units

export class AstraImpact {
  constructor(scene, particleSys, decals, player = null, sceneManager = null) {
    this.scene = scene;
    this.ps = particleSys;
    this.decals = decals;
    this.player = player;
    this.sceneManager = sceneManager;
    this._refPos = { x: 0, z: 0 };
    this.trails = new AstraTrailPool(scene, () => this._getRefPos());
  }

  setPlayer(p) { this.player = p; }
  setSceneManager(sm) { this.sceneManager = sm; }

  _getRefPos() {
    const camT = this.scene?.userData?.cameraTarget;
    this._refPos.x = camT ? camT.x : (this.player?.x ?? 0);
    this._refPos.z = camT ? camT.z : (this.player?.z ?? 0);
    return this._refPos;
  }

  _distSqFromCamera(x, z) {
    const ref = this._getRefPos();
    const dx = x - ref.x;
    const dz = z - ref.z;
    return dx * dx + dz * dz;
  }

  _distSqFromPlayer(x, z) {
    if (!this.player) return this._distSqFromCamera(x, z);
    const dx = x - this.player.x;
    const dz = z - this.player.z;
    return dx * dx + dz * dz;
  }

  spawnRockPillar(x, z, scale = 1.0, isLava = false, isMud = false) {
    this.trails.spawnRockPillar(x, z, scale, isLava, isMud);
  }

  spawnTrailStrip(x, z, yaw, type = 'scorchLine', width = 1.2, duration = 1.5, colorHex = 0xffffff, opacity = 0.85) {
    this.trails.spawnTrailStrip(x, z, yaw, type, width, duration, colorHex, opacity);
  }

  spawnWhirlpool(x, z, radius = 1.1, colorHex = 0x7dd3fc, duration = 1.4) {
    this.trails.spawnWhirlpool(x, z, radius, colorHex, duration);
  }

  spawnCloudPuff(x, y, z, scale = 1.0, colorHex = 0xf1f5f9, duration = 1.35) {
    this.trails.spawnCloudPuff(x, y, z, scale, colorHex, duration);
  }

  spawnImpact(x, z, cfg, sideEffectId = null) {
    if (!this.ps) return;
    if (this._distSqFromCamera(x, z) > SKIP_DIST_SQ) return;

    const qScale = getAstraQualityScale(this.ps.qualityTier);
    const school = cfg?.school || (cfg?.elements?.[0]) || 'F';
    const aoe = Math.max(5.5, cfg?.radius || cfg?.aoeRadius || 6.8);
    const col = cfg?.color || PALETTE.elements.AGNI;
    const effect = sideEffectId || cfg?.sideEffect?.id || null;

    // 1. Double shockwave rings (outer school + bright inner core ring)
    this.ps.spawnRing(x, z, col, aoe * 1.2, 0.55, 0.08);
    const innerCol = effect === 'LAVA' ? 0xfef08a : (effect === 'MUD' ? 0x9a6b3e : (effect === 'STEAM' ? 0xffffff : 0xfef08a));
    this.ps.spawnRing(x, z, innerCol, aoe * 0.78, 0.34, 0.11);

    // 2. Upward energy burst & bright core flash
    this.ps.spawnFlash(x, 1.1, z, innerCol, Math.min(4.2, aoe * 0.65), 0.2);
    const baseBurst = Math.max(5, Math.round(24 * qScale));
    const upStyle = school === 'W' ? 'DROPLET' : (school === 'E' ? 'SHARD' : 'EMBER');
    this.ps.spawnBurst(x, 0.85, z, col, baseBurst, 14, 1.45, upStyle);
    if (this.ps.spawnTrailParticle) {
      const fountain = Math.max(4, Math.round(12 * qScale));
      for (let i = 0; i < fountain; i++) {
        const a = (i / fountain) * Math.PI * 2;
        this.ps.spawnTrailParticle(x + Math.cos(a) * 0.6, 0.5, z + Math.sin(a) * 0.6, Math.cos(a) * 3.5, 9.5 + Math.random() * 4.5, Math.sin(a) * 3.5, innerCol, 1.05, upStyle, 0.52);
      }
    }

    // 3. School-specific pillars / debris & Variant signatures (3s lingering ground decal)
    if (effect === 'LAVA') {
      this.decals.spawnDecal(x, z, 'lavaCrack', aoe * 0.92, 3.0, 0xffffff, 0.94);
      this.ps.spawnBurst(x, 0.7, z, 0xff5500, Math.max(4, Math.round(10 * qScale)), 11, 1.55, 'DROPLET');
      this.trails.spawnRockPillar(x + 1.4, z + 0.8, 0.8, true, false);
      this.trails.spawnRockPillar(x - 1.3, z - 1.0, 0.75, true, false);
    } else if (effect === 'MUD') {
      this.decals.spawnDecal(x, z, 'mudSplash', aoe * 0.98, 3.0, 0xffffff, 0.94);
      this.ps.spawnBurst(x, 0.55, z, 0x6b4423, Math.max(6, Math.round(16 * qScale)), 11, 1.55, 'DROPLET');
      this.ps.spawnBurst(x, 0.5, z, 0x8b5a2b, Math.max(4, Math.round(10 * qScale)), 8, 1.25, 'SHARD');
    } else if (effect === 'STEAM') {
      this.decals.spawnDecal(x, z, 'steamCloud', aoe * 1.05, 3.0, 0xf8fafc, 0.86);
      const puffs = Math.max(3, Math.round(7 * qScale));
      for (let i = 0; i < puffs; i++) {
        const a = (i / puffs) * Math.PI * 2;
        this.trails.spawnCloudPuff(x + Math.cos(a) * 1.6, 0.8 + Math.random() * 0.8, z + Math.sin(a) * 1.6, 1.35 + Math.random() * 0.5, 0xf8fafc, 1.6);
      }
    } else {
      const decalType = school === 'E' ? 'crack' : (school === 'W' ? 'whirlpool' : 'scorch');
      this.decals.spawnDecal(x, z, decalType, aoe * 0.95, 3.0, school === 'W' ? 0x7dd3fc : 0xffffff, 0.88);
      if (school === 'E') {
        const n = Math.max(3, Math.round(6 * qScale));
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2;
          this.trails.spawnRockPillar(x + Math.cos(a) * (aoe * 0.48), z + Math.sin(a) * (aoe * 0.48), 0.85, false, false);
        }
      } else if (school === 'W') {
        this.decals.spawnCrown(x, z, 0xbae6fd, Math.min(3.4, aoe * 0.52));
        this.trails.spawnWhirlpool(x, z, aoe * 0.65, 0x38bdf8, 1.8);
      }
    }

    // 4. Strong shake ONLY if player is within 20 units
    const playerDistSq = this._distSqFromPlayer(x, z);
    if (playerDistSq <= SHAKE_DIST_SQ) {
      this.decals.triggerScreenFlash(effect === 'LAVA' ? 0xff6a00 : (effect === 'STEAM' ? 0xf8fafc : col));
      if (HitFeedback.isShakeEnabled() && this.sceneManager) {
        const d = Math.sqrt(playerDistSq);
        this.sceneManager.addTrauma?.(Math.max(0.38, 0.78 * (1 - d / 26)));
        this.sceneManager.postProcessing?.pulseBloom?.(0.56, 0.24);
      }
    }
  }

  update(dt) {
    this.trails.update(dt);
  }

  reset() {
    this.trails.reset();
  }
}
