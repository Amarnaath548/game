const LOOK_YAW_SENS = 0.0042;
const LOOK_PITCH_SENS = 0.005;
const LOOK_TOUCH_YAW_SENS = 0.0085;
const LOOK_TOUCH_PITCH_SENS = 0.0095;
const KEY_TURN_RATE = 1.8;

export const LOOK_SENS_STORAGE_KEY = 'divyastra_look_sens';
export const DEFAULT_LOOK_SENS = 1.0;

export function getSavedLookSens() {
  try {
    const raw = parseFloat(localStorage.getItem(LOOK_SENS_STORAGE_KEY));
    if (Number.isFinite(raw) && raw >= 0.5 && raw <= 2.5) return raw;
  } catch (_) {}
  return DEFAULT_LOOK_SENS;
}

export function saveLookSens(mult) {
  try {
    const clamped = Math.min(2.5, Math.max(0.5, Number(mult) || DEFAULT_LOOK_SENS));
    localStorage.setItem(LOOK_SENS_STORAGE_KEY, String(Math.round(clamped * 100) / 100));
  } catch (_) {}
}

export class LookControl {
  constructor() {
    this.lookTouchId = null;
    this.lastTouchX = 0;
    this.lastTouchY = 0;
    this.lastTouchTime = 0;
    this.isMouseDragging = false;
    this.lastMouseX = 0;
    this.lastMouseY = 0;
    this.pendingYaw = 0;
    this.pendingPitch = 0;
    this.sensitivity = getSavedLookSens();
  }

  setSensitivity(mult) {
    const clamped = Math.min(2.5, Math.max(0.5, Number(mult) || DEFAULT_LOOK_SENS));
    this.sensitivity = Math.round(clamped * 100) / 100;
  }

  applyTouchDelta(dx, dy, dtMs) {
    const speed = dtMs > 0 ? Math.hypot(dx, dy) / dtMs : 0;
    const accel = 1 + Math.min(speed, 1.2) * 0.5;
    this.pendingYaw += dx * LOOK_TOUCH_YAW_SENS * accel * this.sensitivity;
    this.pendingPitch -= dy * LOOK_TOUCH_PITCH_SENS * accel * this.sensitivity;
  }

  startTouch(touch) {
    if (this.lookTouchId !== null) return false;
    this.lookTouchId = touch.identifier;
    this.lastTouchX = touch.clientX;
    this.lastTouchY = touch.clientY;
    this.lastTouchTime = performance.now();
    return true;
  }

  moveTouch(touch) {
    if (touch.identifier !== this.lookTouchId) return false;
    const now = performance.now();
    const dtMs = Math.max(now - this.lastTouchTime, 1);
    this.lastTouchTime = now;
    const dx = touch.clientX - this.lastTouchX;
    const dy = touch.clientY - this.lastTouchY;
    this.lastTouchX = touch.clientX;
    this.lastTouchY = touch.clientY;
    this.applyTouchDelta(dx, dy, dtMs);
    return true;
  }

  endTouch(touch) {
    if (touch.identifier !== this.lookTouchId) return false;
    this.lookTouchId = null;
    return true;
  }

  addDelta(dx, dy, isTouch = false, dtMs = 0) {
    if (isTouch) {
      this.applyTouchDelta(dx, dy, dtMs);
      return;
    }
    this.pendingYaw += dx * LOOK_YAW_SENS * this.sensitivity;
    this.pendingPitch -= dy * LOOK_PITCH_SENS * this.sensitivity;
  }

  startMouseDrag(e) {
    this.isMouseDragging = true;
    this.lastMouseX = e.clientX;
    this.lastMouseY = e.clientY;
  }

  moveMouseDrag(e) {
    if (!this.isMouseDragging) return false;
    const dx = e.clientX - this.lastMouseX;
    const dy = e.clientY - this.lastMouseY;
    this.lastMouseX = e.clientX;
    this.lastMouseY = e.clientY;
    this.pendingYaw += dx * LOOK_YAW_SENS * this.sensitivity;
    this.pendingPitch -= dy * LOOK_PITCH_SENS * this.sensitivity;
    return true;
  }

  endMouseDrag() {
    this.isMouseDragging = false;
  }

  stepKeys(keys, dt) {
    if (keys['KeyQ']) this.pendingYaw -= KEY_TURN_RATE * dt;
    if (keys['KeyE']) this.pendingYaw += KEY_TURN_RATE * dt;
  }

  consumeYaw() {
    const y = this.pendingYaw;
    this.pendingYaw = 0;
    return y;
  }

  consumePitch() {
    const p = this.pendingPitch;
    this.pendingPitch = 0;
    return p;
  }

  reset() {
    this.lookTouchId = null;
    this.lastTouchTime = 0;
    this.isMouseDragging = false;
    this.pendingYaw = 0;
    this.pendingPitch = 0;
  }
}

export function applyAimAssist(aimDir, playerPos, potentialTargets, spellRange) {
  if (!potentialTargets.length) return null;
  const minDot = Math.cos(20 * Math.PI / 180);
  let bestTarget = null, bestDot = minDot, snapX = aimDir.x, snapZ = aimDir.z;
  for (const t of potentialTargets) {
    if (t.isDead || t.isPlayer) continue;
    const dx = t.x - playerPos.x, dz = t.z - playerPos.z, dist = Math.hypot(dx, dz);
    if (dist <= spellRange && dist > 0.5) {
      const tdx = dx / dist, tdz = dz / dist;
      const dot = aimDir.x * tdx + aimDir.z * tdz;
      if (dot > bestDot) {
        bestDot = dot;
        bestTarget = t;
        snapX = tdx;
        snapZ = tdz;
      }
    }
  }
  if (bestTarget) {
    aimDir.x = snapX;
    aimDir.z = snapZ;
  }
  return bestTarget;
}

