import { UPGRADES } from '../config/spellSchools.js';
import { ELEMENT_COLORS, ELEMENT_NAMES } from '../config/spellRegistry.js';
import { PALETTE } from '../config/palette.js';
import { elementEmblem, elementRuneRing } from './icons.js';
import { assetLoader } from '../core/AssetLoader.js';

const UPGRADE_DESCRIPTIONS = {
  JWALA: 'Arrow explodes in a small area',
  DAHA: 'Burning spreads to nearby rivals',
  PRAVAHA: 'Wide wave pushes everyone back',
  HIMKANA: 'Slows the target by 40%',
  PARVAT: 'Bigger rock that stuns 0.5s',
  KAVACHA: 'Stone shield blocks 30 damage'
};

export class UpgradePicker {
  constructor(overlayContainer, callbacks = {}) {
    this.container = overlayContainer;
    this.onMousePick = callbacks.onMousePick || null;
    this.onKeyPick = callbacks.onKeyPick || null;
    this.onPickSound = callbacks.onPickSound || null;
    this.timer = null;
    this.interval = null;
    this.timeLeft = 5.0;
    this.onPickCallback = null;
    this.active = false;
    this.school = null;
    this.currentUpgrades = [];

    this.initKeyboard();
  }

  initKeyboard() {
    window.addEventListener('keydown', (e) => {
      if (!this.active) return;
      if (e.code === 'Digit1' && this.currentUpgrades[0]) {
        this.choose(this.currentUpgrades[0].id);
        this.onKeyPick?.();
      } else if (e.code === 'Digit2' && this.currentUpgrades[1]) {
        this.choose(this.currentUpgrades[1].id);
        this.onKeyPick?.();
      }
    });
  }

  clearDelay() {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  show(school, onPick) {
    this.clearDelay();
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
    this.school = school;
    this.onPickCallback = onPick;
    this.active = true;
    this.timeLeft = 5.0;
    this.container.innerHTML = '';

    const upgradesMap = UPGRADES[school] || {};
    this.currentUpgrades = Object.values(upgradesMap);
    const autoUpgrade = this.currentUpgrades[Math.floor(Math.random() * this.currentUpgrades.length)] || null;
    const colorHex = `#${(ELEMENT_COLORS[school] || PALETTE.elements.JALA).toString(16).padStart(6, '0')}`;
    const schoolName = ELEMENT_NAMES[school] || school;

    const wrapper = document.createElement('div');
    wrapper.id = 'upgrade-picker-wrapper';

    const header = document.createElement('div');
    header.className = 'element-picker-title';
    header.innerHTML = `${schoolName} UPGRADE &bull; <span id="upgrade-timer-text" style="color:#E3B04B;">5s</span>`;
    wrapper.appendChild(header);

    const cardsRow = document.createElement('div');
    cardsRow.className = 'element-picker-row';

    this.currentUpgrades.forEach((upg, index) => {
      const desc = UPGRADE_DESCRIPTIONS[upg.id] || '';
      const isAuto = autoUpgrade && upg.id === autoUpgrade.id;
      const iconUrl = assetLoader.getSpellIconUrl(`${school}_${upg.id}`) || assetLoader.getSpellIconUrl(school);
      const iconHtml = iconUrl
        ? `<img src="${iconUrl}" alt="${upg.name}" />`
        : elementEmblem(school, 40);

      const card = document.createElement('div');
      card.className = 'element-pick-card upgrade-pick-card dv-panel';
      card.dataset.elem = school;
      card.innerHTML = `
        <div class="element-pick-name"><span style="border-bottom:2px solid ${colorHex};padding-bottom:1px;">${schoolName}</span></div>
        <div class="element-pick-key">${index + 1}</div>
        ${isAuto ? '<div class="element-pick-auto">AUTO</div>' : ''}
        <div class="element-pick-body">
          <div class="element-pick-icon">${elementRuneRing(54)}${iconHtml}</div>
          <div class="element-pick-preview">${upg.name}</div>
          ${desc ? `<div class="element-pick-divider"></div><div class="element-pick-lore upgrade-pick-desc">${desc}</div>` : ''}
        </div>
      `;
      card.addEventListener('click', (e) => {
        e.stopPropagation();
        this.choose(upg.id);
        this.onMousePick?.();
      });
      cardsRow.appendChild(card);
    });

    wrapper.appendChild(cardsRow);
    this.container.appendChild(wrapper);
    this.container.style.display = 'flex';

    const timerText = document.getElementById('upgrade-timer-text');
    this.interval = setInterval(() => {
      if (!this.active) {
        if (this.interval) { clearInterval(this.interval); this.interval = null; }
        return;
      }
      this.timeLeft -= 0.1;
      if (timerText) timerText.textContent = `${Math.max(0, Math.ceil(this.timeLeft))}s`;
      if (this.timeLeft <= 0) {
        if (this.interval) { clearInterval(this.interval); this.interval = null; }
        if (!this.active) return;
        this.choose(autoUpgrade ? autoUpgrade.id : null);
      }
    }, 100);
  }

  choose(upgradeId) {
    if (!this.active) return;
    this.active = false;
    if (this.interval) { clearInterval(this.interval); this.interval = null; }
    this.clearDelay();
    this.container.style.display = 'none';
    this.container.innerHTML = '';
    const cb = this.onPickCallback;
    this.onPickCallback = null;
    this.onPickSound?.();
    if (cb) cb(upgradeId);
  }

  hide() {
    this.active = false;
    if (this.interval) { clearInterval(this.interval); this.interval = null; }
    this.clearDelay();
    this.onPickCallback = null;
    this.container.style.display = 'none';
    this.container.innerHTML = '';
  }

  reset() {
    this.hide();
  }
}
