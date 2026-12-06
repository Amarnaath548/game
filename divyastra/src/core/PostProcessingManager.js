import * as THREE from 'three';
import { QUALITY_PRESETS } from '../config/quality.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const BASE_BLOOM_STRENGTH = 0.34;
const BASE_BLOOM_RADIUS = 0.28;
const BASE_BLOOM_THRESHOLD = 1.04;

export class PostProcessingManager {
  constructor(renderer, scene, camera, qualityTier) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.composer = null;
    this.hdrTarget = null;
    this.bloomPass = null;
    this.enabled = false;
    this.bloomBoost = 0;
    this.bloomBoostDecay = 0;
    this.setQuality(qualityTier);
  }

  setQuality(qualityTier) {
    this.qualityTier = qualityTier;
    const preset = QUALITY_PRESETS[qualityTier];
    if (preset?.hdrBloom) {
      if (!this.composer) {
        this.initComposer(preset);
      }
      this.enabled = true;
    } else {
      this.enabled = false;
    }
  }

  initComposer(preset = QUALITY_PRESETS[this.qualityTier]) {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const isWebGL2 = this.renderer.capabilities?.isWebGL2;
    const samples = (preset?.hdrBloom && isWebGL2) ? (preset.msaaSamples ?? 4) : 0;
    this.hdrTarget = new THREE.WebGLRenderTarget(width, height, {
      type: THREE.HalfFloatType,
      samples
    });
    this.composer = new EffectComposer(this.renderer, this.hdrTarget);
    this.composer.setPixelRatio(this.renderer.getPixelRatio());
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      BASE_BLOOM_STRENGTH,
      BASE_BLOOM_RADIUS,
      BASE_BLOOM_THRESHOLD
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());
  }

  pulseBloom(peakStrength = 0.56, duration = 0.25) {
    if (!this.enabled || !this.bloomPass) return;
    const delta = Math.max(0, peakStrength - BASE_BLOOM_STRENGTH);
    if (delta > this.bloomBoost) {
      this.bloomBoost = delta;
      this.bloomBoostDecay = delta / Math.max(0.05, duration);
    }
  }

  update(dt) {
    if (!this.bloomPass) return;
    if (this.bloomBoost > 0) {
      this.bloomBoost = Math.max(0, this.bloomBoost - this.bloomBoostDecay * dt);
      this.bloomPass.strength = BASE_BLOOM_STRENGTH + this.bloomBoost;
    } else if (this.bloomPass.strength !== BASE_BLOOM_STRENGTH) {
      this.bloomPass.strength = BASE_BLOOM_STRENGTH;
    }
  }

  setSize(width, height) {
    if (this.composer) {
      this.composer.setPixelRatio(this.renderer.getPixelRatio());
      this.composer.setSize(width, height);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(width, height);
    }
  }

  render() {
    if (this.enabled && this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  dispose() {
    if (this.composer) {
      this.composer.dispose();
      this.composer = null;
    }
    if (this.hdrTarget) {
      this.hdrTarget.dispose();
      this.hdrTarget = null;
    }
  }
}
