/**
 * Asset Slot System Manifest
 * Optional asset paths to replace procedural graphics/audio.
 * Files in public/ are served at root by Vite.
 */

export const ASSET_PATHS = {
  // Spell icons per spell ID (PNG or SVG in public/icons/spells/)
  spells: {
    fist: 'public/icons/spells/fist.png',
    // Tier 1 Mantras
    E: 'public/icons/spells/E.png',
    F: 'public/icons/spells/F.png',
    W: 'public/icons/spells/W.png',
    // Tier 2 Shastras (Upgrades)
    E_PARVAT: 'public/icons/spells/E_PARVAT.png',
    E_KAVACHA: 'public/icons/spells/E_KAVACHA.png',
    F_JWALA: 'public/icons/spells/F_JWALA.png',
    F_DAHA: 'public/icons/spells/F_DAHA.png',
    W_PRAVAHA: 'public/icons/spells/W_PRAVAHA.png',
    W_HIMKANA: 'public/icons/spells/W_HIMKANA.png',
    // Tier 2 Combos / Side Effects
    E_LAVA: 'public/icons/spells/E_LAVA.png',
    E_MUD: 'public/icons/spells/E_MUD.png',
    F_LAVA: 'public/icons/spells/F_LAVA.png',
    F_STEAM: 'public/icons/spells/F_STEAM.png',
    W_STEAM: 'public/icons/spells/W_STEAM.png',
    W_MUD: 'public/icons/spells/W_MUD.png',
    // Tier 3 Astras
    E_ASTRA: 'public/icons/spells/E_ASTRA.png',
    F_ASTRA: 'public/icons/spells/F_ASTRA.png',
    W_ASTRA: 'public/icons/spells/W_ASTRA.png',
    E_E_E: 'public/icons/spells/E_E_E.png',
    F_F_F: 'public/icons/spells/F_F_F.png',
    W_W_W: 'public/icons/spells/W_W_W.png',
    E_ASTRA_LAVA: 'public/icons/spells/E_ASTRA_LAVA.png',
    E_ASTRA_MUD: 'public/icons/spells/E_ASTRA_MUD.png',
    F_ASTRA_LAVA: 'public/icons/spells/F_ASTRA_LAVA.png',
    F_ASTRA_STEAM: 'public/icons/spells/F_ASTRA_STEAM.png',
    W_ASTRA_STEAM: 'public/icons/spells/W_ASTRA_STEAM.png',
    W_ASTRA_MUD: 'public/icons/spells/W_ASTRA_MUD.png'
  },

  // Hero 3D models per hero ID (.glb in public/models/heroes/)
  heroes: {
    tapasvi: './models/heroes/tapasvi.glb',
    agni: './models/heroes/agni.glb',
    jala: './models/heroes/jala.glb',
    prithvi: './models/heroes/prithvi.glb'
  },

  // Prop 3D models per prop key (.glb in public/models/props/)
  props: {
    chest: 'public/models/props/chest.glb',
    chest_mythic: 'public/models/props/chest_mythic.glb',
    crystal: 'public/models/props/crystal.glb',
    bush: 'public/models/props/bush.glb',
    gem: 'public/models/props/gem.glb',
    health_orb: 'public/models/props/health_orb.glb'
  },

  // Tree 3D models per species key (.glb in public/models/trees/)
  trees: {
    banyan: 'public/models/trees/banyan.glb',
    peepal: 'public/models/trees/peepal.glb',
    neem: 'public/models/trees/neem.glb',
    gulmohar: 'public/models/trees/gulmohar.glb',
    acacia: 'public/models/trees/acacia.glb',
    banana: 'public/models/trees/banana_clump.glb',
    bamboo: 'public/models/trees/bamboo_clump.glb',
    palm_coconut: 'public/models/trees/palm_coconut.glb',
    palm_date: 'public/models/trees/palm_date.glb',
    pine_snow: 'public/models/trees/pine_snow.glb',
    banyan_snow: 'public/models/trees/banyan_snow.glb',
    tree_autumn: 'public/models/trees/tree_autumn.glb',
    tree_dead: 'public/models/trees/tree_dead.glb',
    mango: 'public/models/trees/mango.glb',
    tamarind: 'public/models/trees/tamarind.glb'
  },

  // Sound effects per sound key (.mp3 in public/audio/)
  sfx: {
    cast_fire: 'public/audio/cast_fire.mp3',
    cast_water: 'public/audio/cast_water.mp3',
    cast_earth: 'public/audio/cast_earth.mp3',
    hit_fire: 'public/audio/hit_fire.mp3',
    hit_water: 'public/audio/hit_water.mp3',
    hit_earth: 'public/audio/hit_earth.mp3',
    explosion: 'public/audio/explosion.mp3',
    player_damage: 'public/audio/player_damage.mp3',
    dash: 'public/audio/dash.mp3',
    pickup: 'public/audio/pickup.mp3',
    level_up: 'public/audio/level_up.mp3',
    kill: 'public/audio/kill.mp3',
    tapas_ready: 'public/audio/tapas_ready.mp3',
    heartbeat: 'public/audio/heartbeat.mp3',
    ui_click: 'public/audio/ui_click.mp3',
    ui_back: 'public/audio/ui_back.mp3',
    ui_open: 'public/audio/ui_open.mp3',
    buy_success: 'public/audio/buy_success.mp3',
    pick_card: 'public/audio/pick_card.mp3',
    chest_open: 'public/audio/chest_open.mp3',
    crystal_break: 'public/audio/crystal_break.mp3',
    shield_block: 'public/audio/shield_block.mp3',
    mushti_swing: 'public/audio/mushti_swing.mp3',
    mushti_hit: 'public/audio/mushti_hit.mp3',
    astra_cast: 'public/audio/astra_cast.mp3',
    multi_kill: 'public/audio/multi_kill.mp3',
    zone_warning: 'public/audio/zone_warning.mp3',
    victory: 'public/audio/victory.mp3',
    defeat: 'public/audio/defeat.mp3',
    storm_tick: 'public/audio/storm_tick.mp3'
  },

  // Looping background music (.mp3 in public/audio/)
  bgm_lobby: 'public/audio/bgm_lobby.mp3',
  bgm_match: 'public/audio/bgm_match.mp3',
  bgm_final: 'public/audio/bgm_final.mp3'
};

// Per-hero Y-axis facing offset in radians (models face +Z by default)
export const HERO_FACING_OFFSET = {
  tapasvi: 0,
  agni: 0,
  jala: 0,
  prithvi: 0
};

export const BIOME_TREES = {
  grass: ['banyan', 'peepal', 'neem', 'gulmohar', 'acacia', 'banana', 'bamboo', 'mango', 'tamarind'],
  autumn: ['banyan', 'peepal', 'gulmohar', 'tree_autumn', 'tree_dead'],
  snow: ['pine_snow', 'banyan_snow', 'tree_dead'],
  desert: ['palm_coconut', 'palm_date', 'neem', 'tree_dead']
};
