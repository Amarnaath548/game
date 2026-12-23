import { activeZoneSystem } from '../systems/ZoneSystem.js';
import { formatEndlessTime } from '../config/endless.js';
import { iconSpeaker } from './icons.js';

export class TopRightHUD {
  constructor(containerEl = null) {
    this.container = containerEl || document.getElementById('top-right-hud');
    if (!this.container) {
      this.container = document.createElement('div');
      this.container.id = 'top-right-hud';
      const hud = document.getElementById('hud') || document.body;
      hud.appendChild(this.container);
    }
    this.container.innerHTML = `
      <div class="top-counters">
        <div class="top-counter-pill dv-panel" id="counter-gems">
          <img src="/hud/ic_gem.webp" class="counter-currency-img" alt="Gems" draggable="false" />
          <span id="match-gems-count" class="counter-num">0</span>
        </div>
        <div class="top-counter-pill dv-panel" id="counter-kills" title="Victories" aria-label="Victories">
          <img src="/hud/ic_skull.webp" class="counter-currency-img" alt="Victories" draggable="false" />
          <span id="match-kills-count" class="counter-num">0</span>
        </div>
      </div>
      <div class="top-subrow">
        <div class="badge badge-zone dv-panel" id="zone-badge"><span class="zone-prefix">ZONE: </span><span id="zone-status">Safe</span> &bull; <span id="zone-countdown" style="color:#E3B04B;"><span class="zone-cd-prefix">Next shrink </span>0:25</span></div>
        <button id="hud-mute-btn" class="fs-btn hud-mute-btn" title="Toggle Sound">${iconSpeaker(14)}</button>
      </div>
    `;
    this.gemsEl = this.container.querySelector('#match-gems-count');
    this.killsEl = this.container.querySelector('#match-kills-count');
    this.zoneStatusEl = this.container.querySelector('#zone-status');
    this.zoneCountdownEl = this.container.querySelector('#zone-countdown');
    this.muteBtn = this.container.querySelector('#hud-mute-btn');
    this.lastGems = -1;
    this.lastKills = -1;
    this.lastSafe = null;
    this.lastCountdownText = '';
  }

  update(player, isSafe, zoneSysParam = null, endlessMgr = null) {
    if (player) {
      const gems = player.gemsCollected || 0;
      if (this.lastGems !== gems) {
        if (this.gemsEl) this.gemsEl.textContent = `${gems}`;
        this.lastGems = gems;
      }
      const kills = player.kills || 0;
      if (this.lastKills !== kills) {
        if (this.killsEl) this.killsEl.textContent = `${kills}`;
        this.lastKills = kills;
      }
    }
    if (this.zoneStatusEl && this.lastSafe !== isSafe) {
      this.zoneStatusEl.textContent = isSafe ? 'Safe' : 'STORM';
      this.zoneStatusEl.style.color = isSafe ? '#E3B04B' : '#C8431E';
      this.lastSafe = isSafe;
    }

    const zSys = zoneSysParam || activeZoneSystem || (typeof window !== 'undefined' ? window.__zoneSys : null);
    if (this.zoneCountdownEl && zSys) {
      let text = '';
      let html = null;
      if (zSys.isEndless && endlessMgr) {
        text = `TIER ${endlessMgr.currentTier} \u2022 ${formatEndlessTime(endlessMgr.elapsed)}`;
      } else if (zSys.isShrinking()) {
        text = 'Shrinking...';
      } else {
        const t = Math.max(0, Math.ceil(zSys.getTimeUntilNextShrink()));
        const m = Math.floor(t / 60);
        const s = (t % 60).toString().padStart(2, '0');
        text = `Next shrink ${m}:${s}`;
        html = `<span class="zone-cd-prefix">Next shrink </span>${m}:${s}`;
      }
      if (text !== this.lastCountdownText) {
        if (html !== null) this.zoneCountdownEl.innerHTML = html;
        else this.zoneCountdownEl.textContent = text;
        this.lastCountdownText = text;
      }
    }
  }

  reset() {
    this.lastGems = -1;
    this.lastKills = -1;
    this.lastSafe = null;
    this.lastCountdownText = '';
    if (this.gemsEl) this.gemsEl.textContent = '0';
    if (this.killsEl) this.killsEl.textContent = '0';
    if (this.zoneCountdownEl) this.zoneCountdownEl.innerHTML = '<span class="zone-cd-prefix">Next shrink </span>0:25';
  }
}
