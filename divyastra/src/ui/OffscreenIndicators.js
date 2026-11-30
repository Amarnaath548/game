import * as THREE from 'three';

const MAX_RANGE = 45;
const MAX_RANGE_SQ = MAX_RANGE * MAX_RANGE;
const POOL_SIZE = 4;
const UPDATE_INTERVAL = 1 / 30;
const LERP_FACTOR = 0.35;
const RAD_TO_DEG = 180 / Math.PI;

export class OffscreenIndicators {
  constructor(hudEl = document.getElementById('hud')) {
    this.hudEl = hudEl;
    this._camPos = new THREE.Vector3();
    this._ndcPos = new THREE.Vector3();
    this._nearest = Array.from({ length: POOL_SIZE }, () => ({ bot: null, distSq: Infinity }));
    this._timer = 0;
    this._arcTimer = 0;
    this._arcEl = null;
    this._slots = [];
    this._initPool();
  }

  _initPool() {
    if (!this.hudEl) return;
    for (let i = 0; i < POOL_SIZE; i++) {
      const root = document.createElement('div');
      root.className = 'offscreen-arrow';
      const wrap = document.createElement('div');
      wrap.className = 'offscreen-chevron-wrap';
      const chev = document.createElement('div');
      chev.className = 'offscreen-chevron';
      const distEl = document.createElement('div');
      distEl.className = 'offscreen-dist';
      wrap.appendChild(chev);
      root.appendChild(wrap);
      root.appendChild(distEl);
      this.hudEl.appendChild(root);
      this._slots.push({ root, chev, distEl, visible: false, x: 0, y: 0, close: false });
    }
    this._arcEl = document.createElement('div');
    this._arcEl.className = 'damage-arc';
    this.hudEl.appendChild(this._arcEl);
  }

  hideAll() {
    for (let i = 0; i < this._slots.length; i++) {
      const s = this._slots[i];
      if (s.visible) {
        s.visible = false;
        s.root.style.display = 'none';
      }
    }
    this._timer = 0;
  }

  flashDamageArc(attacker, camera) {
    if (!this._arcEl || !attacker || attacker.x === undefined || !camera) return;
    this._camPos.set(attacker.x, 1.2, attacker.z).applyMatrix4(camera.matrixWorldInverse);
    let cx = this._camPos.x, cy = -this._camPos.y;
    if (Math.abs(cx) < 1e-4 && Math.abs(cy) < 1e-4) { cx = 0; cy = 1; }
    const deg = Math.atan2(cy, cx) * RAD_TO_DEG + 90;
    this._arcEl.style.transform = `translate(-50%, -50%) rotate(${deg.toFixed(1)}deg)`;
    this._arcEl.style.display = 'block';
    this._arcEl.style.opacity = '1';
    this._arcTimer = 0.4;
  }

  _stepArc(dt) {
    if (this._arcTimer <= 0 || !this._arcEl) return;
    this._arcTimer -= dt;
    if (this._arcTimer <= 0) {
      this._arcTimer = 0;
      this._arcEl.style.display = 'none';
    } else {
      this._arcEl.style.opacity = (this._arcTimer / 0.4).toFixed(2);
    }
  }

  update(dt, isChase, player, bots, camera) {
    this._stepArc(dt);
    if (!isChase || !player || player.isDead || !camera) {
      this.hideAll();
      return;
    }
    this._timer += dt;
    if (this._timer < UPDATE_INTERVAL) return;
    this._timer = 0;

    for (let i = 0; i < POOL_SIZE; i++) {
      this._nearest[i].bot = null;
      this._nearest[i].distSq = Infinity;
    }
    for (let i = 0; i < bots.length; i++) {
      const bot = bots[i];
      if (!bot || bot.isDead) continue;
      const dx = bot.x - player.x;
      const dz = bot.z - player.z;
      const dSq = dx * dx + dz * dz;
      if (dSq > MAX_RANGE_SQ || dSq >= this._nearest[POOL_SIZE - 1].distSq) continue;
      let ins = POOL_SIZE - 1;
      while (ins > 0 && dSq < this._nearest[ins - 1].distSq) {
        this._nearest[ins].bot = this._nearest[ins - 1].bot;
        this._nearest[ins].distSq = this._nearest[ins - 1].distSq;
        ins--;
      }
      this._nearest[ins].bot = bot;
      this._nearest[ins].distSq = dSq;
    }

    const vw = window.innerWidth, vh = window.innerHeight;
    const cx0 = vw * 0.5, cy0 = vh * 0.5;
    const minX = Math.min(200, vw * 0.45), maxX = Math.max(minX + 10, vw - 90);
    const minY = Math.min(70, vh * 0.45), maxY = Math.max(minY + 10, vh - 120);
    let slotIdx = 0;

    for (let i = 0; i < POOL_SIZE; i++) {
      const entry = this._nearest[i];
      if (!entry.bot) break;
      const bot = entry.bot;
      this._camPos.set(bot.x, 1.2, bot.z).applyMatrix4(camera.matrixWorldInverse);
      this._ndcPos.set(bot.x, 1.2, bot.z).project(camera);
      if (this._camPos.z < 0 && Math.abs(this._ndcPos.x) < 0.92 && Math.abs(this._ndcPos.y) < 0.9) continue;

      let dx = this._camPos.x, dy = -this._camPos.y;
      if (Math.abs(dx) < 1e-4 && Math.abs(dy) < 1e-4) { dx = 0; dy = 1; }
      const tx = dx > 1e-6 ? (maxX - cx0) / dx : dx < -1e-6 ? (minX - cx0) / dx : Infinity;
      const ty = dy > 1e-6 ? (maxY - cy0) / dy : dy < -1e-6 ? (minY - cy0) / dy : Infinity;
      const t = Math.min(tx, ty);
      const px = cx0 + t * dx, py = cy0 + t * dy;

      const slot = this._slots[slotIdx++];
      if (!slot.visible) {
        slot.x = px; slot.y = py; slot.visible = true;
        slot.root.style.display = 'flex';
      } else {
        slot.x += (px - slot.x) * LERP_FACTOR;
        slot.y += (py - slot.y) * LERP_FACTOR;
      }

      const dist = Math.sqrt(entry.distSq);
      const opacity = Math.max(0.35, Math.min(1, 1 - (dist - 12) / 33));
      const deg = Math.atan2(dy, dx) * RAD_TO_DEG + 90;
      const isClose = dist < 14;
      slot.root.style.left = `${slot.x.toFixed(1)}px`;
      slot.root.style.top = `${slot.y.toFixed(1)}px`;
      slot.root.style.opacity = opacity.toFixed(2);
      slot.chev.style.transform = `rotate(${deg.toFixed(1)}deg)`;
      slot.distEl.textContent = `${Math.round(dist)}m`;
      if (isClose !== slot.close) {
        slot.close = isClose;
        slot.root.classList.toggle('is-close', isClose);
      }
    }

    for (let i = slotIdx; i < POOL_SIZE; i++) {
      const s = this._slots[i];
      if (s.visible) {
        s.visible = false;
        s.root.style.display = 'none';
      }
    }
  }
}
