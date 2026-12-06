import * as THREE from 'three';
import { PALETTE } from '../config/palette.js';

const GEO_SPHERE = new THREE.SphereGeometry(0.5, 8, 8);
const GEO_OCTA = new THREE.OctahedronGeometry(0.5);
const GEO_TETRA = new THREE.TetrahedronGeometry(0.55);
const GEO_TRAIL = new THREE.BoxGeometry(0.32, 0.32, 0.32);
const ELEM_TO_STYLE = { F: 'EMBER', W: 'DROPLET', E: 'SHARD' };

export class Projectile {
  constructor(mesh, pool) {
    this.mesh = mesh;
    this.pool = pool;
    this.active = false;
    this.x = 0; this.y = 1.2; this.z = 0;
    this.vx = 0; this.vz = 0;
    this.radius = 0.5; this.damage = 50;
    this.distanceTraveled = 0; this.maxRange = 24;
    this.spellConfig = null; this.elements = []; this.particleStyles = [];
    this.lobHeight = 0; this.owner = null;
    this.hitTargets = new Set();
    this.animTime = 0; this.reachedMaxRange = false;
    this.buildMeshes();
  }

  buildMeshes() {
    this.coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
    this.coreMesh = new THREE.Mesh(GEO_SPHERE, this.coreMat);
    this.coreMesh.scale.setScalar(0.65);
    this.mesh.add(this.coreMesh);

    this.shellMat = new THREE.MeshBasicMaterial({
      color: PALETTE.elements.AGNI, transparent: true, opacity: 0.55,
      blending: THREE.AdditiveBlending, toneMapped: false, depthWrite: false
    });
    this.shellMesh = new THREE.Mesh(GEO_SPHERE, this.shellMat);
    this.shellMesh.scale.setScalar(1.25);
    this.mesh.add(this.shellMesh);

    this.trailCount = 5;
    this.trailNodes = []; this.trailHistory = [];
    for (let i = 0; i < this.trailCount; i++) {
      const trailMat = new THREE.MeshBasicMaterial({
        color: 0xffffff, transparent: true, opacity: 0.5,
        blending: THREE.AdditiveBlending, toneMapped: false, depthWrite: false
      });
      const trailMesh = new THREE.Mesh(GEO_TRAIL, trailMat);
      trailMesh.visible = false;
      this.mesh.parent ? this.mesh.parent.add(trailMesh) : null;
      this.trailNodes.push({ mesh: trailMesh, mat: trailMat });
      this.trailHistory.push({ x: 0, y: -99, z: 0 });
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

    const sid = spellConfig.id || '';
    const isWater = sid.includes('W') || sid === 'CRYO';
    const isLightning = sid === 'ELECTRO';

    if (isWater) {
      this.coreMesh.geometry = GEO_OCTA; this.shellMesh.geometry = GEO_OCTA;
    } else if (isLightning) {
      this.coreMesh.geometry = GEO_TETRA; this.shellMesh.geometry = GEO_TETRA;
    } else {
      this.coreMesh.geometry = GEO_SPHERE; this.shellMesh.geometry = GEO_SPHERE;
    }

    const col = spellConfig.color !== undefined ? spellConfig.color : PALETTE.elements.AGNI;
    this.coreMat.color.setHex(0xffffff);
    this.shellMat.color.setHex(col);

    // Glow and particle styles follow element mix
    this.elements = spellConfig.elements || [];
    this.particleStyles = this.elements.map((e) => ELEM_TO_STYLE[e] || e).filter((s) => s === 'EMBER' || s === 'DROPLET' || s === 'SHARD');
    if (this.elements.length > 0) {
      let r = 0, g = 0, b = 0;
      const elCols = { E: [0.50, 0.65, 0.31], F: [0.89, 0.34, 0.18], W: [0.18, 0.71, 0.79] };
      this.elements.forEach((e) => {
        const rgb = elCols[e] || [1, 1, 1];
        r += rgb[0]; g += rgb[1]; b += rgb[2];
      });
      const len = this.elements.length;
      this.shellMat.color.setRGB(r / len, g / len, b / len);
    }

    const baseScale = Math.max(0.7, (this.radius / 0.5) * 1.15);
    this.mesh.scale.setScalar(baseScale);
    this.mesh.position.set(this.x, this.y, this.z);
    this.mesh.visible = true;

    for (let i = 0; i < this.trailCount; i++) {
      this.trailHistory[i].x = this.x; this.trailHistory[i].y = this.y; this.trailHistory[i].z = this.z;
      const t = this.trailNodes[i];
      t.mat.color.setHex(col);
      t.mesh.position.set(this.x, this.y, this.z);
      t.mesh.visible = true;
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

    const sid = this.spellConfig?.id || '';
    if (sid.includes('F') || sid === 'PYRO') {
      const pulse = 1.0 + Math.sin(this.animTime * 24) * 0.14;
      this.shellMesh.scale.setScalar(1.2 * pulse);
    } else if (sid.includes('W') || sid === 'CRYO') {
      this.coreMesh.rotation.y += 12 * dt;
      this.shellMesh.rotation.y -= 10 * dt;
    } else if (sid.includes('E')) {
      this.coreMesh.rotation.x += 6 * dt;
      this.shellMesh.rotation.z += 6 * dt;
    }

    this.trailHistory.pop();
    this.trailHistory.unshift({ x: this.x, y: this.y, z: this.z });

    for (let i = 0; i < this.trailCount; i++) {
      const t = this.trailNodes[i], h = this.trailHistory[i];
      t.mesh.position.set(h.x, h.y, h.z);
      const factor = 1.0 - (i / this.trailCount);
      t.mat.opacity = 0.55 * factor;
      t.mesh.scale.setScalar(Math.max(0.1, (this.radius / 0.5) * factor * 0.85));
      t.mesh.visible = true;
    }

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
