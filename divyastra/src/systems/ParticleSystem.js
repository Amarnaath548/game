import * as THREE from 'three';
import { PALETTE } from '../config/palette.js';

const ELEM_TO_STYLE = { F: 'EMBER', W: 'DROPLET', E: 'SHARD' };

export class ParticleSystem {
  constructor(scene, maxParticles = 250) {
    this.scene = scene;
    this.maxParticles = Math.min(maxParticles, 300);
    this.impactVfx = null;
    this.particleScale = 1.0;
    this.qualityTier = 'HIGH';
    this.activeCount = 0;

    // InstancedMesh for debris/sparks (HDR-ready for selective bloom)
    const geo = new THREE.OctahedronGeometry(0.16, 0);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
    this.mesh = new THREE.InstancedMesh(geo, mat, maxParticles);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.scene.add(this.mesh);

    this.particles = [];
    for (let i = 0; i < maxParticles; i++) {
      this.particles.push({
        active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, tx: 0, ty: 0, tz: 0,
        scale: 1, life: 0, maxLife: 0.5, color: new THREE.Color(1, 1, 1),
        type: 'EMBER' // 'EMBER', 'DROPLET', 'SHARD', 'SPIRAL'
      });
    }
    this.dummy = new THREE.Object3D();
    this.tempColor = new THREE.Color();
    this.maxActiveBursts = 6;
    this.activeBursts = [];

    // Pooled Impact Ring Decals (single InstancedMesh, additive HDR)
    this.maxRings = 16;
    this.rings = [];
    const ringGeo = new THREE.RingGeometry(0.76, 1.0, 28);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffffff, transparent: true, opacity: 0.9,
      blending: THREE.AdditiveBlending, toneMapped: false,
      depthWrite: false, side: THREE.DoubleSide
    });
    this.ringMesh = new THREE.InstancedMesh(ringGeo, ringMat, this.maxRings);
    this.ringMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.ringMesh.count = 0;
    this.ringMesh.frustumCulled = false;
    this.ringMesh.renderOrder = 35;
    this.scene.add(this.ringMesh);

    for (let i = 0; i < this.maxRings; i++) {
      this.rings.push({ active: false, x: 0, y: 0.05, z: 0, maxRadius: 3.0, elapsed: 0, duration: 0.4, color: new THREE.Color(1, 1, 1) });
      this.ringMesh.setColorAt(i, this.tempColor.setHex(0xffffff));
    }

    // Pooled Impact Flash Cores (single InstancedMesh, fast HDR snap on impact)
    this.maxFlashes = 12;
    this.flashes = [];
    const flashGeo = new THREE.IcosahedronGeometry(0.65, 1);
    const flashMat = new THREE.MeshBasicMaterial({
      color: 0xffffff, transparent: true, opacity: 0.95,
      blending: THREE.AdditiveBlending, toneMapped: false, depthWrite: false
    });
    this.flashMesh = new THREE.InstancedMesh(flashGeo, flashMat, this.maxFlashes);
    this.flashMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.flashMesh.count = 0;
    this.flashMesh.frustumCulled = false;
    this.flashMesh.renderOrder = 36;
    this.scene.add(this.flashMesh);

    for (let i = 0; i < this.maxFlashes; i++) {
      this.flashes.push({ active: false, x: 0, y: 0.7, z: 0, maxScale: 1.5, elapsed: 0, duration: 0.14, color: new THREE.Color(1, 1, 1) });
      this.flashMesh.setColorAt(i, this.tempColor.setHex(0xffffff));
    }
  }

  spawnBurst(x, y, z, colorHex = PALETTE.elements.AGNI, amount = 12, speed = 8, scale = 1.0, elementsOrStyle = null) {
    this.tempColor.setHex(colorHex);
    let styles = [];
    if (Array.isArray(elementsOrStyle)) {
      styles = elementsOrStyle.map((e) => ELEM_TO_STYLE[e] || e).filter((s) => s === 'EMBER' || s === 'DROPLET' || s === 'SHARD');
    } else if (typeof elementsOrStyle === 'string') {
      const s = ELEM_TO_STYLE[elementsOrStyle] || elementsOrStyle;
      if (s === 'EMBER' || s === 'DROPLET' || s === 'SHARD') styles = [s];
    }

    if (styles.length === 0) {
      if (colorHex === PALETTE.elements.PRITHVI || colorHex === 0x8b5a2b || colorHex === 0x785535 || colorHex === 0x854d0e || colorHex === 0x888899) styles = ['SHARD'];
      else if (colorHex === PALETTE.elements.JALA || colorHex === 0x06b6d4 || colorHex === 0x0284c7 || colorHex === 0x0ea5e9 || colorHex === 0x38bdf8 || colorHex === 0x10b981) styles = ['DROPLET'];
      else styles = ['EMBER'];
    }

    if (this.activeBursts.length >= this.maxActiveBursts) {
      const oldest = this.activeBursts.shift();
      if (oldest) {
        for (let b = 0; b < oldest.indices.length; b++) {
          const idx = oldest.indices[b], p = this.particles[idx];
          if (p && p.active) {
            p.active = false;
            this.dummy.position.set(0, -999, 0);
            this.dummy.scale.set(0, 0, 0);
            this.dummy.updateMatrix();
            this.mesh.setMatrixAt(idx, this.dummy.matrix);
          }
        }
      }
    }
    const currentBurst = { indices: [], maxLife: 0 };
    const maxSpawn = Math.max(1, Math.round(amount * (this.particleScale || 1.0)));
    let spawned = 0;
    for (let i = 0; i < this.maxParticles && spawned < maxSpawn && this.activeCount < this.maxParticles; i++) {
      const p = this.particles[i];
      if (!p.active) {
        p.active = true;
        this.activeCount++;
        p.x = x; p.y = y; p.z = z;
        p.type = styles[spawned % styles.length];

        const theta = Math.random() * Math.PI * 2, phi = Math.random() * Math.PI;
        const mag = (0.5 + Math.random() * 0.5) * speed;

        if (p.type === 'EMBER') {
          p.vx = Math.cos(theta) * mag * 0.45;
          p.vy = (0.8 + Math.random() * 0.8) * speed + 2.5;
          p.vz = Math.sin(theta) * mag * 0.45;
        } else if (p.type === 'DROPLET') {
          p.vx = Math.cos(theta) * mag * 1.1;
          p.vy = Math.sin(phi) * mag * 0.5 + 1.2;
          p.vz = Math.sin(theta) * mag * 1.1;
        } else {
          p.vx = Math.cos(theta) * mag * 0.7;
          p.vy = Math.abs(Math.sin(phi)) * mag * 0.7 + 1.5;
          p.vz = Math.sin(theta) * mag * 0.7;
        }

        p.scale = (0.6 + Math.random() * 0.6) * scale;
        p.life = 0;
        p.maxLife = 0.35 + Math.random() * 0.35;
        p.color.copy(this.tempColor);
        if (p.type === 'EMBER') p.color.multiplyScalar(1.45);
        this.mesh.setColorAt(i, p.color);
        currentBurst.indices.push(i);
        if (p.maxLife > currentBurst.maxLife) currentBurst.maxLife = p.maxLife;
        spawned++;
      }
    }
    if (spawned > 0) {
      this.activeBursts.push(currentBurst);
      if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    }
  }

  spawnImpact(x, z, colorHex, radius = 2.5, aoeRadius = 0, elementsOrStyle = null) {
    if (this.impactVfx) {
      return this.impactVfx.spawnImpact(x, z, colorHex, radius, aoeRadius, elementsOrStyle);
    }
    const targetRadius = aoeRadius > 0 ? aoeRadius : Math.max(1.8, radius * 3.0);
    const particleCount = aoeRadius > 0 ? 24 : 12, speed = aoeRadius > 0 ? 12 : 8;
    this.spawnBurst(x, 0.8, z, colorHex, particleCount, speed, aoeRadius > 0 ? 1.4 : 1.0, elementsOrStyle);
    this.spawnRing(x, z, colorHex, targetRadius, 0.4);
    this.spawnFlash(x, 0.75, z, colorHex, aoeRadius > 0 ? Math.min(3.2, aoeRadius * 0.55) : Math.max(1.0, radius * 0.9), 0.14);
  }

  spawnFlash(x, y, z, colorHex, maxScale = 1.4, duration = 0.14) {
    for (let i = 0; i < this.maxFlashes; i++) {
      const f = this.flashes[i];
      if (!f.active) {
        f.active = true;
        f.x = x; f.y = y; f.z = z;
        f.maxScale = maxScale; f.elapsed = 0; f.duration = duration;
        f.color.setHex(colorHex).multiplyScalar(1.7);
        this.flashMesh.setColorAt(i, f.color);
        if (this.flashMesh.instanceColor) this.flashMesh.instanceColor.needsUpdate = true;
        break;
      }
    }
  }

  spawnRing(x, z, colorHex, maxRadius = 3.0, duration = 0.4, y = 0.05) {
    for (let i = 0; i < this.maxRings; i++) {
      const r = this.rings[i];
      if (!r.active) {
        r.active = true; r.x = x; r.y = y; r.z = z;
        r.maxRadius = maxRadius; r.elapsed = 0; r.duration = duration;
        r.color.setHex(colorHex).multiplyScalar(1.35);
        this.ringMesh.setColorAt(i, r.color);
        if (this.ringMesh.instanceColor) this.ringMesh.instanceColor.needsUpdate = true;
        break;
      }
    }
  }

  spawnMuzzleBurst(x, y, z, dirX, dirZ, colorHex = PALETTE.elements.AGNI, amount = 7, elementsOrStyle = null) {
    this.tempColor.setHex(colorHex);
    const style = Array.isArray(elementsOrStyle) && elementsOrStyle.length > 0 ? (ELEM_TO_STYLE[elementsOrStyle[0]] || 'EMBER') : 'EMBER';
    const maxSpawn = Math.max(1, Math.round(amount * (this.particleScale || 1.0)));
    const len = Math.hypot(dirX, dirZ) || 1, nx = dirX / len, nz = dirZ / len;
    let spawned = 0;
    for (let i = 0; i < this.maxParticles && spawned < maxSpawn && this.activeCount < this.maxParticles; i++) {
      const p = this.particles[i];
      if (p.active) continue;
      p.active = true; this.activeCount++; p.x = x; p.y = y; p.z = z; p.type = style;
      const spread = (Math.random() - 0.5) * 0.7, spd = 7 + Math.random() * 6;
      p.vx = (nx - nz * spread) * spd; p.vz = (nz + nx * spread) * spd; p.vy = (Math.random() - 0.3) * 3.0;
      p.scale = 0.38 + Math.random() * 0.25; p.life = 0; p.maxLife = 0.18 + Math.random() * 0.12;
      p.color.copy(this.tempColor); this.mesh.setColorAt(i, p.color); spawned++;
    }
    if (spawned > 0 && this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  spawnTrailParticle(x, y, z, vx, vy, vz, colorHex = PALETTE.elements.AGNI, scale = 0.65, style = 'EMBER', maxLife = 0.28) {
    if (this.activeCount >= this.maxParticles) return false;
    this.tempColor.setHex(colorHex);
    for (let i = 0; i < this.maxParticles; i++) {
      const p = this.particles[i];
      if (p.active) continue;
      p.active = true;
      this.activeCount++;
      p.x = x; p.y = y; p.z = z;
      p.vx = vx; p.vy = vy; p.vz = vz;
      p.type = style;
      p.scale = scale;
      p.life = 0;
      p.maxLife = maxLife;
      p.color.copy(this.tempColor);
      if (style === 'EMBER') p.color.multiplyScalar(1.35);
      this.mesh.setColorAt(i, p.color);
      if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
      return true;
    }
    return false;
  }

  spawnSpiralParticle(actorX, actorZ, tipX, tipY, tipZ, colorHex = PALETTE.elements.AGNI) {
    if (this.qualityTier === 'LOW' || this.activeCount >= this.maxParticles) return;
    this.tempColor.setHex(colorHex);
    for (let i = 0; i < this.maxParticles; i++) {
      const p = this.particles[i];
      if (p.active) continue;
      const ang = Math.random() * Math.PI * 2, rad = 0.85 + Math.random() * 0.45;
      p.active = true; p.type = 'SPIRAL'; p.vx = 0; p.vy = 0; p.vz = 0;
      p.x = actorX + Math.cos(ang) * rad; p.y = 0.6 + Math.random() * 0.6; p.z = actorZ + Math.sin(ang) * rad;
      p.tx = tipX; p.ty = tipY; p.tz = tipZ; p.scale = 0.42; p.life = 0; p.maxLife = 0.22;
      p.color.copy(this.tempColor); this.mesh.setColorAt(i, p.color);
      if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
      this.activeCount++;
      break;
    }
  }

  update(dt) {
    let highestIdx = -1;
    this.activeCount = 0;
    for (let i = 0; i < this.maxParticles; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        this.dummy.position.set(0, -999, 0); this.dummy.scale.set(0, 0, 0); this.dummy.updateMatrix();
        this.mesh.setMatrixAt(i, this.dummy.matrix);
        continue;
      }
      this.activeCount++;
      highestIdx = i;
      if (p.type === 'SPIRAL') {
        const dx = p.tx - p.x, dy = p.ty - p.y, dz = p.tz - p.z, invT = 1 / Math.max(0.04, p.maxLife - p.life);
        p.x += (dx * invT - dz * 7.5) * dt; p.y += dy * invT * dt; p.z += (dz * invT + dx * 7.5) * dt;
      } else {
        if (p.type === 'EMBER') { p.vy += 3 * dt; p.vx += Math.sin(p.life * 12) * 2 * dt; }
        else if (p.type === 'DROPLET') { p.vy -= 22 * dt; }
        else { p.vy -= 28 * dt; }
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (p.y < 0.1) { p.y = 0.1; p.vy = p.type === 'EMBER' ? 1.5 : -p.vy * 0.35; p.vx *= 0.7; p.vz *= 0.7; }
      }

      const progress = p.life / p.maxLife;
      const currentScale = p.scale * (1 - progress);
      this.dummy.position.set(p.x, p.y, p.z);
      this.dummy.scale.setScalar(Math.max(0.01, currentScale));
      this.dummy.rotation.x += p.vx * dt * 2;
      this.dummy.rotation.y += p.vz * dt * 2;
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }

    this.mesh.count = highestIdx + 1;
    if (highestIdx >= 0) this.mesh.instanceMatrix.needsUpdate = true;

    for (let b = this.activeBursts.length - 1; b >= 0; b--) {
      this.activeBursts[b].maxLife -= dt;
      if (this.activeBursts[b].maxLife <= 0) this.activeBursts.splice(b, 1);
    }

    let highestRing = -1;
    let ringColorDirty = false;
    for (let i = 0; i < this.maxRings; i++) {
      const r = this.rings[i];
      if (!r.active) continue;
      r.elapsed += dt;
      const progress = r.elapsed / r.duration;
      if (progress >= 1.0) {
        r.active = false;
        this.dummy.position.set(0, -999, 0); this.dummy.scale.set(0, 0, 0); this.dummy.rotation.set(0, 0, 0);
        this.dummy.updateMatrix();
        this.ringMesh.setMatrixAt(i, this.dummy.matrix);
        continue;
      }
      highestRing = i;
      const scale = THREE.MathUtils.lerp(0.25, r.maxRadius, Math.sqrt(progress));
      this.dummy.position.set(r.x, r.y, r.z);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.scale.set(scale, 1, scale);
      this.dummy.updateMatrix();
      this.ringMesh.setMatrixAt(i, this.dummy.matrix);
      this.tempColor.copy(r.color).multiplyScalar(1.0 - progress);
      this.ringMesh.setColorAt(i, this.tempColor);
      ringColorDirty = true;
    }
    this.ringMesh.count = highestRing + 1;
    if (highestRing >= 0) {
      this.ringMesh.instanceMatrix.needsUpdate = true;
      if (ringColorDirty && this.ringMesh.instanceColor) this.ringMesh.instanceColor.needsUpdate = true;
    }

    let highestFlash = -1;
    let flashColorDirty = false;
    for (let i = 0; i < this.maxFlashes; i++) {
      const f = this.flashes[i];
      if (!f.active) continue;
      f.elapsed += dt;
      const progress = f.elapsed / f.duration;
      if (progress >= 1.0) {
        f.active = false;
        this.dummy.position.set(0, -999, 0); this.dummy.scale.set(0, 0, 0); this.dummy.rotation.set(0, 0, 0);
        this.dummy.updateMatrix();
        this.flashMesh.setMatrixAt(i, this.dummy.matrix);
        continue;
      }
      highestFlash = i;
      const snap = progress < 0.22 ? (progress / 0.22) : (1.0 - (progress - 0.22) / 0.78);
      const scale = Math.max(0.01, f.maxScale * snap);
      this.dummy.position.set(f.x, f.y, f.z);
      this.dummy.rotation.set(0, f.elapsed * 8, 0);
      this.dummy.scale.setScalar(scale);
      this.dummy.updateMatrix();
      this.flashMesh.setMatrixAt(i, this.dummy.matrix);
      this.tempColor.copy(f.color).multiplyScalar(1.0 - progress * 0.85);
      this.flashMesh.setColorAt(i, this.tempColor);
      flashColorDirty = true;
    }
    this.flashMesh.count = highestFlash + 1;
    if (highestFlash >= 0) {
      this.flashMesh.instanceMatrix.needsUpdate = true;
      if (flashColorDirty && this.flashMesh.instanceColor) this.flashMesh.instanceColor.needsUpdate = true;
    }
  }
}
