import * as THREE from 'three';
import { applyWindSway } from './vegWind.js';

let _noiseTex = null;

/** Generates and caches a 128x128 tiling sandstone noise CanvasTexture (blotches + fine cracks). */
export function getStoneNoiseTexture() {
  if (_noiseTex) return _noiseTex;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Bright warm-neutral base so multiplying into vertex colors preserves #C9A877
  ctx.fillStyle = '#EFECE6';
  ctx.fillRect(0, 0, size, size);

  let seed = 48271;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Subtle tiling blotches (wrapped across 128px edges)
  for (let i = 0; i < 42; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 6 + rand() * 14;
    const dark = rand() > 0.35;
    ctx.fillStyle = dark ? 'rgba(110, 92, 68, 0.085)' : 'rgba(255, 248, 234, 0.08)';
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        ctx.beginPath();
        ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Fine hairline cracks (wrapped for seamless tiling)
  ctx.strokeStyle = 'rgba(72, 58, 40, 0.16)';
  ctx.lineWidth = 1;
  for (let c = 0; c < 12; c++) {
    let cx = rand() * size;
    let cy = rand() * size;
    let ang = rand() * Math.PI * 2;
    const segs = 4 + Math.floor(rand() * 5);
    for (let s = 0; s < segs; s++) {
      const len = 5 + rand() * 9;
      const nx = cx + Math.cos(ang) * len;
      const ny = cy + Math.sin(ang) * len;
      for (const ox of [-size, 0, size]) {
        for (const oy of [-size, 0, size]) {
          ctx.beginPath();
          ctx.moveTo(cx + ox, cy + oy);
          ctx.lineTo(nx + ox, ny + oy);
          ctx.stroke();
        }
      }
      cx = ((nx % size) + size) % size;
      cy = ((ny % size) + size) % size;
      ang += (rand() - 0.5) * 0.9;
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  _noiseTex = tex;
  return _noiseTex;
}

/** Computes world-space triplanar UVs on a BufferGeometry so merged stone parts tile cleanly. */
export function applyPlanarUVs(geo, scale = 0.42) {
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  if (!pos || !norm) return geo;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const nx = Math.abs(norm.getX(i)), ny = Math.abs(norm.getY(i)), nz = Math.abs(norm.getZ(i));
    let u, v;
    if (ny >= nx && ny >= nz) {
      u = x * scale;
      v = z * scale;
    } else if (nx >= nz) {
      u = z * scale;
      v = y * scale;
    } else {
      u = x * scale;
      v = y * scale;
    }
    uvs[i * 2] = u;
    uvs[i * 2 + 1] = v;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return geo;
}

const _cBase = new THREE.Color(0xC9A877);
const _cDark = new THREE.Color(0x8A7A5A);
const _cMoss = new THREE.Color(0x6F8F3F);
const _cTmp = new THREE.Color();

/** Applies warm sandstone vertex colors (#C9A877) with weathered bottoms (#8A7A5A) and moss (#6F8F3F). */
export function applyStoneVertexColors(geo, { baseY = 0, weatherH = 1.45, mossH = 0.85 } = {}) {
  const pos = geo.attributes.position;
  if (!pos) return geo;
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const h = Math.max(0, y - baseY);
    const wT = Math.min(1, h / weatherH);
    _cTmp.copy(_cDark).lerp(_cBase, wT * wT * (3 - 2 * wT));

    // Patchy moss near the base
    if (h < mossH) {
      const patch = 0.5 + 0.5 * Math.sin(x * 1.9 + z * 2.3) * Math.cos(x * 0.7 - z * 1.4);
      const mT = (1 - h / mossH) * (0.25 + 0.55 * patch);
      _cTmp.lerp(_cMoss, Math.min(0.75, mT));
    }

    // Subtle stone grain variation
    const grain = 0.96 + 0.08 * (0.5 + 0.5 * Math.sin(x * 3.1 + y * 2.7 + z * 1.9));
    colors[i * 3] = _cTmp.r * grain;
    colors[i * 3 + 1] = _cTmp.g * grain;
    colors[i * 3 + 2] = _cTmp.b * grain;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

/** Finalizes a merged stone BufferGeometry with planar UVs and sandstone/moss vertex colors. */
export function finalizeStoneGeo(geo, opts = {}) {
  applyPlanarUVs(geo, opts.uvScale ?? 0.42);
  applyStoneVertexColors(geo, opts);
  return geo;
}

/** Sandstone material: MeshStandardMaterial on MEDIUM/HIGH (no envMap), MeshLambertMaterial on LOW. */
export function createStoneMaterial(qualityTier = 'HIGH') {
  const map = getStoneNoiseTexture();
  if (qualityTier === 'LOW') {
    return new THREE.MeshLambertMaterial({
      color: 0xffffff,
      vertexColors: true,
      map,
      flatShading: true
    });
  }
  return new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    map,
    roughness: 0.88,
    metalness: 0.04,
    flatShading: true,
    envMapIntensity: 0
  });
}

/** Darker sandstone strip material for horizontal carved bands (MEDIUM/HIGH). */
export function createCarvedBandMaterial(qualityTier = 'HIGH') {
  if (qualityTier === 'LOW') {
    return new THREE.MeshLambertMaterial({ color: 0x766144, flatShading: true });
  }
  return new THREE.MeshStandardMaterial({
    color: 0x766144,
    roughness: 0.9,
    metalness: 0.04,
    flatShading: true,
    envMapIntensity: 0
  });
}

/** Brass/gold material (#D9A441) with slight metallic sheen on MEDIUM/HIGH. */
export function createGoldMaterial(qualityTier = 'HIGH') {
  if (qualityTier === 'LOW') {
    return new THREE.MeshLambertMaterial({ color: 0xD9A441, flatShading: true });
  }
  return new THREE.MeshStandardMaterial({
    color: 0xD9A441,
    roughness: 0.34,
    metalness: 0.62,
    flatShading: true,
    envMapIntensity: 0.25
  });
}

/** Cloth banner material (#E8801C saffron or #B3262B deep red) with wind sway on MEDIUM/HIGH. */
export function createBannerMaterial(hexColor, map) {
  const mat = new THREE.MeshLambertMaterial({
    color: hexColor,
    side: THREE.DoubleSide,
    flatShading: true
  });
  if (map && map.qualityTier !== 'LOW') {
    applyWindSway(mat, map, { minY: 0.0, maxY: 1.5, amp: 0.11, freq: 1.8, key: `banner_${hexColor}` });
  }
  return mat;
}
