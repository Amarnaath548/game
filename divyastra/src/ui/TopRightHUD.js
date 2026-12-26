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
        <div class="badge badge-zone dv-panel" id="zone-badge"><span id="zone-status">Safe</span><span id="zone-sep">&bull;</span><span id="zone-countdown">0:25</span></div>
        <button id="hud-mute-btn" class="fs-btn hud-mute-btn" title="Toggle Sound">${iconSpeaker(14)}</button>
      </div>
    `;
    this.gemsEl = this.container.querySelector('#match-gems-count');
    this.killsEl = this.container.querySelector('#match-kills-count');
    this.zoneStatusEl = this.container.querySelector('#zone-status');
    this.zoneSepEl = this.container.querySelector('#zone-sep');
    this.zoneCountdownEl = this.container.querySelector('#zone-countdown');
    this.muteBtn = this.container.querySelector('#hud-mute-btn');
    this.lastGems = -1;
    this.lastKills = -1;
    this.lastSafe = null;
    this.lastShrinking = null;
    this.lastCountdownText = '';
  }

  update(player, isSafe, zoneSysParam = null, endlessMgr = null) {
    if (player) {
      const gems = player.gemsCollected || 0;
      if (this.lastGems !== gems) {
        if (this.gemsEl) {
          this.gemsEl.textContent = `${gems}`;
          this.gemsEl.classList.toggle('digits-3', gems >= 100);
        }
        this.lastGems = gems;
      }
      const kills = player.kills || 0;
      if (this.lastKills !== kills) {
        if (this.killsEl) {
          this.killsEl.textContent = `${kills}`;
          this.killsEl.classList.toggle('digits-3', kills >= 100);
        }
        this.lastKills = kills;
      }
    }

    const zSys = zoneSysParam || activeZoneSystem || (typeof window !== 'undefined' ? window.__zoneSys : null);
    const shrinking = !!(zSys && !zSys.isEndless && zSys.isShrinking());
    const fmtTime = (sec) => {
      const t = Math.max(0, Math.ceil(sec));
      return `${Math.floor(t / 60)}:${(t % 60).toString().padStart(2, '0')}`;
    };

    if (this.zoneStatusEl && (this.lastSafe !== isSafe || this.lastShrinking !== shrinking)) {
      const hideStatus = shrinking || !!(zSys?.isEndless && endlessMgr);
      this.zoneStatusEl.style.display = hideStatus ? 'none' : '';
      if (this.zoneSepEl) this.zoneSepEl.style.display = hideStatus ? 'none' : '';
      if (!hideStatus) {
        this.zoneStatusEl.textContent = isSafe ? 'Safe' : 'STORM';
        this.zoneStatusEl.style.color = isSafe ? '#E3B04B' : '#C8431E';
      }
      this.lastSafe = isSafe;
      this.lastShrinking = shrinking;
    }

    if (this.zoneCountdownEl && zSys) {
      let text = '';
      if (zSys.isEndless && endlessMgr) {
        text = `T${endlessMgr.currentTier} \u2022 ${formatEndlessTime(endlessMgr.elapsed)}`;
      } else if (shrinking) {
        const left = zSys.getPhaseTimeRemaining ? zSys.getPhaseTimeRemaining() : 0;
        text = `Shrink ${fmtTime(left)}`;
      } else {
        text = fmtTime(zSys.getTimeUntilNextShrink());
      }
      if (text !== this.lastCountdownText) {
        this.zoneCountdownEl.textContent = text;
        this.zoneCountdownEl.style.color = shrinking ? '#fbbf24' : '#ffffff';
        this.lastCountdownText = text;
      }
    }
  }

  reset() {
    this.lastGems = -1;
    this.lastKills = -1;
    this.lastSafe = null;
    this.lastShrinking = null;
    this.lastCountdownText = '';
    if (this.gemsEl) {
      this.gemsEl.textContent = '0';
      this.gemsEl.classList.remove('digits-3');
    }
    if (this.killsEl) {
      this.killsEl.textContent = '0';
      this.killsEl.classList.remove('digits-3');
    }
    if (this.zoneStatusEl) {
      this.zoneStatusEl.style.display = '';
      this.zoneStatusEl.textContent = 'Safe';
      this.zoneStatusEl.style.color = '#E3B04B';
    }
    if (this.zoneSepEl) this.zoneSepEl.style.display = '';
    if (this.zoneCountdownEl) {
      this.zoneCountdownEl.textContent = '0:25';
      this.zoneCountdownEl.style.color = '#ffffff';
    }
  }
}
