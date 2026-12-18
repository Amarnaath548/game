export function getT2Visuals(GEO, TEX) {
  const lavaBase = (primaryColor, glowCol) => ({
    coreGeo: GEO.boulder,
    coreMat: { color: primaryColor, map: TEX.crackGlow(), additive: false, opacity: 1.0 },
    coreScale: [1.05, 1.05, 1.05],
    shellGeo: GEO.boulder,
    shellMat: { color: glowCol, map: TEX.crackGlow(), additive: true, opacity: 0.65 },
    shellScale: [1.14, 1.14, 1.14],
    satellites: [
      { geo: GEO.glint, color: 0xfacc15, additive: true, opacity: 0.9, scale: [0.55, 0.55, 0.55], pos: [0.45, 0.25, 0], orbitRadius: 0.55, orbitSpeed: 3.5 },
      { geo: GEO.trailSphere, color: 0xff5500, additive: true, opacity: 0.85, scale: [0.65, 0.9, 0.65], pos: [-0.35, -0.35, 0], bobAmp: 0.14 }
    ],
    glowColor: 0xff6a00,
    glowScale: 2.3,
    anim: { alignDir: false, spinX: 2.2, spinY: 1.8, spinZ: 0.8, wobble: false },
    trail: {
      geo: GEO.trailSphere, map: TEX.glow(), colorStart: 0xff6a00, colorEnd: 0x7c2d12,
      opacity: 0.72, scaleStart: 0.8, scaleEnd: 0.25, mode: 'drip', spread: 0.45
    },
    particles: { style: 'DROPLET', color: 0xff5500, altStyle: 'EMBER', altColor: 0xfacc15, interval: 0.06 }
  });

  const steamBase = (tintColor) => ({
    coreGeo: GEO.sphere,
    coreMat: { color: 0xf8fafc, map: TEX.smoke(), additive: true, opacity: 0.75 },
    coreScale: [1.05, 0.95, 1.05],
    shellGeo: GEO.sphere,
    shellMat: { color: tintColor, map: TEX.smoke(), additive: true, opacity: 0.48 },
    shellScale: [1.45, 1.3, 1.45],
    satellites: [
      { geo: GEO.sphere, color: 0xe2e8f0, map: TEX.smoke(), additive: true, opacity: 0.5, scale: [0.65, 0.65, 0.65], orbitRadius: 0.48, orbitSpeed: 2.8, bobAmp: 0.15 },
      { geo: GEO.sphere, color: 0xcbd5e1, map: TEX.smoke(), additive: true, opacity: 0.45, scale: [0.7, 0.7, 0.7], orbitRadius: 0.52, orbitSpeed: -2.4, orbitTilt: 0.9 },
      { geo: GEO.sphere, color: tintColor, map: TEX.smoke(), additive: true, opacity: 0.4, scale: [0.58, 0.58, 0.58], orbitRadius: 0.42, orbitSpeed: 3.1, orbitTilt: -0.7 }
    ],
    glowColor: 0xe2e8f0,
    glowScale: 2.5,
    anim: { alignDir: false, spinY: 1.5, wobble: true, wobbleAmt: 0.12, wobbleSpeed: 9 },
    trail: {
      geo: GEO.trailSphere, map: TEX.smoke(), colorStart: 0xf1f5f9, colorEnd: 0x94a3b8,
      opacity: 0.52, scaleStart: 0.95, scaleEnd: 1.9, mode: 'linear', spread: 0.2
    },
    particles: { style: 'EMBER', color: 0xe2e8f0, altStyle: 'EMBER', altColor: tintColor, interval: 0.07 }
  });

  const mudBase = (coreCol, rimCol) => ({
    coreGeo: GEO.boulder,
    coreMat: { color: coreCol, map: TEX.rock(), additive: false, opacity: 1.0 },
    coreScale: [1.05, 0.88, 1.1],
    shellGeo: GEO.sphere,
    shellMat: { color: rimCol, additive: true, opacity: 0.22 },
    shellScale: [1.15, 0.98, 1.18],
    satellites: [
      { geo: GEO.sphere, color: 0x452b16, additive: false, opacity: 1.0, scale: [0.42, 0.36, 0.42], pos: [0.38, 0.18, 0.15] },
      { geo: GEO.sphere, color: 0x6b4423, additive: false, opacity: 1.0, scale: [0.36, 0.32, 0.36], pos: [-0.36, -0.1, -0.2] },
      { geo: GEO.trailSphere, color: 0x785535, additive: true, opacity: 0.55, scale: [0.45, 0.45, 0.45], orbitRadius: 0.5, orbitSpeed: 4.0 }
    ],
    glowColor: 0x8c5a33,
    glowScale: 1.8,
    anim: { alignDir: false, spinY: 2.0, wobble: true, wobbleAmt: 0.24, wobbleSpeed: 16 },
    trail: {
      geo: GEO.trailSphere, colorStart: 0x6b4423, colorEnd: 0x3b2313,
      opacity: 0.68, scaleStart: 0.72, scaleEnd: 0.22, mode: 'drip', spread: 0.52
    },
    particles: { style: 'DROPLET', color: 0x785535, altStyle: 'SHARD', altColor: 0x5c3a21, interval: 0.06 }
  });

  return {
    E_PARVAT: {
      coreGeo: GEO.boulder,
      coreMat: { color: 0x7c6d5a, map: TEX.crackGlow(), additive: false, opacity: 1.0 },
      coreScale: [1.35, 1.3, 1.35],
      shellGeo: GEO.boulder,
      shellMat: { color: 0xd97706, map: TEX.crackGlow(), additive: true, opacity: 0.48 },
      shellScale: [1.44, 1.4, 1.44],
      satellites: [
        { geo: GEO.glint, color: 0xa16207, additive: false, opacity: 1.0, scale: [0.55, 0.55, 0.55], orbitRadius: 0.85, orbitSpeed: 2.6 },
        { geo: GEO.glint, color: 0x8c7b65, additive: false, opacity: 1.0, scale: [0.48, 0.48, 0.48], orbitRadius: 0.82, orbitSpeed: -2.2, orbitTilt: 0.8 },
        { geo: GEO.trailBox, color: 0xd97706, additive: true, opacity: 0.7, scale: [0.5, 0.5, 0.5], orbitRadius: 0.78, orbitSpeed: 3.1, orbitTilt: -0.6 }
      ],
      glowColor: 0xd97706,
      glowScale: 2.6,
      anim: { alignDir: false, spinX: 3.2, spinY: 1.4, spinZ: 1.8 },
      trail: {
        geo: GEO.trailSphere, map: TEX.smoke(), colorStart: 0xd6b88d, colorEnd: 0x6b5d4d,
        opacity: 0.55, scaleStart: 0.95, scaleEnd: 1.95, mode: 'linear', spread: 0.25
      },
      particles: { style: 'SHARD', color: 0x8c7b65, altStyle: 'EMBER', altColor: 0xd6b88d, interval: 0.055 }
    },

    E_KAVACHA: {
      coreGeo: GEO.glint,
      coreMat: { color: 0x9c896c, map: TEX.rock(), additive: false, opacity: 1.0 },
      coreScale: [1.1, 0.95, 2.2],
      shellGeo: GEO.glint,
      shellMat: { color: 0xe3b04b, additive: true, opacity: 0.6 },
      shellScale: [1.3, 1.15, 2.45],
      satellites: [
        { geo: GEO.glint, color: 0xfacc15, additive: true, opacity: 0.9, scale: [0.45, 0.45, 0.8], pos: [0.28, 0, 0] },
        { geo: GEO.glint, color: 0xfacc15, additive: true, opacity: 0.9, scale: [0.45, 0.45, 0.8], pos: [-0.28, 0, 0] }
      ],
      glowColor: 0xfbbf24,
      glowScale: 1.75,
      anim: { alignDir: true, spinZ: 5.5 },
      trail: {
        geo: GEO.trailBox, colorStart: 0xfbbf24, colorEnd: 0x926c2a,
        opacity: 0.65, scaleStart: 0.6, scaleEnd: 0.12, mode: 'linear', spread: 0.05
      },
      particles: { style: 'SHARD', color: 0xfacc15, interval: 0.08 }
    },

    F_JWALA: {
      coreGeo: GEO.sphere,
      coreMat: { color: 0xfef08a, map: TEX.flame(), additive: true, opacity: 0.95 },
      coreScale: [0.85, 0.85, 0.95],
      shellGeo: GEO.ring,
      shellMat: { color: 0xff6b00, additive: true, opacity: 0.8 },
      shellScale: [1.25, 1.25, 1.25],
      satellites: [
        { geo: GEO.ring, color: 0xffae00, additive: true, opacity: 0.75, scale: [1.1, 1.1, 1.1], rot: [Math.PI / 2, 0, 0] },
        { geo: GEO.sphere, color: 0xff4500, map: TEX.flame(), additive: true, opacity: 0.55, scale: [1.15, 1.15, 1.15] }
      ],
      glowColor: 0xff7b00,
      glowScale: 2.8,
      anim: { alignDir: true, pulseHalo: true, spinZ: 4.5 },
      trail: {
        geo: GEO.trailSphere, map: TEX.glow(), colorStart: 0xff8800, colorEnd: 0xc8431e,
        opacity: 0.72, scaleStart: 0.85, scaleEnd: 0.18, mode: 'spiral', spread: 0.5
      },
      particles: { style: 'EMBER', color: 0xff7b00, altStyle: 'EMBER', altColor: 0xfef08a, interval: 0.05 }
    },

    F_DAHA: {
      coreGeo: GEO.rockShard,
      coreMat: { color: 0x7f1d1d, map: TEX.flame(), additive: false, opacity: 1.0 },
      coreScale: [1.0, 1.0, 1.25],
      shellGeo: GEO.rockShard,
      shellMat: { color: 0xef4444, map: TEX.flame(), additive: true, opacity: 0.55 },
      shellScale: [1.22, 1.22, 1.4],
      satellites: [
        { geo: GEO.trailSpark, color: 0x1c0707, additive: false, opacity: 0.95, scale: [1.1, 1.1, 1.1], orbitRadius: 0.58, orbitSpeed: 5.5 },
        { geo: GEO.trailSpark, color: 0xf97316, additive: true, opacity: 0.9, scale: [0.85, 0.85, 0.85], orbitRadius: 0.68, orbitSpeed: -6.0 }
      ],
      glowColor: 0xdc2626,
      glowScale: 2.2,
      anim: { alignDir: true, flicker: true, spinZ: 6.0 },
      trail: {
        geo: GEO.trailSpark, colorStart: 0xef4444, colorEnd: 0x1c0a0a,
        opacity: 0.72, scaleStart: 0.82, scaleEnd: 0.2, mode: 'sideways', spread: 0.75
      },
      particles: { style: 'EMBER', color: 0xef4444, altStyle: 'EMBER', altColor: 0x450a0a, interval: 0.05, lateralVel: 5.0 }
    },

    W_PRAVAHA: {
      coreGeo: GEO.crescentFlat,
      coreMat: { color: 0x38bdf8, map: TEX.foam(), additive: true, opacity: 0.85 },
      coreScale: [2.2, 1.0, 1.5],
      shellGeo: GEO.crescent,
      shellMat: { color: 0xe0f2fe, map: TEX.foam(), additive: true, opacity: 0.65 },
      shellScale: [1.8, 0.7, 1.3],
      satellites: [
        { geo: GEO.trailSphere, color: 0xf0f9ff, additive: true, opacity: 0.8, scale: [0.5, 0.35, 0.5], pos: [0.75, 0, -0.2] },
        { geo: GEO.trailSphere, color: 0xf0f9ff, additive: true, opacity: 0.8, scale: [0.5, 0.35, 0.5], pos: [-0.75, 0, -0.2] }
      ],
      glowColor: 0x38bdf8,
      glowScale: 2.4,
      anim: { alignDir: true, wobble: true, wobbleAmt: 0.08, wobbleSpeed: 10 },
      trail: {
        geo: GEO.trailRibbon, map: TEX.foam(), colorStart: 0xe0f2fe, colorEnd: 0x0284c7,
        opacity: 0.62, scaleStart: 1.5, scaleEnd: 0.4, mode: 'ribbon', spread: 0
      },
      particles: { style: 'DROPLET', color: 0xe0f2fe, interval: 0.05 }
    },

    W_HIMKANA: {
      coreGeo: GEO.spear,
      coreMat: { color: 0xbae6fd, map: TEX.frost(), additive: true, opacity: 0.92 },
      coreScale: [1.0, 1.0, 1.45],
      shellGeo: GEO.spear,
      shellMat: { color: 0xffffff, additive: true, opacity: 0.45 },
      shellScale: [1.28, 1.28, 1.58],
      satellites: [
        { geo: GEO.glint, color: 0xe0f2fe, additive: true, opacity: 0.9, scale: [1.3, 0.28, 0.55], pos: [0, 0, -0.25] },
        { geo: GEO.glint, color: 0xffffff, additive: true, opacity: 0.9, scale: [0.28, 1.3, 0.55], pos: [0, 0, -0.25] }
      ],
      glowColor: 0xbae6fd,
      glowScale: 2.2,
      anim: { alignDir: true, spinZ: 4.5 },
      trail: {
        geo: GEO.trailSpark, colorStart: 0xffffff, colorEnd: 0x7dd3fc,
        opacity: 0.72, scaleStart: 0.75, scaleEnd: 0.18, mode: 'twinkle', spread: 0.28
      },
      particles: { style: 'DROPLET', color: 0xe0f2fe, altStyle: 'SHARD', altColor: 0xffffff, interval: 0.055 }
    },

    E_LAVA: lavaBase(0x3b241c, 0xff6a00),
    F_LAVA: lavaBase(0x2d1c16, 0xff7b00),
    F_STEAM: steamBase(0xfde68a),
    W_STEAM: steamBase(0xbae6fd),
    E_MUD: mudBase(0x5c3a21, 0x8c6d46),
    W_MUD: mudBase(0x4a311e, 0x38bdf8)
  };
}
