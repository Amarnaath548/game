import { HEROES, VALID_HERO_IDS, DEFAULT_UNLOCKED_HEROES, getHeroStats } from '../config/constants.js';
import { HERO_UNLOCK_COST } from '../config/economy.js';
import { iconGold, iconLock, iconCheck } from './icons.js';
import { loadAndTrimHero, getHeroSrc } from './HeroImageTrim.js';
import { getHeroLevelBonuses } from '../core/HeroLevels.js';

const HERO_PORTRAITS = {
  tapasvi: { file: 'hero_tapasvi.webp', hex: '#E3B04B', rgb: '227, 176, 75' },
  agni: { file: 'hero_agni.png', hex: '#E4572E', rgb: '228, 87, 46', trim: true },
  jala: { file: 'hero_jala.webp', hex: '#2FB5C9', rgb: '47, 181, 201' },
  prithvi: { file: 'hero_prithvi.webp', hex: '#7FA650', rgb: '127, 166, 80' }
};

export class HeroSelectView {
  constructor(container, meta, onHeroChange) {
    this.container = container;
    this.meta = meta;
    this.onHeroChange = onHeroChange;
  }

  render(selectedHeroId) {
    if (!this.container) return;
    this.container.innerHTML = '';

    const savedUnlocked = localStorage.getItem('magica_unlocked_heroes');
    const rawUnlocked = savedUnlocked ? JSON.parse(savedUnlocked) : DEFAULT_UNLOCKED_HEROES;
    const unlockedHeroes = rawUnlocked.filter((id) => VALID_HERO_IDS.includes(id));
    if (!unlockedHeroes.includes('tapasvi')) unlockedHeroes.push('tapasvi');

    const safeSelected = VALID_HERO_IDS.includes(selectedHeroId) ? selectedHeroId : 'tapasvi';

    HEROES.forEach((hero) => {
      const isSelected = hero.id === safeSelected;
      const isUnlocked = unlockedHeroes.includes(hero.id);
      const stats = getHeroStats(hero.id);
      const progress = isUnlocked && this.meta.getHeroProgress
        ? this.meta.getHeroProgress(hero.id)
        : null;
      const lvlBonuses = progress ? getHeroLevelBonuses(progress.level) : null;
      const displayHp = lvlBonuses ? Math.round(stats.maxHp * lvlBonuses.hpMult) : stats.maxHp;
      const dmgBonusPct = lvlBonuses ? Math.round((stats.damageMult * lvlBonuses.dmgMult - 1) * 100) : 0;
      const xpPct = progress
        ? (progress.isMax ? 100 : Math.min(100, Math.round((progress.xpIntoLevel / Math.max(1, progress.xpForNext)) * 100)))
        : 0;
      const lvlRibbonHtml = progress
        ? `<div class="hero-lvl-ribbon gm-ribbon gm-ribbon--sm">${progress.isMax ? 'MAX' : `Lv ${progress.level}`}</div>`
        : '';
      const xpBarHtml = progress
        ? `<div class="gm-bar hero-xp-bar"><div class="gm-bar-track"><div class="gm-bar-fill" style="width:${xpPct}%"></div></div><span class="gm-bar-text">${progress.isMax ? 'MAX' : `${progress.xpIntoLevel}/${progress.xpForNext}`}</span></div>`
        : '';
      const unlockCost = HERO_UNLOCK_COST[hero.id] ?? 0;
      const canAfford = this.meta.data.gold >= unlockCost;
      const styleInfo = HERO_PORTRAITS[hero.id] || HERO_PORTRAITS.tapasvi;
      const imgSrc = styleInfo.trim
        ? getHeroSrc(hero.id, styleInfo.file)
        : `./lobby/${styleInfo.file}`;

      const card = document.createElement('div');
      card.className = `hero-card gm-card ${isSelected ? 'selected' : ''} ${!isUnlocked ? 'locked' : ''}`;
      card.style.setProperty('--hero-color', styleInfo.hex);
      card.style.setProperty('--hero-rgb', styleInfo.rgb);

      const actionHtml = isSelected
        ? `<button type="button" class="hero-btn gm-btn gm-btn--gold hero-btn-selected" disabled>${iconCheck(14)}<span>SELECTED</span></button>`
        : isUnlocked
          ? `<button type="button" class="hero-btn gm-btn gm-btn--green hero-btn-select">SELECT</button>`
          : `<button type="button" class="hero-btn gm-btn gm-btn--stone hero-btn-unlock ${canAfford ? '' : 'unaffordable'}" ${canAfford ? '' : 'disabled'}>${iconLock(13)}<span>${unlockCost}</span>${iconGold(13)}</button>`;

      card.innerHTML = `
        <div class="hero-portrait-bg">
          <div class="hero-portrait-glow"></div>
          <img class="hero-portrait-img" src="${imgSrc}" alt="${hero.name}" draggable="false" />
        </div>
        ${lvlRibbonHtml}
        ${!isUnlocked ? `<div class="hero-lock-pill">${iconLock(13)}<span>${unlockCost}</span>${iconGold(12)}</div>` : ''}
        <div class="hero-card-fade">
          <div class="hero-name">${hero.name}</div>
          ${xpBarHtml}
          <div class="hero-perk-row">
            <span class="hero-elem-dot"></span>
            <span class="hero-perk-text">${stats.passive}</span>
          </div>
          <div class="hero-stats-row">
            <span>HP ${displayHp}</span>
            <span>SPD ${stats.speed}</span>
            <span>DASH ${stats.dashCd}s</span>
            ${dmgBonusPct > 0 ? `<span>DMG +${dmgBonusPct}%</span>` : ''}
          </div>
          ${!isUnlocked ? `<div class="hero-unlock-note">Unlock: ${unlockCost} Gold</div>` : ''}
          ${actionHtml}
        </div>
      `;

      if (styleInfo.trim) {
        const imgEl = card.querySelector('.hero-portrait-img');
        loadAndTrimHero(hero.id, styleInfo.file).then((trimmedUrl) => {
          if (imgEl && imgEl.isConnected && trimmedUrl) imgEl.src = trimmedUrl;
        });
      }

      card.addEventListener('click', (e) => {
        e.stopPropagation();
        if (isSelected) return;
        if (isUnlocked) {
          localStorage.setItem('magica_selected_hero', hero.id);
          this.render(hero.id);
          if (this.onHeroChange) this.onHeroChange(hero);
        } else if (this.meta.data.gold >= unlockCost) {
          this.meta.data.gold -= unlockCost;
          this.meta.save();
          unlockedHeroes.push(hero.id);
          localStorage.setItem('magica_unlocked_heroes', JSON.stringify(unlockedHeroes));
          localStorage.setItem('magica_selected_hero', hero.id);
          this.render(hero.id);
          if (this.onHeroChange) this.onHeroChange(hero);
        }
      });

      this.container.appendChild(card);
    });
  }
}
