import { getSavedQuality } from '../config/quality.js';
import { TEX, GEO } from './SpellVisualAssets.js';
import { getT2Visuals } from './SpellVisualsT2.js';
import {
  getT3Visuals, buildRadialAstraPoolSlot, setupRadialAstraVisual, updateRadialAstraVisual
} from './SpellVisualsT3.js';
import {
  applyProjectileVisual as applyVis,
  updateProjectileVisual as updateVis,
  emitWaveFoamParticles
} from './SpellVisualAnimator.js';

let currentQuality = getSavedQuality() || 'HIGH';

const BUDGETS = {
  LOW: { trailCount: 2, maxParticles: 12, useSatellites: false, useGlowSprites: false },
  MEDIUM: { trailCount: 5, maxParticles: 24, useSatellites: true, useGlowSprites: false },
  HIGH: { trailCount: 6, maxParticles: 36, useSatellites: true, useGlowSprites: true }
};

export function setSpellVisualQuality(tier) {
  const key = (tier || 'HIGH').toUpperCase();
  if (BUDGETS[key]) currentQuality = key;
}

export function getSpellVisualQuality() {
  return currentQuality;
}

export function getVisualBudget() {
  return BUDGETS[currentQuality] || BUDGETS.HIGH;
}

export function getSpellTextures() { return TEX; }
export function getSpellGeos() { return GEO; }
export { buildRadialAstraPoolSlot, setupRadialAstraVisual, updateRadialAstraVisual, emitWaveFoamParticles };

function buildVisualMap() {
  const t1 = {
    E: {
      coreGeo: GEO.rockShard,
      coreMat: { color: 0x8c7b65, map: TEX.rock(), additive: false, opacity: 1.0 },
      coreScale: [1.05, 1.05, 1.05],
      shellGeo: GEO.rockShard,
      shellMat: { color: 0xd97706, additive: true, opacity: 0.25 },
      shellScale: [1.18, 1.18, 1.18],
      satellites: [
        { geo: GEO.glint, color: 0xfbbf24, additive: true, opacity: 0.92, scale: [0.48, 0.48, 0.72], pos: [0.34, 0.14, 0.1], rot: [0.3, 0.2, 0.5] },
        { geo: GEO.glint, color: 0xfde047, additive: true, opacity: 0.88, scale: [0.4, 0.4, 0.6], pos: [-0.3, -0.1, -0.15], rot: [-0.4, 0.5, 0.2] }
      ],
      glowColor: 0xe3b04b,
      glowScale: 1.9,
      anim: { alignDir: false, spinX: 1.6, spinY: 2.4, spinZ: 0.7 },
      trail: {
        geo: GEO.trailBox, map: TEX.smoke(), colorStart: 0xc2a378, colorEnd: 0x6b5d4d,
        opacity: 0.55, scaleStart: 0.68, scaleEnd: 1.15, mode: 'drip', spread: 0.22
      },
      particles: { style: 'SHARD', color: 0x8c7b65, altStyle: 'EMBER', altColor: 0xd6b88d, interval: 0.075 }
    },
    F: {
      coreGeo: GEO.teardrop,
      coreMat: { color: 0xff6b1a, map: TEX.flame(), additive: true, opacity: 0.95 },
      coreScale: [1.0, 1.0, 1.15],
      shellGeo: GEO.teardrop,
      shellMat: { color: 0xfef08a, additive: true, opacity: 0.58 },
      shellScale: [0.72, 0.72, 1.25],
      satellites: [
        { geo: GEO.glint, color: 0xfef08a, additive: true, opacity: 0.95, scale: [0.5, 0.5, 1.1], pos: [0, 0, 0.42] }
      ],
      glowColor: 0xff7b00,
      glowScale: 2.2,
      anim: { alignDir: true, flicker: true },
      trail: {
        geo: GEO.trailSphere, map: TEX.smoke(), colorStart: 0x5c3a28, colorEnd: 0x111111,
        opacity: 0.65, scaleStart: 0.7, scaleEnd: 1.25, mode: 'linear', spread: 0.12, additive: false
      },
      particles: { style: 'EMBER', color: 0xff7b00, altStyle: 'EMBER', altColor: 0xfef08a, interval: 0.06 }
    },
    W: {
      coreGeo: GEO.sphere,
      coreMat: { color: 0xd8f8ff, map: TEX.glow(), additive: true, opacity: 0.9 },
      coreScale: [0.72, 0.72, 0.72],
      shellGeo: GEO.sphere,
      shellMat: { color: 0x2fb5c9, map: TEX.water(), additive: true, opacity: 0.62 },
      shellScale: [1.18, 1.18, 1.18],
      satellites: [
        { geo: GEO.trailSphere, color: 0xbae6fd, additive: true, opacity: 0.75, scale: [0.42, 0.42, 0.42], orbitRadius: 0.52, orbitSpeed: 5.0 }
      ],
      glowColor: 0x38bdf8,
      glowScale: 2.1,
      anim: { alignDir: true, wobble: true, wobbleAmt: 0.16, wobbleSpeed: 14 },
      trail: {
        geo: GEO.trailRibbon, map: TEX.water(), colorStart: 0x7dd3fc, colorEnd: 0x0284c7,
        opacity: 0.65, scaleStart: 1.0, scaleEnd: 0.25, mode: 'ribbon', spread: 0
      },
      particles: { style: 'DROPLET', color: 0xbae6fd, interval: 0.065 }
    }
  };
  return { ...t1, ...getT2Visuals(GEO, TEX), ...getT3Visuals(GEO, TEX) };
}

let VISUAL_MAP = null;
function getMap() {
  if (!VISUAL_MAP) VISUAL_MAP = buildVisualMap();
  return VISUAL_MAP;
}

export function getSpellVisual(spellConfig) {
  const map = getMap();
  const id = typeof spellConfig === 'string' ? spellConfig : (spellConfig?.id || '');
  if (map[id]) return map[id];
  const school = spellConfig?.school || (id.includes('W') ? 'W' : (id.includes('E') ? 'E' : 'F'));
  if (spellConfig?.tier === 3) return map[`${school}_ASTRA`] || map.F_ASTRA;
  return map[school] || map.F;
}

export function applyProjectileVisual(proj, spellConfig) {
  applyVis(proj, getSpellVisual(spellConfig), getVisualBudget());
}

export function updateProjectileVisual(proj, dt, particleSys) {
  updateVis(proj, dt, particleSys, getVisualBudget());
}
