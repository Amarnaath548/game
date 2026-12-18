# Project Context: Divyastra

## Code Files
- `divyastra/src/config/assets.js`: Optional asset manifest slot mappings for spell icons, hero/prop/tree `.glb` models (`BIOME_TREES`), SFX (`.ogg`), and BGM.
- `divyastra/src/core/AssetLoader.js`: Startup loader caching GLTF models (one load per file), extracted tree geometries, audio buffers, and Image/SVG icons with silent procedural fallback.
- `divyastra/public/CREDITS.md`: Asset attribution and license documentation table.
- `divyastra/src/main.js`: Entry point, system/manager wiring, lightweight animate loop (under 150 lines).
- `divyastra/src/core/SpawnManager.js`: Chest, crystal, bush, and bot spawning/cleanup, bot ring coordinates, loot drops.
- `divyastra/src/core/CombatResolver.js`: Spell casting, projectile updates (respecting obstacle `blocksProjectiles !== false`), hit resolution, status effects, Electro chain, explosions, kill feed & banners.
- `divyastra/src/core/MatchManager.js`: Match lifecycle (start/reset), loadout application, gem/orb collection, storm zone updates, win/loss triggers, HUD sync.
- `divyastra/src/config/constants.js`: Spells (8 elements), levels, storm phases (110s fast pacing), arena radius (120u), colors, `HERO_VISUAL_SCALE`, per-hero base stats & passives (`getHeroStats`).
- `divyastra/src/config/economy.js`: Centralized gold costs for staves (`STAFF_COST`), hero unlocks (`HERO_UNLOCK_COST`), hero level-ups (`HERO_LEVEL_GOLD`), scaling meta-upgrade levels (`UPGRADE_COST`), one-time rank milestone rewards (`RANK_REWARDS`), hero level XP/bonus constants (`HERO_MAX_LEVEL`, `HERO_MATCH_XP`), and stat bar maximums (`HERO_BAR_MAX`).
- `divyastra/src/core/SceneManager.js`: Three.js scene, camera with trauma shake decay, lights, obelisks, biome support, `WorldLandmarks` wiring.
- `divyastra/src/core/CameraCollision.js`: Third-person camera collision against obstacles, tree trunks, solid manifest-radius banyan trunk clusters (`collisionRadius * scale + MARGIN`, overriding `minDist` so camera never lands inside/against them), and 3D canopy spheres (`width/2 * scale * 0.85` at `height * 0.65 * scale`).
- `divyastra/src/core/CameraZoom.js`: Camera mode controller (`TOP_DOWN`/`THIRD_PERSON`), chase camera, pitch orbit, dt-independent smoothing, and combat FOV/distance offsets.
- `divyastra/src/core/LookControl.js`: Manual third-person look controller with separate touch sensitivity (`0.0085`/`0.0095`) + speed-based flick acceleration (`1 + min(speed, 1.2) * 0.5`), mouse drag/pointer-lock (`0.0042`/`0.005`), cached `divyastra_look_sens` multiplier, Q/E turning, and aim assist.
- `divyastra/src/core/ShadowFollower.js`: Directional light shadow camera player follower with whole-texel step snapping and orthographic half-size.
- `divyastra/src/core/BiomeRotation.js`: Biome history storage, rotation, and next biome selection helper.
- `divyastra/src/core/WorldEnvironment.js`: Ponds with ghat rings and lotus pads, instanced Banyan trees (GRASS) and pines (SNOW), megalith/faceted rocks.
- `divyastra/src/core/WorldLandmarks.js`: Central Mandapa courtyard, 8 Torana archways, and Agni Yajna-Shala sector ground circle.
- `divyastra/src/maps/kit/treeOcclusion.js`: Registers tree trunk/canopy bounds (`width`, `height`, and manifest `collisionRadius` solid-trunk flag for `banyan`/`banyan_snow`) for `CameraCollision` and updates MEDIUM/HIGH camera/player fade uniforms once per frame (trees always keep full size).
- `divyastra/src/maps/kit/vegWind.js`: `onBeforeCompile` vertex-shader wind sway (1.5 Hz, 0.08 amp) and 4x4 Bayer dithered foliage discard within 7 units of camera or along camera/player ray (trunks stay solid) for MEDIUM/HIGH.
- `divyastra/src/maps/kit/vegGround.js`: Deterministic per-instance tree variation (Y rotation, 0.85-1.2 scale, slight lean, +/-8% hue/brightness tint) and MEDIUM/HIGH trunk-base fallen-leaf/grass-tuft rings.
- `divyastra/src/maps/kit/vegTreeHelpers.js`: Shared tree builders (`withVerticalGradient`, `withBarkStripes` with 0.84 bark stripe shading, `jitterGeo`, `buildBranches`, `makeLeafVariants`, `buildCanopyBlobs`) for 3-green+accent canopies, bark stripes, and 5-sided branches.
- `divyastra/src/maps/kit/vegGlb.js`: Shared GLB tree geometry extractor (`extractTreeGeometry`), `manifest.json` collision-radius and `width` metadata cache (`loadTreeManifest`, `getTreeRadius`, `getTreeMeta`), and `InstancedMesh` builder (`buildTreeInstances`) with `vertexColors`, `flatShading`, `applyWindSway`, and dithered foliage fade.
- `divyastra/src/maps/kit/vegTrees.js`: Instanced `banyans` (`banyan`/`banyan_snow` GLBs) and `pines` (`pine_snow` GLB) using `manifest.json` `collisionRadius * scale` for `treeSpots` with procedural fallback (`pineSnowGeo.js`) (re-exports `vegPalmsCacti.js`, `treeOcclusion.js`, and gradient/jitter helpers).
- `divyastra/src/maps/kit/pineSnowGeo.js`: 7-tier drooping jagged 8-point `pine_snow` geometry (`1056` tris, `10m` tall, top-surface `0xF2F7FB` snow, `0x2F6B4A`/`0x3E8A5C`/`0x5FAE76` tiers, short visible trunk) shared by fallback and `pine_snow.glb`.
- `divyastra/src/maps/kit/vegClearance.js`, `vegProps.js` & `vegScatter.js`: Rocks, agaves, pots, and scatter props reject spots `< tree.radius + prop.radius + 0.8` from `map.treeSpots` and `< 1.2` from rocks (trees placed before rocks across all biomes).
- `divyastra/src/maps/kit/vegPalmsCacti.js`: Instanced `palms` (`palm_coconut`/`palm_date` GLBs with procedural fallback) and procedural saguaro `cacti`.
- `divyastra/src/maps/kit/vegVariety.js`: Instanced biome-mapped `peepalNeem` (`peepal`, `neem`, `mango`, `tamarind`, `tree_autumn`, `tree_dead` GLBs) and `gulmohars` (`gulmohar`, `acacia`, `tree_autumn` GLBs) with procedural fallback; re-exports `vegClumps.js`.
- `divyastra/src/maps/kit/vegClumps.js`: Instanced `bananas` (`banana_clump` GLB) and water-side `bamboos` (`bamboo_clump` GLB) with procedural fallback.
- `divyastra/src/maps/kit/stoneMaterial.js`: Warm sandstone material (`#C9A877`) with weathered/moss vertex colors, shared 128px tiling noise texture, brass/gold (`#D9A441`), carved bands, and swaying banner materials.
- `divyastra/src/maps/kit/templeParts.js`: Merged `BufferGeometry` builders for carved lotus-capital pillars, torana gateways, shikhara shrines, stepped platforms, deepastambha lamp pillars, and ~200-tri Nandi statues.
- `divyastra/src/maps/kit/structures.js`: `buildAgni` (enclosure wall `r=0.45` collision circles with `blocksProjectiles: false`, `r=1.0` brazier pedestals, `r=1.2` Nandi plinth, `r=0.4` entrance lamps, and walkable entrance steps) and `buildStepwell`.
- `divyastra/src/systems/ArenaInteractables.js`: Interactive arena objects (Prana Vayu wind pads, Surya Mirror pillars, Agni Kund braziers) with cooldowns and reflection.
- `divyastra/src/core/InputManager.js`: WASD/mouse/pointer-lock input, camera-relative move/aim, aim assist, and look/touch delegation.
- `divyastra/src/core/TouchControls.js`: Dual-zone touch joystick, cast/look split-zone (passing touch deltas and move timing to `LookControl` for fire-zone turn), and dash button bindings split out from `InputManager.js`.
- `divyastra/src/core/SoundManager.js`: Audio manager supporting loaded Web Audio buffers with seamless procedural fallback.
- `divyastra/src/core/MusicManager.js`: Looping BGM manager (`bgm_lobby`, `bgm_match`, `bgm_final`) streamed through media elements (`HTMLAudioElement`) with 1.2s crossfades, 0.35 master scale, 40%/1.5s stinger ducking, and tab-visibility pause.
- `divyastra/src/core/SpatialAudio.js`: Distance-attenuated, stereo-panned, lowpass-filtered positional audio (`playAt`/`setListener`, 70ms throttle, max 8/frame) used by `SoundManager` and bot melee SFX (`CombatChain.js` with 120ms per-actor swing cooldown); `CameraZoom`/`SceneManager` `snapToTarget` snaps camera at match start before revealing canvas/HUD.
- `divyastra/src/core/SoundExtras.js` & `divyastra/tools/generate-sfx.mjs`: Extra UI/combat/match SFX methods on `SoundManager` and ElevenLabs SFX generator CLI (`npm run sfx`).
- `divyastra/src/core/MetaProgression.js`: LocalStorage trophies, ranks (`RANKS` with `claimedRanks` reward claims and `rankUp` tracking in `applyMatchResults`), 8 staff loadouts, meta upgrades, and gold+XP hero progression (`heroLevels`, `heroXp`, `heroMigrated`, `canLevelUpHero`, `levelUpHero`).
- `divyastra/src/core/HeroLevels.js`: Hero level (1-10) XP curve (`80 + 40*L`), gold cost curve (`100 * 1.6^(L-1)`), progress calculation, per-level HP/damage bonuses (+3% HP, +1.5% spell dmg), and match XP formula.
- `divyastra/src/core/QuestManager.js`: Daily quest state in localStorage, seeded deterministic quest generator (3 daily quests), progression, and claim handler.
- `divyastra/src/ui/QuestView.js`: Lobby quests tab list renderer, quest progress bars, claim buttons, and uncollected quest badge indicator.
- `divyastra/src/ui/RankView.js`: Tab-less `RANKS` lobby panel showing rank progress bar, 5-tier ladder with lock/check states and one-time gold+gem claim buttons, and trophy earning rules.
- `divyastra/src/ui/questIcons.js`: Maps daily `questType` values (`kills`, `win`, `top3`, `damage`, `gems`, `survive`, `casts`, `level`, `reachT3`) to painted PNG icons via `paintIcon` and clean fallback/custom SVGs in `icons.js`.
- `divyastra/src/core/SpellAccess.js`: Spell ownership validation, lock shake animation helper, perk selection modal renderer.
- `divyastra/src/core/ObjectPool.js`: Generic reusable object pool (projectiles, gems, orbs).
- `divyastra/src/entities/Actor.js`: Base wizard entity, scaled visual mesh, hero silhouettes, knockback, shields, DoT/chill statuses, power tier visuals.
- `divyastra/src/entities/ActorAnim.js`: Limb walk-cycle sway and movement lean updater for actors.
- `divyastra/src/entities/HeroVisual.js`: Soft low-poly hero builder with merged body/head geometries, pivoted limbs, staff, and shield.
- `divyastra/src/entities/HeroArchetypes.js`: Four mythological silhouettes (Tapasvi, Agni, Jala, Prithvi) with distinct headgear and mantles.
- `divyastra/src/entities/HeroOutlines.js`: Cached static/head geometries and inverted-hull back-face outline geometries across hero archetypes.
- `divyastra/src/entities/HeroTierVisuals.js`: Pre-attached dynamic power tier upgrades (T2 brow-band/rings/ferrule and T3 floating halo & staff orb ring).
- `divyastra/src/entities/HeroMaterials.js`: Global shared `MeshLambertMaterial`s, primitive geometry cache, outline materials, and emissive tip materials.
- `divyastra/src/entities/Player.js`: Player controller, movement, dash i-frames, XP, `dmgBonus`, player ground ring & arrow markers.
- `divyastra/src/entities/Bot.js`: Bot entity controller, level progression, dash execution, personality traits.
- `divyastra/src/entities/BotBrain.js`: State decision engine (FORAGE/SKIRMISH/EVADE), target leading, dash trigger.
- `divyastra/src/entities/BotSenses.js`: Spatial perception, projectile ray collision avoidance, target scoring.
- `divyastra/src/entities/Projectile.js`: Spell projectile physics, homing trajectories, piercing hits, pooled per-spell visuals via `SpellVisuals`.
- `divyastra/src/systems/SpellVisuals.js`, `SpellVisualsT2.js`, `SpellVisualsT3.js`, `SpellVisualAssets.js`, `SpellVisualAnimator.js`: Pooled per-spell visual specs (distinct T1/T2/T3/cross-school silhouettes, canvas-generated textures, trail modes, and LOW/MEDIUM/HIGH budgets).
- `divyastra/src/entities/Prop.js`: Chests (Wooden/Mythic), Arcane Crystals, Bushes.
- `divyastra/src/entities/Collectibles.js`: XP Gems and Health Orbs.
- `divyastra/src/systems/CollisionSystem.js`: 2D circle-circle collision helper math.
- `divyastra/src/systems/treeCollision.js`: Cheap 6u-bounded actor-vs-tree trunk and rock collision using `map.treeSpots` and `map.rockColliders` without blocking projectiles.
- `divyastra/src/systems/HitFeedback.js`: Hit-stop freeze frames, trauma screen shake toggle (`divyastra_screen_shake`), and player hit callbacks.
- `divyastra/src/systems/VisibilityCulling.js`: Distance-based visibility culling pass (every 3rd frame) for bots and map prop groups with active overrides.
- `divyastra/src/systems/ProjectileDeflect.js`: Barrier tracking for Tier 3 RADIAL spells deflecting incoming enemy projectiles with edge flash.
- `divyastra/src/systems/ActorSeparation.js`: Soft push-apart actor separation keeping actors from overlapping while preserving dashes and knockback.
- `divyastra/src/systems/ParticleSystem.js`: GPU instanced particle pool and burst effects.
- `divyastra/src/systems/ImpactVfx.js`, `ImpactDecals.js` & `ImpactDecalsZones.js`: Per-spell impact choreography (cracks, scorch marks, splash crowns, frost patches, stun stars, Astra decals & screen flash, canvas decal/zone textures), element hit tints, camera-distance culling (>38u), and LOW/MEDIUM/HIGH impact caps (6/12/20).
- `divyastra/src/systems/SideEffectZones.js`: Pooled Lava/Steam/Mud ground pools with textured surfaces, zone-radius scaling, duration fade, and camera-culled bubbles/wisps/splashes.
- `divyastra/src/systems/ZoneSystem.js`: Shrinking storm cylinder, perimeter ring, tick damage.
- `divyastra/src/ui/UIManager.js`: Lobby tabs, HUD, pointer-lock coordination, and spell bar wiring.
- `divyastra/src/ui/LobbyShell.js`: Fixed-stage lobby hero pedestal cycling/preview, `syncHero(heroId)` synchronization with `HeroSelectView` and panel close, staff chip, mode toggle, rank badge claim dot (`updateRanksBadge`), and modal sheet tabs (including `ranks`).
- `divyastra/src/ui/SettingsView.js`: Settings popover controller for quality, camera view, audio volume sliders, and live `Look sensitivity` slider (50%–250%, stored in `divyastra_look_sens`).
- `divyastra/src/ui/PickFlow.js`: Sequential element and upgrade level-up pick flow coordinator.
- `divyastra/src/ui/Banners.js`: Animated multi-victory banners (Double Victory, Triple Victory, Astra Storm, Unstoppable) and zone transition toasts.
- `divyastra/src/ui/HeroSelectView.js` & `divyastra/src/ui/HeroDetailView.js`: Redesigned 3-column Heroes modal with medallion roster, focused portrait, XP/gold level-up button, and 6 stat bars (including Cooldown).
- `divyastra/src/ui/FloatingBarSystem.js`: 2D overhead projected health bars and Lv N tags for bots.
- `divyastra/src/ui/DamageNumbers.js`: Pooled 2D floating element-coloured combat damage numbers over targets.
- `divyastra/src/ui/KillFeed.js`: Top-right animated match elimination feed.
- `divyastra/src/ui/OffscreenIndicators.js`: Pooled off-screen enemy edge arrows and directional damage arc indicator for third-person combat.
- `divyastra/src/ui/TutorialHints.js`: Ordered in-match tutorial hint banner (`move`, `cast`, `tapas`, `levelUp`, `dash`) and third-person look hint.
- `divyastra/src/ui/gameIcons.js`: Painted SVG and `/ui/icons/*.png` icon helpers for upgrades, Granth elements, and HUD badges.
- `divyastra/src/style.css` & `index.html`: Core UI styling, shared `--vh-compact` custom property (`@media (max-height: 400px)`), lobby layout, responsive touch overlay, and HUD structure.
- `divyastra/src/indicators.css`: Styling for off-screen enemy chevrons and directional damage arc overlay (`z-index: 11` beneath HUD).
- `divyastra/src/endModal.css`: End-game modal layout, ribbon header, rewards grid, and action button styling.
- `divyastra/src/gameui-layout.css`: Painted `.gm-*` nine-slice UI kit, `.sb-*` Granth spell cards, upgrades, and `--vh-compact`-driven level-select card layout.
- `divyastra/src/lobby-chrome.css`: Painted mobile-game lobby chrome using `/ui/lobby/*.png`, 9-slice frames/buttons, and safe-area-padded compact lobby play/tab bars.
- `divyastra/src/config/spellRegistry.js`: Elemental enum (E/F/W), trajectory enum, T1 & T2 spell definitions, and sorted combo lookup `getSpell()`.
- `divyastra/src/config/spellRegistryT3.js`: Tier 3 Astra spell definitions (10 mythological spells including Samudra Manthan `E_F_W`).
- `divyastra/src/entities/SpellSlotController.js`: Player spell controller with 3-element sorted multiset key lookup, cooldown tracking, and cast payload generation.
- `divyastra/src/systems/SpellEffects.js`: Pooled special spell shapes (Radials with T3 Astra visuals, Crescent foam Waves, Hazard Zones, and Lightning Beams) with hit checks and lifecycle management.
- `divyastra/src/ui/ElementPicker.js`: In-match non-pausing 3-card elemental level-up picker with spell outcome previews and 5s auto-pick fallback.
- `divyastra/src/core/SpellbookManager.js`: Spellbook mastery progression state in localStorage, unlock/milestone tracking, stars, and damage bonus lookup.
- `divyastra/src/ui/SpellbookView.js`: Lobby GRANTH tab renderer displaying all 19 spells grouped by tier with mastery stars and victory progress.
- `divyastra/src/core/BackButton.js`: Android `divyastra:back` handler closing lobby overlays, showing in-match "Leave match?" confirm, and double-back-to-exit toast on mobile.
- `divyastra/android/app/src/main/java/com/amarnaath/divyastra/MainActivity.java`: Capacitor Android activity configuring sticky immersive fullscreen, `FLAG_KEEP_SCREEN_ON`, short-edges display cutout, and `divyastra:back` hardware back dispatch.

## Completed Features
- 2.5D/3D Battle Royale on 120u arena with 11 bots, 19 mythological Mantra/Shastra/Astra spells, 4-phase storm, bushes stealth, chests, and barrels.
- **Bot AI & Combat**: `Bot`/`BotBrain`/`BotSenses` with personalities, target leading, dodging, dash evasion, `ActorSeparation`, and Mushti melee spacing.
- **Aim & Spells**: Aim assist ($\pm 20^\circ$), auto-repeat fire, Tapas +40% stillness charge, Tier 3 Astra rings, projectile deflection, and pooled special spell shapes (`SpellEffects`).
- **Biomes & Landmarks**: Grass/Snow biome rotation with streak protection, Mandapa courtyard, Torana archways, Agni Yajna-Shala, Jala step-wells, and Surya mirror pillars.
- **Heroes & Visuals**: Soft low-poly merged hero/bot meshes (`HeroVisual`, `HeroArchetypes`), dynamic T2/T3 tier visuals, inverted-hull outlines, ACES tone mapping, bloom (HIGH), and shadow-camera following.
- **Campaign, Lobby & Meta**: 4-level campaign (`CampaignManager`, `LevelSelectView`), fixed-stage 1024x572 lobby (`LobbyShell`) with auto-trimmed heroes, daily quests, and Granth mastery.
- **Mobile & Performance**: Safe-area/landscape layouts, portrait rotation overlay, `<40 FPS` quality fallback, visibility culling, and zero-allocation pools.
- **Quality Tiers (`divyastra/src/config/quality.js`)**: `LOW` uses 1x DPR, unlit pickups/gold trim, no shadows/rimLight/IBL/bloom, and 150 particles; `MEDIUM` adds 512 shadows, `rimLight`, and 225 particles; `HIGH` enables 1024 shadows, `RoomEnvironment` IBL, `litPickups` PBR materials, HDR bloom with 4x MSAA, and 300 particles.
- **Asset Slots & Camera Views**: Optional GLB/audio/icon asset slots (`assets.js`, `AssetLoader.js`), Top-Down and 3rd-Person camera views (`CameraZoom.js`).
- **Third-Person Chase Camera**: Camera collision (`CameraCollision.js`), look control via touch drag / mouse / Q-E (`LookControl.js`), persistent pitch orbit, crosshair, and combat FOV/distance offsets.
- **Camera-Relative Movement & Aim**: `InputManager` rotates stick/WASD movement and aim vectors by active `camYaw` when chase camera is enabled.
- **Tree Fade Near Camera**: `vegWind.js` + `treeOcclusion.js` dither-fade foliage near the camera or along the camera-player ray on MEDIUM/HIGH while keeping trunks solid and trees full size; LOW relies on `CameraCollision`.
- **Off-Screen Indicators & Hit Feedback**: Pooled edge enemy arrows and directional damage arc (`OffscreenIndicators.js`, `indicators.css`), plus hit-stop and screen shake (`HitFeedback.js`).
- **PC Mouse Lock**: Auto-locks pointer at 3rd-person match start, re-locks after clicking level-up/element/upgrade/perk cards, and releases on end-game/overlays.
- **Painted UI Kit & Icons**: Nine-slice `.gm-*` UI kit (`gameui-layout.css`) and painted PNG icons (`public/ui/icons/*.png`, `gameIcons.js`) across upgrades, Granth, and HUD.
- **Granth Card Redesign**: Restructured `.sb-*` spell cards with painted element icons, clean text wrapping, and no overlap.
- **Upgrades, Level-Select & End-Game Modal Polish**: Enlarged medallions, aligned ribbons/buy buttons, level-select card layout (`gameui-layout.css`), and fixed end-game modal ribbon overlap (`endModal.css`).
- **Painted UI Icons2**: Mapped `/ui/icons2/*.png` in `gameIcons.js` with SVG/PNG fallbacks across lobby tabs/plaques, stars, locks, end-game stats, new/ready markers, and selected/equipped/claimed checks.

- `divyastra/public/models/manifest.json`: Generated catalog of stylized low-poly `.glb` models with triangle counts, heights, and collision radii.

## 3D Model Assets & Manifest
- **Folder layout**: `divyastra/public/models/<category>/<name>.glb` across `heroes/`, `trees/`, `plants/`, `rocks/`, `structures/`, and `props/`, indexed by `divyastra/public/models/manifest.json`.
- **Conventions**: 1 Blender unit = 1 game meter, bottom-center origin on the ground, exported as glTF Binary (`.glb`) with `+Y` up, single merged mesh, flat shading, vertex colors only (no textures/UVs), and one shared matte material (`roughness: 1`, `metallic: 0`).
- **Manifest format**:
  ```json
  {
    "assets": [
      {
        "name": "banyan",
        "category": "trees",
        "path": "trees/banyan.glb",
        "tris": 2364,
        "height": 12,
        "collisionRadius": 1.356
      }
    ]
  }
  ```
  - `height`: asset height in meters; `collisionRadius`: `0.4 *` widest footprint radius (trunk base for trees, plinth/base for statues).

## Combat Wording (Player-Visible Only)
Internal variable/function/CSS/localStorage/event/sound/achievement IDs (`kills`, `killFeed`, `recordKill`, etc.) remain unchanged; only player-visible UI copy uses the mythological terminology below:

| Old Copy | New Copy | Where Shown |
|---|---|---|
| `X KILLED Y` | `X DEFEATED Y` (red verb) | `KillFeed.js` |
| `DOUBLE KILL!` | `DOUBLE VICTORY!` | `Banners.js` (2-streak) |
| `TRIPLE KILL!` | `TRIPLE VICTORY!` | `Banners.js` (3-streak) |
| `QUADRA KILL!` | `ASTRA STORM!` | `Banners.js` (4-streak) |
| `RAMPAGE!` | `UNSTOPPABLE!` | `Banners.js` (5+ streak) |
| `X is dominating!` | `X is ascendant!` | `Banners.js` |
| `kills` | `Victories` (`Wins` in tight columns) | `TopRightHUD.js`, `Leaderboard.js`, `SpellbookView.js`, `EndGameModal.js` |
| `Get N kills in total` / `eliminated` / `Enemies` | `Defeat N rivals` / `defeated` / `Rivals` | `QuestManager.js`, `EndGameModal.js`, `Leaderboard.js`, `levels.js`, `EndlessManager.js` |

## Android Build
From `divyastra/`:
1. `npm run build`
2. `npx cap sync android`
3. `cd android`
4. `gradlew assembleDebug` (or `./gradlew assembleDebug` on macOS/Linux)

## Gotchas
- Vite CSS `url()` resolves relative to the CSS file, whereas `public/` assets must use absolute `/ui/...` paths.
- Browser pointer lock only succeeds when triggered directly inside a user click/gesture handler.
- The touch right zone splits at 50% screen height: the upper half is look-only, while the lower half both fires and looks.
- `TouchControls.js` was split out of `InputManager.js`; edit touch joystick/button bindings there.
- Antigravity cannot see its own screen, so verify visual layouts with screenshots from the person who plays.
