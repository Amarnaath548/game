import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ARENA, CAMERA_CONFIG, BIOMES } from '../config/constants.js';
import { QUALITY_PRESETS, getSavedQuality } from '../config/quality.js';
import { CameraZoom } from './CameraZoom.js';
import { ShadowFollower } from './ShadowFollower.js';
import { PostProcessingManager } from './PostProcessingManager.js';
import { SceneQuality } from './SceneQuality.js';
import { createMap } from '../maps/index.js';
import {
  MYTHIC_CHEST, CHEST_COORDS, CRYSTAL_COORDS, BUSH_COORDS, PAD_COORDS, SURYA_COORDS, BRAZIER_COORDS
} from '../config/worldLayout.js';
import { loadBiomeHistory, saveBiomeHistory, initNextBiome, pickNextBiome } from './BiomeRotation.js';

export class SceneManager {
  constructor() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(BIOMES.GRASS.skyColor);
    this.scene.fog = new THREE.FogExp2(BIOMES.GRASS.fogColor, 0.012);
    this.camera = new THREE.PerspectiveCamera(CAMERA_CONFIG.FOV || 58, window.innerWidth / window.innerHeight, 0.5, 160);

    const initialTier = getSavedQuality();
    this.qualityTier = initialTier;
    const preset = QUALITY_PRESETS[initialTier];
    this.createdWithAntialias = preset.antialias;

    this.renderer = new THREE.WebGLRenderer({ antialias: preset.antialias, powerPreference: 'high-performance' });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(preset.pixelRatio);
    this.renderer.setClearColor(BIOMES.GRASS.skyColor, 1.0);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.envTexture = null;
    this.setEnvironmentEnabled(!!preset.environment);

    const hasShadows = preset.shadows !== 'off' && !!preset.shadows;
    this.renderer.shadowMap.enabled = hasShadows;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    document.body.appendChild(this.renderer.domElement);

    this.postProcessing = new PostProcessingManager(this.renderer, this.scene, this.camera, this.qualityTier);
    this.quality = new SceneQuality(this);

    this.cameraTarget = new THREE.Vector3();
    this.scene.userData.cameraTarget = this.cameraTarget;
    this.cameraDesiredPos = new THREE.Vector3();
    this.cameraLookPos = new THREE.Vector3();
    this.hitShakeTimer = 0; this.hitShakeDuration = 0.15; this.hitShakeAmp = 0.12; this.trauma = 0;
    this.zoom = new CameraZoom();
    this.obelisks = []; this.obeliskMeshes = [];
    this.biomeHistory = loadBiomeHistory();
    this.nextBiomeKey = initNextBiome(this.biomeHistory);
    this.particleSys = null;
    this.onQualityChange = null;

    this.initLights();
    this.initArena();
    this.map = null;
    this.mapId = null;
    this.ready = this.applyBiome(this.nextBiomeKey);
    window.addEventListener('resize', () => this.onResize());
  }

  setEnvironmentEnabled(enabled) {
    if (enabled) {
      if (!this.envTexture) {
        const pmrem = new THREE.PMREMGenerator(this.renderer);
        this.envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        pmrem.dispose();
      }
      this.scene.environment = this.envTexture;
      this.scene.environmentIntensity = 0.72;
    } else {
      this.scene.environment = null;
      if (this.envTexture) {
        this.envTexture.dispose();
        this.envTexture = null;
      }
    }
  }

  setRimLightEnabled(enabled) {
    if (enabled) {
      if (!this.rimLight) {
        this.rimLight = new THREE.DirectionalLight(0x8FB4FF, 0.48);
        this.rimLight.position.set(-35, 25, -35);
      }
      if (!this.rimLight.parent) this.scene.add(this.rimLight);
      if (this.currentBiome) {
        const rimColors = { GRASS: 0x8FB4FF, SNOW: 0xBAE6FD, DESERT: 0xFCA5A5, AUTUMN: 0xC4B5FD };
        this.rimLight.color.setHex(rimColors[this.currentBiome.id] || 0x8FB4FF);
        this.rimLight.intensity = this.currentBiome.id === 'SNOW' ? 0.35 : 0.48;
      }
    } else if (this.rimLight) {
      this.scene.remove(this.rimLight);
      this.rimLight.dispose?.();
      this.rimLight = null;
    }
  }

  onMatchStart() { this.quality.onMatchStart(); }
  checkPerformanceFallback(dt, particleSys = null) { this.quality.checkPerformanceFallback(dt, particleSys); }
  stepDownQuality(particleSys = null) { this.quality.stepDownQuality(particleSys); }
  applyQuality(tier, particleSys = null) { this.quality.applyQuality(tier, particleSys); }

  getNextBiomeName() {
    return (BIOMES[this.nextBiomeKey] || BIOMES.GRASS).name;
  }

  async startMatchBiome(bushes = [], forcedBiomeKey = null) {
    const biomeKey = (forcedBiomeKey && BIOMES[forcedBiomeKey.toUpperCase()])
      ? forcedBiomeKey.toUpperCase()
      : (this.nextBiomeKey || pickNextBiome(this.biomeHistory));
    this.biomeHistory.push(biomeKey);
    if (this.biomeHistory.length > 8) this.biomeHistory.shift();
    await this.applyBiome(biomeKey, bushes);
    this.nextBiomeKey = pickNextBiome(this.biomeHistory);
    saveBiomeHistory(this.biomeHistory, this.nextBiomeKey);
    return biomeKey;
  }

  addTrauma(amount = 0.4) { this.trauma = Math.min(1.0, this.trauma + amount); }
  triggerHitShake(amp = 0.12, dur = 0.15) { this.hitShakeAmp = amp; this.hitShakeDuration = dur; this.hitShakeTimer = dur; }

  initLights() {
    const preset = QUALITY_PRESETS[this.qualityTier] || QUALITY_PRESETS.HIGH;
    const hasShadows = preset.shadows !== 'off' && !!preset.shadows;

    this.hemiLight = new THREE.HemisphereLight(0x8FA8FF, 0x4A3A2A, 0.7);
    this.scene.add(this.hemiLight);

    const lightOffset = new THREE.Vector3(40, 65, 30);
    this.dirLight = new THREE.DirectionalLight(0xFFE2B0, 2.2);
    this.dirLight.position.copy(lightOffset);
    this.dirLight.target.position.set(0, 0, 0);
    this.dirLight.castShadow = hasShadows;

    const mapSize = typeof preset.shadows === 'number' ? preset.shadows : (preset.shadowMapSize || 1024);
    this.dirLight.shadow.mapSize.set(mapSize, mapSize);
    this.dirLight.shadow.bias = -0.0004;
    this.dirLight.shadow.normalBias = 0.03;
    this.dirLight.shadow.camera.near = 10;
    this.dirLight.shadow.camera.far = 160;

    this.scene.add(this.dirLight);
    this.scene.add(this.dirLight.target);
    this.shadowFollower = new ShadowFollower(this.dirLight, lightOffset, 25);

    // Subtle cool rim fill light opposite the sun for hero/bot silhouette separation
    this.rimLight = null;
    this.setRimLightEnabled(!!preset.rimLight);
  }

  initArena() {
    const preset = QUALITY_PRESETS[this.qualityTier] || QUALITY_PRESETS.HIGH;
    const hasShadows = preset.shadows !== 'off' && !!preset.shadows;
    this.floorMat = new THREE.MeshLambertMaterial({ color: BIOMES.GRASS.floorColor });
    this.floorMesh = new THREE.Mesh(new THREE.CylinderGeometry(ARENA.RADIUS, ARENA.RADIUS, 1, 64), this.floorMat);
    this.floorMesh.position.y = -0.5;
    this.floorMesh.receiveShadow = hasShadows;
    this.scene.add(this.floorMesh);
  }

  async buildMap(biome) {
    const mapId = biome.id.toLowerCase();
    if (this.map && this.mapId === mapId) return;
    if (this.map) this.map.dispose();
    this.obelisks.length = 0;
    this.map = await createMap(mapId, this.scene, {
      obstacles: this.obelisks,
      floor: false,
      qualityTier: this.qualityTier,
      anchors: {
        mythicChest: MYTHIC_CHEST, chests: CHEST_COORDS, crystals: CRYSTAL_COORDS,
        bushes: BUSH_COORDS, pads: PAD_COORDS, suryas: SURYA_COORDS, braziers: BRAZIER_COORDS
      }
    });
    this.mapId = mapId;
    if (this.zoom?.setMap) this.zoom.setMap(this.map);
  }

  async applyBiome(biomeKey = null, bushes = []) {
    let biome = typeof biomeKey === 'string' ? BIOMES[biomeKey.toUpperCase()] : biomeKey;
    if (!biome) { const k = Object.keys(BIOMES); biome = BIOMES[k[Math.floor(Math.random() * k.length)]]; }
    this.currentBiome = biome;
    this.scene.background.setHex(biome.skyColor);
    this.renderer.setClearColor(biome.skyColor, 1.0);

    const fogDensity = 0.0085;
    if (!this.scene.fog || !(this.scene.fog instanceof THREE.FogExp2)) {
      this.scene.fog = new THREE.FogExp2(biome.fogColor, fogDensity);
    } else {
      this.scene.fog.color.setHex(biome.fogColor);
      this.scene.fog.density = fogDensity;
    }
    await this.buildMap(biome);

    if (this.map?.theme?.lighting && this.hemiLight && this.dirLight) {
      this.map.applyLighting(this.hemiLight, this.dirLight);
    } else {
      if (this.hemiLight) {
        this.hemiLight.color.setHex(0x8FA8FF);
        this.hemiLight.groundColor.setHex(0x4A3A2A);
        this.hemiLight.intensity = 0.75;
      }
      if (this.dirLight) {
        this.dirLight.color.setHex(0xFFE2B0);
        this.dirLight.intensity = 1.9;
      }
    }
    if (this.rimLight) {
      const rimColors = { GRASS: 0x8FB4FF, SNOW: 0xBAE6FD, DESERT: 0xFCA5A5, AUTUMN: 0xC4B5FD };
      this.rimLight.color.setHex(rimColors[biome.id] || 0x8FB4FF);
      this.rimLight.intensity = biome.id === 'SNOW' ? 0.35 : 0.48;
    }
    if (this.floorMat) this.floorMat.color.setHex(this.map?.floorColor ?? biome.floorColor);
    if (this.obeliskMeshes) {
      this.obeliskMeshes.forEach((mesh) => {
        if (Array.isArray(mesh.material)) mesh.material.forEach((m, i) => m.color.setHex(i === 2 ? biome.obeliskTopColor : biome.obeliskColor));
        else if (mesh.material) mesh.material.color.setHex(biome.obeliskTopColor || biome.obeliskColor);
      });
    }
    if (bushes && bushes.length > 0) bushes.forEach((b) => b.setBiomeColor && b.setBiomeColor(biome.bushColor, biome.bushEdgeColor));
    return biome;
  }

  snapToTarget(playerPos, aimDir = { x: 0, z: 1 }) {
    this.trauma = 0;
    this.hitShakeTimer = 0;
    if (this.shadowFollower) this.shadowFollower.update(playerPos);
    this.zoom.snapToTarget(
      this.camera,
      this.cameraDesiredPos,
      this.cameraLookPos,
      this.cameraTarget,
      playerPos,
      aimDir
    );
    if (this.map?.updateTreeOcclusion) {
      this.map.chaseCamera = this.zoom.isThirdPerson();
      this.map.updateTreeOcclusion(playerPos, this.camera.position, 0.016);
    }
  }

  updateCamera(playerPos, aimDir, dt = 0.016) {
    if (this.shadowFollower) this.shadowFollower.update(playerPos);

    let shakeX = 0, shakeZ = 0;
    if (this.trauma > 0) {
      const shakePower = this.trauma * this.trauma * 0.9;
      shakeX = (Math.random() - 0.5) * shakePower;
      shakeZ = (Math.random() - 0.5) * shakePower;
      this.trauma = Math.max(0, this.trauma - dt * 2.5);
    }
    if (this.hitShakeTimer > 0) {
      const decay = this.hitShakeTimer / (this.hitShakeDuration || 0.15);
      shakeX += (Math.random() * 2 - 1) * this.hitShakeAmp * decay;
      shakeZ += (Math.random() * 2 - 1) * this.hitShakeAmp * decay;
      this.hitShakeTimer = Math.max(0, this.hitShakeTimer - dt);
    }

    this.zoom.applyToCamera(
      this.camera,
      this.cameraDesiredPos,
      this.cameraLookPos,
      this.cameraTarget,
      playerPos,
      aimDir,
      shakeX,
      shakeZ,
      dt
    );
    if (this.map?.updateTreeOcclusion) {
      this.map.chaseCamera = this.zoom.isThirdPerson();
      this.map.updateTreeOcclusion(playerPos, this.camera.position, dt);
    }
  }

  onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    const preset = QUALITY_PRESETS[this.qualityTier] || QUALITY_PRESETS.HIGH;
    this.renderer.setPixelRatio(preset.pixelRatio);
    if (this.postProcessing) this.postProcessing.setSize(window.innerWidth, window.innerHeight);
    if (this.zoom?.syncWithDevice) this.zoom.syncWithDevice();
  }

  render(dt = 0.016) {
    if (this.map?.updateWind) this.map.updateWind(dt);
    if (this.postProcessing) {
      this.postProcessing.update(dt);
      this.postProcessing.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }
}
