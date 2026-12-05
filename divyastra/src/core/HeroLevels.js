import {
  HERO_MAX_LEVEL,
  HERO_XP_BASE,
  HERO_XP_STEP,
  HERO_LEVEL_GOLD,
  HERO_LEVEL_HP_BONUS,
  HERO_LEVEL_DMG_BONUS,
  HERO_MATCH_XP
} from '../config/economy.js';

export function heroXpForNextLevel(level) {
  return HERO_XP_BASE + HERO_XP_STEP * level;
}

export function heroLevelGoldCost(level) {
  const lvl = Math.max(1, level || 1);
  if (lvl >= HERO_MAX_LEVEL) return Infinity;
  const [base, mult] = HERO_LEVEL_GOLD;
  return Math.round((base * Math.pow(mult, lvl - 1)) / 10) * 10;
}

export function heroLevelFromXp(xp) {
  let level = 1;
  let remaining = Math.max(0, Math.floor(xp || 0));
  while (level < HERO_MAX_LEVEL) {
    const needed = heroXpForNextLevel(level);
    if (remaining < needed) break;
    remaining -= needed;
    level++;
  }
  return level;
}

export function getHeroProgressFromXp(xp) {
  let level = 1;
  let remaining = Math.max(0, Math.floor(xp || 0));
  while (level < HERO_MAX_LEVEL) {
    const needed = heroXpForNextLevel(level);
    if (remaining < needed) break;
    remaining -= needed;
    level++;
  }
  const isMax = level >= HERO_MAX_LEVEL;
  return {
    level,
    xpIntoLevel: isMax ? 0 : remaining,
    xpForNext: isMax ? 0 : heroXpForNextLevel(level),
    isMax
  };
}

export function getHeroLevelProgress(level, xpIntoLevel) {
  const lvl = Math.min(HERO_MAX_LEVEL, Math.max(1, level || 1));
  const isMax = lvl >= HERO_MAX_LEVEL;
  const xpForNext = isMax ? 0 : heroXpForNextLevel(lvl);
  const currentXp = isMax ? 0 : Math.max(0, Math.floor(xpIntoLevel || 0));
  return {
    level: lvl,
    xpIntoLevel: currentXp,
    xpForNext,
    isMax,
    ready: !isMax && currentXp >= xpForNext
  };
}

export function getHeroLevelBonuses(level) {
  const extraLevels = Math.max(0, (level || 1) - 1);
  return {
    hpMult: 1 + extraLevels * HERO_LEVEL_HP_BONUS,
    dmgMult: 1 + extraLevels * HERO_LEVEL_DMG_BONUS
  };
}

export function calcMatchHeroXp(placement, kills = 0) {
  let placementBonus = HERO_MATCH_XP.OTHER;
  if (placement === 1) placementBonus = HERO_MATCH_XP.WIN;
  else if (placement <= 3) placementBonus = HERO_MATCH_XP.TOP_3;
  else if (placement <= 6) placementBonus = HERO_MATCH_XP.TOP_6;
  return HERO_MATCH_XP.BASE + HERO_MATCH_XP.PER_KILL * Math.max(0, kills || 0) + placementBonus;
}
