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
    pickerWrapper.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:8px;pointer-events:auto;z-index:40;transform:translateY(40px);';

    const header = document.createElement('div');
    header.style.cssText = "font-family:'Yatra One',cursive,sans-serif;color:#f8fafc;font-size:14px;text-shadow:0 2px 4px #000;letter-spacing:1px;text-transform:uppercase;";
    const queueNotice = this.pendingPicks > 1 ? ` &bull; <span style="color:#E3B04B;">(+${this.pendingPicks - 1} QUEUED)</span>` : '';
    header.innerHTML = `SANKALPA - CHOOSE YOUR ELEMENT${queueNotice} &bull; <span id="picker-timer-text" style="color:#E3B04B;">${Math.ceil(initialDuration)}s</span>`;
    pickerWrapper.appendChild(header);

    const cardsRow = document.createElement('div');
    cardsRow.style.cssText = 'display:flex;gap:12px;';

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
        ? `<img src="${elemIconUrl}" style="width:30px;height:30px;object-fit:contain;" alt="${ELEMENT_NAMES[elem]}" />`
        : elementIcon(elem, 30);

      const card = document.createElement('div');
      card.className = 'element-pick-card dv-panel';
      card.style.cssText = `position:relative;width:150px;max-width:30vw;min-height:108px;background:rgba(27,31,59,0.95);border:2px solid ${colorHex};border-radius:12px;padding:10px 8px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;cursor:pointer;box-shadow:${isAuto ? `0 0 18px ${colorHex}66, 0 6px 20px rgba(0,0,0,0.6)` : '0 6px 20px rgba(0,0,0,0.6)'};transition:transform 0.15s,box-shadow 0.15s;text-align:center;user-select:none;color:${colorHex};`;
      card.innerHTML = `
        <div style="position:absolute;top:5px;left:6px;font-size:10px;font-weight:800;color:#94a3b8;background:rgba(13,16,32,0.85);border:1px solid rgba(227,176,75,0.35);border-radius:4px;padding:1px 5px;">${index + 1}</div>
        ${isAuto ? '<div style="position:absolute;top:5px;right:6px;font-size:9px;font-weight:800;color:#ffd166;background:rgba(227,176,75,0.2);border:1px solid #e3b04b;border-radius:4px;padding:1px 5px;">AUTO</div>' : ''}
        <div style="display:flex;align-items:center;justify-content:center;margin-top:4px;">${iconHtml}</div>
        <div style="font-size:14px;font-weight:700;color:${colorHex};">${ELEMENT_NAMES[elem]}</div>
        <div style="font-size:11px;font-weight:700;color:#f8fafc;line-height:1.2;">&rarr; <b>${previewText}</b></div>
        ${previewLore ? `<div style="font-size:9.5px;color:#a8b0c4;line-height:1.2;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">${previewLore}</div>` : ''}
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
