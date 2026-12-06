import * as THREE from 'three';
import { PALETTE } from '../config/palette.js';

const DIST_SCALE_THRESHOLD_SQ = 625; // 25^2 units

export class ImpactVfx {
  constructor(scene, particleSys, player = null) {
    this.scene = scene;
    this.ps = particleSys;
    this.player = player;
    this.tempColor = new THREE.Color();

    // Pooled Tier 3 Astra Casts (ground ring + rising light column, 0.6s)
    this.maxAstraCasts = 4;
    this.astraCasts = [];
    const ringGeo = new THREE.RingGeometry(1.15, 1.55, 32);
    ringGeo.rotateX(-Math.PI / 2);
    const colGeo = new THREE.CylinderGeometry(0.5, 1.0, 7.0, 18, 1, true);
    colGeo.translate(0, 3.5, 0);

    for (let i = 0; i < this.maxAstraCasts; i++) {
      const group = new THREE.Group();
      const ringMat = new THREE.MeshBasicMaterial({
        color: PALETTE.gold, transparent: true, opacity: 0.9,
        blending: THREE.AdditiveBlending, toneMapped: false,
        depthWrite: false, side: THREE.DoubleSide
      });
      const colMat = new THREE.MeshBasicMaterial({
        color: PALETTE.gold, transparent: true, opacity: 0.85,
        blending: THREE.AdditiveBlending, toneMapped: false,
        depthWrite: false, side: THREE.DoubleSide
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.y = 0.06;
      ring.renderOrder = 35;
      const column = new THREE.Mesh(colGeo, colMat);
      column.position.y = 0.02;
      column.renderOrder = 36;
      group.add(ring, column);
      group.visible = false;
      this.scene.add(group);
      this.astraCasts.push({
        group, ring, column, ringMat, colMat,
        active: false, elapsed: 0, duration: 0.6, dScale: 1.0
      });
    }
  }

  setPlayer(player) {
    this.player = player;
  }

  getDistScale(x, z) {
    if (!this.player) return 1.0;
    const dx = x - this.player.x;
    const dz = z - this.player.z;
    const distSq = dx * dx + dz * dz;
    if (distSq <= DIST_SCALE_THRESHOLD_SQ) return 1.0;
    return Math.max(0.35, 25 / Math.sqrt(distSq));
  }

  _resolveElement(elementsOrStyle, colorHex) {
    if (Array.isArray(elementsOrStyle) && elementsOrStyle.length > 0) {
      return elementsOrStyle[0];
    }
    if (typeof elementsOrStyle === 'string') {
      if (elementsOrStyle === 'F' || elementsOrStyle === 'EMBER') return 'F';
      if (elementsOrStyle === 'W' || elementsOrStyle === 'DROPLET') return 'W';
      if (elementsOrStyle === 'E' || elementsOrStyle === 'SHARD') return 'E';
    }
    if (colorHex === PALETTE.elements.PRITHVI || colorHex === 0x8b5a2b || colorHex === 0x785535 || colorHex === 0x854d0e || colorHex === 0x888899) return 'E';
    if (colorHex === PALETTE.elements.JALA || colorHex === 0x06b6d4 || colorHex === 0x0284c7 || colorHex === 0x0ea5e9 || colorHex === 0x38bdf8) return 'W';
    return 'F';
  }

  spawnImpact(x, z, colorHex = PALETTE.elements.AGNI, radius = 2.5, aoeRadius = 0, elementsOrStyle = null) {
    if (!this.ps) return;
    const dScale = this.getDistScale(x, z);
    const isAoE = aoeRadius > 0;
    const targetRadius = (isAoE ? aoeRadius : Math.max(1.8, radius * 3.0)) * dScale;
    const baseCount = isAoE ? 22 : 11;
    const count = Math.max(3, Math.round(baseCount * dScale));
    const flashBase = isAoE ? Math.min(3.0, aoeRadius * 0.52) : Math.max(0.9, radius * 0.85);
    const elem = this._resolveElement(elementsOrStyle, colorHex);

    if (elem === 'F') {
      // Agni: fire burst + hot flying sparks + quick heat ring
      const fireCount = Math.max(2, Math.round(count * 0.6));
      const sparkCount = Math.max(2, Math.round(count * 0.45));
      this.ps.spawnBurst(x, 0.75, z, colorHex || PALETTE.elements.AGNI, fireCount, isAoE ? 11 : 7.5, (isAoE ? 1.35 : 0.95) * dScale, 'EMBER');
      this.ps.spawnBurst(x, 0.85, z, 0xfef08a, sparkCount, isAoE ? 15 : 11, 0.55 * dScale, 'EMBER');
      this.ps.spawnRing(x, z, 0xff7b00, targetRadius * 1.05, 0.26, 0.06);
      this.ps.spawnFlash(x, 0.8, z, 0xffaa33, flashBase * dScale, 0.12);
    } else if (elem === 'W') {
      // Jala: water splash + fine foam droplets + ripple ring
      const splashCount = Math.max(2, Math.round(count * 0.6));
      const dropCount = Math.max(2, Math.round(count * 0.45));
      this.ps.spawnBurst(x, 0.7, z, colorHex || PALETTE.elements.JALA, splashCount, isAoE ? 11 : 7.5, (isAoE ? 1.25 : 0.9) * dScale, 'DROPLET');
      this.ps.spawnBurst(x, 0.9, z, 0xbae6fd, dropCount, isAoE ? 13 : 9, 0.5 * dScale, 'DROPLET');
      this.ps.spawnRing(x, z, 0x38bdf8, targetRadius, 0.34, 0.05);
      this.ps.spawnFlash(x, 0.75, z, 0x7dd3fc, flashBase * 0.88 * dScale, 0.13);
    } else {
      // Prithvi: heavy rock shards + rising dust puff + dust shock ring
      const shardCount = Math.max(2, Math.round(count * 0.6));
      const dustCount = Math.max(2, Math.round(count * 0.45));
      this.ps.spawnBurst(x, 0.65, z, colorHex || PALETTE.elements.PRITHVI, shardCount, isAoE ? 11 : 7.5, (isAoE ? 1.3 : 0.95) * dScale, 'SHARD');
      this.ps.spawnBurst(x, 0.5, z, 0xd6b88d, dustCount, isAoE ? 5.2 : 3.5, (isAoE ? 1.5 : 1.1) * dScale, 'EMBER');
      this.ps.spawnRing(x, z, 0xc2a378, targetRadius * 0.95, 0.42, 0.04);
      this.ps.spawnFlash(x, 0.65, z, 0xd97706, flashBase * 0.82 * dScale, 0.11);
    }
  }

  spawnAstraCast(x, z, colorHex = PALETTE.gold) {
    const slot = this.astraCasts.find((c) => !c.active) || this.astraCasts[0];
    if (!slot) return;
    const dScale = this.getDistScale(x, z);
    slot.active = true;
    slot.elapsed = 0;
    slot.duration = 0.6;
    slot.dScale = dScale;

    this.tempColor.setHex(colorHex).multiplyScalar(1.4);
    slot.ringMat.color.copy(this.tempColor);
    slot.colMat.color.copy(this.tempColor);
    slot.ringMat.opacity = 0.9;
    slot.colMat.opacity = 0.85;

    slot.group.position.set(x, 0, z);
    slot.ring.scale.set(0.5 * dScale, 1, 0.5 * dScale);
    slot.column.scale.set(1.2 * dScale, 0.1, 1.2 * dScale);
    slot.group.visible = true;

    if (this.ps) {
      this.ps.spawnBurst(x, 0.4, z, colorHex, Math.max(4, Math.round(14 * dScale)), 7, 0.85 * dScale, 'EMBER');
      this.ps.spawnFlash(x, 0.9, z, colorHex, 1.6 * dScale, 0.18);
    }
  }

  update(dt) {
    for (let i = 0; i < this.maxAstraCasts; i++) {
      const c = this.astraCasts[i];
      if (!c.active) continue;
      c.elapsed += dt;
      const p = c.elapsed / c.duration;
      if (p >= 1.0) {
        c.active = false;
        c.group.visible = false;
        continue;
      }
      const ds = c.dScale;
      const ringScale = THREE.MathUtils.lerp(0.5, 2.2, Math.sqrt(p)) * ds;
      c.ring.scale.set(ringScale, 1, ringScale);
      c.ring.rotation.y += 3.2 * dt;
      c.ringMat.opacity = 0.9 * (1.0 - p);

      const rise = Math.min(1.0, p * 2.5);
      const colH = THREE.MathUtils.lerp(0.15, 1.15, rise) * ds;
      const colW = THREE.MathUtils.lerp(1.25, 0.45, p) * ds;
      c.column.scale.set(colW, colH, colW);
      c.colMat.opacity = 0.85 * (1.0 - p * p);
    }
  }

  reset() {
    for (let i = 0; i < this.maxAstraCasts; i++) {
      const c = this.astraCasts[i];
      c.active = false;
      c.group.visible = false;
    }
  }
}
