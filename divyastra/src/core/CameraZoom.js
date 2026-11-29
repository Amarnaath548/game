import {
  CAMERA_CONFIG, CAMERA_PHONE, CAMERA_THIRD_PERSON, CAMERA_THIRD_PERSON_PHONE
} from '../config/constants.js';

const FOLLOW_RATE_TOP = 6.3;
const FOLLOW_RATE_THIRD = 10;
const THIRD_MAX_LAG_X = 4.0;
const THIRD_MAX_LAG_Z = 4.5;
const FOV_LERP_RATE = 7.5;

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

  applyToCamera(camera, desiredPos, lookPos, target, playerPos, aimDir, shakeX = 0, shakeZ = 0, dt = 0.016) {
    const safeDt = Math.min(Math.max(dt, 0.001), 0.1);
    // Frame-rate independent smoothing (same feel as the old 0.1/frame lerp at 60fps)
    const rate = this.isThirdPerson() ? FOLLOW_RATE_THIRD : FOLLOW_RATE_TOP;
    const follow = 1 - Math.exp(-rate * safeDt);
    const isTouch = isTouchDevice();
    const thirdPerson = this.isThirdPerson();
    const camCfg = thirdPerson
      ? (isTouch ? CAMERA_THIRD_PERSON_PHONE : CAMERA_THIRD_PERSON)
      : (isTouch ? CAMERA_PHONE : CAMERA_CONFIG);
    const aimLookahead = thirdPerson
      ? camCfg.AIM_LOOKAHEAD
      : (isTouch ? (CAMERA_PHONE.AIM_LOOKAHEAD ?? 1.5) : CAMERA_CONFIG.AIM_LOOKAHEAD);

    const lookAheadX = aimDir.x * aimLookahead;
    const lookAheadZ = aimDir.z * aimLookahead;
    const zoomMult = this.update();
    const pitchBias = thirdPerson ? 1.0 : (CAMERA_CONFIG.PITCH_BIAS || 1.0);

    if (thirdPerson) {
      const yawBiasX = -aimDir.x * (camCfg.YAW_FOLLOW ?? 1.2);
      desiredPos.set(
        playerPos.x + lookAheadX + yawBiasX + shakeX,
        camCfg.OFFSET_Y * pitchBias * zoomMult,
        playerPos.z + (camCfg.OFFSET_Z * pitchBias * zoomMult) + lookAheadZ + shakeZ
      );
      camera.position.lerp(desiredPos, follow);

      lookPos.set(
        playerPos.x + lookAheadX,
        camCfg.LOOK_Y ?? 1.4,
        playerPos.z - (camCfg.LOOK_AHEAD_Z ?? 1.2) + lookAheadZ
      );
      target.lerp(lookPos, follow);

      // Soft lag clamp so dashes never push the hero out of frame
      camera.position.x = desiredPos.x + Math.max(-THIRD_MAX_LAG_X, Math.min(THIRD_MAX_LAG_X, camera.position.x - desiredPos.x));
      camera.position.z = desiredPos.z + Math.max(-THIRD_MAX_LAG_Z, Math.min(THIRD_MAX_LAG_Z, camera.position.z - desiredPos.z));
      target.x = lookPos.x + Math.max(-THIRD_MAX_LAG_X, Math.min(THIRD_MAX_LAG_X, target.x - lookPos.x));
      target.z = lookPos.z + Math.max(-THIRD_MAX_LAG_Z, Math.min(THIRD_MAX_LAG_Z, target.z - lookPos.z));
    } else {
      desiredPos.set(
        playerPos.x + lookAheadX + shakeX,
        camCfg.OFFSET_Y * pitchBias * zoomMult,
        playerPos.z + (camCfg.OFFSET_Z * pitchBias * zoomMult) + lookAheadZ + shakeZ
      );
      camera.position.lerp(desiredPos, follow);

      const forwardLead = camCfg.LOOK_FORWARD ?? (isTouch ? -0.4 : -1.3);
      lookPos.set(playerPos.x + lookAheadX * 0.5, 0, playerPos.z - forwardLead + lookAheadZ * 0.5);
      target.lerp(lookPos, follow);

      const maxLead = isTouch ? 2.5 : 4.0;
      if (playerPos.z - target.z > maxLead) {
        target.z = playerPos.z - maxLead;
      }
    }

    const targetFov = thirdPerson ? (camCfg.FOV || 54) : (CAMERA_CONFIG.FOV || 58);
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      const fovLerp = 1 - Math.exp(-FOV_LERP_RATE * safeDt);
      camera.fov += (targetFov - camera.fov) * fovLerp;
      camera.updateProjectionMatrix();
    } else if (camera.fov !== targetFov) {
      camera.fov = targetFov;
      camera.updateProjectionMatrix();
    }

    camera.lookAt(target);
  }
}
