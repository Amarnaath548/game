import * as THREE from 'three';
import { PALETTE } from '../config/palette.js';
import { IMPACT_TEX } from './ImpactDecalsZones.js';

const SKIP_DIST_SQ = 1444;

export class SideEffectZones {
  constructor(scene, particleSys = null) {
    this.scene = scene;
    this.particleSys = particleSys;
    this.maxZones = 20;
    this.zones = [];

    const geo = new THREE.PlaneGeometry(2, 2);
    geo.rotateX(-Math.PI / 2);

    for (let i = 0; i < this.maxZones; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.y = 0.06;
      mesh.renderOrder = 4;
      mesh.visible = false;
      this.scene.add(mesh);
      this.zones.push({
        mesh, mat, active: false, x: 0, z: 0, radius: 3,
        dps: 0, slowFactor: 0, duration: 3, elapsed: 0,
        owner: null, spellId: null, type: 'LAVA', baseOpacity: 0.85,
        tickTimer: 0, puffTimer: 0
      });
    }
  }

  _isNearCamera(x, z) {
    const camT = this.scene?.userData?.cameraTarget;
    if (!camT) return true;
    const dx = x - camT.x, dz = z - camT.z;
    return dx * dx + dz * dz <= SKIP_DIST_SQ;
  }

  spawnZone(x, z, sideEffect, owner, spellId = null, radiusMult = 1.0) {
    if (!sideEffect) return;
    const type = sideEffect.id || sideEffect.name?.toUpperCase() || 'LAVA';

    const ownerZones = this.zones.filter((item) => item.active && item.owner === owner);
    if (ownerZones.length >= 4) {
      let oldest = ownerZones[0];
      for (const oz of ownerZones) if (oz.elapsed > oldest.elapsed) oldest = oz;
      oldest.active = false;
      oldest.mesh.visible = false;
    }

    let zItem = this.zones.find((item) => !item.active);
    if (!zItem) {
      zItem = this.zones[0];
      for (const item of this.zones) if (item.elapsed > zItem.elapsed) zItem = item;
    }

    zItem.active = true;
    zItem.x = x; zItem.z = z;
    zItem.owner = owner; zItem.spellId = spellId; zItem.type = type;
    zItem.radius = (sideEffect.radius || 3.0) * radiusMult;
    zItem.duration = sideEffect.duration || 3.0;
    zItem.elapsed = 0; zItem.tickTimer = 0; zItem.puffTimer = 0;
    zItem.dps = sideEffect.dps || 0;
    zItem.slowFactor = sideEffect.slowFactor || 0;

    let tex = IMPACT_TEX.lavaPool(), col = 0xffaa66, op = 0.88, pCol = PALETTE.elements.AGNI;
    if (type === 'STEAM') {
      tex = IMPACT_TEX.steamPool(); col = 0xf1f5f9; op = 0.72; pCol = 0xe2e8f0;
    } else if (type === 'MUD') {
      tex = IMPACT_TEX.mudPool(); col = 0xffffff; op = 0.9; pCol = 0x785535;
    }

    const mapChanged = Boolean(zItem.mat.map) !== Boolean(tex);
    zItem.baseOpacity = op;
    zItem.mat.map = tex;
    zItem.mat.color.setHex(col);
    zItem.mat.toneMapped = type !== 'LAVA';
    zItem.mat.opacity = op;
    if (mapChanged) zItem.mat.needsUpdate = true;

    zItem.mesh.position.set(x, 0.06, z);
    zItem.mesh.rotation.y = Math.random() * Math.PI * 2;
    zItem.mesh.scale.set(zItem.radius, 1, zItem.radius);
    zItem.mesh.visible = true;

    if (this.particleSys && this._isNearCamera(x, z)) {
      const pStyle = type === 'STEAM' ? 'EMBER' : (type === 'LAVA' ? 'EMBER' : 'DROPLET');
      this.particleSys.spawnBurst(x, 0.3, z, pCol, 6, 3.2, 0.8, pStyle);
    }
  }

  _emitZoneEffect(zone, dt) {
    if (!this.particleSys || !this._isNearCamera(zone.x, zone.z)) return;
    const pScale = this.particleSys.particleScale || 1.0;
    const interval = (zone.type === 'STEAM' ? 0.14 : 0.18) / Math.max(0.4, pScale);
    zone.puffTimer += dt;
    if (zone.puffTimer < interval) return;
    zone.puffTimer = 0;

    const ang = Math.random() * Math.PI * 2;
    const rDist = Math.random() * zone.radius * 0.78;
    const px = zone.x + Math.cos(ang) * rDist;
    const pz = zone.z + Math.sin(ang) * rDist;

    if (zone.type === 'LAVA') {
      const col = Math.random() < 0.5 ? 0xff6a00 : 0xfacc15;
      this.particleSys.spawnTrailParticle?.(px, 0.18, pz, 0, 2.4, 0, col, 0.75, 'EMBER', 0.32);
    } else if (zone.type === 'STEAM') {
      this.particleSys.spawnTrailParticle?.(px, 0.25, pz, (Math.random() - 0.5) * 1.2, 2.6, (Math.random() - 0.5) * 1.2, 0xf1f5f9, 1.05, 'EMBER', 0.45);
    } else {
      this.particleSys.spawnTrailParticle?.(px, 0.15, pz, (Math.random() - 0.5) * 2.2, 3.4, (Math.random() - 0.5) * 2.2, 0x6b4423, 0.72, 'DROPLET', 0.28);
    }
  }

  update(dt, allActors = [], resolver = null) {
    for (const zone of this.zones) {
      if (!zone.active) continue;
      zone.elapsed += dt;
      zone.tickTimer += dt;

      const remaining = zone.duration - zone.elapsed;
      if (remaining <= 0.6) {
        zone.mat.opacity = zone.baseOpacity * Math.max(0, remaining / 0.6);
      } else if (zone.type === 'LAVA') {
        zone.mat.opacity = zone.baseOpacity * (0.9 + Math.sin(zone.elapsed * 8) * 0.1);
      } else {
        zone.mat.opacity = zone.baseOpacity;
      }

      if (zone.type === 'STEAM') zone.mesh.rotation.y += 0.35 * dt;

      if (zone.elapsed >= zone.duration) {
        zone.active = false;
        zone.mesh.visible = false;
        continue;
      }

      this._emitZoneEffect(zone, dt);

      allActors.forEach((actor) => {
        if (actor.isDead || actor === zone.owner) return;
        if (Math.hypot(actor.x - zone.x, actor.z - zone.z) <= zone.radius + (actor.radius || 1.0)) {
          if (zone.slowFactor > 0) actor.applyChill?.(zone.slowFactor, 0.3);
        }
      });

      if (zone.dps > 0 && zone.tickTimer >= 0.25) {
        zone.tickTimer = 0;
        const tickDmg = Math.round(zone.dps * 0.25);
        if (tickDmg > 0) {
          const dmgCol = zone.type === 'LAVA' ? 0xff6b2b : (zone.type === 'STEAM' ? 0xbae6fd : 0xc28e4c);
          allActors.forEach((actor) => {
            if (actor.isDead || actor === zone.owner) return;
            if (Math.hypot(actor.x - zone.x, actor.z - zone.z) <= zone.radius + (actor.radius || 1.0)) {
              actor.status.dotOwner = zone.owner;
              actor.status.dotSpellId = zone.spellId || zone.type;
              if (resolver) actor.onDeath = (killer, spellId) => resolver.handleKill(killer, actor, spellId);
              const dealt = actor.takeDamage(tickDmg);
              if (resolver?.damageNumbers && dealt > 0) {
                const involvesPlayer = zone.owner === resolver.player || actor === resolver.player;
                if (resolver.damageNumbers.shouldShow(actor.x, actor.z, involvesPlayer, resolver.player)) {
                  resolver.damageNumbers.spawn(actor.x, actor.z, dealt, { color: dmgCol });
                }
              }
              if (actor.isDead && !actor._killCredited) {
                actor._killCredited = true;
                if (resolver) resolver.handleKill(zone.owner, actor, zone.spellId || zone.type);
              }
            }
          });
        }
      }
    }
  }

  reset() {
    this.zones.forEach((z) => {
      z.active = false;
      if (z.mesh) z.mesh.visible = false;
    });
  }
}
