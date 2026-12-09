import { HEROES, VALID_HERO_IDS, DEFAULT_UNLOCKED_HEROES } from '../config/constants.js';
import { HERO_UNLOCK_COST } from '../config/economy.js';
import { iconGold } from './icons.js';
import { paintIcon } from './gameIcons.js';
import { loadAndTrimHero, getHeroSrc } from './HeroImageTrim.js';
import { HERO_PORTRAITS, renderHeroDetail } from './HeroDetailView.js';

export class HeroSelectView {
  constructor(container, meta, onHeroChange) {
    this.container = container;
    this.meta = meta;
    this.onHeroChange = onHeroChange;
    this.focusedHeroId = null;
  }

  getUnlockedHeroes() {
    const savedUnlocked = localStorage.getItem('magica_unlocked_heroes');
    const rawUnlocked = savedUnlocked ? JSON.parse(savedUnlocked) : DEFAULT_UNLOCKED_HEROES;
    const unlocked = rawUnlocked.filter((id) => VALID_HERO_IDS.includes(id));
    if (!unlocked.includes('tapasvi')) unlocked.push('tapasvi');
    return unlocked;
  }

  render(selectedHeroId) {
    if (!this.container) return;
    const unlockedHeroes = this.getUnlockedHeroes();
    const safeSelected = VALID_HERO_IDS.includes(selectedHeroId) ? selectedHeroId : 'tapasvi';
    if (!this.focusedHeroId || !VALID_HERO_IDS.includes(this.focusedHeroId)) {
      this.focusedHeroId = safeSelected;
    }

    const focusedHero = HEROES.find((h) => h.id === this.focusedHeroId) || HEROES[0];
    const focusedStyle = HERO_PORTRAITS[focusedHero.id] || HERO_PORTRAITS.tapasvi;
    const focusedUnlocked = unlockedHeroes.includes(focusedHero.id);
    const focusedSelected = focusedHero.id === safeSelected;
    const focusedSrc = focusedStyle.trim
      ? getHeroSrc(focusedHero.id, focusedStyle.file)
      : `./lobby/${focusedStyle.file}`;

    this.container.className = 'heroes-layout';
    this.container.innerHTML = `
      <div class="heroes-left-col" id="heroes-left-col"></div>
      <div class="heroes-center-col ${focusedUnlocked ? '' : 'locked'}" style="--hero-color:${focusedStyle.hex};--hero-rgb:${focusedStyle.rgb};">
        <div class="hc-glow"></div>
        <img class="hc-portrait" src="${focusedSrc}" alt="${focusedHero.name}" draggable="false" />
      </div>
      <div class="heroes-right-col gm-card" id="heroes-right-col"></div>
    `;

    if (focusedStyle.trim) {
      const centerImg = this.container.querySelector('.hc-portrait');
      loadAndTrimHero(focusedHero.id, focusedStyle.file).then((url) => {
        if (centerImg && centerImg.isConnected && url) centerImg.src = url;
      });
    }

    const leftCol = this.container.querySelector('#heroes-left-col');
    HEROES.forEach((hero) => {
      const isUnlocked = unlockedHeroes.includes(hero.id);
      const isFocused = hero.id === focusedHero.id;
      const isEquipped = hero.id === safeSelected;
      const styleInfo = HERO_PORTRAITS[hero.id] || HERO_PORTRAITS.tapasvi;
      const imgSrc = styleInfo.trim
        ? getHeroSrc(hero.id, styleInfo.file)
        : `./lobby/${styleInfo.file}`;
      const prog = this.meta.getHeroProgress(hero.id);
      const lvlCheck = isUnlocked ? this.meta.canLevelUpHero?.(hero.id) : null;
      const canLvlUp = Boolean(lvlCheck?.ready && lvlCheck?.afford);
      const unlockCost = HERO_UNLOCK_COST[hero.id] ?? 0;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `hero-med-btn ${isFocused ? 'focused' : ''} ${isEquipped ? 'equipped' : ''} ${!isUnlocked ? 'locked' : ''}`;
      btn.style.setProperty('--hero-color', styleInfo.hex);
      btn.style.setProperty('--hero-rgb', styleInfo.rgb);
      const topRightBadge = !isUnlocked
        ? `<span class="hero-med-lock">${paintIcon('lock', 10)}<span>${unlockCost}</span>${iconGold(10)}</span>`
        : canLvlUp
          ? `<span style="position:absolute;top:-2px;right:-2px;z-index:5;pointer-events:none;">${paintIcon('badgeNew', 16)}</span>`
          : isEquipped
            ? `<span style="position:absolute;top:-2px;right:-2px;z-index:5;pointer-events:none;">${paintIcon('badgeCheck', 18)}</span>`
            : '';
      btn.innerHTML = `
        <div class="hero-med-circle gm-medallion">
          <img class="hero-med-img" src="${imgSrc}" alt="${hero.name}" draggable="false" />
        </div>
        <span class="hero-med-lvl gm-ribbon gm-ribbon--sm">${prog.isMax ? 'MAX' : `Lv ${prog.level}`}</span>
        ${topRightBadge}
      `;

      if (styleInfo.trim) {
        const imgEl = btn.querySelector('.hero-med-img');
        loadAndTrimHero(hero.id, styleInfo.file).then((url) => {
          if (imgEl && imgEl.isConnected && url) imgEl.src = url;
        });
      }

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.focusedHeroId === hero.id) return;
        this.focusedHeroId = hero.id;
        this.render(safeSelected);
      });

      leftCol.appendChild(btn);
    });

    const rightCol = this.container.querySelector('#heroes-right-col');
    renderHeroDetail(rightCol, {
      hero: focusedHero,
      isSelected: focusedSelected,
      isUnlocked: focusedUnlocked,
      meta: this.meta,
      onLevelUp: () => {
        if (this.meta.levelUpHero(focusedHero.id)) {
          this.render(safeSelected);
          if (this.onHeroChange) this.onHeroChange(focusedHero);
        }
      },
      onSelect: () => {
        if (!focusedUnlocked) return;
        localStorage.setItem('magica_selected_hero', focusedHero.id);
        this.render(focusedHero.id);
        if (this.onHeroChange) this.onHeroChange(focusedHero);
      },
      onUnlock: () => {
        const cost = HERO_UNLOCK_COST[focusedHero.id] ?? 0;
        if (focusedUnlocked || (this.meta.data.gold || 0) < cost) return;
        this.meta.data.gold -= cost;
        this.meta.save();
        unlockedHeroes.push(focusedHero.id);
        localStorage.setItem('magica_unlocked_heroes', JSON.stringify(unlockedHeroes));
        localStorage.setItem('magica_selected_hero', focusedHero.id);
        this.render(focusedHero.id);
        if (this.onHeroChange) this.onHeroChange(focusedHero);
      }
    });
  }
}
