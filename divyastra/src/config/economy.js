export const STAFF_COST = {
  PYRO_STAFF: 0,
  CRYO_STAFF: 600,
  ELECTRO_STAFF: 1000,
  PIERCE_STAFF: 1400,
  VENOM_STAFF: 2000,
  BLAST_STAFF: 2600,
  HOMING_STAFF: 3400,
  SHIELD_STAFF: 4500
};

export const HERO_UNLOCK_COST = {
  tapasvi: 0,
  agni: 500,
  jala: 900,
  prithvi: 1400
};

// [baseCost, costMult] — level N (0-based) costs Math.round(base * mult^N / 10) * 10
export const UPGRADE_COST = {
  VITALITY: [150, 2.0],
  SWIFTNESS: [200, 2.1],
  MAGNETISM: [120, 1.9],
  POWER: [250, 2.2],
  HASTE: [280, 2.2],
  WARD: [300, 2.2],
  DASHMASTERY: [200, 2.0],
  FORTUNE: [180, 2.1],
  WISDOM: [200, 2.0]
};

export const HERO_MAX_LEVEL = 10;
export const HERO_XP_BASE = 80;
export const HERO_XP_STEP = 40;
export const HERO_LEVEL_GOLD = [100, 1.6];
export const HERO_LEVEL_HP_BONUS = 0.03;
export const HERO_LEVEL_DMG_BONUS = 0.015;
export const HERO_BAR_MAX = {
  hp: 500,
  speed: 18,
  dashMin: 2.5,
  dashMax: 6.0,
  cooldown: 0.25,
  damage: 1.6,
  armor: 0.30
};
export const HERO_MATCH_XP = {
  BASE: 12,
  PER_KILL: 6,
  WIN: 50,
  TOP_3: 30,
  TOP_6: 15,
  OTHER: 0
};

export const RANK_REWARDS = {
  sadhaka: { gold: 150, gems: 0 },
  tapasvi: { gold: 300, gems: 10 },
  rishi: { gold: 600, gems: 25 },
  maharishi: { gold: 1200, gems: 50 }
};
