import * as THREE from 'three';
import { getAstraQualityScale } from './AstraHelpers.js';

const SIDE_MIX = {
  LAVA: { color: 0xff5a00, core: 0xfef08a, texKey: 'crackGlow', particleStyle: 'DROPLET', particleColor: 0xff4500, stripType: 'lavaCrack' },
  MUD: { color: 0x6b4423, core: 0x8b5a2b, texKey: 'rock', particleStyle: 'DROPLET', particleColor: 0x5c3c22, stripType: 'mudSplash' },
  STEAM: { color: 0xf1f5f9, core: 0xffffff, texKey: 'smoke', particleStyle: 'EMBER', particleColor: 0xf8fafc, stripType: 'steamCloud' }
};

function cloneSat(s) {
  return { ...s, scale: s.scale ? [...s.scale] : undefined, pos: s.pos ? [...s.pos] : undefined, rot: s.rot ? [...s.rot] : undefined };
}

function withSideEffect(base, effectKey, TEX) {
  const mix = SIDE_MIX[effectKey];
  if (!mix) return base;
  const texFn = TEX[mix.texKey];
  return {
    ...base,
    astraVariant: effectKey,
    coreMat: { ...base.coreMat, color: effectKey === 'STEAM' ? 0xffffff : (effectKey === 'MUD' ? 0x7a5030 : mix.core), map: texFn ? texFn() : base.coreMat.map, additive: effectKey !== 'MUD' },
    shellMat: { ...base.shellMat, color: mix.color, map: texFn ? texFn() : base.shellMat.map, additive: effectKey !== 'MUD', opacity: effectKey === 'STEAM' ? 0.78 : (effectKey === 'MUD' ? 0.92 : 0.85) },
    satellites: base.satellites.map((s, idx) => {
      const copy = cloneSat(s);
      if (effectKey === 'STEAM' || effectKey === 'MUD' || idx % 2 === 1) {
        copy.color = mix.color;
        copy.additive = effectKey === 'LAVA';
        if (texFn) copy.map = texFn();
      }
      return copy;
    }),
    glowColor: mix.color,
    trail: { ...base.trail, colorStart: mix.core, colorEnd: mix.color, additive: effectKey !== 'MUD' },
    particles: { ...base.particles, altStyle: mix.particleStyle, altColor: mix.particleColor }
  };
}

export function getT3Visuals(GEO, TEX) {
  // Prithvi: giant rotating boulder cluster (1.8x T2 read)
  const prithviSatellites = [];
  for (let i = 0; i < 5; i++) {
    prithviSatellites.push({
      geo: GEO.boulder, color: i % 2 === 0 ? 0x8c7b65 : 0xa16207, map: TEX.rock(),
      additive: false, opacity: 1.0, scale: [1.18, 1.12, 1.18],
      orbitRadius: 1.85, orbitSpeed: 3.1, orbitPhase: (i / 5) * Math.PI * 2, spinX: 2.8, spinY: 3.2
    });
  }

  const E_ASTRA = {
    isAstra: true, astraSchool: 'E', visualScale: 1.75,
    coreGeo: GEO.boulder, coreMat: { color: 0xa16207, map: TEX.rock(), additive: false, opacity: 1.0 },
    coreScale: [2.1, 1.95, 2.1],
    shellGeo: GEO.flatRing, shellMat: { color: 0xfbbf24, map: TEX.rune(), additive: true, opacity: 0.85 },
    shellScale: [2.95, 2.95, 2.95],
    satellites: prithviSatellites,
    glowColor: 0xfbbf24, glowScale: 6.2,
    anim: { alignDir: false, spinY: 2.6, pulseHalo: true },
    trail: { geo: GEO.trailBox, colorStart: 0xfbbf24, colorEnd: 0x6b5a46, opacity: 0.8, scaleStart: 1.9, scaleEnd: 0.5, mode: 'linear', spread: 0.5 },
    particles: { style: 'SHARD', color: 0x8c7b65, altStyle: 'EMBER', altColor: 0xfacc15, interval: 0.032 }
  };

  // Agni: phoenix fire body with large flapping wings (1.85x T2 read)
  const F_ASTRA = {
    isAstra: true, astraSchool: 'F', visualScale: 1.85,
    coreGeo: GEO.spear, coreMat: { color: 0xfef08a, map: TEX.flame(), additive: true, opacity: 0.98 },
    coreScale: [2.35, 1.75, 3.25],
    shellGeo: GEO.teardrop, shellMat: { color: 0xff5500, map: TEX.flame(), additive: true, opacity: 0.8 },
    shellScale: [2.65, 1.85, 3.1],
    satellites: [
      { geo: GEO.wing, color: 0xff6a00, map: TEX.flame(), additive: true, opacity: 0.92, scale: [3.2, 2.6, 2.4], pos: [1.35, 0.15, -0.4], rot: [0.1, -0.6, 0.3], wingFlap: 1 },
      { geo: GEO.wing, color: 0xff6a00, map: TEX.flame(), additive: true, opacity: 0.92, scale: [3.2, 2.6, 2.4], pos: [-1.35, 0.15, -0.4], rot: [0.1, 0.6, -0.3], wingFlap: -1 },
      { geo: GEO.teardrop, color: 0xfef08a, map: TEX.flame(), additive: true, opacity: 0.85, scale: [1.35, 1.1, 2.6], pos: [0, 0.2, -1.55] }
    ],
    glowColor: 0xff6b00, glowScale: 6.8,
    anim: { alignDir: true, flicker: true, wingFlapSpeed: 16, wingFlapAmp: 0.55 },
    trail: { geo: GEO.trailRibbon, map: TEX.flame(), colorStart: 0xfef08a, colorEnd: 0xd9381e, opacity: 0.85, scaleStart: 3.1, scaleEnd: 0.85, mode: 'wake', spread: 0.9 },
    particles: { style: 'EMBER', color: 0xff6b00, altStyle: 'EMBER', altColor: 0xfef08a, interval: 0.025 }
  };

  // Jala: wide, tall tidal wave crest wall with foam & spray rings (1.8x T2 read)
  const W_ASTRA = {
    isAstra: true, astraSchool: 'W', visualScale: 1.8,
    coreGeo: GEO.crescent, coreMat: { color: 0x0ea5e9, map: TEX.foam(), additive: true, opacity: 0.92 },
    coreScale: [3.6, 2.9, 1.8],
    shellGeo: GEO.crescentFlat, shellMat: { color: 0xf0f9ff, map: TEX.foam(), additive: true, opacity: 0.88 },
    shellScale: [3.8, 1.4, 2.4],
    satellites: [
      { geo: GEO.ring, color: 0x22d3ee, map: TEX.water(), additive: true, opacity: 0.88, scale: [2.2, 2.2, 2.2], pos: [0, -0.55, 0], rot: [Math.PI / 2, 0, 0], spinZ: 7.0 },
      { geo: GEO.ring, color: 0xe0f2fe, map: TEX.foam(), additive: true, opacity: 0.9, scale: [2.65, 2.65, 2.65], pos: [0, 0.35, 0.25], rot: [Math.PI / 2, 0, 0], spinZ: -8.5 },
      { geo: GEO.trailSphere, color: 0xf0f9ff, map: TEX.foam(), additive: true, opacity: 0.82, scale: [1.5, 0.9, 1.5], pos: [0, 1.15, 0.35] }
    ],
    glowColor: 0x38bdf8, glowScale: 6.4,
    anim: { alignDir: true, wobble: true, wobbleAmt: 0.1, wobbleSpeed: 10 },
    trail: { geo: GEO.trailRibbon, map: TEX.water(), colorStart: 0xe0f2fe, colorEnd: 0x0284c7, opacity: 0.78, scaleStart: 2.9, scaleEnd: 0.7, mode: 'spiral', spread: 0.85 },
    particles: { style: 'DROPLET', color: 0x38bdf8, altStyle: 'DROPLET', altColor: 0xf0f9ff, interval: 0.028 }
  };

  return {
    E_ASTRA, E_E_E: E_ASTRA, F_ASTRA, F_F_F: F_ASTRA, W_ASTRA, W_W_W: W_ASTRA,
    E_ASTRA_LAVA: withSideEffect(E_ASTRA, 'LAVA', TEX),
    E_ASTRA_MUD: withSideEffect(E_ASTRA, 'MUD', TEX),
    F_ASTRA_LAVA: withSideEffect(F_ASTRA, 'LAVA', TEX),
    F_ASTRA_STEAM: withSideEffect(F_ASTRA, 'STEAM', TEX),
    W_ASTRA_STEAM: withSideEffect(W_ASTRA, 'STEAM', TEX),
    W_ASTRA_MUD: withSideEffect(W_ASTRA, 'MUD', TEX)
  };
}

export function buildRadialAstraPoolSlot(scene, GEO) {
  const group = new THREE.Group();
  group.visible = false;
  const parts = [];
  for (let i = 0; i < 6; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff, transparent: true, opacity: 0.9,
      blending: THREE.AdditiveBlending, toneMapped: false, depthWrite: false, side: THREE.DoubleSide
    });
    const m = new THREE.Mesh(GEO.boulder, mat);
    m.visible = false;
    group.add(m);
    parts.push({ mesh: m, mat });
  }
  const coreMat = new THREE.MeshBasicMaterial({
    color: 0xffffff, transparent: true, opacity: 0.92,
    blending: THREE.AdditiveBlending, toneMapped: false, depthWrite: false, side: THREE.DoubleSide
  });
  const core = new THREE.Mesh(GEO.sphere, coreMat);
  core.visible = false;
  group.add(core);
  scene.add(group);
  return { group, parts, core, coreMat, trailTimer: 0 };
}

export function setupRadialAstraVisual(slot, x, z, visual, quality, GEO) {
  if (!slot || !visual?.isAstra) return;
  const g = slot.group;
  g.position.set(x, 0.85, z);
  g.rotation.set(0, 0, 0);
  g.visible = true;
  slot.trailTimer = 0;

  const isE = visual.astraSchool === 'E', isF = visual.astraSchool === 'F', isW = visual.astraSchool === 'W';
  const isMud = visual.astraVariant === 'MUD';
  const count = quality === 'LOW' ? (isE ? 3 : 2) : (isE ? 6 : (isF ? 4 : 4));

  slot.core.geometry = isW ? GEO.crescent : (isF ? GEO.spear : GEO.boulder);
  slot.coreMat.color.setHex(visual.coreMat.color);
  slot.coreMat.map = visual.coreMat.map || null;
  slot.coreMat.blending = isMud || isE ? THREE.NormalBlending : THREE.AdditiveBlending;
  slot.coreMat.toneMapped = isMud || isE;
  slot.coreMat.needsUpdate = true;
  slot.core.visible = true;

  for (let i = 0; i < slot.parts.length; i++) {
    const p = slot.parts[i];
    if (i >= count) { p.mesh.visible = false; continue; }
    p.mesh.visible = true;
    const sat = visual.satellites[i % visual.satellites.length];
    p.mesh.geometry = isE ? GEO.boulder : (isF ? GEO.wing : GEO.crescent);
    p.mat.blending = (isMud || isE) ? THREE.NormalBlending : THREE.AdditiveBlending;
    p.mat.toneMapped = isMud || isE;
    p.mat.color.setHex(sat?.color || visual.glowColor);
    p.mat.map = sat?.map || null;
    p.mat.opacity = isMud ? 0.95 : 0.9;
    p.mat.needsUpdate = true;
  }
}

export function updateRadialAstraVisual(slot, r, dt, ps, visual, quality) {
  if (!slot || !slot.group.visible) return;
  const totalDur = r.duration + (r.config?.deflectHold || 0);
  const progress = Math.min(1.0, r.elapsed / totalDur);
  const fade = 1.0 - progress;
  const school = visual?.astraSchool || 'F';
  const variant = visual?.astraVariant || null;
  const rad = r.curRadius;
  const qScale = getAstraQualityScale(quality);

  slot.coreMat.opacity = (variant === 'MUD' ? 0.95 : 0.9) * fade;
  slot.group.rotation.y += (school === 'W' ? 5.2 : (school === 'F' ? 4.4 : 2.8)) * dt;

  if (school === 'W') {
    slot.core.scale.set(Math.max(1.8, rad * 1.15), 2.8 * (0.9 + fade * 0.25), 2.1);
    slot.core.position.set(0, 0.45, rad * 0.35);
    slot.core.rotation.set(0, 0, 0);
  } else if (school === 'F') {
    slot.core.scale.set(2.2, 1.5, 3.0);
    slot.core.position.set(Math.sin(r.elapsed * 5) * rad * 0.55, 0.65, Math.cos(r.elapsed * 5) * rad * 0.55);
    slot.core.rotation.set(0, r.elapsed * 5 + Math.PI / 2, 0);
  } else {
    slot.core.scale.setScalar(1.9);
    slot.core.position.set(0, 0.35, 0);
    slot.core.rotation.x += 2.2 * dt;
  }

  for (let i = 0; i < slot.parts.length; i++) {
    const p = slot.parts[i];
    if (!p.mesh.visible) continue;
    p.mat.opacity = (variant === 'MUD' || school === 'E' ? 0.96 : 0.9) * fade;
    if (school === 'W') {
      const ang = (i / 4) * Math.PI * 2;
      p.mesh.position.set(Math.sin(ang) * rad * 0.78, 0.55, Math.cos(ang) * rad * 0.78);
      p.mesh.rotation.set(0, ang, 0);
      p.mesh.scale.set(Math.max(1.6, rad * 0.72), 2.6, 1.8);
    } else if (school === 'F') {
      const side = i % 2 === 0 ? 1 : -1;
      const flap = Math.sin(r.elapsed * 18) * 0.6 * side;
      const ang = i < 2 ? 0 : Math.PI;
      p.mesh.position.set(Math.sin(ang) * rad * 0.72 + side * 1.1, 0.65 + flap * 0.6, Math.cos(ang) * rad * 0.72);
      p.mesh.rotation.set(0.1, ang + side * 0.55, flap);
      p.mesh.scale.set(3.0, 2.3, 2.2);
    } else {
      const ang = (i / 6) * Math.PI * 2;
      p.mesh.position.set(Math.sin(ang) * rad * 0.85, 0.25 + Math.sin(r.elapsed * 9 + i) * 0.28, Math.cos(ang) * rad * 0.85);
      p.mesh.rotation.x += 3.6 * dt;
      p.mesh.rotation.y += 2.8 * dt;
      p.mesh.scale.setScalar(1.85);
    }
  }

  // Emit signature ground trails (pillars/cracks, 1.5s scorch lines, whirlpools) + variant FX
  slot.trailTimer = (slot.trailTimer || 0) + dt;
  const interval = 0.085 / Math.max(0.4, qScale);
  const ai = ps?.impactVfx?.astraImpact;
  if (slot.trailTimer >= interval) {
    slot.trailTimer = 0;
    const ang = slot.group.rotation.y + (Math.random() - 0.5) * 2.2;
    const px = r.x + Math.sin(ang) * rad * 0.75;
    const pz = r.z + Math.cos(ang) * rad * 0.75;
    if (ai) {
      if (variant === 'STEAM') {
        ai.spawnCloudPuff(px, 0.65, pz, 1.25, 0xf8fafc, 1.25);
      } else if (school === 'E') {
        ai.spawnRockPillar(px, pz, 0.72, variant === 'LAVA', variant === 'MUD');
        ai.spawnTrailStrip(px, pz, ang, variant === 'LAVA' ? 'lavaCrack' : 'crackLine', 1.2, 1.5, 0xffffff, 0.88);
      } else if (school === 'F') {
        ai.spawnTrailStrip(px, pz, ang, variant === 'LAVA' ? 'lavaCrack' : 'scorchLine', 1.4, 1.5, 0xffffff, 0.85);
      } else if (school === 'W') {
        ai.spawnWhirlpool(px, pz, 1.1, variant === 'MUD' ? 0x7a5030 : 0x38bdf8, 1.35);
      }
    }
    if (ps && visual?.particles) {
      const useAlt = visual.particles.altStyle && Math.random() < 0.55;
      const col = useAlt ? visual.particles.altColor : visual.particles.color;
      const st = useAlt ? visual.particles.altStyle : visual.particles.style;
      ps.spawnTrailParticle?.(px, 0.65, pz, Math.sin(ang) * 3.5, 2.8, Math.cos(ang) * 3.5, col, 1.15, st, 0.38);
    }
  }
}
