const LOOK_YAW_SENS = 0.0042;
const LOOK_PITCH_SENS = 0.005;
const KEY_TURN_RATE = 1.8;

export class LookControl {
  constructor() {
    this.lookTouchId = null;
    this.lastTouchX = 0;
    this.lastTouchY = 0;
    this.isMouseDragging = false;
    this.lastMouseX = 0;
    this.lastMouseY = 0;
    this.pendingYaw = 0;
    this.pendingPitch = 0;
  }

  startTouch(touch) {
    if (this.lookTouchId !== null) return false;
    this.lookTouchId = touch.identifier;
    this.lastTouchX = touch.clientX;
    this.lastTouchY = touch.clientY;
    return true;
  }

  moveTouch(touch) {
    if (touch.identifier !== this.lookTouchId) return false;
    const dx = touch.clientX - this.lastTouchX;
    const dy = touch.clientY - this.lastTouchY;
    this.lastTouchX = touch.clientX;
    this.lastTouchY = touch.clientY;
    this.pendingYaw += dx * LOOK_YAW_SENS;
    this.pendingPitch -= dy * LOOK_PITCH_SENS;
    return true;
  }

  endTouch(touch) {
    if (touch.identifier !== this.lookTouchId) return false;
    this.lookTouchId = null;
    return true;
  }

  addDelta(dx, dy) {
    this.pendingYaw += dx * LOOK_YAW_SENS;
    this.pendingPitch -= dy * LOOK_PITCH_SENS;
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
    this.pendingYaw += dx * LOOK_YAW_SENS;
    this.pendingPitch -= dy * LOOK_PITCH_SENS;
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

