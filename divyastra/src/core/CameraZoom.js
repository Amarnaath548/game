import {
  CAMERA_CONFIG, CAMERA_PHONE, CAMERA_THIRD_PERSON, CAMERA_THIRD_PERSON_PHONE
} from '../config/constants.js';
import { resolveCameraDistance } from './CameraCollision.js';

const FOLLOW_RATE_TOP = 6.3;
const FOLLOW_RATE_THIRD = 10;
const THIRD_MAX_LAG = 3.0;
const FOV_LERP_RATE = 7.5;
const PITCH_MIN = -0.3, PITCH_MAX = 0.8, PIVOT_Y = 1.5;
const COMBAT_LERP_RATE = 8;
const COLLISION_IN_RATE = 25;
const COLLISION_OUT_RATE = 4;

export const CAM_STORAGE_KEY = 'divyastra_cam';

export const CAMERA_MODES = {
  TOP_DOWN: 'TOP_DOWN',
  THIRD_PERSON: 'THIRD_PERSON'
};

export const CAMERA_ZOOM_PRESETS = {
  PHONE: {
    TOP_DOWN: 0.85,
    THIRD_PERSON: 1.0
  },
  DESKTOP: {
    TOP_DOWN: 0.85,
    THIRD_PERSON: 1.0
  }
};

export function isTouchDevice() {
  if (typeof window === 'undefined') return false;
  return Boolean(
    (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
    window.innerWidth < 900
  );
}

export function getSavedCamDistance() {
  try {
    const saved = localStorage.getItem(CAM_STORAGE_KEY);
    if (saved) {
      const upper = saved.toUpperCase();
      if (upper === CAMERA_MODES.THIRD_PERSON) return CAMERA_MODES.THIRD_PERSON;
      if (upper === CAMERA_MODES.TOP_DOWN || upper === 'NEAR') return CAMERA_MODES.TOP_DOWN;
    }
  } catch (_) {}
  return CAMERA_MODES.TOP_DOWN;
}

export function saveCamDistance(mode) {
  try {
    if (mode) {
      const upper = mode.toUpperCase();
      const normalized = upper === CAMERA_MODES.THIRD_PERSON ? CAMERA_MODES.THIRD_PERSON : CAMERA_MODES.TOP_DOWN;
      localStorage.setItem(CAM_STORAGE_KEY, normalized);
    }
  } catch (_) {}
}

export function getCamZoom(mode = null, isTouch = null) {
  const touch = isTouch ?? isTouchDevice();
  const resolved = (mode || getSavedCamDistance()).toUpperCase();
  const table = touch ? CAMERA_ZOOM_PRESETS.PHONE : CAMERA_ZOOM_PRESETS.DESKTOP;
  return table[resolved] ?? table.TOP_DOWN;
}

export class CameraZoom {
  constructor() {
    this.currentDistance = getSavedCamDistance();
    this.targetZoom = getCamZoom(this.currentDistance);
    this.currentZoom = this.targetZoom;
    this.yaw = 0;
    this.pitchOffset = 0;
    this.noLookTimer = 0;
    this.map = null;
    this.collisionFrac = 1.0;
    this.dashing = false;
    this.aiming = false;
    this.combatDistOffset = 0;
    this.combatFovOffset = 0;
    this.fovPunchPeak = 0;
    this.fovPunchTimer = 0;
    this.fovPunchUp = 0.25;
    this.fovPunchDown = 0.35;
  }

  triggerFovPunch(peakDeg = 6, upDur = 0.25, downDur = 0.35) {
    this.fovPunchPeak = peakDeg;
    this.fovPunchUp = Math.max(0.05, upDur);
    this.fovPunchDown = Math.max(0.05, downDur);
    this.fovPunchTimer = 0.0001;
  }

  setMap(map) {
    this.map = map;
  }

  setCombatState({ dashing = false, aiming = false } = {}) {
    this.dashing = !!dashing;
    this.aiming = !!aiming;
  }

  isThirdPerson() {
    return this.currentDistance === CAMERA_MODES.THIRD_PERSON;
  }

  setDistance(mode) {
    const upper = (mode || '').toUpperCase();
    this.currentDistance = upper === CAMERA_MODES.THIRD_PERSON ? CAMERA_MODES.THIRD_PERSON : CAMERA_MODES.TOP_DOWN;
    this.targetZoom = getCamZoom(this.currentDistance);
  }

  syncWithDevice() {
    this.targetZoom = getCamZoom(this.currentDistance);
  }

  update(lerpSpeed = CAMERA_CONFIG.LERP_SPEED) {
    this.currentZoom += (this.targetZoom - this.currentZoom) * (lerpSpeed || 0.1);
    return this.currentZoom;
  }

  // Yaw & pitch only change from explicit look input; pitch stays where the player leaves it
  stepYaw(lookDeltaYaw = 0, lookDeltaPitch = 0, dt = 0.016) {
    if (!this.isThirdPerson()) {
      this.yaw = 0;
      this.pitchOffset = 0;
      this.noLookTimer = 0;
      return 0;
    }
    const safeDt = Math.min(Math.max(dt, 0), 0.1);
    if (lookDeltaYaw !== 0 || lookDeltaPitch !== 0) {
      this.yaw += lookDeltaYaw;
      // finger/mouse up = look up (camera drops low); down = look down (camera rises)
      this.pitchOffset = Math.max(PITCH_MIN, Math.min(PITCH_MAX, this.pitchOffset - lookDeltaPitch));
      this.noLookTimer = 0;
    }
    return this.yaw;
  }

  _computeThirdPersonPos(camCfg, zoomMult, playerPos, desiredPos, lookPos, shakeX, shakeZ) {
    const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
    const fx = sy, fz = -cy, rx = cy, rz = sy;
    const dist = camCfg.DISTANCE * zoomMult + this.combatDistOffset;
    const sh = camCfg.SHOULDER;
    const rise = camCfg.HEIGHT * zoomMult - PIVOT_Y;
    const orbitR = Math.hypot(dist, rise);
    const ang = Math.atan2(rise, dist) + this.pitchOffset;
    const hd = orbitR * Math.cos(ang);
    desiredPos.set(
      playerPos.x - fx * hd + rx * sh + shakeX,
      Math.max(1.8, PIVOT_Y + orbitR * Math.sin(ang)),
      playerPos.z - fz * hd + rz * sh + shakeZ
    );
    lookPos.set(
      playerPos.x + fx * camCfg.LOOK_AHEAD + rx * sh,
      camCfg.LOOK_Y - this.pitchOffset * camCfg.LOOK_AHEAD * 0.8,
      playerPos.z + fz * camCfg.LOOK_AHEAD + rz * sh
    );
  }

  _computeTopDownPos(camCfg, zoomMult, playerPos, aimDir, isTouch, desiredPos, lookPos, shakeX, shakeZ) {
    const aimLookahead = isTouch ? (CAMERA_PHONE.AIM_LOOKAHEAD ?? 1.5) : CAMERA_CONFIG.AIM_LOOKAHEAD;
    const lookAheadX = aimDir.x * aimLookahead;
    const lookAheadZ = aimDir.z * aimLookahead;
    const pitchBias = CAMERA_CONFIG.PITCH_BIAS || 1.0;
    desiredPos.set(
      playerPos.x + lookAheadX + shakeX,
      camCfg.OFFSET_Y * pitchBias * zoomMult,
      playerPos.z + (camCfg.OFFSET_Z * pitchBias * zoomMult) + lookAheadZ + shakeZ
    );
    const forwardLead = camCfg.LOOK_FORWARD ?? (isTouch ? -0.4 : -1.3);
    lookPos.set(playerPos.x + lookAheadX * 0.5, 0, playerPos.z - forwardLead + lookAheadZ * 0.5);
  }

  snapToTarget(camera, desiredPos, lookPos, target, playerPos, aimDir = { x: 0, z: 1 }) {
    const isTouch = isTouchDevice();
    const thirdPerson = this.isThirdPerson();
    const camCfg = thirdPerson
      ? (isTouch ? CAMERA_THIRD_PERSON_PHONE : CAMERA_THIRD_PERSON)
      : (isTouch ? CAMERA_PHONE : CAMERA_CONFIG);

    this.targetZoom = getCamZoom(this.currentDistance, isTouch);
    this.currentZoom = this.targetZoom;
    this.pitchOffset = 0;
    this.noLookTimer = 0;
    this.dashing = false;
    this.aiming = false;
    this.combatDistOffset = 0;
    this.combatFovOffset = 0;
    this.fovPunchTimer = 0;
    this.fovPunchPeak = 0;
    this.collisionFrac = 1.0;

    if (thirdPerson) {
      this._computeThirdPersonPos(camCfg, this.currentZoom, playerPos, desiredPos, lookPos, 0, 0);
      this.collisionFrac = resolveCameraDistance(this.map, playerPos, desiredPos);
      if (this.collisionFrac < 0.999) {
        desiredPos.x = playerPos.x + (desiredPos.x - playerPos.x) * this.collisionFrac;
        desiredPos.z = playerPos.z + (desiredPos.z - playerPos.z) * this.collisionFrac;
        desiredPos.y += (1 - this.collisionFrac) * 0.8;
      }
      desiredPos.y = Math.max(1.8, desiredPos.y);
    } else {
      this._computeTopDownPos(camCfg, this.currentZoom, playerPos, aimDir, isTouch, desiredPos, lookPos, 0, 0);
    }

    camera.position.copy(desiredPos);
    target.copy(lookPos);
    camera.fov = thirdPerson ? (camCfg.FOV || 62) : (CAMERA_CONFIG.FOV || 58);
    camera.updateProjectionMatrix();
    camera.lookAt(target);
  }

  applyToCamera(camera, desiredPos, lookPos, target, playerPos, aimDir, shakeX = 0, shakeZ = 0, dt = 0.016) {
    const safeDt = Math.min(Math.max(dt, 0.001), 0.1);
    const rate = this.isThirdPerson() ? FOLLOW_RATE_THIRD : FOLLOW_RATE_TOP;
    const follow = 1 - Math.exp(-rate * safeDt);
    const isTouch = isTouchDevice();
    const thirdPerson = this.isThirdPerson();
    const camCfg = thirdPerson
      ? (isTouch ? CAMERA_THIRD_PERSON_PHONE : CAMERA_THIRD_PERSON)
      : (isTouch ? CAMERA_PHONE : CAMERA_CONFIG);
    const zoomMult = this.update();

    if (thirdPerson) {
      const combatLerp = 1 - Math.exp(-COMBAT_LERP_RATE * safeDt);
      const targetCombatDist = (this.dashing ? 0.9 : 0) + (this.aiming ? -0.7 : 0);
      const targetCombatFov = (this.dashing ? 6 : 0) + (this.aiming ? -3 : 0);
      this.combatDistOffset += (targetCombatDist - this.combatDistOffset) * combatLerp;
      this.combatFovOffset += (targetCombatFov - this.combatFovOffset) * combatLerp;

      this._computeThirdPersonPos(camCfg, zoomMult, playerPos, desiredPos, lookPos, shakeX, shakeZ);

      const targetFrac = resolveCameraDistance(this.map, playerPos, desiredPos);
      const colRate = targetFrac < this.collisionFrac ? COLLISION_IN_RATE : COLLISION_OUT_RATE;
      this.collisionFrac += (targetFrac - this.collisionFrac) * (1 - Math.exp(-colRate * safeDt));
      if (this.collisionFrac < 0.999) {
        desiredPos.x = playerPos.x + (desiredPos.x - playerPos.x) * this.collisionFrac;
        desiredPos.z = playerPos.z + (desiredPos.z - playerPos.z) * this.collisionFrac;
        desiredPos.y += (1 - this.collisionFrac) * 0.8;
      }
      desiredPos.y = Math.max(1.8, desiredPos.y);

      camera.position.lerp(desiredPos, follow);
      target.lerp(lookPos, follow);

      camera.position.x = desiredPos.x + Math.max(-THIRD_MAX_LAG, Math.min(THIRD_MAX_LAG, camera.position.x - desiredPos.x));
      camera.position.z = desiredPos.z + Math.max(-THIRD_MAX_LAG, Math.min(THIRD_MAX_LAG, camera.position.z - desiredPos.z));
      target.x = lookPos.x + Math.max(-THIRD_MAX_LAG, Math.min(THIRD_MAX_LAG, target.x - lookPos.x));
      target.z = lookPos.z + Math.max(-THIRD_MAX_LAG, Math.min(THIRD_MAX_LAG, target.z - lookPos.z));
    } else {
      this.collisionFrac = 1.0;
      this.combatDistOffset = 0;
      this.combatFovOffset = 0;
      this._computeTopDownPos(camCfg, zoomMult, playerPos, aimDir, isTouch, desiredPos, lookPos, shakeX, shakeZ);
      camera.position.lerp(desiredPos, follow);
      target.lerp(lookPos, follow);

      const maxLead = isTouch ? 2.5 : 4.0;
      if (playerPos.z - target.z > maxLead) target.z = playerPos.z - maxLead;
    }

    let punchFov = 0;
    if (this.fovPunchTimer > 0) {
      this.fovPunchTimer += safeDt;
      const total = this.fovPunchUp + this.fovPunchDown;
      if (this.fovPunchTimer <= this.fovPunchUp) {
        const p = this.fovPunchTimer / this.fovPunchUp;
        punchFov = this.fovPunchPeak * Math.sin(p * Math.PI * 0.5);
      } else if (this.fovPunchTimer < total) {
        const p = (this.fovPunchTimer - this.fovPunchUp) / this.fovPunchDown;
        punchFov = this.fovPunchPeak * (1 - p * p);
      } else {
        this.fovPunchTimer = 0;
      }
    }

    const baseFov = thirdPerson ? ((camCfg.FOV || 62) + this.combatFovOffset) : (CAMERA_CONFIG.FOV || 58);
    const targetFov = baseFov + punchFov;
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov += (targetFov - camera.fov) * (1 - Math.exp(-FOV_LERP_RATE * safeDt));
      camera.updateProjectionMatrix();
    } else if (camera.fov !== targetFov) {
      camera.fov = targetFov;
      camera.updateProjectionMatrix();
    }

    camera.lookAt(target);
  }
}
