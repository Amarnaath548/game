import * as THREE from 'three';
import { PALETTE } from '../config/palette.js';
import { QUALITY_PRESETS, getSavedQuality } from '../config/quality.js';

const litPickups = !!QUALITY_PRESETS[getSavedQuality()]?.litPickups;

// Global shared materials (flatShading: true, zero textures) for mobile WebGL
// Sage-style palette (matches the low-poly ascetic reference art)
export const SKIN_COLOR = 0xd69c68;
export const HAIR_COLOR = 0x3a2515;
export const BEAD_COLOR = 0x7a4325;
export const CLAY_COLOR = 0x8c5a33;
export const CLOTH_SAND = PALETTE.bone;

export const MAT_SKIN = new THREE.MeshLambertMaterial({ color: SKIN_COLOR, flatShading: true });
export const MAT_WOOD = new THREE.MeshLambertMaterial({ color: 0x5c3a21, flatShading: true });
export const MAT_GOLD = litPickups
  ? new THREE.MeshStandardMaterial({ color: PALETTE.gold, metalness: 0.85, roughness: 0.28, envMapIntensity: 1.2, flatShading: true })
  : new THREE.MeshLambertMaterial({ color: PALETTE.gold, flatShading: true });
export const MAT_ORANGE_FIRE = new THREE.MeshLambertMaterial({ color: PALETTE.elements.AGNI, flatShading: true });
export const MAT_CRIMSON = new THREE.MeshLambertMaterial({ color: PALETTE.sindoor, flatShading: true });
export const MAT_SEAFOAM = new THREE.MeshLambertMaterial({ color: PALETTE.elements.JALA, flatShading: true });
export const MAT_TURBAN_TAIL = new THREE.MeshLambertMaterial({ color: PALETTE.elements.JALA, flatShading: true });
export const MAT_STONE_GREY = litPickups
  ? new THREE.MeshStandardMaterial({ color: PALETTE.stone, metalness: 0.05, roughness: 0.88, envMapIntensity: 0.5, flatShading: true })
  : new THREE.MeshLambertMaterial({ color: PALETTE.stone, flatShading: true });
export const MAT_BEARD = new THREE.MeshLambertMaterial({ color: PALETTE.bone, flatShading: true });
export const MAT_ROCK = litPickups
  ? new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.08, roughness: 0.85, envMapIntensity: 0.5, flatShading: true })
  : new THREE.MeshLambertMaterial({ color: 0x475569, flatShading: true });
export const MAT_SASH = litPickups
  ? new THREE.MeshStandardMaterial({ color: PALETTE.gold, metalness: 0.75, roughness: 0.32, envMapIntensity: 1.1, flatShading: true })
  : new THREE.MeshLambertMaterial({ color: PALETTE.gold, flatShading: true });

export const MAT_SHIELD = new THREE.MeshPhysicalMaterial({
  color: PALETTE.elements.JALA,
  metalness: 0.0,
  roughness: 0.12,
  transparent: true,
  opacity: 0.26,
  clearcoat: 1.0,
  envMapIntensity: 1.4,
  depthWrite: false
});
MAT_SHIELD.onBeforeCompile = (shader) => {
  shader.uniforms.uRimColor = { value: new THREE.Color(0x66e8ff) };
  shader.uniforms.uRimPower = { value: 2.4 };
  shader.uniforms.uRimStrength = { value: 1.8 };
  shader.fragmentShader =
    'uniform vec3 uRimColor;\nuniform float uRimPower;\nuniform float uRimStrength;\n' +
    shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
       float fres = pow(max(0.0001, 1.0 - saturate(dot(normalize(vNormal + vec3(1e-5)), normalize(vViewPosition + vec3(1e-5))))), uRimPower);
       totalEmissiveRadiance += uRimColor * fres * uRimStrength;`
    );
};
MAT_SHIELD.customProgramCacheKey = () => 'shield-fresnel-rim';

// Shared inverted-hull outline materials (back-face, flat solid colour, no lighting)
export const MAT_OUTLINE_PLAYER = new THREE.MeshBasicMaterial({
  color: PALETTE.gold,
  side: THREE.BackSide
});

export const MAT_OUTLINE_ENEMY = new THREE.MeshBasicMaterial({
  color: 0x15172B,
  side: THREE.BackSide
});

const matCache = new Map();
const glowMatCache = new Map();
const tipMatCache = new Map();

/**
 * Returns or creates a shared emissive tip MeshLambertMaterial for staff heads.
 */
export function getEmissiveTipMaterial(hexColor) {
  const key = Number(hexColor);
  if (!tipMatCache.has(key)) {
    tipMatCache.set(key, litPickups
      ? new THREE.MeshStandardMaterial({
        color: key,
        emissive: key,
        emissiveIntensity: 1.9,
        metalness: 0.1,
        roughness: 0.25,
        flatShading: true
      })
      : new THREE.MeshBasicMaterial({ color: key }));
  }
  return tipMatCache.get(key);
}

/**
 * Returns or creates a shared MeshLambertMaterial for a given color.
 */
export function getHeroMaterial(hexColor) {
  const key = Number(hexColor);
  if (!matCache.has(key)) {
    matCache.set(key, new THREE.MeshLambertMaterial({
      color: key,
      flatShading: true,
      emissive: 0x000000
    }));
  }
  return matCache.get(key);
}

/**
 * Returns or creates a shared halo glow BasicMaterial for a given accent color.
 */
export function getGlowMaterial(hexColor) {
  const key = Number(hexColor);
  if (!glowMatCache.has(key)) {
    const m = new THREE.MeshBasicMaterial({
      color: key,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    m.userData.keepTransparent = true;
    glowMatCache.set(key, m);
  }
  return glowMatCache.get(key);
}

// Reusable primitive geometries cache
export const GEO_CACHE = {
  head: new THREE.SphereGeometry(0.22, 12, 10),
  nose: new THREE.ConeGeometry(0.035, 0.08, 4),
  upperTorso: new THREE.CylinderGeometry(0.24, 0.17, 0.48, 10),
  shoulderJoint: new THREE.SphereGeometry(0.13, 8, 6),
  dhoti: new THREE.CylinderGeometry(0.18, 0.32, 0.46, 10, 1, true),
  waistSash: new THREE.TorusGeometry(0.21, 0.045, 6, 12),
  limbSegment: new THREE.CylinderGeometry(0.065, 0.055, 0.28, 8),
  limbJoint: new THREE.SphereGeometry(0.065, 6, 5),
  mittenFist: new THREE.DodecahedronGeometry(0.075, 0),
  wedgeFoot: new THREE.BoxGeometry(0.11, 0.07, 0.22),
  staffShaft: new THREE.CylinderGeometry(0.03, 0.035, 1.55, 8),
  staffOrb: new THREE.IcosahedronGeometry(0.11, 1),
  staffAccentRing: new THREE.CylinderGeometry(0.052, 0.052, 0.04, 8),
  shield: new THREE.SphereGeometry(1.6, 12, 12)
};
