import * as THREE from 'three';
import './hud.css';
import { SceneManager } from './core/SceneManager.js';
import { InputManager } from './core/InputManager.js';
import { ObjectPool } from './core/ObjectPool.js';
import { SoundManager } from './core/SoundManager.js';
import { MetaProgression } from './core/MetaProgression.js';
import { ParticleSystem } from './systems/ParticleSystem.js';
import { ImpactVfx } from './systems/ImpactVfx.js';
import { FloatingBarSystem } from './ui/FloatingBarSystem.js';
import { DamageNumbers } from './ui/DamageNumbers.js';
import { KillFeed } from './ui/KillFeed.js';
import { BannerManager } from './ui/Banners.js';
import { UIManager } from './ui/UIManager.js';
import { Player } from './entities/Player.js';
import { Projectile } from './entities/Projectile.js';
import { XPGem, HealthOrb } from './entities/Prop.js';
import { SpawnManager } from './core/SpawnManager.js';
import { CombatResolver } from './core/CombatResolver.js';
import { MatchManager } from './core/MatchManager.js';
import { QuestManager } from './core/QuestManager.js';
import { SpellbookManager } from './core/SpellbookManager.js';
import { AstraVisuals } from './systems/AstraVisuals.js';
import { TutorialHints } from './ui/TutorialHints.js';
import { separateActors } from './systems/ActorSeparation.js';
import { ArenaInteractables } from './systems/ArenaInteractables.js';
import { getDevTools } from './core/DevTools.js';
import { DevInspectView } from './ui/DevInspectView.js';
import { CampaignManager } from './core/CampaignManager.js';
import { EndlessManager } from './core/EndlessManager.js';
import { setDifficulty } from './config/difficulty.js';
import { QUALITY_PRESETS } from './config/quality.js';
import { SettingsView } from './ui/SettingsView.js';
import { updateVisibilityCulling } from './systems/VisibilityCulling.js';
import { assetLoader } from './core/AssetLoader.js';
import { OffscreenIndicators } from './ui/OffscreenIndicators.js';
import { BackButton } from './core/BackButton.js';

// Core Systems
const sceneManager = new SceneManager();
const input = new InputManager(sceneManager.camera);
const sound = new SoundManager();
const assetsReady = assetLoader.loadAll(sound.ctx);
const meta = new MetaProgression();
const questManager = new QuestManager();
const spellbookManager = new SpellbookManager();
const campaignManager = new CampaignManager();
const endlessManager = new EndlessManager();
const tutorialHints = new TutorialHints();
input.onPointerLockChange = (locked) => tutorialHints.onPointerLockChange(locked, input.usingTouch);
const particleSys = new ParticleSystem(sceneManager.scene, 300);
sceneManager.particleSys = particleSys;
sceneManager.applyQuality(sceneManager.qualityTier, particleSys);
const floatingBars = new FloatingBarSystem(sceneManager.camera);
const damageNumbers = new DamageNumbers(sceneManager.camera);
const killFeed = new KillFeed();
const banners = new BannerManager();
const astraVisuals = new AstraVisuals(sceneManager.scene);
const arenaInteractables = new ArenaInteractables(sceneManager.scene, sceneManager.obelisks, particleSys, sound);
const offscreenIndicators = new OffscreenIndicators();

// Player Entity
const player = new Player(sceneManager.scene, input);
const impactVfx = new ImpactVfx(sceneManager.scene, particleSys, player, sceneManager);
particleSys.impactVfx = impactVfx;
floatingBars.setPlayer(player);
player.onTapasReadyCallback = () => { sound.playTapasReady(); tutorialHints.onTapasReady(); };
player.onDamage = () => sound.playPlayerDamage();
assetsReady.then(() => {
  if (player.hero && assetLoader.hasHeroModel(player.hero.id) && !player.glbHero) {
    player.rebuildHeroVisual(player.hero);
    if (player.staffOrbMat && player.currentSpell) player.staffOrbMat.color.setHex(player.currentSpell.color);
  }
});

// Pools
const projPool = new ObjectPool(() => {
  const group = new THREE.Group(); sceneManager.scene.add(group); return group;
}, 50);
const projectiles = projPool.pool.map((group) => new Projectile(group, projPool, particleSys));

const litPickups = !!QUALITY_PRESETS[sceneManager.qualityTier]?.litPickups;
const SHARED_GEM_GEO = new THREE.OctahedronGeometry(0.35);
const SHARED_GEM_MAT = litPickups
  ? new THREE.MeshStandardMaterial({ color: 0x00f2ff, emissive: 0x00c8ff, emissiveIntensity: 1.4, metalness: 0.2, roughness: 0.2 })
  : new THREE.MeshBasicMaterial({ color: 0x00f2ff });
const gemPool = new ObjectPool(() => {
  const mesh = new THREE.Mesh(SHARED_GEM_GEO, SHARED_GEM_MAT);
  sceneManager.scene.add(mesh); return mesh;
}, 60);
const gems = gemPool.pool.map((mesh) => new XPGem(mesh, gemPool));

const SHARED_ORB_GEO = new THREE.DodecahedronGeometry(0.35);
const SHARED_ORB_MAT = litPickups
  ? new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 1.35, metalness: 0.15, roughness: 0.25 })
  : new THREE.MeshBasicMaterial({ color: 0x10b981 });
const orbPool = new ObjectPool(() => {
  const mesh = new THREE.Mesh(SHARED_ORB_GEO, SHARED_ORB_MAT);
  sceneManager.scene.add(mesh); return mesh;
}, 15);
const healthOrbs = orbPool.pool.map((mesh) => new HealthOrb(mesh, orbPool));

// Managers
const spawnManager = new SpawnManager(sceneManager.scene, gems, healthOrbs);
const combatResolver = new CombatResolver({
  sceneManager, sound, particleSys, damageNumbers, killFeed, banners, spawnManager, player, projectiles, questManager, meta, spellbookManager, astraVisuals, arenaInteractables
});
combatResolver.hitFeedback.onPlayerHit = (attacker) => {
  if (input.chase) offscreenIndicators.flashDamageArc(attacker, sceneManager.camera);
};
const matchManager = new MatchManager({
  sceneManager, sound, meta, ui: null, banners, floatingBars, damageNumbers, killFeed,
  particleSys, player, spawnManager, combatResolver, projectiles, projPool, gemPool, orbPool, questManager, spellbookManager, arenaInteractables, campaignManager, endlessManager
});

const lockMouseIfThirdPerson = () => {
  if (!matchManager.matchActive && !matchManager.isStarting) return;
  input.chase = sceneManager.zoom.isThirdPerson();
  input.requestMouseLock();
};

// UI
const ui = new UIManager(meta, {
  questManager, spellbookManager, sceneManager, banners, campaignManager, endlessManager, sound,
  onSpellChange: (spellKey) => player.setSpell(spellKey),
  onCastRequested: () => { input.fireReleased = true; },
  onHeroChange: (hero) => {
    if (player.rebuildHeroVisual) player.rebuildHeroVisual(hero);
    else { player.hero = hero; if (player.bodyMat) player.bodyMat.color.setHex(hero.bodyColor); if (player.accentMat) player.accentMat.color.setHex(hero.accentColor); }
  },
  onPerkSelected: (perk) => { player.applyPerk(perk); sound.playPickCard?.(); sound.playLevelUp(); },
  onStartMatch: () => { sceneManager.onMatchStart(); sound.playMatchMusic?.(); matchManager.startMatch(); tutorialHints.onMatchStart(); lastTime = performance.now(); },
  onLockMouse: lockMouseIfThirdPerson,
  onKeyPick: () => { if (!input.isOverlayVisible()) tutorialHints.showClickToLookHint(input.usingTouch, input.chase, 3000); },
  onReturnToLobby: () => { input.releaseMouse(); sound.playLobbyMusic?.(); sound.clearSpatial?.(); matchManager.resetToLobby(); tutorialHints.onMatchEnd(); },
  onElementPicked: () => { tutorialHints.onElementPicked(); }
});
matchManager.ui = ui; combatResolver.ui = ui;
campaignManager.setDeps({ matchManager, ui, banners });
endlessManager.setDeps({ matchManager, spawnManager, banners, player, campaignManager });

const origShowLevelUp = ui.showLevelUp.bind(ui);
ui.showLevelUp = (p, lvl) => { input.releaseMouse(); origShowLevelUp(p, lvl); tutorialHints.onLevelUp(lvl); };
const origShowPerkCards = ui.showPerkCards.bind(ui);
ui.showPerkCards = (...args) => { input.releaseMouse(); origShowPerkCards(...args); };
const origShowEndGame = ui.showEndGame.bind(ui);
ui.showEndGame = (...args) => { input.releaseMouse(); tutorialHints.onMatchEnd(); origShowEndGame(...args); };
const settingsView = new SettingsView(sceneManager, sound, lockMouseIfThirdPerson, input.look);
const backButton = new BackButton({ ui, matchManager, input, onLockMouse: lockMouseIfThirdPerson });
document.addEventListener('click', (e) => {
  if (e.target.closest('.gm-btn, #lobby-screen button')) sound.playUiClick?.();
});

// Dev & Inspect mode integration
const devInspectView = new DevInspectView({ sceneManager, matchManager, spawnManager, arenaInteractables, player });
const devTools = getDevTools();
let devPanel = null;
if (devTools.enabled) {
  setDifficulty('NORMAL');
  import('./ui/DevPanel.js').then(({ DevPanel }) => {
    devPanel = new DevPanel({ player, spawnManager, matchManager, sceneManager, ui, devInspectView, campaignManager, combatResolver });
  });
}

// Hook god mode & no-cooldown
const origPlayerTakeDamage = player.takeDamage.bind(player);
player.takeDamage = (amount) => { const a = devTools.onPlayerDamage(amount); return a <= 0 ? 0 : origPlayerTakeDamage(a); };
const origPlayerShoot = combatResolver.playerShoot.bind(combatResolver);
combatResolver.playerShoot = (input) => { origPlayerShoot(input); devTools.onPlayerCast(player); };

// Debug Overlay (?debug=1)
const isDebug = new URLSearchParams(window.location.search).get('debug') === '1';
const debugEl = document.getElementById('debug-overlay');
const crosshairEl = document.getElementById('crosshair');
if (isDebug && debugEl) debugEl.style.display = 'block';
let debugTimer = 0, debugFrames = 0;

// Game Loop
let lastTime = performance.now(), totalTime = 0, frameCount = 0;

function animate() {
  requestAnimationFrame(animate);
  frameCount++;
  const now = performance.now();
  const rawDt = Math.min((now - lastTime) / 1000, 0.1);
  lastTime = now;
  const dt = devTools.enabled ? devTools.scaleDt(rawDt) : rawDt;
  totalTime += dt;

  if (isDebug && debugEl) {
    debugFrames++; debugTimer += dt;
    if (debugTimer >= 0.25) {
      debugEl.textContent = `FPS: ${Math.round(debugFrames / debugTimer)} | Calls: ${sceneManager.renderer.info.render.calls}`;
      debugFrames = 0; debugTimer = 0;
    }
  }

  if (devInspectView.isOpen) {
    devInspectView.update(dt); sceneManager.render(dt); return;
  }

  input.matchActive = matchManager.matchActive && !matchManager.isPaused;
  if (matchManager.matchActive && !matchManager.isPaused) {
    sound.updateHeartbeat(dt, player.hp, player.maxHp, true);
    sound.setListener(player.x, player.z, input.chase ? sceneManager.zoom.yaw : 0);

    // Hit-stop: freeze actor animation & projectiles, keep camera & HUD running
    if (combatResolver.hitFeedback.update(dt)) {
      damageNumbers.update(dt);
      sceneManager.zoom.setCombatState({ dashing: player.dashTimer > 0, aiming: input.isAiming });
      sceneManager.updateCamera(player.group.position, input.aimDir, dt);
      sceneManager.render(dt);
      return;
    }

    sceneManager.checkPerformanceFallback(dt, particleSys);
    const effectiveRange = (player.currentSpell?.range || 24) * (player.perks.includes('SNIPER_VELOCITY') ? 1.35 : 1.0);
    const wasChase = input.chase;
    input.chase = sceneManager.zoom.isThirdPerson();
    if (!wasChase && input.chase) tutorialHints.onThirdPersonStart(input.usingTouch);
    if ((!input.chase || input.isOverlayVisible()) && document.pointerLockElement) input.releaseMouse();
    if (input.chase) input.look.stepKeys(input.keys, dt);
    else input.look.reset();
    input.camYaw = sceneManager.zoom.stepYaw(input.look.consumeYaw(), input.look.consumePitch(), dt);
    input.update(player.group.position, spawnManager.bots, effectiveRange);
    if (crosshairEl) {
      crosshairEl.style.display = input.chase ? 'block' : 'none';
      if (input.chase) crosshairEl.classList.toggle('has-target', !!input.aimAssistTarget);
    }
    if (input.moveDir.x !== 0 || input.moveDir.z !== 0) tutorialHints.onMove();
    if (player.dashTimer > 0 && player.dashTimer - dt <= 0) {
      sound.playDash(); tutorialHints.onDash();
    }
    if (input.fireReleased || (input.isAiming && player.shootCooldown <= 0)) {
      input.fireReleased = false; combatResolver.playerShoot(input); tutorialHints.onCast();
    }

    player.update(dt, spawnManager.bushes);
    const allActors = matchManager.getAllAliveActors();
    if (!devTools.freezeBots) {
      spawnManager.bots.forEach((bot) => {
        bot.think(dt, matchManager.zoneSys.currentRadius, allActors, spawnManager.chests, spawnManager.gems, spawnManager.healthOrbs, player.kills, projectiles, (b, ax, az) => combatResolver.botShoot(b, ax, az));
      });
    }

    separateActors(allActors);
    arenaInteractables.update(dt, allActors);
    combatResolver.resolveObeliskCollisions(player);
    spawnManager.bots.forEach((bot) => combatResolver.resolveObeliskCollisions(bot));
    combatResolver.update(dt, allActors, spawnManager.chests, spawnManager.crystals, spawnManager.bots);
    sound.flushSpatial?.(now);
    if (astraVisuals) astraVisuals.update(dt);
    impactVfx.update(dt);
    spawnManager.updateProps(dt);
    matchManager.update(dt);
    if (devPanel) devPanel.updateCircles(allActors);
    sceneManager.zoom.setCombatState({ dashing: player.dashTimer > 0, aiming: input.isAiming });
    sceneManager.updateCamera(player.group.position, input.aimDir, dt);
    if (matchManager.consumePostTickSnap()) {
      sceneManager.snapToTarget(player.group.position, input.aimDir);
      sceneManager.render(dt);
      matchManager.revealAfterFirstFrame();
      return;
    }
    offscreenIndicators.update(dt, input.chase, player, spawnManager.bots, sceneManager.camera);
    if (frameCount % 3 === 0) updateVisibilityCulling(sceneManager, spawnManager, arenaInteractables, player);
  } else if (matchManager.isStarting) {
    return;
  } else if (matchManager.isPaused) {
    if (document.pointerLockElement) input.releaseMouse();
  } else {
    input.chase = false;
    if (document.pointerLockElement) input.releaseMouse();
    offscreenIndicators.hideAll();
    if (crosshairEl && crosshairEl.style.display !== 'none') crosshairEl.style.display = 'none';
    const time = totalTime * 0.2;
    sceneManager.camera.position.x = Math.sin(time) * 45;
    sceneManager.camera.position.z = Math.cos(time) * 45;
    sceneManager.camera.position.y = 35;
    sceneManager.camera.lookAt(0, 0, 0);
  }

  sceneManager.render(dt);
}

animate();
