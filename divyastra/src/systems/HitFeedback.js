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

  triggerHitStop(isKill = false) {
    const now = performance.now();
    if (now - this.lastHitStopTime < 150) return;
    this.lastHitStopTime = now;
    this.hitStopTimer = isKill ? 0.060 : 0.030; // 60ms on kill, 30ms (2-frame) on hit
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

    // 2. Hit-Stop (30ms) + short bright flash when player lands a hit on a bot
    if (isOwnerPlayer && !isTargetPlayer && damage > 0) {
      if (target.isDead || target.hp <= 0) {
        this.triggerHitStop(true);
      } else {
        this.triggerHitStop(false);
      }
      if (isWithinRange && this.particleSys) {
        this.particleSys.spawnFlash(target.x, 1.05, target.z, 0xffffff, 1.85, 0.09);
      }
    }

    // 3. Camera Shake: tied to spell tier using existing trauma system
    if (HitFeedback.isShakeEnabled() && this.sceneManager) {
      const playerHurt = isTargetPlayer && damage > 0;
      const playerLandedHit = isOwnerPlayer && damage > 0;
      if (playerHurt || playerLandedHit) {
        const tier = cfg?.tier || 1;
        let trauma = 0.12; // Tier 1: tiny
        if (tier === 2) trauma = 0.28; // Tier 2: small
        else if (tier >= 3) trauma = 0.65; // Tier 3 Astra: strong

        if (playerHurt) trauma = Math.max(trauma, 0.24);
        this.sceneManager.addTrauma?.(trauma);
        if (tier >= 3 || target.isDead || target.hp <= 0) {
          this.sceneManager.postProcessing?.pulseBloom?.(tier >= 3 ? 0.58 : 0.48, 0.22);
        }
      }
    }
  }
}
