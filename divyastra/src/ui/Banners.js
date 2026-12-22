export class BannerManager {
  constructor() {
    this.container = document.createElement('div');
    this.container.id = 'banner-layer';
    document.body.appendChild(this.container);

    this.killHistory = {};
    this.toastTimer = null;
    this.lastZoneSafe = null;
    this.levelUpState = { el: null, level: 0, fadeTimer: null, removeTimer: null };
  }

  onKill(killerName, isPlayer) {
    const now = Date.now();
    const history = this.killHistory[killerName] || { count: 0, lastTime: 0 };

    if (now - history.lastTime <= 4000) {
      history.count += 1;
    } else {
      history.count = 1;
    }
    history.lastTime = now;
    this.killHistory[killerName] = history;

    if (history.count >= 2) {
      let title = 'DOUBLE VICTORY!';
      if (history.count === 3) title = 'TRIPLE VICTORY!';
      else if (history.count === 4) title = 'ASTRA STORM!';
      else if (history.count >= 5) title = 'UNSTOPPABLE!';

      const sub = isPlayer ? 'You are on a streak!' : `${killerName} is ascendant!`;
      this.showKillBanner(title, sub, isPlayer);
      if (isPlayer) window.__sound?.playMultiKill?.();
    }
  }

  showKillBanner(title, subtitle, isPlayer) {
    const el = document.createElement('div');
    el.className = `kill-banner ${isPlayer ? 'player-banner' : 'bot-banner'}`;
    el.innerHTML = `
      <div class="banner-title">${title}</div>
      <div class="banner-sub">${subtitle}</div>
    `;
    this.container.appendChild(el);

    // Auto remove after 2.2s
    setTimeout(() => {
      el.classList.add('banner-fade');
      setTimeout(() => el.remove(), 400);
    }, 1800);
  }

  _clearLevelUpTimers() {
    clearTimeout(this.levelUpState.fadeTimer);
    clearTimeout(this.levelUpState.removeTimer);
    this.levelUpState.fadeTimer = null;
    this.levelUpState.removeTimer = null;
  }

  showLevelUp(level) {
    this._clearLevelUpTimers();
    const state = this.levelUpState;
    state.level = Math.max(state.level || 0, level);

    if (!state.el || !state.el.isConnected) {
      const wrap = document.createElement('div');
      wrap.id = 'level-up-toast';
      wrap.innerHTML = `
        <div class="level-up-banner dv-panel">
          <span class="banner-title">LEVEL UP!</span>
          <span class="banner-sub">Lv ${state.level}</span>
        </div>
      `;
      const hud = document.getElementById('hud');
      (hud || document.body).appendChild(wrap);
      hud?.classList.add('has-level-up-toast');
      state.el = wrap;
    } else {
      const banner = state.el.querySelector('.level-up-banner');
      const sub = state.el.querySelector('.banner-sub');
      if (sub) sub.textContent = `Lv ${state.level}`;
      if (banner) {
        banner.classList.remove('banner-fade');
        banner.style.animation = 'none';
        void banner.offsetWidth;
        banner.style.animation = '';
      }
      document.getElementById('hud')?.classList.add('has-level-up-toast');
    }

    state.fadeTimer = setTimeout(() => {
      state.el?.querySelector('.level-up-banner')?.classList.add('banner-fade');
      state.removeTimer = setTimeout(() => {
        state.el?.remove();
        document.getElementById('hud')?.classList.remove('has-level-up-toast');
        state.el = null;
        state.level = 0;
        state.fadeTimer = null;
        state.removeTimer = null;
      }, 400);
    }, 1500);
  }

  checkZoneStatus(isSafe) {
    if (this.lastZoneSafe === null) {
      this.lastZoneSafe = isSafe;
      return;
    }
    if (this.lastZoneSafe !== isSafe) {
      this.lastZoneSafe = isSafe;
      this.showZoneToast(isSafe);
    }
  }

  showZoneToast(isSafe) {
    const existing = document.getElementById('zone-toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.id = 'zone-toast';
    toast.className = isSafe ? 'toast-safe' : 'toast-danger';
    toast.textContent = isSafe ? 'SAFE ZONE: Inside Boundary' : 'STORM WARNING: Return to Zone!';
    document.body.appendChild(toast);

    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      toast.classList.add('toast-fade');
      setTimeout(() => toast.remove(), 400);
    }, 1800);
  }

  showMatchStartBanner(levelName, difficultyName) {
    const el = document.createElement('div');
    el.className = 'match-start-banner dv-panel';
    el.innerHTML = `
      <div class="banner-title" style="font-family:'Yatra One',cursive,sans-serif;font-size:18px;color:#E3B04B;letter-spacing:1px;text-shadow:0 0 12px rgba(227,176,75,0.6);">${levelName}</div>
      <div class="banner-sub" style="font-size:11px;font-weight:700;color:#e2e8f0;text-transform:uppercase;letter-spacing:1px;">Difficulty: ${difficultyName}</div>
    `;
    this.container.appendChild(el);
    setTimeout(() => {
      el.classList.add('banner-fade');
      setTimeout(() => el.remove(), 400);
    }, 2600);
  }

  reset() {
    this.killHistory = {};
    this.lastZoneSafe = null;
    this.container.innerHTML = '';
    this._clearLevelUpTimers();
    this.levelUpState.el?.remove();
    document.getElementById('hud')?.classList.remove('has-level-up-toast');
    this.levelUpState.el = null;
    this.levelUpState.level = 0;
  }
}

