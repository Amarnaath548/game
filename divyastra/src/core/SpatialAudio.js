import { assetLoader } from './AssetLoader.js';

const FULL_DIST = 8;
const SILENT_DIST = 45;
const DIST_SPAN = SILENT_DIST - FULL_DIST; // 37
const MIN_GAIN = 0.04;
const PAN_RANGE = 25;
const LOWPASS_DIST = 25;
const LOWPASS_FREQ = 1800;
const THROTTLE_MS = 70;
const MAX_PER_FRAME = 8;

export class SpatialAudio {
  constructor(sound) {
    this.sound = sound;
    this.listenerX = 0;
    this.listenerZ = 0;
    this.listenerYaw = 0;
    this.lastPlayed = new Map();
    this.queue = [];
  }

  setListener(x, z, yaw = 0) {
    this.listenerX = x || 0;
    this.listenerZ = z || 0;
    this.listenerYaw = yaw || 0;
  }

  clear() {
    this.queue.length = 0;
  }

  playAt(key, x, z, opts = {}) {
    const sound = this.sound;
    if (!key || sound.muted || !sound.ctx || !sound.sfxGain) return;
    const dx = x - this.listenerX;
    const dz = z - this.listenerZ;
    const d = Math.hypot(dx, dz);
    if (d >= SILENT_DIST) return;

    const norm = Math.max(0, Math.min(1, 1 - (d - FULL_DIST) / DIST_SPAN));
    const distGain = Math.pow(norm, 1.5);
    if (distGain < MIN_GAIN) return;

    const cosY = Math.cos(this.listenerYaw);
    const sinY = Math.sin(this.listenerYaw);
    const dxRel = dx * cosY + dz * sinY;
    const pan = Math.max(-1, Math.min(1, dxRel / PAN_RANGE));
    const gainScale = opts.gain ?? 1.0;

    this.queue.push({ key, d, gain: distGain * gainScale, pan });
  }

  flush(now = performance.now()) {
    if (this.queue.length === 0) return;
    const items = this.queue;
    this.queue = [];

    if (items.length > 1) items.sort((a, b) => a.d - b.d);

    let played = 0;
    for (let i = 0; i < items.length && played < MAX_PER_FRAME; i++) {
      const item = items[i];
      const last = this.lastPlayed.get(item.key) || 0;
      if (now - last < THROTTLE_MS) continue;
      if (this._emit(item)) {
        this.lastPlayed.set(item.key, now);
        played++;
      }
    }
  }

  _emit({ key, d, gain, pan }) {
    const sound = this.sound;
    const ctx = sound.ctx;
    if (!ctx || sound.muted || !sound.sfxGain) return false;

    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(gain, ctx.currentTime);

    let tail = gainNode;
    if (d > LOWPASS_DIST && typeof ctx.createBiquadFilter === 'function') {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(LOWPASS_FREQ, ctx.currentTime);
      tail.connect(filter);
      tail = filter;
    }

    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(pan, ctx.currentTime);
      tail.connect(panner);
      tail = panner;
    }

    tail.connect(sound.sfxGain);

    const buffer = assetLoader.getAudioBuffer(key);
    if (buffer) {
      const slot = sound.getVoiceSlot();
      if (!slot) return false;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(gainNode);
      source.start();
      slot.release(buffer.duration);
      return true;
    }

    return this._emitSynth(key, gainNode);
  }

  _emitSynth(key, dest) {
    const synth = this.sound.synth;
    if (!synth) return false;
    if (key === 'cast_fire' || key === 'astra_cast') synth.playAgniCast(dest);
    else if (key === 'cast_water') synth.playJalaCast(dest);
    else if (key === 'cast_earth') synth.playPrithviCast(dest);
    else if (key === 'hit_fire' || key === 'explosion') synth.playImpact('F', dest);
    else if (key === 'hit_water') synth.playImpact('W', dest);
    else if (key === 'hit_earth') synth.playImpact('E', dest);
    else if (key === 'dash') synth.playDashWhoosh(dest);
    else return false;
    return true;
  }
}
