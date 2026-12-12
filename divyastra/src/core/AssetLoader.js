import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { ASSET_PATHS } from '../config/assets.js';
import { extractTreeGeometry, loadTreeManifest, getTreeRadius } from '../maps/kit/vegGlb.js';

function toWebPath(path) {
  if (!path) return '';
  return path.startsWith('public/') ? `./${path.slice(7)}` : path;
}

const HERO_CLIP_STATES = ['idle', 'run', 'attack', 'hit', 'death'];

function mapHeroClipStates(animations = []) {
  const clips = animations.map((c) => c.name);
  const mapped = [];
  for (const state of HERO_CLIP_STATES) {
    const match = animations.find((c) => c.name.toLowerCase() === state)
      || animations.find((c) => c.name.toLowerCase().includes(state));
    if (match) mapped.push(`${match.name}->${state}`);
  }
  return { clips, mapped };
}

export class AssetLoader {
  constructor() {
    this.icons = new Map();
    this.iconUrls = new Map();
    this.models = new Map();
    this.modelAnimations = new Map();
    this._modelPromises = new Map();
    this.treeGeometries = new Map();
    this.audioBuffers = new Map();
    this.rawAudio = new Map();
    this.audioCtx = null;
    this.gltfLoader = new GLTFLoader();
    this.loaded = false;
    this._readyPromise = null;
  }

  whenReady() {
    return this._readyPromise || Promise.resolve();
  }

  async loadAll(audioCtx = null) {
    if (this._readyPromise) return this._readyPromise;
    if (audioCtx) this.audioCtx = audioCtx;
    const tasks = [];
    const queue = (group, fn) => Object.entries(group || {}).forEach(([k, p]) => tasks.push(fn(k, p)));
    queue(ASSET_PATHS.spells, (id, p) => this.loadIcon(id, p));
    queue(ASSET_PATHS.heroes, (id, p) => this.loadModel(`hero_${id}`, p));
    queue(ASSET_PATHS.props, (id, p) => this.loadModel(`prop_${id}`, p));
    queue(ASSET_PATHS.sfx, (k, p) => this.loadAudio(k, p));
    if (ASSET_PATHS.trees) tasks.push(this.loadTreeModels(Object.keys(ASSET_PATHS.trees)));

    this._readyPromise = Promise.allSettled(tasks).then(() => {
      this.loaded = true;
    });
    return this._readyPromise;
  }

  loadIcon(id, rawPath) {
    return new Promise((resolve) => {
      const candidates = [
        toWebPath(rawPath),
        toWebPath(rawPath).replace(/\.png$/i, '.svg')
      ];

      const tryNext = (index) => {
        if (index >= candidates.length) {
          resolve(null);
          return;
        }
        const url = candidates[index];
        const img = new Image();
        img.onload = () => {
          this.icons.set(id, img);
          this.iconUrls.set(id, url);
          resolve(img);
        };
        img.onerror = () => tryNext(index + 1);
        img.src = url;
      };

      tryNext(0);
    });
  }

  loadModel(key, rawPath) {
    if (this._modelPromises.has(key)) return this._modelPromises.get(key);
    const p = new Promise((resolve) => {
      const url = toWebPath(rawPath);
      this.gltfLoader.load(
        url,
        (gltf) => {
          if (gltf && gltf.scene) {
            this.models.set(key, gltf.scene);
            const anims = gltf.animations || [];
            this.modelAnimations.set(key, anims);
            if (key.startsWith('hero_')) {
              const { clips, mapped } = mapHeroClipStates(anims);
              console.info(`[HeroRig] ${key.slice(5)}: clips=[${clips.join(', ')}] -> states=[${mapped.join(', ')}]`);
            }
          }
          resolve(gltf);
        },
        undefined,
        () => resolve(null) // Silently fall back to procedural
      );
    });
    this._modelPromises.set(key, p);
    return p;
  }

  async loadTreeModels(treeIds = []) {
    const tasks = [loadTreeManifest()];
    for (const id of treeIds) {
      const rawPath = ASSET_PATHS.trees?.[id];
      if (rawPath) tasks.push(this.loadModel(`tree_${id}`, rawPath));
    }
    await Promise.allSettled(tasks);
  }

  async loadAudio(key, rawPath) {
    try {
      const url = toWebPath(rawPath);
      const res = await fetch(url);
      if (!res.ok) return null;
      const arrayBuffer = await res.arrayBuffer();
      this.rawAudio.set(key, arrayBuffer);
      if (this.audioCtx) {
        await this._decodeAudio(key, arrayBuffer);
      }
      return arrayBuffer;
    } catch {
      return null; // Silently fall back to procedural sound
    }
  }

  async _decodeAudio(key, arrayBuffer) {
    if (!this.audioCtx) return;
    try {
      const decoded = await this.audioCtx.decodeAudioData(arrayBuffer.slice(0));
      this.audioBuffers.set(key, decoded);
    } catch {
      // Ignore audio decode errors
    }
  }

  async setAudioContext(ctx) {
    if (!ctx) return;
    this.audioCtx = ctx;
    const decodePromises = [];
    for (const [key, rawBuffer] of this.rawAudio.entries()) {
      if (!this.audioBuffers.has(key)) {
        decodePromises.push(this._decodeAudio(key, rawBuffer));
      }
    }
    await Promise.allSettled(decodePromises);
  }

  getSpellIcon(spellId) {
    return this.icons.get(spellId) || null;
  }

  getSpellIconUrl(spellId) {
    return this.iconUrls.get(spellId) || null;
  }

  hasSpellIcon(spellId) {
    return this.iconUrls.has(spellId);
  }

  getHeroModel(heroId) {
    const scene = this.models.get(`hero_${heroId}`);
    return scene ? SkeletonUtils.clone(scene) : null;
  }

  getHeroAnimations(heroId) {
    return this.modelAnimations.get(`hero_${heroId}`) || [];
  }

  hasHeroModel(heroId) {
    return this.models.has(`hero_${heroId}`);
  }

  getPropModel(propKey) {
    const scene = this.models.get(`prop_${propKey}`);
    return scene ? scene.clone(true) : null;
  }

  hasPropModel(propKey) {
    return this.models.has(`prop_${propKey}`);
  }

  getTreeGeometry(treeId) {
    let geo = this.treeGeometries.get(treeId);
    if (!geo) {
      const scene = this.models.get(`tree_${treeId}`);
      if (!scene) return null;
      geo = extractTreeGeometry(scene);
      if (geo) this.treeGeometries.set(treeId, geo);
    }
    return geo ? geo.clone() : null;
  }

  getTreeRadius(treeId, fallback = 0.5) {
    return getTreeRadius(treeId, fallback);
  }

  getAudioBuffer(soundKey) {
    return this.audioBuffers.get(soundKey) || null;
  }

  hasAudioBuffer(soundKey) {
    return this.audioBuffers.has(soundKey);
  }
}

export const assetLoader = new AssetLoader();
