import { getPerkVisual, renderPerkIcon } from '../ui/perkIcons.js';

const PROJECTILE_TRAJECTORIES = ['LINEAR', 'SPREAD', 'LOBBED', 'WAVE'];
let activePerkTimer = null;

export const PERK_POOL = [
  {
    id: 'TWIN_CAST',
    title: 'Twin Cast',
    desc: '+1 Projectile per shot (-15% damage)',
    fits: (spell) => PROJECTILE_TRAJECTORIES.includes(spell?.trajectory)
  },
  {
    id: 'GIANT_ARCANA',
    title: 'Giant Arcana',
    desc: '+40% Projectile AoE & blast size',
    fits: () => true
  },
  {
    id: 'SNIPER_VELOCITY',
    title: 'Sniper Velocity',
    desc: '+35% Projectile speed & range',
    fits: (spell) => PROJECTILE_TRAJECTORIES.includes(spell?.trajectory)
  },
  {
    id: 'VAMPIRIC_SOUL',
    title: 'Vampiric Soul',
    desc: 'Heal for 20% of damage dealt',
    fits: () => true
  },
  {
    id: 'WINDWALKER',
    title: 'Windwalker',
    desc: '+20% Move Speed, -1s Dash CD',
    fits: () => true
  },
  {
    id: 'ARCANE_SHIELD',
    title: 'Arcane Shield',
    desc: 'Absorbs next incoming hit',
    fits: () => true
  },
  {
    id: 'EXECUTIONER',
    title: 'Executioner',
    desc: '+35% Damage to rivals below 40% HP',
    fits: () => true
  }
];

export const STACKABLE_PERK_POOL = [
  { id: 'ENDLESS_POWER', title: 'Arcane Surge', desc: '+10% Spell Damage (Stackable)', stackable: true },
  { id: 'ENDLESS_VITALITY', title: 'Prana Font', desc: '+60 Max HP & Heal 80 HP (Stackable)', stackable: true },
  { id: 'ENDLESS_HASTE', title: 'Swift Mantra', desc: '-8% Spell Cooldown (Stackable)', stackable: true },
  { id: 'ENDLESS_SWIFT', title: 'Vayu Stride', desc: '+8% Movement Speed (Stackable)', stackable: true },
  { id: 'ENDLESS_WISDOM', title: 'Rishi Insight', desc: '+15% XP Gain (Stackable)', stackable: true }
];

function clearPerkTimer() {
  if (activePerkTimer) {
    clearInterval(activePerkTimer);
    activePerkTimer = null;
  }
}

export function renderPerkSelection(container, onPick, player = null, onMousePick = null) {
  if (!container) return;
  clearPerkTimer();
  container.innerHTML = '';

  const spell = player?.currentSpell;
  const taken = player?.perks || [];
  const available = PERK_POOL.filter((perk) => {
    if (taken.includes(perk.id)) return false;
    if (typeof perk.fits === 'function' && !perk.fits(spell)) return false;
    return true;
  });

  const pool = available.length > 0 ? available : (player?.allowInfiniteLevels ? STACKABLE_PERK_POOL : []);
  if (pool.length === 0) {
    container.style.display = 'none';
    return;
  }

  const shuffled = [...pool].sort(() => 0.5 - Math.random()).slice(0, 3);
  const autoPerk = shuffled[Math.floor(Math.random() * shuffled.length)];
  const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
  let timeLeft = isTouch ? 7.0 : 5.0;
  let active = true;

  const wrapper = document.createElement('div');
  wrapper.id = 'perk-picker-wrapper';

  const header = document.createElement('div');
  header.className = 'element-picker-title';
  header.innerHTML = `CHOOSE A PERK &bull; <span id="perk-timer-text" style="color:#E3B04B;">${Math.ceil(timeLeft)}s</span>`;
  wrapper.appendChild(header);

  const cardsRow = document.createElement('div');
  cardsRow.className = 'element-picker-row perk-picker-row';

  const finish = (perk, isTrusted = false) => {
    if (!active) return;
    active = false;
    clearPerkTimer();
    container.style.display = 'none';
    container.innerHTML = '';
    if (onPick) onPick(perk);
    if (isTrusted) onMousePick?.();
  };

  shuffled.forEach((perk, idx) => {
    const visual = getPerkVisual(perk.id);
    const isLong = perk.title.length > 12;
    const isAuto = perk.id === autoPerk.id;

    const card = document.createElement('div');
    card.className = 'perk-card';
    card.dataset.perk = perk.id;
    card.style.setProperty('--perk-color', visual.color);
    card.style.setProperty('--perk-glow', visual.glow);
    card.innerHTML = `
      <div class="perk-pick-name${isLong ? ' is-long' : ''}">${perk.title}</div>
      <div class="element-pick-key">${idx + 1}</div>
      ${isAuto ? '<div class="element-pick-auto">AUTO</div>' : ''}
      <div class="element-pick-body perk-pick-body">
        <div class="perk-pick-icon">${renderPerkIcon(perk.id, 36)}</div>
        <div class="element-pick-lore perk-pick-desc">${perk.desc}</div>
      </div>
    `;
    card.addEventListener('click', (e) => {
      e.stopPropagation();
      finish(perk, e.isTrusted);
    });
    cardsRow.appendChild(card);
  });

  wrapper.appendChild(cardsRow);
  container.appendChild(wrapper);
  container.style.display = 'flex';

  const timerText = document.getElementById('perk-timer-text');
  activePerkTimer = setInterval(() => {
    if (!active || !wrapper.isConnected) {
      clearPerkTimer();
      return;
    }
    timeLeft -= 0.1;
    if (timerText) timerText.textContent = `${Math.max(0, Math.ceil(timeLeft))}s`;
    if (timeLeft <= 0) finish(autoPerk, false);
  }, 100);
}
