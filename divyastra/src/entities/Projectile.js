import * as THREE from 'three';
import { PALETTE } from '../config/palette.js';
import {
  applyProjectileVisual, updateProjectileVisual, getSpellTextures, getSpellGeos
} from '../systems/SpellVisuals.js';

const ELEM_TO_STYLE = { F: 'EMBER', W: 'DROPLET', E: 'SHARD' };

export class Projectile {
  constructor(mesh, pool, particleSys = null) {
    this.mesh = mesh;
    this.pool = pool;
    this.particleSys = particleSys;
    this.active = false;
    this.x = 0; this.y = 1.2; this.z = 0;
    this.vx = 0; this.vz = 0;
    this.radius = 0.5; this.damage = 50;
    this.distanceTraveled = 0; this.maxRange = 24;
    this.spellConfig = null; this.elements = []; this.particleStyles = [];
    this.lobHeight = 0; this.owner = null;
    this.hitTargets = new Set();
    this.animTime = 0; this.reachedMaxRange = false;
    this.visualSpec = null;
    this.particlesEmitted = 0; this.particleEmitTimer = 0;
    this.tmpColorA = new THREE.Color();
    this.tmpColorB = new THREE.Color();
    this.buildMeshes();
  }

  buildMeshes() {
    const GEO = getSpellGeos();
    const TEX = getSpellTextures();

    this.coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
    this.coreMesh = new THREE.Mesh(GEO.sphere, this.coreMat);
    this.mesh.add(this.coreMesh);

    this.shellMat = new THREE.MeshBasicMaterial({
      color: PALETTE.elements.AGNI, transparent: true, opacity: 0.55,
      blending: THREE.AdditiveBlending, toneMapped: false, depthWrite: false
    });
    this.shellMesh = new THREE.Mesh(GEO.sphere, this.shellMat);
    this.mesh.add(this.shellMesh);

    this.satellites = [];
    for (let i = 0; i < 5; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff, transparent: true, opacity: 0.9,
        blending: THREE.AdditiveBlending, toneMapped: false, depthWrite: false
      });
      const satMesh = new THREE.Mesh(GEO.glint, mat);
      satMesh.visible = false;
      this.mesh.add(satMesh);
      this.satellites.push({ mesh: satMesh, mat });
    }

    const glowMat = new THREE.SpriteMaterial({
      map: TEX.glow(), color: 0xffffff, transparent: true, opacity: 0.72,
      blending: THREE.AdditiveBlending, toneMapped: false, depthWrite: false
    });
    this.glowSprite = new THREE.Sprite(glowMat);
    this.glowSprite.visible = false;
    this.mesh.add(this.glowSprite);

    this.trailCount = 6;
    this.trailNodes = [];
    this.trailHistory = [];
    for (let i = 0; i < this.trailCount; i++) {
      const trailMat = new THREE.MeshBasicMaterial({
        color: 0xffffff, transparent: true, opacity: 0.5,
        blending: THREE.AdditiveBlending, toneMapped: false, depthWrite: false
      });
      const trailMesh = new THREE.Mesh(GEO.trailBox, trailMat);
      trailMesh.visible = false;
      if (this.mesh.parent) this.mesh.parent.add(trailMesh);
      this.trailNodes.push({ mesh: trailMesh, mat: trailMat });
      this.trailHistory.push({ x: 0, y: -99, z: 0, yaw: 0 });
    }
  }

  spawn(originX, originZ, dirX, dirZ, spellConfig, owner = 'player', originY = 1.2) {
    this.active = true;
    this.reachedMaxRange = false;
    this.x = originX; this.z = originZ;
    this.spellConfig = spellConfig;
    this.owner = owner;
    this.hitTargets.clear();

    const speed = spellConfig.speed || 28;
    this.vx = dirX * speed; this.vz = dirZ * speed;
    this.radius = spellConfig.radius || 0.5;
    this.damage = spellConfig.damage || 50;
    this.maxRange = spellConfig.range || 24;
    this.distanceTraveled = 0;
    this.lobHeight = spellConfig.lobArcHeight || 0;
    this.startY = originY;
    this.y = originY;
    this.animTime = Math.random() * 10;

    if (this.mesh.parent) {
      this.trailNodes.forEach((t) => { if (!t.mesh.parent) this.mesh.parent.add(t.mesh); });
    }

    this.elements = spellConfig.elements || [];
    this.particleStyles = this.elements
      .map((e) => ELEM_TO_STYLE[e] || e)
      .filter((s) => s === 'EMBER' || s === 'DROPLET' || s === 'SHARD');

    this.coreMesh.rotation.set(0, 0, 0);
    this.shellMesh.rotation.set(0, 0, 0);
    this.mesh.rotation.set(0, 0, 0);
    applyProjectileVisual(this, spellConfig);

    const isAstraProj = !!this.visualSpec?.isAstra;
    this._astraTrailTimer = 0;
    const baseScale = isAstraProj
      ? Math.min(2.2, Math.max(1.6, this.visualSpec.visualScale || 1.8))
      : Math.max(0.7, (this.radius / 0.5) * 1.15);
    this.mesh.scale.setScalar(baseScale);
    this.mesh.position.set(this.x, this.y, this.z);
    this.mesh.visible = true;

    const yaw = Math.atan2(this.vx, this.vz);
    for (let i = 0; i < this.trailCount; i++) {
      const h = this.trailHistory[i];
      h.x = this.x; h.y = this.y; h.z = this.z; h.yaw = yaw;
      this.trailNodes[i].mesh.position.set(this.x, this.y, this.z);
    }
  }

  update(dt, targets = []) {
    if (!this.active) return;
    this.animTime += dt;

    if (this.spellConfig?.homing && targets.length > 0) {
      let nearest = null, nearestDist = 20;
      for (const t of targets) {
        if (t === this.owner || t.isDead) continue;
        const d = Math.hypot(t.x - this.x, t.z - this.z);
        if (d < nearestDist) { nearestDist = d; nearest = t; }
      }
      if (nearest) {
        const targetAngle = Math.atan2(nearest.x - this.x, nearest.z - this.z);
        const curAngle = Math.atan2(this.vx, this.vz);
        let diff = targetAngle - curAngle;
        while (diff < -Math.PI) diff += Math.PI * 2;
        while (diff > Math.PI) diff -= Math.PI * 2;
        const maxTurn = (this.spellConfig.turnRate || 2.0) * dt;
        const turn = Math.sign(diff) * Math.min(Math.abs(diff), maxTurn);
        const newAngle = curAngle + turn;
        const spd = this.spellConfig.speed || 28;
        this.vx = Math.sin(newAngle) * spd;
        this.vz = Math.cos(newAngle) * spd;
      }
    }

    const dx = this.vx * dt, dz = this.vz * dt;
    this.x += dx; this.z += dz;
    this.distanceTraveled += Math.hypot(dx, dz);

    if (this.lobHeight > 0) {
      const progress = Math.min(1.0, this.distanceTraveled / this.maxRange);
      this.y = THREE.MathUtils.lerp(this.startY ?? 1.2, 1.2, progress) + Math.sin(progress * Math.PI) * this.lobHeight;
    } else {
      const t = Math.min(1.0, this.distanceTraveled / Math.min(this.maxRange, 6.0));
      this.y = THREE.MathUtils.lerp(this.startY ?? 1.2, 1.2, t);
    }
    this.mesh.position.set(this.x, this.y, this.z);

    const h = this.trailHistory.pop();
    h.x = this.x; h.y = this.y; h.z = this.z;
    h.yaw = Math.atan2(this.vx, this.vz);
    this.trailHistory.unshift(h);

    updateProjectileVisual(this, dt, this.particleSys);

    if (this.distanceTraveled >= this.maxRange) {
      this.reachedMaxRange = true;
      this.despawn(true);
    }
  }

  despawn(reachedMaxRange = false) {
    if (!this.active) return;
    this.active = false;
    this.mesh.visible = false;
    this.trailNodes.forEach((t) => { t.mesh.visible = false; });
    if (this.pool) this.pool.release(this.mesh);
  }
}
