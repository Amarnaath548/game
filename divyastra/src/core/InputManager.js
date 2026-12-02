import * as THREE from 'three';
import { AIM_ASSIST } from '../config/constants.js';
import { LookControl, applyAimAssist } from './LookControl.js';

export class InputManager {
  constructor(camera) {
    this.camera = camera;
    this.moveDir = { x: 0, z: 0 };
    this.aimDir = { x: 0, z: 1 };
    // Raw stick/keys (screen space: up = forward). moveDir/aimDir are world space = raw rotated by camYaw.
    this.rawMove = { x: 0, z: 0 };
    this.rawAim = { x: 0, z: 0 };
    this.rawAimActive = false;
    this.camYaw = 0;
    this.chase = false;      // true while the chase (third-person) camera is active
    this.isAiming = false;
    this.fireReleased = false;
    this.dashRequested = false;
    this.dragRatio = 1.0;
    this.aimAssistTarget = null;
    this.look = new LookControl();

    this.keys = {};
    this.raycaster = new THREE.Raycaster();
    this.groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.mouseNormalized = new THREE.Vector2();
    this.intersectPlanePoint = new THREE.Vector3();
    this.usingTouch = false;

    this.initKeyboardAndMouse();
    this.initTouchControls();
  }

  initKeyboardAndMouse() {
    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;
      if (e.code === 'Space') this.dashRequested = true;
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });

    window.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      if (this.chase && document.pointerLockElement) {
        this.look.addDelta(e.movementX || 0, e.movementY || 0);
        return;
      }
      if (this.chase && this.look.moveMouseDrag(e)) return;
      this.mouseNormalized.x = (e.clientX / window.innerWidth) * 2 - 1;
      this.mouseNormalized.y = -(e.clientY / window.innerHeight) * 2 + 1;
    });

    window.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch' || e.target.id === 'dash-btn' || e.target.closest('#cast-btn')) return;
      if (this.chase && e.button === 2) {
        this.look.startMouseDrag(e);
        return;
      }
      if (this.chase && e.button === 0 && !document.pointerLockElement && (e.target.tagName === 'CANVAS' || e.target.classList?.contains('touch-zone'))) {
        // PC third person: first click captures the mouse; move it to look, Esc releases
        try { document.body.requestPointerLock?.(); } catch (_) { /* ignore */ }
      }
      if (!this.chase || e.button === 0) this.isAiming = true;
    });

    window.addEventListener('pointerup', (e) => {
      if (e.pointerType === 'touch' || e.target.id === 'dash-btn' || e.target.closest('#cast-btn')) return;
      if (e.button === 2 && this.look.isMouseDragging) {
        this.look.endMouseDrag();
        return;
      }
      if (this.isAiming && (!this.chase || e.button === 0)) {
        this.isAiming = false;
        this.fireReleased = true;
      }
    });
  }

  initTouchControls() {
    const leftZone = document.getElementById('left-zone');
    const rightZone = document.getElementById('right-zone');
    const leftBase = document.getElementById('left-base');
    const leftKnob = document.getElementById('left-knob');
    const rightBase = document.getElementById('right-base');
    const rightKnob = document.getElementById('right-knob');
    const dashBtn = document.getElementById('dash-btn');
    const maxRadius = 45;

    let leftId = null, leftOrigin = { x: 0, y: 0 };

    leftZone.addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.usingTouch = true;
      const touch = e.changedTouches[0];
      leftId = touch.identifier;
      leftOrigin = { x: touch.clientX, y: touch.clientY };
      leftBase.style.display = 'block';
      leftBase.style.left = `${leftOrigin.x}px`;
      leftBase.style.top = `${leftOrigin.y}px`;
      leftKnob.style.transform = `translate(0px, 0px)`;
    }, { passive: false });

    leftZone.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (const touch of e.changedTouches) {
        if (touch.identifier === leftId) {
          const dx = touch.clientX - leftOrigin.x, dy = touch.clientY - leftOrigin.y;
          const dist = Math.hypot(dx, dy), angle = Math.atan2(dy, dx), clamped = Math.min(dist, maxRadius);
          leftKnob.style.transform = `translate(${Math.cos(angle) * clamped}px, ${Math.sin(angle) * clamped}px)`;
          if (dist > 6) {
            this.rawMove.x = (dx / dist) * (clamped / maxRadius);
            this.rawMove.z = (dy / dist) * (clamped / maxRadius);
          } else {
            this.rawMove.x = 0;
            this.rawMove.z = 0;
          }
        }
      }
    }, { passive: false });

    const endLeft = (e) => {
      for (const touch of e.changedTouches) {
        if (touch.identifier === leftId) {
          leftId = null;
          this.rawMove.x = 0;
          this.rawMove.z = 0;
          leftBase.style.display = 'none';
        }
      }
    };
    leftZone.addEventListener('touchend', endLeft);
    leftZone.addEventListener('touchcancel', endLeft);

    let rightId = null, rightOrigin = { x: 0, y: 0 }, rightLast = { x: 0, y: 0 }, castStartTime = 0, castMaxMove = 0;

    rightZone.addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.usingTouch = true;
      const h = window.innerHeight || 1;
      for (const touch of e.changedTouches) {
        if (this.chase && touch.clientY < h * 0.5) {
          if (touch.clientY > h * 0.18) this.look.startTouch(touch);
          continue;
        }
        if (rightId === null) {
          rightId = touch.identifier;
          rightOrigin = { x: touch.clientX, y: touch.clientY };
          rightLast = { x: touch.clientX, y: touch.clientY };
          castStartTime = performance.now();
          castMaxMove = 0;
          rightBase.style.display = 'block';
          rightBase.style.left = `${rightOrigin.x}px`;
          rightBase.style.top = `${rightOrigin.y}px`;
          rightKnob.style.transform = `translate(0px, 0px)`;
          this.isAiming = true;
        }
      }
    }, { passive: false });

    rightZone.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (const touch of e.changedTouches) {
        if (touch.identifier === rightId) {
          const dx = touch.clientX - rightOrigin.x, dy = touch.clientY - rightOrigin.y;
          const dist = Math.hypot(dx, dy), angle = Math.atan2(dy, dx), clamped = Math.min(dist, maxRadius);
          if (dist > castMaxMove) castMaxMove = dist;
          if (this.chase) {
            // Third person: dragging while firing also turns the camera
            this.look.addDelta(touch.clientX - rightLast.x, touch.clientY - rightLast.y);
            rightLast = { x: touch.clientX, y: touch.clientY };
          }
          rightKnob.style.transform = `translate(${Math.cos(angle) * clamped}px, ${Math.sin(angle) * clamped}px)`;
          if (dist > 10 && !this.chase) {
            this.rawAim.x = dx / dist;
            this.rawAim.z = dy / dist;
            this.rawAimActive = true;
            this.dragRatio = clamped / maxRadius;
          }
        } else if (this.chase) {
          this.look.moveTouch(touch);
        }
      }
    }, { passive: false });

    const endRight = (e) => {
      for (const touch of e.changedTouches) {
        if (touch.identifier === rightId) {
          const quickTap = this.chase && (performance.now() - castStartTime < 200) && (castMaxMove < 12);
          rightId = null;
          this.isAiming = false;
          this.rawAimActive = false;
          if (quickTap) {
            this.aimDir.x = Math.sin(this.camYaw);
            this.aimDir.z = -Math.cos(this.camYaw);
          }
          this.fireReleased = true;
          rightBase.style.display = 'none';
        } else {
          this.look.endTouch(touch);
        }
      }
    };
    rightZone.addEventListener('touchend', endRight);
    rightZone.addEventListener('touchcancel', endRight);

    window.addEventListener('contextmenu', (e) => e.preventDefault());

    let lastTap = 0;
    window.addEventListener('touchend', (e) => {
      const now = Date.now();
      if (now - lastTap < 300) e.preventDefault();
      lastTap = now;
    }, { passive: false });

    dashBtn.addEventListener('pointerdown', (e) => { e.stopPropagation(); this.dashRequested = true; });
    dashBtn.addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); this.dashRequested = true; }, { passive: false });
  }

  update(playerPos, potentialTargets = [], spellRange = 24) {
    if (!this.usingTouch) {
      let kx = 0, kz = 0;
      if (this.keys['KeyW'] || this.keys['ArrowUp']) kz -= 1;
      if (this.keys['KeyS'] || this.keys['ArrowDown']) kz += 1;
      if (this.keys['KeyA'] || this.keys['ArrowLeft']) kx -= 1;
      if (this.keys['KeyD'] || this.keys['ArrowRight']) kx += 1;
      const len = Math.hypot(kx, kz);
      this.rawMove.x = len > 0 ? kx / len : 0;
      this.rawMove.z = len > 0 ? kz / len : 0;

      if (!this.chase) {
        this.raycaster.setFromCamera(this.mouseNormalized, this.camera);
        if (this.raycaster.ray.intersectPlane(this.groundPlane, this.intersectPlanePoint)) {
          const dx = this.intersectPlanePoint.x - playerPos.x, dz = this.intersectPlanePoint.z - playerPos.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.01) {
            this.aimDir.x = dx / dist;
            this.aimDir.z = dz / dist;
            this.dragRatio = Math.max(0.2, Math.min(1.0, dist / spellRange));
          }
        }
      }
    }

    // Camera-relative input -> world space (yaw 0 = classic screen-space controls)
    const cy = Math.cos(this.camYaw), sy = Math.sin(this.camYaw);
    this.moveDir.x = cy * this.rawMove.x - sy * this.rawMove.z;
    this.moveDir.z = sy * this.rawMove.x + cy * this.rawMove.z;
    if (this.usingTouch && this.rawAimActive) {
      this.aimDir.x = cy * this.rawAim.x - sy * this.rawAim.z;
      this.aimDir.z = sy * this.rawAim.x + cy * this.rawAim.z;
    } else if (this.chase) {
      this.aimDir.x = sy;
      this.aimDir.z = -cy;
    }

    this.aimAssistTarget = AIM_ASSIST
      ? applyAimAssist(this.aimDir, playerPos, potentialTargets, spellRange)
      : null;
  }
}
