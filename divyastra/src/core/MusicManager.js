import { ASSET_PATHS } from '../config/assets.js';

export const MUSIC_BASE_SCALE = 0.35;
const CROSSFADE_SEC = 1.2;
const MATCH_WARMUP_DELAY_MS = 5000;

function toWebPath(path) {
  if (!path) return '';
  return path.startsWith('public/') ? `./${path.slice(7)}` : path;
}

/**
 * Manages looping background music tracks streamed via HTMLAudioElement
 * with crossfading, ducking, and tab-visibility pause.
 */
export class MusicManager {
  constructor(sound) {
    this.sound = sound;
    this.duckGain = null;
    this.tracks = new Map();
    this.currentSlot = null;
    this.currentKey = null;
    this.desiredKey = 'bgm_lobby';
    this.duckTimer = null;
    this._matchWarmupTimer = null;
    this._pausedByVisibility = false;

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => this._onVisibilityChange());
    }
  }

  _ensureDuckGain() {
    const ctx = this.sound?.ctx;
    if (!ctx || !this.sound.musicGain) return false;
    if (!this.duckGain) {
      this.duckGain = ctx.createGain();
      this.duckGain.gain.setValueAtTime(1.0, ctx.currentTime);
      this.duckGain.connect(this.sound.musicGain);
    }
    return true;
  }

  _getOrCreateTrack(key) {
    let entry = this.tracks.get(key);
    if (entry) return entry;

    const url = toWebPath(ASSET_PATHS[key]);
    if (!url || typeof Audio === 'undefined') return null;

    const el = new Audio();
    el.preload = 'none';
    el.loop = true;
    el.crossOrigin = 'anonymous';

    entry = {
      key,
      el,
      source: null,
      gain: null,
      fadeTimer: null,
      warmedUp: false,
      errored: false
    };

    el.addEventListener('error', () => {
      entry.errored = true;
      if (this.currentSlot === entry) {
        this.currentSlot = null;
        this.currentKey = null;
      }
    });

    el.src = url;
    this.tracks.set(key, entry);
    return entry;
  }

  _ensureTrackConnected(entry) {
    if (!entry || entry.errored || !this._ensureDuckGain()) return false;
    if (!entry.source) {
      const ctx = this.sound.ctx;
      try {
        entry.gain = ctx.createGain();
        entry.gain.gain.setValueAtTime(0.0001, ctx.currentTime);
        entry.gain.connect(this.duckGain);
        entry.source = ctx.createMediaElementSource(entry.el);
        entry.source.connect(entry.gain);
      } catch {
        entry.errored = true;
        return false;
      }
    }
    return true;
  }

  warmup(key) {
    const entry = this._getOrCreateTrack(key);
    if (!entry || entry.errored || entry.warmedUp) return;
    entry.warmedUp = true;
    entry.el.preload = 'auto';
    try {
      entry.el.load();
    } catch {}
  }

  _onVisibilityChange() {
    const ctx = this.sound?.ctx;
    if (!ctx) return;
    if (document.hidden) {
      if (ctx.state === 'running') ctx.suspend().catch(() => {});
      const el = this.currentSlot?.el;
      if (el && !el.paused) {
        el.pause();
        this._pausedByVisibility = true;
      }
    } else {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      if (this._pausedByVisibility) {
        this._pausedByVisibility = false;
        const slot = this.currentSlot;
        if (slot && !slot.errored) {
          slot.el.play().catch(() => {});
        }
      }
    }
  }

  onAudioReady() {
    if (!this._ensureDuckGain()) return;
    if (this.desiredKey) this.playTrack(this.desiredKey, 0.5);
  }

  playLobby(fadeSec = CROSSFADE_SEC) { this.playTrack('bgm_lobby', fadeSec); }
  playMatch(fadeSec = CROSSFADE_SEC) { this.playTrack('bgm_match', fadeSec); }
  playFinal(fadeSec = CROSSFADE_SEC) { this.playTrack('bgm_final', fadeSec); }

  playTrack(key, fadeSec = CROSSFADE_SEC) {
    this.desiredKey = key;
    if (!key || !this._ensureDuckGain()) return;

    const entry = this._getOrCreateTrack(key);
    if (!entry || entry.errored) return;
    if (this.currentKey === key && this.currentSlot) return;

    if (!this._ensureTrackConnected(entry)) return;

    const ctx = this.sound.ctx;
    const now = ctx.currentTime;
    const fade = Math.max(0.05, fadeSec);
    const hadPrev = Boolean(this.currentSlot);
    const isNewMatch = (key === 'bgm_match');

    if (this.currentSlot) {
      const resetLobby = isNewMatch && this.currentSlot.key === 'bgm_lobby';
      this._fadeOutSlot(this.currentSlot, fade, resetLobby);
      this.currentSlot = null;
    }

    if (isNewMatch) {
      clearTimeout(this._matchWarmupTimer);
      this._matchWarmupTimer = null;
      const lobby = this.tracks.get('bgm_lobby');
      if (lobby && lobby.el.paused) {
        try { lobby.el.currentTime = 0; } catch {}
      }
      this.warmup('bgm_final');
    } else if (key === 'bgm_lobby') {
      const match = this.tracks.get('bgm_match');
      if (!this._matchWarmupTimer && (!match || !match.warmedUp)) {
        this._matchWarmupTimer = setTimeout(() => {
          this._matchWarmupTimer = null;
          this.warmup('bgm_match');
        }, MATCH_WARMUP_DELAY_MS);
      }
    }

    if (entry.fadeTimer) {
      clearTimeout(entry.fadeTimer);
      entry.fadeTimer = null;
    }

    if (!entry.warmedUp) {
      entry.warmedUp = true;
      entry.el.preload = 'auto';
    }

    const fadeIn = hadPrev ? fade : Math.min(0.5, fade);
    const startGain = entry.el.paused ? 0.0001 : Math.max(0.0001, entry.gain.gain.value);
    try {
      entry.gain.gain.cancelScheduledValues(now);
      entry.gain.gain.setValueAtTime(startGain, now);
      entry.gain.gain.linearRampToValueAtTime(1.0, now + fadeIn);
    } catch {}

    this._pausedByVisibility = false;
    if (entry.el.paused) {
      entry.el.play().catch(() => {});
    }

    this.currentKey = key;
    this.currentSlot = entry;
  }

  _fadeOutSlot(slot, fadeSec, resetTime = false) {
    const ctx = this.sound.ctx;
    if (!ctx || !slot) return;
    if (slot.fadeTimer) {
      clearTimeout(slot.fadeTimer);
      slot.fadeTimer = null;
    }
    const now = ctx.currentTime;
    try {
      slot.gain.gain.cancelScheduledValues(now);
      slot.gain.gain.setValueAtTime(slot.gain.gain.value, now);
      slot.gain.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
    } catch {}
    slot.fadeTimer = setTimeout(() => {
      slot.fadeTimer = null;
      try { slot.el.pause(); } catch {}
      if (resetTime) {
        try { slot.el.currentTime = 0; } catch {}
      }
    }, (fadeSec + 0.05) * 1000);
  }

  duck(level = 0.4, durationSec = 1.5) {
    const ctx = this.sound?.ctx;
    if (!ctx || !this._ensureDuckGain()) return;
    const now = ctx.currentTime;
    try {
      this.duckGain.gain.cancelScheduledValues(now);
      this.duckGain.gain.setValueAtTime(this.duckGain.gain.value, now);
      this.duckGain.gain.linearRampToValueAtTime(level, now + 0.06);
    } catch {}

    clearTimeout(this.duckTimer);
    this.duckTimer = setTimeout(() => {
      if (!this.sound?.ctx || !this.duckGain) return;
      const t = this.sound.ctx.currentTime;
      try {
        this.duckGain.gain.cancelScheduledValues(t);
        this.duckGain.gain.setValueAtTime(this.duckGain.gain.value, t);
        this.duckGain.gain.linearRampToValueAtTime(1.0, t + 0.25);
      } catch {}
    }, durationSec * 1000);
  }

  stop(fadeSec = 0.4) {
    this.desiredKey = null;
    this.currentKey = null;
    this._pausedByVisibility = false;
    if (this.currentSlot) {
      this._fadeOutSlot(this.currentSlot, fadeSec, false);
      this.currentSlot = null;
    }
  }
}
