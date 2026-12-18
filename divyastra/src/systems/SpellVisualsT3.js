import * as THREE from 'three';

const SIDE_MIX = {
  LAVA: { color: 0xff6a00, texKey: 'crackGlow', particleStyle: 'DROPLET', particleColor: 0xff5500 },
  MUD: { color: 0x6b4423, texKey: 'rock', particleStyle: 'SHARD', particleColor: 0x785535 },
  STEAM: { color: 0xe2e8f0, texKey: 'smoke', particleStyle: 'EMBER', particleColor: 0xf1f5f9 }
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
    shellMat: { ...base.shellMat, color: mix.color, map: texFn ? texFn() : base.shellMat.map },
    satellites: base.satellites.map((s, idx) => {
      const copy = cloneSat(s);
      if (idx % 2 === 1) {
        copy.color = mix.color;
        if (texFn) copy.map = texFn();
      }
      return copy;
    }),
    trail: { ...base.trail, colorEnd: mix.color },
    particles: { ...base.particles, altStyle: mix.particleStyle, altColor: mix.particleColor }
  };
}

export function getT3Visuals(GEO, TEX) {
  const prithviSatellites = [];
  for (let i = 0; i < 5; i++) {
    prithviSatellites.push({
      geo: GEO.boulder,
      color: i % 2 === 0 ? 0x8c7b65 : 0xa16207,
      map: TEX.rock(),
      additive: false,
      opacity: 1.0,
      scale: [0.68, 0.65, 0.68],
      orbitRadius: 1.12,
      orbitSpeed: 2.8,
      orbitPhase: (i / 5) * Math.PI * 2,
      spinX: 2.5,
      spinY: 3.0
    });
  }

  const E_ASTRA = {
    isAstra: true,
    astraSchool: 'E',
    coreGeo: GEO.sphere,
    coreMat: { color: 0xfbbf24, map: TEX.glow(), additive: true, opacity: 0.95 },
    coreScale: [1.15, 1.15, 1.15],
    shellGeo: GEO.flatRing,
    shellMat: { color: 0xe3b04b, map: TEX.rune(), additive: true, opacity: 0.78 },
    shellScale: [1.55, 1.55, 1.55],
    satellites: prithviSatellites,
    glowColor: 0xfbbf24,
    glowScale: 3.8,
    anim: { alignDir: false, spinY: 2.4, pulseHalo: true },
    trail: {
      geo: GEO.trailBox, colorStart: 0xfbbf24, colorEnd: 0x7c6d5a,
      opacity: 0.72, scaleStart: 1.15, scaleEnd: 0.35, mode: 'linear', spread: 0.32
    },
    particles: { style: 'SHARD', color: 0xa16207, altStyle: 'EMBER', altColor: 0xfacc15, interval: 0.04 }
  };

  const F_ASTRA = {
    isAstra: true,
    astraSchool: 'F',
    coreGeo: GEO.spear,
    coreMat: { color: 0xfef08a, map: TEX.flame(), additive: true, opacity: 0.98 },
    coreScale: [1.45, 1.15, 1.9],
    shellGeo: GEO.teardrop,
    shellMat: { color: 0xff5500, map: TEX.flame(), additive: true, opacity: 0.72 },
    shellScale: [1.55, 1.25, 1.75],
    satellites: [
      { geo: GEO.wing, color: 0xff7b00, map: TEX.flame(), additive: true, opacity: 0.88, scale: [1.6, 1.45, 1.35], pos: [0.68, 0, -0.35], rot: [0, -0.55, 0.25] },
      { geo: GEO.wing, color: 0xff7b00, map: TEX.flame(), additive: true, opacity: 0.88, scale: [1.6, 1.45, 1.35], pos: [-0.68, 0, -0.35], rot: [0, 0.55, -0.25] },
      { geo: GEO.teardrop, color: 0xfef08a, additive: true, opacity: 0.78, scale: [0.75, 0.75, 1.3], pos: [0, 0.18, -0.55] }
    ],
    glowColor: 0xff6b00,
    glowScale: 4.2,
    anim: { alignDir: true, flicker: true },
    trail: {
      geo: GEO.trailRibbon, map: TEX.flame(), colorStart: 0xfef08a, colorEnd: 0xc8431e,
      opacity: 0.78, scaleStart: 1.9, scaleEnd: 0.55, mode: 'wake', spread: 0.55
    },
    particles: { style: 'EMBER', color: 0xff6b00, altStyle: 'EMBER', altColor: 0xfef08a, interval: 0.035 }
  };

  const W_ASTRA = {
    isAstra: true,
    astraSchool: 'W',
    coreGeo: GEO.sphere,
    coreMat: { color: 0xa5f3fc, map: TEX.water(), additive: true, opacity: 0.92 },
    coreScale: [1.15, 1.3, 1.15],
    shellGeo: GEO.sphere,
    shellMat: { color: 0x06b6d4, map: TEX.water(), additive: true, opacity: 0.55 },
    shellScale: [1.65, 1.5, 1.65],
    satellites: [
      { geo: GEO.ring, color: 0x22d3ee, map: TEX.water(), additive: true, opacity: 0.85, scale: [1.15, 1.15, 1.15], pos: [0, -0.36, 0], rot: [Math.PI / 2, 0, 0], spinZ: 6.5 },
      { geo: GEO.ring, color: 0x38bdf8, map: TEX.water(), additive: true, opacity: 0.85, scale: [1.45, 1.45, 1.45], pos: [0, 0.02, 0], rot: [Math.PI / 2, 0, 0], spinZ: -7.5 },
      { geo: GEO.ring, color: 0xe0f2fe, map: TEX.foam(), additive: true, opacity: 0.85, scale: [1.75, 1.75, 1.75], pos: [0, 0.4, 0], rot: [Math.PI / 2, 0, 0], spinZ: 8.5 }
    ],
    glowColor: 0x22d3ee,
    glowScale: 4.0,
    anim: { alignDir: false, spinY: 6.0, wobble: true, wobbleAmt: 0.1, wobbleSpeed: 10 },
    trail: {
      geo: GEO.trailRibbon, map: TEX.water(), colorStart: 0xa5f3fc, colorEnd: 0x0284c7,
      opacity: 0.68, scaleStart: 1.75, scaleEnd: 0.45, mode: 'spiral', spread: 0.48
    },
    particles: { style: 'DROPLET', color: 0x38bdf8, altStyle: 'DROPLET', altColor: 0xe0f2fe, interval: 0.04 }
  };

  return {
    E_ASTRA,
    E_E_E: E_ASTRA,
    F_ASTRA,
    F_F_F: F_ASTRA,
    W_ASTRA,
    W_W_W: W_ASTRA,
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
  for (let i = 0; i < 5; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff, transparent: true, opacity: 0.9,
      blending: THREE.AdditiveBlending, toneMapped: false, depthWrite: false
    });
    const m = new THREE.Mesh(GEO.boulder, mat);
    m.visible = false;
    group.add(m);
    parts.push({ mesh: m, mat });
  }
  const coreMat = new THREE.MeshBasicMaterial({
    color: 0xffffff, transparent: true, opacity: 0.9,
    blending: THREE.AdditiveBlending, toneMapped: false, depthWrite: false
  });
  const core = new THREE.Mesh(GEO.sphere, coreMat);
  core.visible = false;
  group.add(core);
  scene.add(group);
  return { group, parts, core, coreMat };
}

export function setupRadialAstraVisual(slot, x, z, visual, quality, GEO) {
  if (!slot || !visual?.isAstra) return;
  const g = slot.group;
  g.position.set(x, 0.75, z);
  g.rotation.set(0, 0, 0);
  g.visible = true;
  const isLow = quality === 'LOW';
  const count = isLow ? 2 : (visual.astraSchool === 'E' ? 5 : (visual.astraSchool === 'F' ? 4 : 3));

  slot.core.geometry = visual.coreGeo;
  slot.coreMat.color.setHex(visual.coreMat.color);
  slot.coreMat.map = visual.coreMat.map || null;
  slot.coreMat.needsUpdate = true;
  slot.core.scale.setScalar(visual.astraSchool === 'W' ? 1.4 : 1.1);
  slot.core.visible = !isLow;

  for (let i = 0; i < slot.parts.length; i++) {
    const p = slot.parts[i];
    if (i >= count) { p.mesh.visible = false; continue; }
    p.mesh.visible = true;
    const sat = visual.satellites[i % visual.satellites.length];
    if (visual.astraSchool === 'E') {
      p.mesh.geometry = GEO.boulder;
      p.mat.blending = THREE.NormalBlending;
    } else if (visual.astraSchool === 'F') {
      p.mesh.geometry = GEO.spear;
      p.mat.blending = THREE.AdditiveBlending;
    } else {
      p.mesh.geometry = GEO.ring;
      p.mat.blending = THREE.AdditiveBlending;
    }
    p.mat.color.setHex(sat?.color || visual.glowColor);
    p.mat.map = sat?.map || null;
    p.mat.opacity = 0.9;
    p.mat.needsUpdate = true;
  }
}

export function updateRadialAstraVisual(slot, r, dt, ps, visual, quality) {
  if (!slot || !slot.group.visible) return;
  const progress = Math.min(1.0, r.elapsed / (r.duration + (r.config?.deflectHold || 0)));
  const fade = 1.0 - progress;
  slot.coreMat.opacity = 0.85 * fade;
  slot.core.scale.setScalar(0.9 + progress * 0.9);
  slot.group.rotation.y += (visual?.astraSchool === 'W' ? 7.5 : 3.2) * dt;

  const rad = r.curRadius;
  const isW = visual?.astraSchool === 'W';
  const isF = visual?.astraSchool === 'F';
  for (let i = 0; i < slot.parts.length; i++) {
    const p = slot.parts[i];
    if (!p.mesh.visible) continue;
    p.mat.opacity = (isW || isF ? 0.88 : 1.0) * fade;
    if (isW) {
      const tierScale = Math.max(0.5, rad * (0.45 + i * 0.28));
      p.mesh.position.set(0, -0.3 + i * 0.55, 0);
      p.mesh.rotation.set(Math.PI / 2, 0, r.elapsed * (i % 2 === 0 ? 7 : -8));
      p.mesh.scale.set(tierScale, tierScale, 1.2);
    } else if (isF) {
      const ang = (i / 4) * Math.PI * 2;
      p.mesh.position.set(Math.sin(ang) * rad * 0.85, 0.15, Math.cos(ang) * rad * 0.85);
      p.mesh.rotation.set(0, ang, 0);
      p.mesh.scale.set(1.6, 1.1, 2.0);
    } else {
      const ang = (i / 5) * Math.PI * 2;
      p.mesh.position.set(Math.sin(ang) * rad * 0.88, 0.15 + Math.sin(r.elapsed * 8 + i) * 0.2, Math.cos(ang) * rad * 0.88);
      p.mesh.rotation.x += 3.5 * dt;
      p.mesh.rotation.y += 2.5 * dt;
      p.mesh.scale.setScalar(1.35);
    }
  }

  if (ps && quality !== 'LOW' && Math.random() < 0.45 && visual?.particles) {
    const ang = Math.random() * Math.PI * 2;
    const px = r.x + Math.cos(ang) * rad * 0.8;
    const pz = r.z + Math.sin(ang) * rad * 0.8;
    const useAlt = visual.particles.altStyle && Math.random() < 0.5;
    const col = useAlt ? visual.particles.altColor : visual.particles.color;
    const st = useAlt ? visual.particles.altStyle : visual.particles.style;
    if (ps.spawnTrailParticle) {
      ps.spawnTrailParticle(px, 0.55, pz, Math.cos(ang) * 3, 2.2, Math.sin(ang) * 3, col, 0.9, st, 0.32);
    } else {
      ps.spawnBurst(px, 0.55, pz, col, 2, 5, 0.9, st);
    }
  }
}
