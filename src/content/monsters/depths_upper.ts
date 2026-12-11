/**
 * Regular monsters of the upper Stair: Root Cellars (1–10), Drip Galleries (11–20), Lantern Vaults (21–30).
 * aiProps conventions (all optional, read by the combat system — see docs/design/depths.md §10):
 *   telegraph  seconds of wind-up before an attack lands (never below 0.35)
 *   tell       id of the visual tell played during the wind-up
 *   cooldown   seconds between attacks
 *   weight     knockback resistance 0..1 (1 = immovable)
 *   plus archetype-specific keys documented per archetype.
 * Owner: depthsdata.
 */
import type { MonsterDef } from '@/core/schema';

const DEFS: MonsterDef[] = [
  // ── Root Cellars ───────────────────────────────────────────────────────────
  {
    id: 'mossling', name: 'Mossling', hp: 14, damage: 5, speed: 40, xp: 3, ai: 'hop', aggro: 72, size: [10, 8],
    aiProps: { telegraph: 0.45, tell: 'squash', cooldown: 1.2, hopDist: 28, hopTime: 0.35, weight: 0.1 },
    drops: [
      { item: 'moss_tuft', chance: 0.6 }, { item: 'fiber', chance: 0.3 }, { item: 'copper_ore', chance: 0.1 },
      { item: 'moss_reaper', chance: 0.008 },
    ],
    spawn: [{ biome: ['root_cellars'], weight: 10 }, { floors: [11, 14], weight: 2 }],
    lore: 'A ball of cellar moss that woke up one spring and decided to follow the warmest thing in the room. '
      + 'Mosslings squash flat before every hop, and delvers swear the bigger ones purr.',
  },
  {
    id: 'wick_moth', name: 'Wick Moth', hp: 10, damage: 4, speed: 55, xp: 3, ai: 'swoop', aggro: 96, flying: true, size: [10, 8],
    aiProps: { telegraph: 0.5, tell: 'wing_flare', cooldown: 2.0, swoopDist: 64, drawnToLight: true, weight: 0 },
    drops: [{ item: 'wick_dust', chance: 0.65 }, { item: 'fiber', chance: 0.15 }],
    spawn: [{ biome: ['root_cellars'], floors: [2, 10], weight: 6 }],
    lore: 'Dusty brown moths as big as a palm, born in the old lantern stores. They circle any light, flare their '
      + 'wings gold, then dive at it. The builders thought them lucky, and fed them lamp oil on festival nights.',
  },
  {
    id: 'jar_mimic', name: 'Jar Mimic', hp: 26, damage: 8, defense: 1, speed: 90, xp: 6, ai: 'charge', aggro: 40, size: [12, 12],
    aiProps: {
      disguise: 'depths.storage_jar', telegraph: 0.6, tell: 'lid_rattle', chargeDist: 72, recover: 1.0, cooldown: 2.2,
      weight: 0.5, wakeOnHit: true,
    },
    drops: [
      { item: 'mimic_brine', chance: 0.7 }, { item: 'stone_egg', chance: 0.25 }, { item: 'copper_ore', qty: [2, 4], chance: 0.4 },
      { item: 'charm_jar_eye', chance: 0.02 }, { item: 'relic_crackle_tea_bowl', chance: 0.01 },
    ],
    spawn: [{ biome: ['root_cellars'], floors: [3, 10], weight: 4 }, { biome: ['lantern_vaults'], weight: 2 }],
    lore: 'A storage jar that got tired of waiting to be opened. It sits among its sisters, rattles its lid once, '
      + 'then scoots at you on four stubby clay feet. Inside: brine, and a smell of plums so sour your eyes water.',
  },
  {
    id: 'rootnose', name: 'Rootnose', hp: 18, damage: 6, speed: 50, xp: 4, ai: 'burrow', aggro: 88, size: [10, 8],
    aiProps: {
      telegraph: 0.55, tell: 'soil_bulge', burrowTime: 1.8, surfaceTime: 1.4, cooldown: 1.0, weight: 0.2,
      surfaceNearPlayer: 20,
    },
    drops: [
      { item: 'rootnose_whisker', chance: 0.55 }, { item: 'clay', chance: 0.25 }, { item: 'cellar_quartz', chance: 0.04 },
      { item: 'relic_votive_toad', chance: 0.006 },
    ],
    spawn: [{ biome: ['root_cellars'], floors: [5, 10], weight: 5 }],
    lore: 'A pink-snouted shrew with a nose like a radish, which tunnels by smell and surfaces with a sneeze. The '
      + 'soil bulges and twitches just before it pops up. It eats roots, grubs, and very occasionally boots.',
  },

  // ── Drip Galleries ─────────────────────────────────────────────────────────
  {
    id: 'drip_bat', name: 'Drip-Bat', hp: 30, damage: 9, defense: 1, speed: 80, xp: 7, ai: 'swoop', aggro: 110, flying: true, size: [12, 8],
    aiProps: { telegraph: 0.5, tell: 'drop_from_ceiling', cooldown: 1.8, swoopDist: 80, roost: true, weight: 0 },
    drops: [{ item: 'bat_felt', chance: 0.55 }, { item: 'iron_ore', chance: 0.1 }, { item: 'cave_pearl', chance: 0.01 }],
    spawn: [{ biome: ['drip_galleries'], weight: 9 }],
    lore: 'Drip-bats roost head-down among the dripstone and are nearly impossible to tell from it, until a drop '
      + 'of water falls up. They let go, swoop once in a wet arc, and return to the ceiling to sulk.',
  },
  {
    id: 'glowsnail', name: 'Glowsnail', hp: 48, damage: 8, defense: 3, speed: 18, xp: 7, ai: 'wander', aggro: 48, size: [14, 10],
    aiProps: {
      telegraph: 0.7, tell: 'shell_pulse', cooldown: 2.5, trail: 'slow', trailSlow: 0.6, trailLife: 6, shellFront: false,
      weight: 0.7,
    },
    drops: [{ item: 'glow_slime', chance: 0.7 }, { item: 'glowmoss_jasper', chance: 0.05 }, { item: 'stone_egg', chance: 0.08 }],
    spawn: [{ biome: ['drip_galleries'], weight: 6 }],
    lore: 'A snail with a shell of soft blue light, grazing glow-moss along the gallery walls. Harmless unless '
      + 'stepped near, when its shell pulses bright and it rams. Its trail glows, and is very slippery.',
  },
  {
    id: 'stone_crab', name: 'Stone Crab', hp: 55, damage: 11, defense: 4, speed: 60, xp: 9, ai: 'charge', aggro: 80, size: [14, 10],
    aiProps: {
      telegraph: 0.55, tell: 'claw_raise', chargeDist: 64, sideways: true, armorFront: 0.5, recover: 0.9, cooldown: 1.6,
      weight: 0.6,
    },
    drops: [{ item: 'crab_plate', chance: 0.6 }, { item: 'iron_ore', qty: [1, 3], chance: 0.3 }, { item: 'relic_flume_clasp', chance: 0.008 }],
    spawn: [{ biome: ['drip_galleries'], floors: [13, 20], weight: 5 }, { biome: ['lantern_vaults'], floors: [21, 24], weight: 2 }],
    lore: 'A crab built like a dry-stone wall. It scuttles sideways, raises both claws high, then charges. Its front '
      + 'plates shrug off half of any blow; hit it from the side while it recovers, or hit it with a mallet.',
  },
  {
    id: 'drip_eft', name: 'Drip-Eft', hp: 36, damage: 10, defense: 1, speed: 45, xp: 8, ai: 'ranged', aggro: 120, size: [12, 6],
    aiProps: {
      telegraph: 0.6, tell: 'throat_swell', cooldown: 2.0, range: 112, projectile: 'water_bead', projectileSpeed: 110,
      keepAway: 56, weight: 0.2, fleesWhenHurt: 0.3,
    },
    drops: [{ item: 'eft_tail', chance: 0.6 }, { item: 'iron_ore', chance: 0.12 }, { item: 'drip_calcite', chance: 0.03 }],
    spawn: [{ biome: ['drip_galleries'], floors: [15, 20], weight: 5 }],
    lore: 'Orange-spotted cave newts that lurk at the edges of pools. Their throats swell before they spit a bead of '
      + 'cold water hard enough to bruise. When hurt they drop their tail and scuttle off, looking embarrassed.',
  },

  // ── Lantern Vaults ─────────────────────────────────────────────────────────
  {
    id: 'gloom_wisp', name: 'Gloom Wisp', hp: 80, damage: 13, defense: 2, speed: 45, xp: 12, ai: 'haunt', aggro: 128, flying: true, size: [10, 10],
    aiProps: {
      telegraph: 0.6, tell: 'dim_flicker', cooldown: 2.4, fadeTime: 1.5, visibleTime: 2.0, avoidsLight: true,
      snuffsLanterns: true, phaseThroughWalls: true, weight: 0,
    },
    drops: [{ item: 'gloom_essence', chance: 0.55 }, { item: 'silver_ore', chance: 0.12 }, { item: 'relic_votive_moth', chance: 0.006 }],
    spawn: [{ biome: ['lantern_vaults'], weight: 8 }, { biome: ['mistglass_seams'], floors: [31, 34], weight: 2 }],
    lore: 'A scrap of the dark that came loose when the lanterns went out. It drifts, fades, reappears closer, and '
      + 'darkens before it strikes. Gloom wisps will not cross a lit lantern\'s circle, and seem sad about it.',
  },
  {
    id: 'tallow_crawler', name: 'Tallow Crawler', hp: 105, damage: 14, defense: 2, speed: 38, xp: 13, ai: 'chase', aggro: 104, size: [14, 8],
    aiProps: {
      telegraph: 0.5, tell: 'wick_flare', cooldown: 1.4, lunge: 24, meltsNearLight: 1.5, slowsWhenLit: 0.6, weight: 0.4,
    },
    drops: [{ item: 'tallow_lump', qty: [1, 2], chance: 0.75 }, { item: 'silver_ore', chance: 0.12 }, { item: 'relic_oil_ladle', chance: 0.006 }],
    spawn: [{ biome: ['lantern_vaults'], weight: 7 }],
    lore: 'Old candle wax that pooled for centuries under the lanterns and started to crawl. A single wick on its back '
      + 'flares before it lunges. Bring a light close and it softens, slows, and smells wonderfully of honey.',
  },
  {
    id: 'cairn_sentinel', name: 'Cairn Sentinel', hp: 125, damage: 17, defense: 6, speed: 110, xp: 16, ai: 'charge', aggro: 96, size: [14, 14],
    aiProps: {
      telegraph: 0.8, tell: 'stones_shuffle', chargeDist: 112, rolls: true, stunOnWall: 1.5, recover: 1.2, cooldown: 2.6,
      weight: 0.9, dormantUntilNear: 48,
    },
    drops: [
      { item: 'sentinel_core', chance: 0.5 }, { item: 'stone', qty: [3, 6] }, { item: 'silver_ore', qty: [1, 3], chance: 0.35 },
      { item: 'relic_step_keystone', chance: 0.008 },
    ],
    spawn: [{ biome: ['lantern_vaults'], floors: [23, 30], weight: 4 }],
    lore: 'A mason\'s cairn set to guard a vault door and never told to stop. It stands perfectly still until you pass, '
      + 'shuffles its stones with a dry clatter, then tucks into a ball and rolls. If it hits a wall it sits dazed.',
  },
  {
    id: 'bell_hermit', name: 'Bell Hermit', hp: 90, damage: 12, defense: 4, speed: 25, xp: 14, ai: 'ranged', aggro: 120, size: [12, 12],
    aiProps: {
      telegraph: 0.75, tell: 'bell_sway', cooldown: 2.6, range: 96, projectile: 'sound_ring', ringGrowth: 90, keepAway: 48,
      hidesInShell: 1.5, weight: 0.6,
    },
    drops: [{ item: 'bell_shard', chance: 0.55 }, { item: 'bellstone', chance: 0.06 }, { item: 'silver_ore', chance: 0.15 }],
    spawn: [{ biome: ['lantern_vaults'], floors: [25, 30], weight: 4 }],
    lore: 'A hermit crab that wears a lost bronze lantern bell as a shell. It sways the bell, then rings it, and the '
      + 'sound rolls outward as a ring you can see. Step through the ring\'s gap or wait for it to fade.',
  },
];

export default DEFS;
