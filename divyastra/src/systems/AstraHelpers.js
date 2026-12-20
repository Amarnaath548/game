const QUALITY_SCALE = { LOW: 0.4, MEDIUM: 0.7, HIGH: 1.0 };

export function getAstraQualityScale(qualityTier) {
  return QUALITY_SCALE[(qualityTier || 'HIGH').toUpperCase()] ?? 1.0;
}

export class AstraVignette {
  constructor() {
    this.el = null;
    this.timer = 0;
    this.dur = 0.7;
    if (typeof document !== 'undefined') {
      let el = document.getElementById('astra-vignette');
      if (!el) {
        el = document.createElement('div');
        el.id = 'astra-vignette';
        el.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:8;opacity:0;display:none;transition:none;';
        document.body.appendChild(el);
      }
      this.el = el;
    }
  }

  trigger(colorHex, duration = 0.75) {
    if (!this.el) return;
    const r = (colorHex >> 16) & 255;
    const g = (colorHex >> 8) & 255;
    const b = colorHex & 255;
    this.el.style.background =
      `radial-gradient(circle at center, transparent 42%, rgba(${r},${g},${b},0.34) 82%, rgba(${r},${g},${b},0.62) 100%)`;
    this.el.style.display = 'block';
    this.el.style.opacity = '0.95';
    this.dur = Math.max(0.25, duration);
    this.timer = this.dur;
  }

  update(dt) {
    if (this.timer <= 0 || !this.el) return;
    this.timer = Math.max(0, this.timer - dt);
    if (this.timer <= 0) {
      this.el.style.display = 'none';
      return;
    }
    const p = this.timer / this.dur;
    this.el.style.opacity = (p > 0.7 ? 1.0 - (p - 0.7) * 0.4 : p / 0.7).toFixed(2);
  }

  reset() {
    this.timer = 0;
    if (this.el) this.el.style.display = 'none';
  }
}
