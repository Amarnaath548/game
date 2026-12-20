export class HitFeedback {
  constructor(deps = {}) {
    this.sceneManager = deps.sceneManager;
    this.player = deps.player;
    this.particleSys = deps.particleSys || null;
    this.hitStopTimer = 0;
    this.lastHitStopTime = -999;
    this.onPlayerHit = null;
  }

  static isShakeEnabled() {
    try {
      const val = localStorage.getItem('divyastra_screen_shake');
      return val === null || val === 'true' || val === '1';
    } catch {
      return true;
    }
  }

  triggerHitStop(isKill = false, customDuration = null) {
    const now = performance.now();
    if (now - this.lastHitStopTime < 150) return;
    this.lastHitStopTime = now;
    this.hitStopTimer = customDuration !== null ? customDuration : (isKill ? 0.060 : 0.030);
  }

  isHitStopped() {
    return this.hitStopTimer > 0;
  }

  update(dt) {
    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
      return true;
    }
    return false;
  }

  apply(target, damage, owner, dirX = null, dirZ = null, cfg = null) {
    if (!target) return;

    const isTargetPlayer = target === this.player || !!target?.isPlayer;
    const isOwnerPlayer = owner === this.player || !!owner?.isPlayer;

    // Mobile safety: Skip visual effects for bots farther than 30 units
    let isWithinRange = true;
    if (!isTargetPlayer && !isOwnerPlayer && this.player) {
      const dx = target.x - this.player.x;
      const dz = target.z - this.player.z;
      if (dx * dx + dz * dz > 900) isWithinRange = false;
    }

    if (isTargetPlayer && damage > 0 && owner && owner !== this.player && owner.x !== undefined) {
      this.onPlayerHit?.(owner);
    }

    // 1. Element Material Tint / Flash
    if (isWithinRange && !target.isDead) {
      if (this.particleSys?.impactVfx?.spawnHitTint) {
        this.particleSys.impactVfx.spawnHitTint(target, cfg);
      } else {
        target.hitTimer = 0.12;
        target.setHeroEmissive?.(0xffffff);
      }
      target.triggerHitAnim?.(dirX ?? 0, dirZ ?? 0);
    }

    // 2. Hit-Stop (120ms for Tier-3 Astra, 60ms kill, 30ms normal hit) + short bright flash
    const isAstra = (cfg?.tier || 1) >= 3;
    if ((isOwnerPlayer && !isTargetPlayer && damage > 0) || (isAstra && isTargetPlayer && damage > 0)) {
      if (isAstra) {
        this.triggerHitStop(false, 0.120);
      } else if (target.isDead || target.hp <= 0) {
        this.triggerHitStop(true);
      } else {
        this.triggerHitStop(false);
      }
      if (isWithinRange && this.particleSys) {
        this.particleSys.spawnFlash(target.x, 1.05, target.z, 0xffffff, isAstra ? 2.6 : 1.85, 0.11);
      }
    }

    // 3. Camera Shake: Tier-3 strong shake ONLY when player is within 20 units
    if (HitFeedback.isShakeEnabled() && this.sceneManager) {
      const playerHurt = isTargetPlayer && damage > 0;
      const playerLandedHit = isOwnerPlayer && damage > 0;
      if (playerHurt || playerLandedHit) {
        const tier = cfg?.tier || 1;
        let trauma = 0.12;
        if (tier === 2) trauma = 0.28;
        else if (tier >= 3) {
          const pDistSq = this.player ? ((target.x - this.player.x) ** 2 + (target.z - this.player.z) ** 2) : 0;
          trauma = pDistSq <= 400 ? 0.72 : 0;
        }
        if (playerHurt) trauma = Math.max(trauma, 0.24);
        if (trauma > 0) this.sceneManager.addTrauma?.(trauma);
        if (tier >= 3 || target.isDead || target.hp <= 0) {
          this.sceneManager.postProcessing?.pulseBloom?.(tier >= 3 ? 0.58 : 0.48, 0.22);
        }
      }
    }
  }
}
