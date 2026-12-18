import { HEROES, VALID_HERO_IDS, DEFAULT_UNLOCKED_HEROES } from '../config/constants.js';
import { getHeroSrc } from './HeroImageTrim.js';

export class LobbyHeroStage {
  constructor(uiManager, meta, heroImages, showToast) {
    this.ui = uiManager;
    this.meta = meta;
    this.heroImages = heroImages;
    this.showToast = showToast;
    this.animTimer = null;
    this.metaFadeTimer = null;
    this.isAnimating = false;
    this.queuedDir = null;
    this.activeLayerIdx = 0;

    const get = (id) => document.getElementById(id);
    this.heroLayers = [get('lobby-hero-img-0'), get('lobby-hero-img-1')];
    this.heroLockBadge = get('lobby-hero-lock');
    this.heroMeta = get('lobby-hero-meta');
    this.heroName = get('lobby-hero-name');
    this.heroSchool = get('lobby-hero-school');

    this.displayedHeroId = this.getSelectedHeroId();
    this.lastUnlockedHeroId = this.displayedHeroId;
  }

  getUnlockedHeroes() {
    const saved = localStorage.getItem('magica_unlocked_heroes');
    const unlocked = (saved ? JSON.parse(saved) : DEFAULT_UNLOCKED_HEROES).filter((id) => VALID_HERO_IDS.includes(id));
    if (!unlocked.includes('tapasvi')) unlocked.push('tapasvi');
    return unlocked;
  }

  getSelectedHeroId() {
    const raw = localStorage.getItem('magica_selected_hero') || 'tapasvi';
    const unlocked = this.getUnlockedHeroes();
    return (VALID_HERO_IDS.includes(raw) && unlocked.includes(raw)) ? raw : unlocked[0];
  }

  async cycleHero(dir) {
    if (this.isAnimating) {
      this.queuedDir = dir;
      return;
    }
    let idx = HEROES.findIndex((h) => h.id === this.displayedHeroId);
    if (idx === -1) idx = 0;
    idx = (idx + dir + HEROES.length) % HEROES.length;
    const nextHero = HEROES[idx];
    const isUnlocked = this.getUnlockedHeroes().includes(nextHero.id);

    const heroFile = this.heroImages[nextHero.id] || this.heroImages.tapasvi;
    const heroSrc = getHeroSrc(nextHero.id, heroFile);
    const currentLayer = this.heroLayers[this.activeLayerIdx];
    const nextLayer = this.heroLayers[1 - this.activeLayerIdx];
    if (!currentLayer || !nextLayer) {
      this.displayedHeroId = nextHero.id;
      this.updateHeroDisplay();
      return;
    }

    nextLayer.src = heroSrc;
    try { await nextLayer.decode(); } catch (_) {}

    this.isAnimating = true;
    this.displayedHeroId = nextHero.id;
    if (isUnlocked) {
      localStorage.setItem('magica_selected_hero', nextHero.id);
      this.lastUnlockedHeroId = nextHero.id;
      this.ui?.onHeroChange?.(nextHero);
      this.ui?.heroSelectView?.render(nextHero.id);
    }
    if (this.heroLockBadge) this.heroLockBadge.style.display = isUnlocked ? 'none' : 'block';
    if (this.heroMeta) {
      this.heroMeta.classList.add('fading');
      clearTimeout(this.metaFadeTimer);
      this.metaFadeTimer = setTimeout(() => {
        if (this.heroName) {
          const lvl = this.meta?.getHeroLevel?.(nextHero.id) || 1;
          this.heroName.innerHTML = `${nextHero.name} <span class="lobby-hero-lvl">Lv ${lvl}</span>`;
        }
        if (this.heroSchool) this.heroSchool.textContent = nextHero.archetype || 'SEEKER';
        this.heroMeta.classList.remove('fading');
      }, 120);
    }

    const outClass = dir > 0 ? 'slide-out-left' : 'slide-out-right';
    const inClass = dir > 0 ? 'slide-in-right' : 'slide-in-left';
    currentLayer.className = `lobby-hero-img ${outClass}`;
    nextLayer.className = `lobby-hero-img ${inClass}${isUnlocked ? '' : ' locked-dim'}`;

    clearTimeout(this.animTimer);
    this.animTimer = setTimeout(() => {
      currentLayer.className = 'lobby-hero-img';
      nextLayer.className = `lobby-hero-img active${isUnlocked ? '' : ' locked-dim'}`;
      this.activeLayerIdx = 1 - this.activeLayerIdx;
      this.isAnimating = false;
      if (this.queuedDir !== null) {
        const queued = this.queuedDir;
        this.queuedDir = null;
        this.cycleHero(queued);
      }
    }, 220);
  }

  unlockCurrentHero() {
    const hero = HEROES.find((h) => h.id === this.displayedHeroId);
    if (!hero) return;
    if (this.meta.data.gold >= 150) {
      this.meta.data.gold -= 150;
      this.meta.save();
      const unlocked = this.getUnlockedHeroes();
      if (!unlocked.includes(hero.id)) unlocked.push(hero.id);
      localStorage.setItem('magica_unlocked_heroes', JSON.stringify(unlocked));
      localStorage.setItem('magica_selected_hero', hero.id);
      this.lastUnlockedHeroId = hero.id;
      this.ui?.renderLobby();
      this.ui?.onHeroChange?.(hero);
      this.updateHeroDisplay();
      this.showToast(`Unlocked ${hero.name}!`);
    } else {
      this.showToast('Need 150 Gold to unlock');
    }
  }

  syncHero(heroId) {
    const resolvedId = VALID_HERO_IDS.includes(heroId) ? heroId : this.getSelectedHeroId();
    clearTimeout(this.animTimer);
    clearTimeout(this.metaFadeTimer);
    this.animTimer = null;
    this.metaFadeTimer = null;
    this.isAnimating = false;
    this.queuedDir = null;
    this.heroMeta?.classList.remove('fading');
    this.heroLayers.forEach((layer) => {
      if (layer) layer.className = 'lobby-hero-img';
    });
    this.displayedHeroId = resolvedId;
    this.lastUnlockedHeroId = resolvedId;
    this.updateHeroDisplay();
  }

  updateHeroDisplay() {
    const hero = HEROES.find((h) => h.id === this.displayedHeroId) || HEROES[0];
    const isUnlocked = this.getUnlockedHeroes().includes(hero.id);
    const heroFile = this.heroImages[hero.id] || this.heroImages.tapasvi;
    const heroSrc = getHeroSrc(hero.id, heroFile);

    const activeLayer = this.heroLayers[this.activeLayerIdx];
    const hiddenLayer = this.heroLayers[1 - this.activeLayerIdx];
    if (activeLayer) {
      activeLayer.src = heroSrc;
      activeLayer.className = `lobby-hero-img active${isUnlocked ? '' : ' locked-dim'}`;
    }
    if (hiddenLayer) hiddenLayer.className = 'lobby-hero-img';
    if (this.heroLockBadge) this.heroLockBadge.style.display = isUnlocked ? 'none' : 'block';
    if (this.heroName) {
      const lvl = this.meta?.getHeroLevel?.(hero.id) || 1;
      this.heroName.innerHTML = `${hero.name} <span class="lobby-hero-lvl">Lv ${lvl}</span>`;
    }
    if (this.heroSchool) this.heroSchool.textContent = hero.archetype || 'SEEKER';
  }
}
