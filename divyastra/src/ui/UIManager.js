import { getLevelConfig, GAME_TITLE, VALID_HERO_IDS } from '../config/constants.js';
import { HeroSelectView } from './HeroSelectView.js';
import { StavesView } from './StavesView.js';
import { UpgradesView } from './UpgradesView.js';
import { QuestView } from './QuestView.js';
import { RankView } from './RankView.js';
import { renderPerkSelection } from '../core/SpellAccess.js';
import { ELEMENT_NAMES, ELEMENT_COLORS } from '../config/spellRegistry.js';
import { PickFlow } from './PickFlow.js';
import { SpellbookView } from './SpellbookView.js';
import { Leaderboard } from './Leaderboard.js';
import { TopRightHUD } from './TopRightHUD.js';
import { SpellIndicator } from './SpellIndicator.js';
import { LevelSelectView } from './LevelSelectView.js';
import { showEndGameModal } from './EndGameModal.js';
import { LobbyShell } from './LobbyShell.js';
import { elementIcon, iconGold } from './icons.js';
import { assetLoader } from '../core/AssetLoader.js';

export class UIManager {
  constructor(metaProgression, callbacks = {}) {
    this.meta = metaProgression;
    this.questManager = callbacks.questManager; this.spellbookManager = callbacks.spellbookManager; this.sceneManager = callbacks.sceneManager; this.banners = callbacks.banners; this.campaignManager = callbacks.campaignManager; this.endlessManager = callbacks.endlessManager; this.sound = callbacks.sound;
    this.onHeroChange = callbacks.onHeroChange; this.onPerkSelected = callbacks.onPerkSelected; this.onStartMatch = callbacks.onStartMatch; this.onReturnToLobby = callbacks.onReturnToLobby;
    this.onCastRequested = callbacks.onCastRequested; this.onElementPicked = callbacks.onElementPicked; this.onLockMouse = callbacks.onLockMouse; this.onKeyPick = callbacks.onKeyPick;

    const get = (id) => document.getElementById(id);
    this.lobbyScreen = get('lobby-screen'); this.lobbyTrophies = get('lobby-trophies'); this.lobbyGold = get('lobby-gold'); this.lobbyRankTitle = get('lobby-rank-title'); this.lobbyArenaLabel = get('lobby-arena-label');
    this.stavesContainer = get('staves-container'); this.upgradesContainer = get('upgrades-container'); this.heroesContainer = get('heroes-container'); this.questsContainer = get('quests-container'); this.ranksContainer = get('ranks-container');
    this.spellbookContainer = get('spellbook-container'); this.questsBadgeEl = get('quests-badge'); this.playMatchBtn = get('play-match-btn'); this.hud = get('hud');
    this.aliveCountEl = get('alive-count'); this.zoneStatusEl = get('zone-status'); this.hpFillEl = get('hp-fill'); this.xpFillEl = get('xp-fill'); this.lvlTextEl = get('player-lvl-text'); this.hpTextEl = get('player-hp-text');
    this.perkOverlay = get('perk-overlay'); this.endModal = get('end-modal'); this.endTitle = get('end-title'); this.endSubtitle = get('end-subtitle'); this.rewardTrophy = get('reward-trophy'); this.rewardGold = get('reward-gold'); this.modalLobbyBtn = get('modal-lobby-btn'); this.modalPlayAgainBtn = get('modal-play-again-btn');
    this.dashBtn = get('dash-btn');

    this.pickFlow = new PickFlow(this);
    this.elementPicker = this.pickFlow.elementPicker;
    this.upgradePicker = this.pickFlow.upgradePicker;

    this.leaderboard = new Leaderboard(get('leaderboard')); this.topRightHUD = new TopRightHUD(get('top-right-hud'));
    this.spellIndicator = new SpellIndicator(get('spell-indicator'));
    this.heroSelectView = new HeroSelectView(this.heroesContainer, this.meta, (h) => {
      if (this.lobbyGold) this.lobbyGold.textContent = this.meta.data.gold;
      const sheetGold = document.getElementById('sheet-gold-val');
      if (sheetGold) sheetGold.textContent = this.meta.data.gold;
      this.lobbyShell?.syncHero(h?.id ?? this.lobbyShell.getSelectedHeroId());
      this.lobbyShell?.updateHeroesBadge();
      this.onHeroChange?.(h);
    });
    this.stavesView = new StavesView(this.stavesContainer, this.meta, (bought) => {
      if (bought) this.sound?.playBuySuccess?.();
      this.renderLobby();
    });
    this.upgradesView = new UpgradesView(this.upgradesContainer, this.meta, (boughtId) => {
      this.sound?.playBuySuccess?.();
      this.renderLobby(boughtId);
    });
    if (this.questManager) this.questView = new QuestView(this.questsContainer, this.questsBadgeEl, this.questManager, this.meta, () => { this.lobbyGold.textContent = this.meta.data.gold; });
    if (this.ranksContainer) {
      this.rankView = new RankView(this.ranksContainer, this.meta, (claimed) => {
        this.sound?.playBuySuccess?.();
        this.renderLobby();
        const gemTxt = claimed.gems ? ` + ${claimed.gems} Gems` : '';
        this.lobbyShell?.showToast?.(`Claimed ${claimed.rank.title}: +${claimed.gold} Gold${gemTxt}`);
      });
    }
    if (this.spellbookContainer && this.spellbookManager) this.spellbookView = new SpellbookView(this.spellbookContainer, this.spellbookManager);
    if (this.campaignManager) this.levelSelectView = new LevelSelectView(this.campaignManager, {
      onLevelSelected: () => {
        document.body.classList.add('in-match'); this.lobbyScreen.style.display = 'none'; this.hud.style.display = 'none';
      },
      onBack: () => this.sound?.playUiBack?.(),
      onLockMouse: () => this.onLockMouse?.()
    });

    const logoEl = document.querySelector('.game-logo');
    if (logoEl) logoEl.textContent = GAME_TITLE;
    document.title = GAME_TITLE;

    this.lobbyShell = new LobbyShell(this, this.campaignManager, this.meta);
    this.initLobbyEvents(); this.initSpellPanel(); this.initCastButton(); this.initKeyboardShortcuts(); this.renderLobby();
  }

  get pendingPicks() { return this.pickFlow.pendingPicks; }
  set pendingPicks(val) { this.pickFlow.pendingPicks = val; }

  initLobbyEvents() {
    const fsBtn = document.getElementById('fullscreen-btn');
    if (fsBtn) fsBtn.addEventListener('click', () => {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
      else document.exitFullscreen?.().catch(() => {});
    });

    const startMatchUI = () => {
      document.body.classList.add('in-match'); this.lobbyScreen.style.display = 'none'; this.hud.style.display = 'none';
      this.onStartMatch?.();
    };
    this.playMatchBtn.addEventListener('click', () => {
      if (this.lobbyShell?.selectedMode === 'endless' && this.endlessManager) {
        document.body.classList.add('in-match'); this.lobbyScreen.style.display = 'none'; this.hud.style.display = 'none';
        this.endlessManager.startRun();
        this.onLockMouse?.();
      } else if (this.levelSelectView) {
        this.sound?.playUiOpen?.();
        this.levelSelectView.show();
      } else {
        startMatchUI();
        this.onLockMouse?.();
      }
    });
    this.modalPlayAgainBtn.addEventListener('click', () => {
      this.endModal.style.display = 'none';
      if (this.lastEndWasEndless && this.endlessManager) this.endlessManager.startRun();
      else if (this.campaignManager?.currentLevelId) this.campaignManager.startLevel(this.campaignManager.currentLevelId);
      else startMatchUI();
      this.onLockMouse?.();
    });
    this.modalLobbyBtn.addEventListener('click', () => {
      this.returnToLobby();
    });
  }

  returnToLobby() {
    this.pickFlow.reset(); this.leaderboard?.reset(); this.topRightHUD?.reset(); this.spellIndicator?.reset();
    document.body.classList.remove('in-match'); this.endModal.style.display = 'none'; this.hud.style.display = 'none';
    this.lobbyScreen.style.display = 'flex'; this.renderLobby();
    this.onReturnToLobby?.();
  }

  initSpellPanel() {
    const bar = document.getElementById('spell-bar');
    if (!bar) return;
    bar.innerHTML = `<div id="spell-panel" class="dv-panel" style="display:flex;align-items:center;gap:10px;padding:6px 14px;text-shadow:0 1px 2px #000;"><div style="display:flex;flex-direction:column;gap:2px;"><div style="display:flex;align-items:center;gap:6px;"><span id="spell-name-label" style="font-size:13px;font-weight:700;color:#fff;">Agni Bana</span><span id="spell-side-tag" style="display:none;font-size:9px;font-weight:700;padding:1px 5px;border-radius:4px;letter-spacing:0.5px;"></span><span id="spell-tier-label" style="display:none;font-size:10px;font-weight:700;background:#15172B;color:#E3B04B;padding:1px 6px;border-radius:999px;">Astra</span><span id="tapas-indicator" style="display:none;font-size:9px;font-weight:700;background:#E3B04B;color:#15172B;padding:1px 5px;border-radius:4px;box-shadow:0 0 8px #E3B04B;">TAPAS +40%</span></div><div id="spell-chips-box" style="display:flex;gap:4px;"></div></div></div>`;
    this.spellNameEl = document.getElementById('spell-name-label');
    this.spellSideTagEl = document.getElementById('spell-side-tag');
    this.spellTierEl = document.getElementById('spell-tier-label');
    this.spellChipsEl = document.getElementById('spell-chips-box');
    this.spellPanelEl = document.getElementById('spell-panel');
    this.tapasIndicatorEl = document.getElementById('tapas-indicator');
    this._lastSpellSignature = '';
  }

  initCastButton() {
    if (document.getElementById('cast-btn') || !this.hud) return;
    const castBtn = document.createElement('div');
    castBtn.id = 'cast-btn'; castBtn.style.display = 'none';
    castBtn.innerHTML = `<svg viewBox="0 0 68 68"><circle id="cast-cd-ring" cx="34" cy="34" r="30"></circle></svg>`;
    this.hud.appendChild(castBtn); this.castCdRing = document.getElementById('cast-cd-ring');
  }

  initKeyboardShortcuts() {
    window.addEventListener('keydown', (e) => {
      if (this.perkOverlay.style.display === 'flex' && ['Digit1', 'Digit2', 'Digit3'].includes(e.code)) {
        const card = this.perkOverlay.querySelectorAll('.perk-card')[parseInt(e.code.replace('Digit', ''), 10) - 1];
        if (card) {
          card.click();
          this.onKeyPick?.();
        }
      }
    });
  }

  renderLobby(flashedUpgradeId = null) {
    const rank = this.meta.getRank();
    this.lobbyTrophies.textContent = this.meta.data.trophies; this.lobbyGold.textContent = this.meta.data.gold;
    this.lobbyRankTitle.textContent = rank.title; this.lobbyRankTitle.style.color = rank.color;
    const gemsEl = document.getElementById('lobby-gems'); if (gemsEl) gemsEl.textContent = this.meta.gems ?? 0;
    const rawHeroId = localStorage.getItem('magica_selected_hero') || 'tapasvi';
    this.heroSelectView.render(VALID_HERO_IDS.includes(rawHeroId) ? rawHeroId : 'tapasvi');
    const sheetGold = document.getElementById('sheet-gold-val');
    if (sheetGold) sheetGold.textContent = this.meta.data.gold;
    if (this.questView) this.questView.render();
    if (this.rankView) this.rankView.render();
    if (this.spellbookView) this.spellbookView.render();
    if (this.lobbyArenaLabel && this.sceneManager) this.lobbyArenaLabel.textContent = `ARENA: ${this.sceneManager.getNextBiomeName()}`;
    this.lobbyShell?.render();
    this.stavesView?.render();
    this.upgradesView?.render(flashedUpgradeId);
  }

  updateSpellPanel(player) {
    if (!this.spellNameEl) return;
    const spell = player.currentSpell || {};
    const elements = player.spellSlot ? player.spellSlot.elements : (spell.elements || []);
    const tier = spell.tier ?? 0;
    this.spellNameEl.textContent = spell.name || (spell.id === 'fist' ? 'Mushti' : 'Agni Bana');
    const schoolColor = spell.school && ELEMENT_COLORS[spell.school] ? ELEMENT_COLORS[spell.school] : (spell.color || 0xE3B04B);
    const colorHex = `#${schoolColor.toString(16).padStart(6, '0')}`;
    this.spellNameEl.style.color = colorHex;

    if (this.spellTierEl) {
      this.spellTierEl.textContent = 'Astra';
      this.spellTierEl.style.display = tier === 3 ? 'inline-block' : 'none';
      this.spellTierEl.style.color = colorHex;
    }

    if (this.spellSideTagEl) {
      const side = spell.sideEffect;
      if (side && side.id) {
        const sideId = side.id.toUpperCase();
        const sideColors = { LAVA: { bg: '#C8431E', text: '#EFE6D2', border: '#E4572E' }, STEAM: { bg: '#EFE6D2', text: '#15172B', border: '#B9AE98' }, MUD: { bg: '#5c3a21', text: '#EFE6D2', border: '#7FA650' } };
        const cfg = sideColors[sideId] || { bg: '#1B1F3B', text: '#EFE6D2', border: '#B9AE98' };
        this.spellSideTagEl.textContent = sideId; this.spellSideTagEl.style.background = cfg.bg;
        this.spellSideTagEl.style.color = cfg.text; this.spellSideTagEl.style.border = `1px solid ${cfg.border}`;
        this.spellSideTagEl.style.display = 'inline-block';
      } else {
        this.spellSideTagEl.style.display = 'none';
      }
    }

    const elementsSig = Array.isArray(elements) ? elements.join(',') : '';
    const spellSig = `${spell.id || ''}|${elementsSig}`;
    if (spellSig !== this._lastSpellSignature) {
      this._lastSpellSignature = spellSig;
      if (!elements || elements.length === 0) {
        this.spellChipsEl.innerHTML = '';
      } else {
        this.spellChipsEl.innerHTML = elements.map((e) => {
          const color = ELEMENT_COLORS[e] ? `#${ELEMENT_COLORS[e].toString(16).padStart(6, '0')}` : '#888';
          const iconUrl = assetLoader.getSpellIconUrl(e);
          const icon = iconUrl ? `<img src="${iconUrl}" style="width:12px;height:12px;object-fit:contain;vertical-align:middle;" />` : elementIcon(e, 12);
          return `<span style="font-size:10px;font-weight:700;background:rgba(255,255,255,0.08);border:1px solid ${color};color:${color};padding:1px 6px;border-radius:4px;display:inline-flex;align-items:center;gap:3px;">${icon} ${ELEMENT_NAMES[e] || e}</span>`;
        }).join('');
      }
    }
  }

  updateHUD(player, aliveCountOrActors, isSafe, dt = 0.5) {
    const isList = Array.isArray(aliveCountOrActors);
    const aliveCount = isList ? aliveCountOrActors.length : aliveCountOrActors;
    if (this.aliveCountEl) this.aliveCountEl.textContent = aliveCount;
    if (this.leaderboard && isList) this.leaderboard.update(aliveCountOrActors, player, dt);
    if (this.topRightHUD) this.topRightHUD.update(player, isSafe, null, this.endlessManager);
    else if (this.zoneStatusEl) {
      this.zoneStatusEl.textContent = isSafe ? 'Safe' : 'STORM';
      this.zoneStatusEl.style.color = isSafe ? '#E3B04B' : '#C8431E';
    }
    const hpPct = Math.max(0, Math.min(100, (player.hp / player.maxHp) * 100));
    const isHpLow = hpPct <= 50 && hpPct > 25;
    const isHpCrit = hpPct <= 25;
    this.hpFillEl.style.width = `${hpPct}%`;
    this.hpFillEl.classList.toggle('hp-low', isHpLow);
    this.hpFillEl.classList.toggle('hp-critical', isHpCrit);
    this.hpTextEl.textContent = `${Math.ceil(player.hp)} / ${player.maxHp}`;
    this.hpTextEl.classList.toggle('hp-low', isHpLow);
    this.hpTextEl.classList.toggle('hp-critical', isHpCrit);
    const statusEl = this.hpFillEl.closest('#player-status');
    if (statusEl) statusEl.classList.toggle('hp-critical', isHpCrit);
    if (this.hud) this.hud.classList.toggle('hud-danger', isHpCrit);

    const currentLvlConfig = getLevelConfig(player.level, player.allowInfiniteLevels) || { xpReq: 0 };
    const nextLvlConfig = getLevelConfig(player.level + 1, player.allowInfiniteLevels) || { xpReq: 999999 };
    const range = Math.max(1, nextLvlConfig.xpReq - currentLvlConfig.xpReq);
    const progress = Math.max(0, player.xp - currentLvlConfig.xpReq);
    this.xpFillEl.style.width = `${Math.min(100, (progress / range) * 100)}%`;
    this.lvlTextEl.textContent = `Lv ${player.level} ${player.hero?.name || ''}`;

    this.updateSpellPanel(player);
    if (this.spellIndicator) this.spellIndicator.update(player);
    if (this.tapasIndicatorEl) this.tapasIndicatorEl.style.display = player.tapasActive ? 'inline-block' : 'none';
    if (this.spellPanelEl) this.spellPanelEl.classList.toggle('tapas-ready', !!player.tapasActive);

    if (this.dashBtn) {
      const isDashReady = (player.dashCooldownTimer || 0) <= 0;
      this.dashBtn.classList.toggle('ready', isDashReady);
    }

    if (this.castCdRing) {
      const cd = player.spellSlot ? player.spellSlot.getCooldownProgress() : Math.max(0, (player.shootCooldown || 0) / (player.currentSpell?.cooldown || 1));
      this.castCdRing.style.strokeDashoffset = `${188.5 * cd}`;
      this.castCdRing.style.stroke = cd > 0 ? '#E08A2E' : '#E3B04B';
    }
  }

  showLevelUp(player, level) {
    if (this.banners) this.banners.showLevelUp(level);
    if (player.spellSlot && (player.spellSlot.elements.length + this.pickFlow.pendingPicks) < 3) {
      this.pickFlow.pendingPicks++; this.pickFlow.elementPicker.pendingPicks = this.pickFlow.pendingPicks;
      if (!this.pickFlow.elementPicker.active && !this.pickFlow.elementPicker.timer) this.pickFlow.openNextElementPick(player);
    } else { this.showPerkCards(level, player); }
  }

  openNextElementPick(player) { this.pickFlow.openNextElementPick(player); }
  reset() { this.pickFlow?.reset(); }
  showPerkCards(level, player = null) { renderPerkSelection(this.perkOverlay, this.onPerkSelected, player, this.onLockMouse); }

  showEndGame(isVictory, place, player = null, finishedQuests = [], spellbookSummary = null, devCheated = false, campRes = null, endlessRes = null) {
    if (isVictory) this.sound?.playVictory?.();
    else this.sound?.playDefeat?.();
    this.pickFlow.reset();
    this.lastEndWasEndless = Boolean(endlessRes);
    showEndGameModal({
      meta: this.meta,
      endModal: this.endModal,
      endTitle: this.endTitle,
      endSubtitle: this.endSubtitle,
      rewardTrophy: this.rewardTrophy,
      rewardGold: this.rewardGold,
      modalPlayAgainBtn: this.modalPlayAgainBtn,
      modalLobbyBtn: this.modalLobbyBtn,
      campaignManager: this.campaignManager,
      onLockMouse: this.onLockMouse,
      isVictory, place, player, finishedQuests, spellbookSummary, devCheated, campRes, endlessRes
    });
  }
}
