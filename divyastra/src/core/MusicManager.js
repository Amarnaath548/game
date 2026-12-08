import { assetLoader } from './AssetLoader.js';

export const MUSIC_BASE_SCALE = 0.35;
const CROSSFADE_SEC = 1.2;

/**
 * Manages looping background music tracks with crossfading, ducking, and tab-visibility pause.
 */
export class MusicManager {
  constructor(sound) {
    this.sound = sound;
    this.duckGain = null;
    this.currentSlot = null;
    this.currentKey = null;
    this.desiredKey = 'bgm_lobby';
    this.duckTimer = null;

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

  _onVisibilityChange() {
    const ctx = this.sound?.ctx;
    if (!ctx) return;
    if (document.hidden) {
      if (ctx.state === 'running') ctx.suspend().catch(() => {});
    } else if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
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
    const buffer = assetLoader.getAudioBuffer(key);
    if (!buffer) return;
    if (this.currentKey === key && this.currentSlot) return;

    const ctx = this.sound.ctx;
    const now = ctx.currentTime;
    const fade = Math.max(0.05, fadeSec);
    const hadPrev = Boolean(this.currentSlot);

    if (this.currentSlot) {
      this._fadeOutSlot(this.currentSlot, fade);
      this.currentSlot = null;
    }

    const trackGain = ctx.createGain();
    trackGain.gain.setValueAtTime(0.0001, now);
    trackGain.gain.linearRampToValueAtTime(1.0, now + (hadPrev ? fade : Math.min(0.5, fade)));
    trackGain.connect(this.duckGain);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(trackGain);
    source.start(now);

    this.currentKey = key;
    this.currentSlot = { key, source, gain: trackGain, fadeTimer: null };
  }

  _fadeOutSlot(slot, fadeSec) {
    const ctx = this.sound.ctx;
    if (!ctx || !slot) return;
    const now = ctx.currentTime;
    try {
      slot.gain.gain.cancelScheduledValues(now);
      slot.gain.gain.setValueAtTime(slot.gain.gain.value, now);
      slot.gain.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
    } catch {}
    slot.fadeTimer = setTimeout(() => {
      try { slot.source.stop(); } catch {}
      try { slot.source.disconnect(); slot.gain.disconnect(); } catch {}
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
    if (this.currentSlot) {
      this._fadeOutSlot(this.currentSlot, fadeSec);
      this.currentSlot = null;
    }
  }
}
