import { ELEMENTS, ELEMENT_NAMES, ELEMENT_COLORS, resolveSpell } from '../config/spellRegistry.js';
import { PALETTE } from '../config/palette.js';
import { elementIcon } from './icons.js';
import { assetLoader } from '../core/AssetLoader.js';

export class ElementPicker {
  constructor(overlayContainer, callbacks = {}) {
    this.container = overlayContainer;
    this.onMousePick = callbacks.onMousePick || null;
    this.onKeyPick = callbacks.onKeyPick || null;
    this.onPickSound = callbacks.onPickSound || null;
    this.timer = null;
    this.interval = null;
    this.timeLeft = 5;
    this.onPickCallback = null;
    this.active = false;
    this.pendingPicks = 0;

    this.initKeyboard();
  }

  initKeyboard() {
    window.addEventListener('keydown', (e) => {
      if (!this.active) return;
      if (e.code === 'Digit1') { this.choose('E'); this.onKeyPick?.(); }
      else if (e.code === 'Digit2') { this.choose('F'); this.onKeyPick?.(); }
      else if (e.code === 'Digit3') { this.choose('W'); this.onKeyPick?.(); }
    });
  }

  clearDelay() {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  show(player, onPick) {
    this.clearDelay();
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
    this.onPickCallback = onPick;
    this.active = true;
    const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
    const initialDuration = isTouch ? 7.0 : 5.0;
    this.timeLeft = initialDuration;
    this.container.innerHTML = '';

    const currentElems = player.spellSlot ? player.spellSlot.elements : [];
    const elements = [ELEMENTS.EARTH, ELEMENTS.FIRE, ELEMENTS.WATER];
    const autoElem = elements[Math.floor(Math.random() * elements.length)];

    const pickerWrapper = document.createElement('div');
    pickerWrapper.id = 'element-picker-wrapper';

    const header = document.createElement('div');
    header.className = 'element-picker-title';
    const queueNotice = this.pendingPicks > 1 ? ` &bull; <span style="color:#E3B04B;">(+${this.pendingPicks - 1} QUEUED)</span>` : '';
    header.innerHTML = `SANKALPA - CHOOSE YOUR ELEMENT${queueNotice} &bull; <span id="picker-timer-text" style="color:#E3B04B;">${Math.ceil(initialDuration)}s</span>`;
    pickerWrapper.appendChild(header);

    const cardsRow = document.createElement('div');
    cardsRow.className = 'element-picker-row';

    elements.forEach((elem, index) => {
      let previewText = '';
      let previewLore = '';
      if (currentElems.length === 1 && currentElems[0] === elem) {
        previewText = 'Upgrade Path';
        previewLore = 'Choose an upgrade next';
      } else {
        const nextSpell = resolveSpell([...currentElems, elem]);
        previewText = nextSpell ? nextSpell.name : 'Unknown';
        previewLore = (nextSpell && nextSpell.lore) ? nextSpell.lore : '';
      }
      const isAuto = elem === autoElem;
      const colorHex = `#${(ELEMENT_COLORS[elem] || PALETTE.elements.JALA).toString(16).padStart(6, '0')}`;
      const elemIconUrl = assetLoader.getSpellIconUrl(elem);
      const iconHtml = elemIconUrl
        ? `<img src="${elemIconUrl}" alt="${ELEMENT_NAMES[elem]}" />`
        : elementIcon(elem, 30);

      const card = document.createElement('div');
      card.className = 'element-pick-card dv-panel';
      card.dataset.elem = elem;
      card.style.color = colorHex;
      card.style.borderColor = colorHex;
      card.style.boxShadow = isAuto
        ? `0 0 18px ${colorHex}66, 0 6px 20px rgba(0,0,0,0.6)`
        : '0 6px 20px rgba(0,0,0,0.6)';
      card.innerHTML = `
        <div class="element-pick-key">${index + 1}</div>
        ${isAuto ? '<div class="element-pick-auto">AUTO</div>' : ''}
        <div class="element-pick-icon">${iconHtml}</div>
        <div class="element-pick-name" style="color:${colorHex};">${ELEMENT_NAMES[elem]}</div>
        <div class="element-pick-preview">&rarr; <b>${previewText}</b></div>
        ${previewLore ? `<div class="element-pick-lore">${previewLore}</div>` : ''}
      `;

      card.addEventListener('click', (e) => {
        e.stopPropagation();
        this.choose(elem);
        this.onMousePick?.();
      });
      cardsRow.appendChild(card);
    });

    pickerWrapper.appendChild(cardsRow);
    this.container.appendChild(pickerWrapper);
    this.container.style.display = 'flex';

    const timerText = document.getElementById('picker-timer-text');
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
        this.choose(autoElem);
      }
    }, 100);
  }

  choose(element) {
    if (!this.active) return;
    this.active = false;
    if (this.interval) { clearInterval(this.interval); this.interval = null; }
    this.clearDelay();
    this.container.style.display = 'none';
    this.container.innerHTML = '';
    const cb = this.onPickCallback;
    this.onPickCallback = null;
    this.onPickSound?.();
    if (cb) cb(element);
  }

  hide() {
    this.active = false;
    this.pendingPicks = 0;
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
