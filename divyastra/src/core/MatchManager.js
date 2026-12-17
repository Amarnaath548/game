import { ZoneSystem } from '../systems/ZoneSystem.js';
import { HEROES, HERO_VISUAL_SCALE, VALID_HERO_IDS, getHeroStats } from '../config/constants.js';
import { getDevTools } from './DevTools.js';
import { getDifficulty } from '../config/difficulty.js';
import { ENDLESS_CONFIG } from '../config/endless.js';
import { assetLoader } from './AssetLoader.js';
import { getHeroLevelBonuses } from './HeroLevels.js';

export class MatchManager {
  constructor(deps) {
    this.sceneManager = deps.sceneManager;
    this.sound = deps.sound;
    this.meta = deps.meta;
    this.ui = deps.ui;
    this.banners = deps.banners;
    this.floatingBars = deps.floatingBars;
    this.damageNumbers = deps.damageNumbers;
    this.killFeed = deps.killFeed;
    this.particleSys = deps.particleSys;
    this.player = deps.player;
    this.spawnManager = deps.spawnManager;
    this.combatResolver = deps.combatResolver;
    this.projectiles = deps.projectiles;
    this.projPool = deps.projPool;
    this.campaignManager = deps.campaignManager || null;
    this.endlessManager = deps.endlessManager || null;
    this.gemPool = deps.gemPool;
    this.orbPool = deps.orbPool;
    this.questManager = deps.questManager;
    this.spellbookManager = deps.spellbookManager;
    this.arenaInteractables = deps.arenaInteractables;

    this.zoneSys = new ZoneSystem(this.sceneManager.scene);
    this.mode = 'campaign';
    this.matchActive = false;
    this.isStarting = false;
    this.isGameOver = false;
    this.isPaused = false;
    this.matchTime = 0;
    this._needsPostTickSnap = false;
    this._pendingBanner = null;
  }

  _setCanvasHidden(hidden) {
    const canvas = this.sceneManager?.renderer?.domElement;
    if (!canvas) return;
    if (hidden) {
      canvas.style.transition = 'none';
      canvas.style.opacity = '0';
    } else {
      void canvas.offsetWidth;
      canvas.style.transition = 'opacity 200ms ease';
      canvas.style.opacity = '1';
    }
  }

  consumePostTickSnap() {
    if (!this._needsPostTickSnap) return false;
    this._needsPostTickSnap = false;
    return true;
  }

  revealAfterFirstFrame() {
    this._setCanvasHidden(false);
    if (this.ui?.aliveCountEl) {
      this.ui.aliveCountEl.textContent = this.getAllAliveActors().length;
    }
    if (this.ui?.hud) this.ui.hud.style.display = 'block';
    if (this._pendingBanner && this.banners) {
      this.banners.showMatchStartBanner(this._pendingBanner.title, this._pendingBanner.subtitle);
      this._pendingBanner = null;
    }
  }

  applyLobbyLoadout() {
    const staff = this.meta.getSelectedStaff();
    const bonuses = this.meta.getMetaBonuses();

    const rawHeroId = localStorage.getItem('magica_selected_hero') || 'tapasvi';
    const selectedHeroId = VALID_HERO_IDS.includes(rawHeroId) ? rawHeroId : 'tapasvi';
    const hero = HEROES.find((h) => h.id === selectedHeroId) || HEROES[0];
    const needsGlbRebuild = assetLoader.hasHeroModel(hero.id) && !this.player.glbHero;
    if ((this.player.hero?.id !== hero.id || needsGlbRebuild) && this.player.rebuildHeroVisual) {
      this.player.rebuildHeroVisual(hero);
    } else {
      this.player.hero = hero;
      if (this.player.bodyMat) this.player.bodyMat.color.setHex(hero.bodyColor);
      if (this.player.accentMat) this.player.accentMat.color.setHex(hero.accentColor);
    }

    if (this.player.spellSlot) {
      this.player.spellSlot.reset();
      this.player.setSpell('fist');
    } else {
      this.player.setSpell(staff.element);
    }
    if (this.ui) {
      this.ui.updateSpellPanel(this.player);
    }
    if (this.player.staffAccentMat && staff?.colorHex !== undefined) {
      this.player.staffAccentMat.color.setHex(staff.colorHex);
    }

    const heroStats = getHeroStats(hero.id);
    const heroLevel = this.meta.getHeroLevel ? this.meta.getHeroLevel(hero.id) : 1;
    const lvlBonuses = getHeroLevelBonuses(heroLevel);
    this.player.maxHp = Math.round(heroStats.maxHp * lvlBonuses.hpMult) + bonuses.bonusHp;
    this.player.hp = this.player.maxHp;
    this.player.baseSpeed = heroStats.speed * bonuses.speedMultiplier;
    this.player.speed = this.player.baseSpeed;
    this.player.baseDashCooldown = heroStats.dashCd;
    this.player.staffElement = bonuses.staffElementBonus;
    this.player.spellDamageMult = Math.min(1.7, (bonuses.damageMultiplier ?? 1.0) * heroStats.damageMult * lvlBonuses.dmgMult);
    this.player.cooldownMult = Math.max(0.55, bonuses.cooldownMultiplier * heroStats.cooldownMult);
    this.player.metaDamageTakenMult = Math.max(0.7, (bonuses.damageTakenMultiplier ?? 1.0) * heroStats.damageTakenMult);
    this.player.dashCooldownMult = bonuses.dashCooldownMultiplier ?? 1.0;
    this.player.xpMult = Math.min(1.5, (bonuses.xpMultiplier ?? 1.0) * heroStats.xpMult);
    this.player.pickupRadiusBonus = bonuses.pickupRadiusBonus;
    this.player.level = 1;
    this.player.xp = 0;
    this.player.kills = 0;
    this.player.gemsCollected = 0;
    this.player.perks = [];
    this.player.shieldActive = false;
    this.player.arcaneShieldTimer = 0;
    if (this.player.shieldMesh) this.player.shieldMesh.visible = false;
    this.player.isDead = false;
    this.player.isDying = false;
    this.player.deathTimer = 0;
    this.player.group.visible = true;
    if (this.player.visualMesh) this.player.visualMesh.scale.set(HERO_VISUAL_SCALE, HERO_VISUAL_SCALE, HERO_VISUAL_SCALE);
    this.player.glbHero?.reset();
    this.player.setHeroOpacity(1.0);
    this.player.group.position.set(0, 0, 0);
    this.player.x = 0;
    this.player.z = 0;
    if (!this.sceneManager.scene.children.includes(this.player.group)) {
      this.sceneManager.scene.add(this.player.group);
    }
  }

  async startMatch(forcedBiome = null, botCount = null, mode = 'campaign', bannerInfo = null) {
    this.isStarting = true;
    this.sound?.playMatchMusic?.();
    this._setCanvasHidden(true);
    if (this.ui?.hud) this.ui.hud.style.display = 'none';
    this.mode = mode;
    this.spawnManager.cleanup();
    this.projectiles.forEach((p) => p.despawn());
    this.spawnManager.gems.forEach((g) => g.despawn());
    this.spawnManager.healthOrbs.forEach((o) => o.despawn());
    this.projPool.releaseAll();
    this.gemPool.releaseAll();
    this.orbPool.releaseAll();

    this.sceneManager.scene.remove(this.zoneSys.forcefield);
    this.sceneManager.scene.remove(this.zoneSys.groundRing);
    this.zoneSys = new ZoneSystem(this.sceneManager.scene);
    if (this.mode === 'endless') this.zoneSys.setEndlessMode(ENDLESS_CONFIG.STEADY_ZONE_RADIUS);

    this.applyLobbyLoadout();
    this.player.allowInfiniteLevels = (this.mode === 'endless');
    if (this.sceneManager.zoom) this.sceneManager.zoom.yaw = 0;
    this.player.input?.look?.reset?.();
    await this.sceneManager.startMatchBiome(this.spawnManager.bushes, forcedBiome);
    this.spawnManager.startMatch(botCount);
    if (this.arenaInteractables) this.arenaInteractables.spawn();

    this.sceneManager.snapToTarget(this.player.group.position, this.player.input?.aimDir || { x: 0, z: 1 });
    if (this.ui?.aliveCountEl) {
      this.ui.aliveCountEl.textContent = this.getAllAliveActors().length;
    }
    this._needsPostTickSnap = true;
    this._pendingBanner = bannerInfo || ((!this.campaignManager?.currentLevelId && this.mode !== 'endless')
      ? { title: 'Arena Match', subtitle: getDifficulty()?.name || 'Normal' }
      : null);

    this.matchTime = 0;
    getDevTools().resetMatch();
    if (this.questManager) this.questManager.onMatchStart();
    if (this.spellbookManager) this.spellbookManager.onMatchStart();
    this.isGameOver = false;
    this.isPaused = false;
    this.isStarting = false;
    this.matchActive = true;
  }

  resetToLobby() {
    this.isStarting = false;
    this.matchActive = false;
    this.isPaused = false;
    this._needsPostTickSnap = false;
    this._pendingBanner = null;
    const canvas = this.sceneManager?.renderer?.domElement;
    if (canvas) { canvas.style.transition = 'none'; canvas.style.opacity = '1'; }
    if (this.ui?.elementPicker) this.ui.elementPicker.hide();
    this.spawnManager.cleanup();
    this.projectiles.forEach((p) => p.despawn());
    this.spawnManager.gems.forEach((g) => g.despawn());
    this.spawnManager.healthOrbs.forEach((o) => o.despawn());
    this.projPool.releaseAll();
    this.gemPool.releaseAll();
    this.orbPool.releaseAll();
    this.floatingBars.update([]);
    this.damageNumbers.reset();
    this.killFeed.reset();
    this.banners.reset();
    this.combatResolver.reset();
    if (this.arenaInteractables) this.arenaInteractables.cleanup();
  }

  getAllAliveActors() {
    return [this.player, ...this.spawnManager.bots].filter((a) => !a.isDead);
  }

  update(dt) {
    if (!this.matchActive || this.isPaused) return;
    this.matchTime = (this.matchTime || 0) + dt;

    // Gems & Orbs Player Collection
    this.spawnManager.gems.forEach((gem) => {
      const collected = gem.update(dt, this.player.x, this.player.z);
      if (collected) {
        this.sound.playPickup();
        this.player.gemsCollected = (this.player.gemsCollected || 0) + 1;
        if (this.questManager) this.questManager.record('gem', 1);
        this.particleSys.spawnBurst(gem.x, 0.6, gem.z, 0x00f2ff, 6, 4);
        this.player.addXP(gem.xpValue, (lvl) => {
          this.sound.playLevelUp();
          this.ui.showLevelUp(this.player, lvl);
        });
      }
    });

    this.spawnManager.healthOrbs.forEach((orb) => {
      const collected = orb.update(dt, this.player.x, this.player.z);
      if (collected) {
        this.sound.playPickup();
        this.particleSys.spawnBurst(orb.x, 0.6, orb.z, 0x10b981, 10, 5);
        this.player.heal(this.player.maxHp * orb.healPercent);
      }
    });

    // Bots consume gems & orbs
    this.spawnManager.bots.forEach((bot) => {
      if (bot.isDead) return;
      this.spawnManager.gems.forEach((gem) => {
        if (gem.active && Math.hypot(gem.x - bot.x, gem.z - bot.z) < 1.3) {
          gem.despawn();
          if (bot.addXP) bot.addXP(gem.xpValue || 25);
          this.particleSys.spawnBurst(gem.x, 0.6, gem.z, 0x00f2ff, 4, 3);
        }
      });
      this.spawnManager.healthOrbs.forEach((orb) => {
        if (orb.active && Math.hypot(orb.x - bot.x, orb.z - bot.z) < 1.3) {
          orb.despawn();
          bot.heal(bot.maxHp * orb.healPercent);
          this.particleSys.spawnBurst(orb.x, 0.6, orb.z, 0x10b981, 6, 4);
        }
      });
    });

    // Storm Zone & Out-of-bounds damage
    const devTools = getDevTools();
    if (!devTools.pauseZone) this.zoneSys.update(dt, [this.player, ...this.spawnManager.bots]);
    if (this.mode === 'endless') this.endlessManager?.update(dt);

    // Overhead Floating Health Bars for bots & damage numbers
    this.floatingBars.update(this.getAllAliveActors(), this.player, this.spawnManager.bushes);
    this.damageNumbers.update(dt);
    this.particleSys.update(dt);

    // Alive Count & Win/Loss Condition
    const aliveActors = this.getAllAliveActors();
    const isSafe = this.zoneSys.getSafeDistance(this.player.x, this.player.z) > 0;
    this.ui.updateHUD(this.player, aliveActors, isSafe, dt);
    this.banners.checkZoneStatus(isSafe);

    if (!this.isGameOver) {
      const devT = getDevTools();
      if (this.player.isDead && !this.player.isDying) {
        this.isGameOver = true;
        this.matchActive = false;
        if (this.mode === 'endless' && this.endlessManager) {
          const endlessRes = this.endlessManager.finishRun(this.matchTime, this.player.kills);
          this.ui.showEndGame(false, 1, this.player, [], this.spellbookManager?.getMatchSummary(), devT.cheatsUsed, null, endlessRes);
        } else {
          const place = aliveActors.length + 1;
          if (!devT.cheatsUsed && this.questManager) this.questManager.record('matchEnd', { placement: place, survivalTime: this.matchTime, level: this.player.level });
          const finished = (!devT.cheatsUsed && this.questManager) ? this.questManager.getQuestsCompletedThisMatch() : [];
          const campRes = this.campaignManager?.currentLevelId ? this.campaignManager.completeLevel(this.campaignManager.currentLevelId, place, this.player.kills, false) : null;
          this.ui.showEndGame(false, place, this.player, finished, this.spellbookManager?.getMatchSummary(), devT.cheatsUsed, campRes);
        }
      } else if (this.mode !== 'endless' && aliveActors.length === 1 && aliveActors[0] === this.player) {
        this.isGameOver = true;
        this.matchActive = false;
        if (!devT.cheatsUsed && this.questManager) this.questManager.record('matchEnd', { placement: 1, survivalTime: this.matchTime, level: this.player.level });
        const finished = (!devT.cheatsUsed && this.questManager) ? this.questManager.getQuestsCompletedThisMatch() : [];
        const campRes = this.campaignManager?.currentLevelId ? this.campaignManager.completeLevel(this.campaignManager.currentLevelId, 1, this.player.kills, true) : null;
        this.ui.showEndGame(true, 1, this.player, finished, this.spellbookManager?.getMatchSummary(), devT.cheatsUsed, campRes);
      }
    }
  }
}

