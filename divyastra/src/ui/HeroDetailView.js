import { getHeroStats } from '../config/constants.js';
import { HERO_MAX_LEVEL, HERO_UNLOCK_COST, HERO_BAR_MAX } from '../config/economy.js';
import { getHeroLevelBonuses } from '../core/HeroLevels.js';
import { iconGold } from './icons.js';
import { paintIcon } from './gameIcons.js';

export const HERO_PORTRAITS = {
  tapasvi: { file: 'hero_tapasvi.webp', hex: '#E3B04B', rgb: '227, 176, 75' },
  agni: { file: 'hero_agni.png', hex: '#E4572E', rgb: '228, 87, 46', trim: true },
  jala: { file: 'hero_jala.webp', hex: '#2FB5C9', rgb: '47, 181, 201' },
  prithvi: { file: 'hero_prithvi.webp', hex: '#7FA650', rgb: '127, 166, 80' }
};

function buildStatRow(label, baseRatio, bonusRatio, valueText) {
  const basePct = Math.max(6, Math.min(100, baseRatio * 100));
  const bonusPct = Math.max(0, Math.min(100 - basePct, bonusRatio * 100));
  const bonusHtml = bonusPct > 0
    ? `<div class="hd-stat-bonus" style="width:${bonusPct.toFixed(1)}%"></div>`
    : '';
  const valClass = valueText === '—' ? 'hd-stat-val hd-stat-val--dim' : 'hd-stat-val';
  return `
    <div class="hd-stat-row">
      <span class="hd-stat-label">${label}</span>
      <div class="hd-stat-track">
        <div class="hd-stat-base" style="width:${basePct.toFixed(1)}%"></div>
        ${bonusHtml}
      </div>
      <span class="${valClass}">${valueText}</span>
    </div>
  `;
}

function buildLevelUpButton(isUnlocked, lvlCheck) {
  if (!isUnlocked || lvlCheck.isMax) return '';
  if (lvlCheck.ready && lvlCheck.afford) {
    return `<button type="button" class="gm-btn gm-btn--green hd-lvlup-btn" data-action="levelup"><span>LEVEL UP</span>${iconGold(13)}<span>${lvlCheck.cost}</span></button>`;
  }
  if (!lvlCheck.ready) {
    return `<button type="button" class="gm-btn gm-btn--stone hd-lvlup-btn" disabled><span>Need XP</span></button>`;
  }
  return `<button type="button" class="gm-btn gm-btn--stone hd-lvlup-btn unaffordable" disabled><span>LEVEL UP</span>${iconGold(13)}<span>${lvlCheck.cost}</span></button>`;
}

export function renderHeroDetail(container, { hero, isSelected, isUnlocked, meta, onLevelUp, onSelect, onUnlock }) {
  const stats = getHeroStats(hero.id);
  const prog = meta.getHeroProgress(hero.id);
  const lvlBonuses = getHeroLevelBonuses(prog.level);
  const lvlCheck = meta.canLevelUpHero(hero.id);

  const xpPct = prog.isMax
    ? 100
    : Math.min(100, Math.round((prog.xpIntoLevel / Math.max(1, prog.xpForNext)) * 100));
  const xpText = prog.isMax ? 'MAX' : `${prog.xpIntoLevel} / ${prog.xpForNext} XP`;

  const baseHp = stats.maxHp;
  const totalHp = Math.round(baseHp * lvlBonuses.hpMult);
  const bonusHp = Math.max(0, totalHp - baseHp);
  const hpText = bonusHp > 0 ? `${baseHp} +${bonusHp}` : `${baseHp}`;

  const dashRatio = (HERO_BAR_MAX.dashMax - stats.dashCd) / (HERO_BAR_MAX.dashMax - HERO_BAR_MAX.dashMin);
  const cdReduction = Math.max(0, 1 - stats.cooldownMult);
  const cdPct = Math.round(cdReduction * 100);
  const cdText = cdPct > 0 ? `-${cdPct}%` : '—';
  const totalDmgMult = stats.damageMult * lvlBonuses.dmgMult;
  const dmgPct = Math.round((totalDmgMult - 1) * 100);
  const dmgText = dmgPct > 0 ? `+${dmgPct}%` : '—';
  const armorVal = Math.max(0, 1 - stats.damageTakenMult);
  const armorPct = Math.round(armorVal * 100);
  const armorText = armorPct > 0 ? `${armorPct}%` : '—';

  const statsHtml = [
    buildStatRow('HP', baseHp / HERO_BAR_MAX.hp, bonusHp / HERO_BAR_MAX.hp, hpText),
    buildStatRow('SPEED', stats.speed / HERO_BAR_MAX.speed, 0, stats.speed.toFixed(1)),
    buildStatRow('DASH', dashRatio, 0, `${stats.dashCd.toFixed(1)}s`),
    buildStatRow('COOLDOWN', cdReduction / HERO_BAR_MAX.cooldown, 0, cdText),
    buildStatRow('DAMAGE', stats.damageMult / HERO_BAR_MAX.damage, (totalDmgMult - stats.damageMult) / HERO_BAR_MAX.damage, dmgText),
    buildStatRow('ARMOR', armorVal / HERO_BAR_MAX.armor, 0, armorText)
  ].join('');

  const unlockCost = HERO_UNLOCK_COST[hero.id] ?? 0;
  const canAffordUnlock = (meta.data.gold || 0) >= unlockCost;
  const unlockBtnClass = canAffordUnlock ? 'gm-btn--green' : 'gm-btn--stone unaffordable';
  const bottomBtnHtml = isSelected
    ? `<button type="button" class="gm-btn gm-btn--gold hd-action-btn" disabled>${paintIcon('badgeCheck', 18)}<span>SELECTED</span></button>`
    : isUnlocked
      ? `<button type="button" class="gm-btn gm-btn--green hd-action-btn" data-action="select">SELECT</button>`
      : `<button type="button" class="gm-btn ${unlockBtnClass} hd-action-btn" data-action="unlock" ${canAffordUnlock ? '' : 'disabled'}>${paintIcon('lock', 13)}<span>UNLOCK ${unlockCost}</span>${iconGold(13)}</button>`;

  container.innerHTML = `
    <div class="hd-header">
      <div class="hd-name">${hero.name}</div>
      <div class="hd-archetype">${hero.archetype || 'SEEKER'}</div>
    </div>
    <div class="hd-passive">${stats.passive}</div>
    <div class="hd-level-row">
      <span class="hd-lvl-label">Lv ${prog.level} / ${HERO_MAX_LEVEL}</span>
      <div class="gm-bar hd-xp-bar">
        <div class="gm-bar-track"><div class="gm-bar-fill" style="width:${xpPct}%"></div></div>
        <span class="gm-bar-text">${xpText}</span>
      </div>
    </div>
    ${buildLevelUpButton(isUnlocked, lvlCheck)}
    <div class="hd-stats-list">${statsHtml}</div>
    <div class="hd-bottom-row">${bottomBtnHtml}</div>
  `;

  container.querySelector('[data-action="levelup"]')?.addEventListener('click', (e) => {
    e.stopPropagation();
    onLevelUp?.();
  });
  container.querySelector('[data-action="select"]')?.addEventListener('click', (e) => {
    e.stopPropagation();
    onSelect?.();
  });
  container.querySelector('[data-action="unlock"]')?.addEventListener('click', (e) => {
    e.stopPropagation();
    onUnlock?.();
  });
}
