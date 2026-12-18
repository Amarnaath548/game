import { BIOMES } from '../config/constants.js';
import { LEVELS } from '../config/levels.js';
import { StaffChip } from './StaffChip.js';
import { startLobbyPreloader } from './LobbyPreloader.js';
import { LobbyHeroStage } from './LobbyHeroStage.js';

const HERO_IMG = { tapasvi: 'hero_tapasvi.webp', jala: 'hero_jala.webp', prithvi: 'hero_prithvi.webp', agni: 'hero_agni.png' };

export class LobbyShell {
  constructor(uiManager, campaignManager, meta) {
    this.ui = uiManager; this.campaign = campaignManager; this.meta = meta;
    this.toastTimer = null;

    const get = (id) => document.getElementById(id);
    this.stage = get('lobby-stage'); this.preloader = get('lobby-preloader');
    this.sheetOverlay = get('lobby-sheet-overlay'); this.sheetTitle = get('lobby-sheet-title');
    this.nextLevelNameEl = get('lobby-next-level-name'); this.nextMapThumb = get('lobby-next-map-thumb');
    this.nextPrefixEl = get('lobby-next-prefix');
    this.settingsPopover = get('settings-popover'); this.toastEl = get('lobby-toast');
    this.selectedMode = localStorage.getItem('divyastra_play_mode') || 'campaign';

    this.heroStage = new LobbyHeroStage(uiManager, meta, HERO_IMG, (msg) => this.showToast(msg));
    this.staffChip = new StaffChip(this.meta, () => this.openPanel('staves'));
    this.initScaling(); this.preloadImages(); this.bindEvents(); this.render();
  }

  get displayedHeroId() { return this.heroStage.displayedHeroId; }
  get lastUnlockedHeroId() { return this.heroStage.lastUnlockedHeroId; }

  initScaling() {
    const scale = () => {
      if (!this.stage) return;
      const s = Math.min(window.innerWidth / 1024, window.innerHeight / 572);
      this.stage.style.transform = `translate(-50%, -50%) scale(${s})`;
    };
    scale();
    window.addEventListener('resize', scale);
    window.addEventListener('orientationchange', scale);
  }

  preloadImages() {
    startLobbyPreloader(this.preloader, HERO_IMG, () => this.updateHeroDisplay());
  }

  bindEvents() {
    const gearBtn = document.getElementById('settings-gear-btn');
    if (gearBtn && this.settingsPopover) {
      gearBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.ui?.sound?.playUiClick?.();
        const isHidden = this.settingsPopover.style.display === 'none';
        this.settingsPopover.style.display = isHidden ? 'flex' : 'none';
      });
      document.getElementById('settings-close-btn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        this.ui?.sound?.playUiClick?.();
        this.settingsPopover.style.display = 'none';
      });
      document.addEventListener('click', (e) => {
        if (!this.settingsPopover.contains(e.target) && e.target !== gearBtn) this.settingsPopover.style.display = 'none';
      });
    }
    document.querySelectorAll('[data-panel]').forEach((btn) => {
      btn.addEventListener('click', () => this.openPanel(btn.dataset.panel));
      if (btn.getAttribute('role') === 'button') {
        btn.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            this.openPanel(btn.dataset.panel);
          }
        });
      }
    });
    document.getElementById('lobby-sheet-close')?.addEventListener('click', () => this.closePanel());
    if (this.sheetOverlay) {
      this.sheetOverlay.addEventListener('click', (e) => { if (e.target === this.sheetOverlay) this.closePanel(); });
    }
    document.getElementById('hero-cycle-prev')?.addEventListener('click', () => this.cycleHero(-1));
    document.getElementById('hero-cycle-next')?.addEventListener('click', () => this.cycleHero(1));
    if (this.heroStage.heroLockBadge) {
      this.heroStage.heroLockBadge.addEventListener('click', (e) => {
        e.stopPropagation();
        this.ui?.sound?.playUiClick?.();
        this.unlockCurrentHero();
      });
    }
    document.getElementById('lobby-staff-chip')?.addEventListener('click', () => {
      this.ui?.sound?.playUiClick?.();
    });
    document.querySelectorAll('.bottom-tab-btn').forEach((tab) => {
      if (tab.disabled || tab.classList.contains('is-soon')) return;
      tab.addEventListener('click', () => this.showToast('Coming soon'));
    });
    document.querySelectorAll('.mode-toggle-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectedMode = btn.dataset.mode === 'endless' ? 'endless' : 'campaign';
        localStorage.setItem('divyastra_play_mode', this.selectedMode);
        this.updateModeToggleUI();
        this.updateNextLevelDisplay();
      });
    });
    this.updateModeToggleUI();
  }

  updateModeToggleUI() {
    document.querySelectorAll('.mode-toggle-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mode === this.selectedMode);
    });
  }

  getUnlockedHeroes() { return this.heroStage.getUnlockedHeroes(); }
  getSelectedHeroId() { return this.heroStage.getSelectedHeroId(); }
  cycleHero(dir) { return this.heroStage.cycleHero(dir); }
  unlockCurrentHero() { return this.heroStage.unlockCurrentHero(); }
  syncHero(heroId) { return this.heroStage.syncHero(heroId); }
  updateHeroDisplay() { return this.heroStage.updateHeroDisplay(); }

  updateNextLevelDisplay() {
    if (!this.nextLevelNameEl) return;
    if (this.selectedMode === 'endless') {
      const best = this.ui?.endlessManager?.stats?.bestScore || 0;
      if (this.nextPrefixEl) this.nextPrefixEl.textContent = 'BEST:';
      this.nextLevelNameEl.textContent = `${best.toLocaleString()} PTS`;
      if (this.nextMapThumb) this.nextMapThumb.style.display = 'none';
      return;
    }
    if (this.nextPrefixEl) this.nextPrefixEl.textContent = 'NEXT:';
    if (this.nextMapThumb) this.nextMapThumb.style.display = 'block';
    let nextLvl = LEVELS[0];
    if (this.campaign) {
      const found = LEVELS.find((l) => this.campaign.isUnlocked(l.id) && this.campaign.getStars(l.id) < 3);
      if (found) nextLvl = found;
    }
    const biome = BIOMES[nextLvl.biome] || BIOMES.GRASS;
    this.nextLevelNameEl.textContent = biome.name.toUpperCase();
    if (this.nextMapThumb) this.nextMapThumb.src = `./lobby/map_${biome.id.toLowerCase()}.png`;
  }

  openPanel(panelKey) {
    this.ui?.sound?.playUiOpen?.();
    const titleMap = { heroes: 'HEROES', staves: 'STAVES', upgrades: 'UPGRADES', quests: 'DAILY QUESTS', spellbook: 'THE GRANTH', ranks: 'RANKS' };
    if (this.sheetTitle) this.sheetTitle.textContent = titleMap[panelKey] || 'MENU';
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
    document.getElementById(`tab-${panelKey}`)?.classList.add('active');
    if (this.sheetOverlay) this.sheetOverlay.style.display = 'flex';
    this.ui?.renderLobby();
  }

  closePanel() {
    this.ui?.sound?.playUiBack?.();
    if (this.sheetOverlay) this.sheetOverlay.style.display = 'none';
    this.syncHero(this.getSelectedHeroId());
    this.render();
  }

  showToast(msg) {
    if (!this.toastEl) return;
    this.toastEl.textContent = msg;
    this.toastEl.classList.add('show');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toastEl.classList.remove('show'), 1600);
  }

  stopHeroShowcase() {}
  startHeroShowcase() {}
  updateHeroesBadge() {
    const dot = document.getElementById('heroes-plaque-dot');
    if (!dot || !this.meta?.canLevelUpHero) return;
    const anyReady = this.getUnlockedHeroes().some((id) => {
      const check = this.meta.canLevelUpHero(id);
      return check.ready && check.afford;
    });
    dot.style.display = anyReady ? 'block' : 'none';
  }

  updateRanksBadge() {
    const dot = document.getElementById('ranks-badge');
    if (dot) dot.style.display = this.meta?.hasClaimableRanks?.() ? 'block' : 'none';
  }

  render() { this.updateHeroDisplay(); this.staffChip?.update(); this.updateNextLevelDisplay(); this.updateHeroesBadge(); this.updateRanksBadge(); }
}
