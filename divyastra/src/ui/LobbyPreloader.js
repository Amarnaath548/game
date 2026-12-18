import { loadAndTrimHero } from './HeroImageTrim.js';
import { assetLoader } from '../core/AssetLoader.js';

const TIPS = [
  'Choose your element wisely',
  'Collect gems to upgrade',
  'Stay inside the zone',
];

const SECONDARY_IMAGES = [
  './lobby/pedestal.png', './lobby/icon_trophy.png', './lobby/icon_gold.png',
  './lobby/icon_gem.png', '/ui/lobby/icon_quests.png', '/ui/lobby/icon_granth.png',
  '/ui/lobby/icon_settings.png', './lobby/icon_heroes.png', './lobby/icon_staves.png',
  './lobby/icon_upgrades.png', './lobby/map_grass.png', './lobby/map_snow.png',
  './lobby/map_desert.png', './lobby/map_autumn.png',
];

export function startLobbyPreloader(preloaderEl, heroImages, onHeroesReady) {
  const barFill = document.getElementById('preloader-bar-fill');
  const statusEl = document.getElementById('preloader-status');

  let bgLoaded = false;
  let heroesPreloaded = false;
  let assetsLoaded = assetLoader.loaded;
  let finished = false;
  let tipIndex = 0;
  let tipFadeTimer = null;

  if (statusEl) statusEl.textContent = TIPS[0];

  const tipInterval = setInterval(() => {
    if (finished || !statusEl) return;
    tipIndex = (tipIndex + 1) % TIPS.length;
    statusEl.classList.add('fading');
    clearTimeout(tipFadeTimer);
    tipFadeTimer = setTimeout(() => {
      if (finished || !statusEl) return;
      statusEl.textContent = TIPS[tipIndex];
      statusEl.classList.remove('fading');
    }, 220);
  }, 1400);

  const hidePreloader = () => {
    if (finished) return;
    finished = true;
    clearInterval(tipInterval);
    clearTimeout(tipFadeTimer);
    if (barFill) barFill.style.width = '100%';
    if (preloaderEl) preloaderEl.classList.add('hidden');
  };

  const updateProgress = () => {
    const doneCount = (bgLoaded ? 1 : 0) + (heroesPreloaded ? 1 : 0) + (assetsLoaded ? 1 : 0);
    if (barFill) barFill.style.width = `${(doneCount / 3) * 100}%`;
    if (doneCount === 3) hidePreloader();
  };

  updateProgress();

  const bg = new Image();
  bg.onload = bg.onerror = () => { bgLoaded = true; updateProgress(); };
  bg.src = './lobby/bg_lobby.webp';

  assetLoader.whenReady().then(() => { assetsLoaded = true; updateProgress(); });

  Promise.all(Object.entries(heroImages).map(async ([id, file]) => {
    try {
      const img = new Image();
      img.src = await loadAndTrimHero(id, file);
      await img.decode();
    } catch (_) {}
  })).then(() => {
    heroesPreloaded = true;
    onHeroesReady?.();
    updateProgress();
  });

  SECONDARY_IMAGES.forEach((src) => { const img = new Image(); img.src = src; });
  setTimeout(hidePreloader, 4000);
}
