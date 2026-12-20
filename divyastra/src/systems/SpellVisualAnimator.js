import * as THREE from 'three';

function syncMat(mat, colorHex, map, additive, opacity) {
  const nextMap = map || null;
  const mapChanged = Boolean(mat.map) !== Boolean(nextMap);
  mat.color.setHex(colorHex);
  mat.map = nextMap;
  mat.blending = additive ? THREE.AdditiveBlending : THREE.NormalBlending;
  mat.transparent = additive || opacity < 1;
  mat.opacity = opacity;
  mat.depthWrite = !mat.transparent;
  if (mapChanged) mat.needsUpdate = true;
}

export function applyProjectileVisual(proj, vis, budget) {
  proj.visualSpec = vis;
  proj.particlesEmitted = 0;
  proj.particleEmitTimer = 0;

  proj.coreMesh.geometry = vis.coreGeo;
  syncMat(proj.coreMat, vis.coreMat.color, vis.coreMat.map, vis.coreMat.additive, vis.coreMat.opacity);
  proj.coreMesh.scale.set(vis.coreScale[0], vis.coreScale[1], vis.coreScale[2]);

  if (vis.shellGeo) {
    proj.shellMesh.visible = true;
    proj.shellMesh.geometry = vis.shellGeo;
    syncMat(proj.shellMat, vis.shellMat.color, vis.shellMat.map, vis.shellMat.additive, vis.shellMat.opacity);
    proj.shellMesh.scale.set(vis.shellScale[0], vis.shellScale[1], vis.shellScale[2]);
  } else {
    proj.shellMesh.visible = false;
  }

  const sats = budget.useSatellites ? (vis.satellites || []) : [];
  for (let i = 0; i < proj.satellites.length; i++) {
    const slot = proj.satellites[i], spec = sats[i];
    if (!spec) { slot.mesh.visible = false; continue; }
    slot.mesh.visible = true;
    slot.mesh.geometry = spec.geo;
    syncMat(slot.mat, spec.color, spec.map, spec.additive, spec.opacity);
    const sc = spec.scale || [1, 1, 1];
    slot.mesh.scale.set(sc[0], sc[1], sc[2]);
    const p = spec.pos || [0, 0, 0], r = spec.rot || [0, 0, 0];
    slot.mesh.position.set(p[0], p[1], p[2]);
    slot.mesh.rotation.set(r[0], r[1], r[2]);
  }

  if (proj.glowSprite) {
    proj.glowSprite.visible = budget.useGlowSprites;
    if (budget.useGlowSprites) {
      proj.glowSprite.material.color.setHex(vis.glowColor).multiplyScalar(1.35);
      proj.glowSprite.scale.setScalar(vis.glowScale || 2.2);
    }
  }

  const tr = vis.trail;
  const activeTrailCount = Math.min(budget.trailCount, proj.trailNodes.length);
  for (let i = 0; i < proj.trailNodes.length; i++) {
    const t = proj.trailNodes[i];
    if (i >= activeTrailCount) { t.mesh.visible = false; continue; }
    t.mesh.geometry = tr.geo;
    syncMat(t.mat, tr.colorStart, tr.map, tr.additive !== false, tr.opacity);
    t.mesh.rotation.set(0, 0, 0);
  }
}

export function updateProjectileVisual(proj, dt, particleSys, budget) {
  const vis = proj.visualSpec;
  if (!vis) return;
  const anim = vis.anim || {};
  const yaw = Math.atan2(proj.vx, proj.vz);

  proj.mesh.rotation.set(0, anim.alignDir ? yaw : 0, 0);
  if (anim.spinX) proj.coreMesh.rotation.x += anim.spinX * dt;
  if (anim.spinY) proj.coreMesh.rotation.y += anim.spinY * dt;
  if (anim.spinZ) proj.coreMesh.rotation.z += anim.spinZ * dt;
  if (proj.shellMesh.visible && !anim.alignDir) {
    proj.shellMesh.rotation.y -= (anim.spinY || 2.0) * 0.7 * dt;
  }

  if (anim.flicker) {
    const f = 1.0 + Math.sin(proj.animTime * 36) * 0.14;
    proj.coreMesh.scale.set(vis.coreScale[0] * f, vis.coreScale[1] * f, vis.coreScale[2] * (1.0 + Math.cos(proj.animTime * 28) * 0.1));
  } else if (anim.wobble) {
    const w = Math.sin(proj.animTime * (anim.wobbleSpeed || 14)) * (anim.wobbleAmt || 0.16);
    proj.coreMesh.scale.set(vis.coreScale[0] * (1 + w), vis.coreScale[1] * (1 - w * 0.8), vis.coreScale[2] * (1 + w * 0.5));
    if (proj.shellMesh.visible) proj.shellMesh.scale.set(vis.shellScale[0] * (1 + w * 0.8), vis.shellScale[1] * (1 - w * 0.7), vis.shellScale[2] * (1 + w * 0.5));
  } else if (anim.pulseHalo && proj.shellMesh.visible) {
    const p = 1.0 + Math.sin(proj.animTime * 22) * 0.22;
    proj.shellMesh.scale.set(vis.shellScale[0] * p, vis.shellScale[1] * p, vis.shellScale[2] * p);
    proj.shellMesh.rotation.z += 5.0 * dt;
  }

  if (budget.useSatellites && vis.satellites) {
    for (let i = 0; i < vis.satellites.length && i < proj.satellites.length; i++) {
      const slot = proj.satellites[i], spec = vis.satellites[i];
      if (!slot.mesh.visible) continue;
      if (spec.orbitRadius) {
        const ang = (spec.orbitPhase || 0) + proj.animTime * (spec.orbitSpeed || 3.0);
        slot.mesh.position.set(Math.cos(ang) * spec.orbitRadius, Math.sin(ang * 0.7) * (spec.orbitTilt || 0.2), Math.sin(ang) * spec.orbitRadius);
      }
      if (spec.wingFlap) {
        const flapSpd = anim.wingFlapSpeed || 16;
        const flapAmp = anim.wingFlapAmp || 0.55;
        const baseZ = spec.rot ? spec.rot[2] : 0;
        slot.mesh.rotation.z = baseZ + Math.sin(proj.animTime * flapSpd) * flapAmp * spec.wingFlap;
        slot.mesh.position.y = (spec.pos ? spec.pos[1] : 0) + Math.sin(proj.animTime * flapSpd) * 0.25;
      }
      if (spec.bobAmp) slot.mesh.position.y += Math.sin(proj.animTime * 10 + i) * spec.bobAmp * dt * 8;
      if (spec.spinX) slot.mesh.rotation.x += spec.spinX * dt;
      if (spec.spinY) slot.mesh.rotation.y += spec.spinY * dt;
      if (spec.spinZ) slot.mesh.rotation.z += spec.spinZ * dt;
    }
  }

  const tr = vis.trail;
  const activeTrailCount = Math.min(budget.trailCount, proj.trailNodes.length);
  const spd = Math.hypot(proj.vx, proj.vz) || 1;
  const px = -proj.vz / spd, pz = proj.vx / spd;

  for (let i = 0; i < activeTrailCount; i++) {
    const node = proj.trailNodes[i], h = proj.trailHistory[i];
    const progress = activeTrailCount > 1 ? i / (activeTrailCount - 1) : 0;
    let ox = 0, oy = 0, oz = 0;
    if (tr.mode === 'spiral') {
      const ph = proj.animTime * 18 + i * 1.4, rad = tr.spread * (0.3 + progress * 0.7);
      ox = px * Math.cos(ph) * rad; oz = pz * Math.cos(ph) * rad; oy = Math.sin(ph) * rad * 0.65;
    } else if (tr.mode === 'sideways') {
      const side = (i % 2 === 0 ? 1 : -1) * tr.spread * progress;
      ox = px * side; oz = pz * side; oy = (i % 3 - 1) * 0.12 * progress;
    } else if (tr.mode === 'drip') {
      oy = -tr.spread * progress * 1.3;
      ox = px * Math.sin(i * 2.3) * tr.spread * 0.35;
      oz = pz * Math.sin(i * 2.3) * tr.spread * 0.35;
    } else if (tr.mode === 'wake') {
      const side = (i % 2 === 0 ? 1 : -1) * tr.spread * (0.35 + progress * 0.65);
      ox = px * side; oz = pz * side;
      node.mesh.rotation.y = h.yaw;
    } else if (tr.mode === 'ribbon') {
      node.mesh.rotation.y = h.yaw;
    }

    node.mesh.position.set(h.x + ox, h.y + oy, h.z + oz);
    node.mat.color.copy(proj.tmpColorA.setHex(tr.colorStart)).lerp(proj.tmpColorB.setHex(tr.colorEnd), progress);
    node.mat.opacity = tr.opacity * (1.0 - progress * 0.85);
    let sc = THREE.MathUtils.lerp(tr.scaleStart, tr.scaleEnd, progress) * (proj.radius / 0.5);
    if (tr.mode === 'twinkle') sc *= (0.6 + 0.55 * Math.sin(proj.animTime * 24 + i * 2.1));
    node.mesh.scale.setScalar(Math.max(0.08, sc));
    node.mesh.visible = true;
  }

  // Signature Astra projectile ground trails (cracks+pillars, 1.5s scorch, whirlpools, variant cloud/magma/mud)
  if (vis.isAstra && particleSys?.impactVfx?.astraImpact) {
    proj._astraTrailTimer = (proj._astraTrailTimer || 0) + dt;
    const qTier = particleSys.qualityTier || 'HIGH';
    const qScale = qTier === 'LOW' ? 0.4 : (qTier === 'MEDIUM' ? 0.7 : 1.0);
    if (proj._astraTrailTimer >= 0.085 / Math.max(0.4, qScale)) {
      proj._astraTrailTimer = 0;
      const ai = particleSys.impactVfx.astraImpact;
      const v = vis.astraVariant;
      if (v === 'STEAM') {
        ai.spawnCloudPuff(proj.x, 0.75, proj.z, 1.25, 0xf8fafc, 1.2);
      } else if (vis.astraSchool === 'E') {
        ai.spawnTrailStrip(proj.x, proj.z, yaw, v === 'LAVA' ? 'lavaCrack' : 'crackLine', 1.25, 1.5, 0xffffff, 0.88);
        ai.spawnRockPillar(proj.x - (proj.vx / spd) * 1.4, proj.z - (proj.vz / spd) * 1.4, 0.75, v === 'LAVA', v === 'MUD');
      } else if (vis.astraSchool === 'F') {
        ai.spawnTrailStrip(proj.x, proj.z, yaw, v === 'LAVA' ? 'lavaCrack' : 'scorchLine', 1.45, 1.5, 0xffffff, 0.85);
      } else if (vis.astraSchool === 'W') {
        ai.spawnWhirlpool(proj.x, proj.z, 1.2, v === 'MUD' ? 0x7a5030 : 0x38bdf8, 1.35);
      }
    }
  }

  if (particleSys && vis.particles && proj.particlesEmitted < budget.maxParticles) {
    proj.particleEmitTimer += dt;
    if (proj.particleEmitTimer >= (vis.particles.interval || 0.06)) {
      proj.particleEmitTimer = 0;
      const pCfg = vis.particles;
      const useAlt = pCfg.altStyle && (proj.particlesEmitted % 2 === 1);
      const col = useAlt ? pCfg.altColor : pCfg.color;
      const style = useAlt ? pCfg.altStyle : pCfg.style;
      const side = (proj.particlesEmitted % 2 === 0 ? 1 : -1);
      const latSpd = pCfg.lateralVel ? side * pCfg.lateralVel : (Math.random() - 0.5) * 2.2;
      const vx = px * latSpd - (proj.vx / spd) * 1.5;
      const vz = pz * latSpd - (proj.vz / spd) * 1.5;
      const vy = style === 'EMBER' ? 1.8 + Math.random() * 1.5 : (style === 'SHARD' ? -1.5 : 0.8);
      if (particleSys.spawnTrailParticle) {
        particleSys.spawnTrailParticle(proj.x, proj.y, proj.z, vx, vy, vz, col, 0.72, style, 0.28);
      } else {
        particleSys.spawnBurst(proj.x, proj.y, proj.z, col, 1, pCfg.lateralVel || 3.5, 0.75, style);
      }
      proj.particlesEmitted += 1;
    }
  }
}

export function emitWaveFoamParticles(w, dt, ps, quality) {
  if (!ps?.spawnTrailParticle || quality === 'LOW') return;
  const camT = ps.scene?.userData?.cameraTarget;
  if (camT && ((w.x - camT.x) ** 2 + (w.z - camT.z) ** 2) > 1444) return;
  const interval = 0.045 / Math.max(0.5, ps.particleScale || 1.0);
  w.particleTimer = (w.particleTimer || 0) + dt;
  if (w.particleTimer < interval) return;
  w.particleTimer = 0;
  const drops = quality === 'HIGH' ? 3 : 2;
  for (let i = 0; i < drops; i++) {
    const side = (Math.random() - 0.5) * w.width * 0.85;
    const col = i === 0 ? 0xf0f9ff : 0x7dd3fc;
    ps.spawnTrailParticle(w.x - w.dirZ * side, 0.38, w.z + w.dirX * side, -w.dirX * 2.5, 1.4, -w.dirZ * 2.5, col, 0.72, 'DROPLET', 0.28);
  }
}
