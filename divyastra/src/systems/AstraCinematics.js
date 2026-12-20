import * as THREE from 'three';
import { PALETTE } from '../config/palette.js';
import { IMPACT_TEX } from './ImpactDecalsZones.js';
import { HitFeedback } from './HitFeedback.js';
import { getAstraQualityScale, AstraVignette } from './AstraHelpers.js';

export { getAstraQualityScale };

const SKIP_DIST_SQ = 1444;
const SHAKE_DIST_SQ = 400; // 20u

export class AstraCinematics {
  constructor(scene, particleSys, sceneManager = null, player = null) {
    this.scene = scene;
    this.ps = particleSys;
    this.sceneManager = sceneManager;
    this.player = player;
    this.tmpColor = new THREE.Color();
    this.vignette = new AstraVignette();

    const mandalaGeo = new THREE.PlaneGeometry(4.4, 4.4);
    mandalaGeo.rotateX(-Math.PI / 2);
    const runeGeo = new THREE.RingGeometry(0.82, 1.08, 32);
    runeGeo.rotateX(-Math.PI / 2);
    const colGeo = new THREE.CylinderGeometry(0.45, 1.15, 7.5, 16, 1, true);
    colGeo.translate(0, 3.75, 0);

    const mandalaTex = IMPACT_TEX.mandala();
    this.maxSlots = 4;
    this.slots = [];
    for (let i = 0; i < this.maxSlots; i++) {
      const group = new THREE.Group();
      const mandalaMat = new THREE.MeshBasicMaterial({
        map: mandalaTex, color: PALETTE.gold, transparent: true, opacity: 0.92,
        blending: THREE.AdditiveBlending, toneMapped: false, depthWrite: false, side: THREE.DoubleSide
      });
      const mandala = new THREE.Mesh(mandalaGeo, mandalaMat);
      mandala.position.y = 0.06;
      mandala.renderOrder = 34;
      group.add(mandala);

      const colMat = new THREE.MeshBasicMaterial({
        color: PALETTE.gold, transparent: true, opacity: 0.42,
        blending: THREE.AdditiveBlending, toneMapped: false, depthWrite: false, side: THREE.DoubleSide
      });
      const column = new THREE.Mesh(colGeo, colMat);
      column.position.y = 0.02;
      column.renderOrder = 33;
      group.add(column);

      const rings = [];
      const ringHeights = [0.48, 1.35, 2.28];
      const ringRadii = [1.55, 1.25, 0.92];
      for (let r = 0; r < 3; r++) {
        const mat = new THREE.MeshBasicMaterial({
          map: mandalaTex, color: PALETTE.gold, transparent: true, opacity: 0.88,
          blending: THREE.AdditiveBlending, toneMapped: false, depthWrite: false, side: THREE.DoubleSide
        });
        const mesh = new THREE.Mesh(runeGeo, mat);
        mesh.position.y = ringHeights[r];
        mesh.scale.setScalar(ringRadii[r]);
        mesh.renderOrder = 36;
        group.add(mesh);
        rings.push({ mesh, mat, baseY: ringHeights[r], baseR: ringRadii[r], speed: (r % 2 === 0 ? 1 : -1) * (3.6 + r * 1.4) });
      }

      group.visible = false;
      this.scene.add(group);
      this.slots.push({
        group, mandala, mandalaMat, column, colMat, rings,
        active: false, released: false, caster: null,
        elapsed: 0, windupDur: 0.65, releaseDur: 0.45,
        dScale: 1.0, baseColor: PALETTE.gold, variantColor: null,
        moteTimer: 0
      });
    }
  }

  setPlayer(p) { this.player = p; }
  setSceneManager(sm) { this.sceneManager = sm; }

  _distSqFromCamera(x, z) {
    const camT = this.scene?.userData?.cameraTarget;
    const refX = camT ? camT.x : (this.player?.x ?? 0);
    const refZ = camT ? camT.z : (this.player?.z ?? 0);
    const dx = x - refX, dz = z - refZ;
    return dx * dx + dz * dz;
  }

  _distSqFromPlayer(x, z) {
    if (!this.player) return this._distSqFromCamera(x, z);
    const dx = x - this.player.x, dz = z - this.player.z;
    return dx * dx + dz * dz;
  }

  triggerVignette(colorHex, duration = 0.75) {
    this.vignette.trigger(colorHex, duration);
  }

  spawnCast(x, z, colorHex = PALETTE.gold, duration = 0.65, caster = null, sideEffectId = null) {
    if (this._distSqFromCamera(x, z) > SKIP_DIST_SQ) return null;
    const slot = this.slots.find((s) => !s.active) || this.slots[0];
    if (!slot) return null;

    const variantColor = sideEffectId === 'LAVA' ? 0xff5500 : (sideEffectId === 'MUD' ? 0x6b4423 : (sideEffectId === 'STEAM' ? 0xe2e8f0 : null));
    const dScale = Math.max(0.5, Math.min(1.0, 25 / Math.max(25, Math.sqrt(this._distSqFromCamera(x, z)))));
    slot.active = true;
    slot.released = false;
    slot.caster = caster;
    slot.elapsed = 0;
    slot.windupDur = Math.max(0.5, Math.min(0.8, duration));
    slot.releaseDur = 0.45;
    slot.dScale = dScale;
    slot.baseColor = colorHex;
    slot.variantColor = variantColor;
    slot.moteTimer = 0;

    this.tmpColor.setHex(colorHex).multiplyScalar(1.45);
    slot.mandalaMat.color.copy(this.tmpColor);
    slot.mandalaMat.opacity = 0.92;
    slot.colMat.color.copy(this.tmpColor);
    slot.colMat.opacity = 0.36;
    slot.mandala.scale.setScalar(0.25 * dScale);
    slot.column.scale.set(0.65 * dScale, 0.12, 0.65 * dScale);

    const qTier = this.ps?.qualityTier || 'HIGH';
    for (let i = 0; i < slot.rings.length; i++) {
      const r = slot.rings[i];
      r.mesh.visible = qTier !== 'LOW' || i < 2;
      const rc = (variantColor && i === 1) ? variantColor : colorHex;
      r.mat.color.setHex(rc).multiplyScalar(1.4);
      r.mat.opacity = 0.9;
      r.mesh.position.y = r.baseY;
      r.mesh.rotation.set(0, i * 0.9, 0);
      r.mesh.scale.setScalar(r.baseR * 0.45 * dScale);
    }

    slot.group.position.set(x, 0, z);
    slot.group.visible = true;

    const isPlayerCast = caster && (caster === this.player || caster.isPlayer);
    if (isPlayerCast || this._distSqFromPlayer(x, z) <= SHAKE_DIST_SQ) {
      this.vignette.trigger(variantColor || colorHex, slot.windupDur + 0.25);
    }
    if (this.ps) {
      const qScale = getAstraQualityScale(qTier);
      const count = Math.max(4, Math.round(14 * dScale * qScale));
      this.ps.spawnBurst(x, 0.45, z, variantColor || colorHex, count, 6.5, 0.9 * dScale, 'EMBER');
      this.ps.spawnFlash(x, 0.95, z, colorHex, 1.55 * dScale, 0.18);
    }
    return slot;
  }

  triggerRelease(caster = null, colorHex = PALETTE.gold) {
    const slot = this.slots.find((s) => s.active && !s.released && (!caster || s.caster === caster));
    const rx = slot ? slot.group.position.x : (caster?.x ?? this.player?.x ?? 0);
    const rz = slot ? slot.group.position.z : (caster?.z ?? this.player?.z ?? 0);
    if (slot) {
      slot.released = true;
      slot.elapsed = slot.windupDur;
    }
    const isPlayer = caster && (caster === this.player || caster.isPlayer);
    if (isPlayer || this._distSqFromPlayer(rx, rz) <= SHAKE_DIST_SQ) {
      this.sceneManager?.zoom?.triggerFovPunch?.(6, 0.25, 0.35);
      if (HitFeedback.isShakeEnabled()) {
        this.sceneManager?.addTrauma?.(isPlayer ? 0.34 : 0.22);
      }
      this.sceneManager?.postProcessing?.pulseBloom?.(0.45, 0.2);
      this.vignette.trigger(colorHex, 0.35);
    }
  }

  update(dt) {
    this.vignette.update(dt);
    const qScale = getAstraQualityScale(this.ps?.qualityTier);
    for (let i = 0; i < this.maxSlots; i++) {
      const s = this.slots[i];
      if (!s.active) continue;
      s.elapsed += dt;
      if (s.caster && !s.caster.isDead && !s.released) {
        s.group.position.set(s.caster.x, 0, s.caster.z);
      }

      const ds = s.dScale;
      if (s.elapsed < s.windupDur) {
        const p = s.elapsed / s.windupDur;
        const ease = Math.sqrt(p);
        s.mandala.scale.setScalar((0.3 + ease * 1.15) * ds);
        s.mandala.rotation.y += (2.4 + p * 3.0) * dt;
        s.mandalaMat.opacity = 0.55 + Math.sin(p * Math.PI) * 0.42;
        s.column.scale.set((0.45 + p * 0.85) * ds, 0.2 + ease * 0.95, (0.45 + p * 0.85) * ds);
        s.colMat.opacity = 0.18 + p * 0.42;

        for (let r = 0; r < s.rings.length; r++) {
          const ring = s.rings[r];
          if (!ring.mesh.visible) continue;
          ring.mesh.scale.setScalar(ring.baseR * (0.45 + ease * 0.85) * ds);
          ring.mesh.rotation.z += ring.speed * (1 + p) * dt;
          ring.mesh.rotation.x = Math.sin(s.elapsed * 5 + r) * 0.22;
          ring.mesh.position.y = ring.baseY + Math.sin(s.elapsed * 6 + r * 1.6) * 0.18;
          ring.mat.opacity = 0.55 + p * 0.42;
        }

        s.moteTimer += dt;
        if (this.ps?.spawnSpiralParticle && s.moteTimer >= 0.04 / Math.max(0.4, qScale)) {
          s.moteTimer = 0;
          const px = s.group.position.x, pz = s.group.position.z;
          const col = (s.variantColor && Math.random() < 0.45) ? s.variantColor : s.baseColor;
          this.ps.spawnSpiralParticle(px, pz, px, 1.85, pz, col);
        }
      } else {
        const rp = (s.elapsed - s.windupDur) / s.releaseDur;
        if (rp >= 1.0) { s.active = false; s.group.visible = false; s.caster = null; continue; }
        const fade = 1.0 - rp;
        s.mandala.scale.setScalar((1.45 + rp * 0.95) * ds);
        s.mandala.rotation.y += 4.2 * dt;
        s.mandalaMat.opacity = 0.92 * fade;
        s.column.scale.set((1.3 - rp * 0.75) * ds, 1.15 * (1.0 + rp * 0.35), (1.3 - rp * 0.75) * ds);
        s.colMat.opacity = 0.72 * fade * fade;
        for (let r = 0; r < s.rings.length; r++) {
          const ring = s.rings[r];
          if (!ring.mesh.visible) continue;
          ring.mesh.scale.setScalar(ring.baseR * (1.3 + rp * 1.15) * ds);
          ring.mesh.rotation.z += ring.speed * 1.8 * dt;
          ring.mesh.position.y = ring.baseY + rp * 0.9;
          ring.mat.opacity = 0.9 * fade;
        }
      }
    }
  }

  reset() {
    this.vignette.reset();
    for (const s of this.slots) { s.active = false; s.released = false; s.caster = null; s.group.visible = false; }
  }
}
