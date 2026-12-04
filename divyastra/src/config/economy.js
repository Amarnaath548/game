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
