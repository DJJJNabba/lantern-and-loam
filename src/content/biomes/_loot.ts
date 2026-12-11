/**
 * Depths rules and loot tables for the delving/generator system. Underscore file: not loaded as content.
 *   import { CHEST_TABLES, STAIR_RULES, WAYPOINT_RULES, DEFEAT_RULES } from '@/content/biomes/_loot';
 * Owner: depthsdata. Design doc: docs/design/depths.md §8.
 */

export interface ChestRoll { item: string; weight: number; qty?: number | [number, number] }

/**
 * Treasure chests: roll `rolls` entries by weight from the biome's table (no duplicate weapons/gear in one chest).
 * Weapon/gear entries already owned by every player in the session are rerolled.
 */
export const CHEST_TABLES: Record<string, { rolls: number; entries: ChestRoll[] }> = {
  root_cellars: { rolls: 2, entries: [
    { item: 'copper_ore', weight: 20, qty: [5, 10] }, { item: 'coal', weight: 12, qty: [2, 4] },
    { item: 'stone_egg', weight: 14, qty: [1, 2] }, { item: 'loam_agate', weight: 6 },
    { item: 'moss_reaper', weight: 3 }, { item: 'rice_pounder', weight: 3 }, { item: 'hat_reed_cap', weight: 3 },
    { item: 'boots_straw_sandals', weight: 3 }, { item: 'charm_brass_chime', weight: 3 },
    { item: 'relic_votive_toad', weight: 1 }, { item: 'relic_crackle_tea_bowl', weight: 1 },
  ] },
  drip_galleries: { rolls: 2, entries: [
    { item: 'iron_ore', weight: 20, qty: [5, 10] }, { item: 'copper_bar', weight: 8, qty: [1, 2] },
    { item: 'stone_egg', weight: 12, qty: [2, 3] }, { item: 'cave_pearl', weight: 4 },
    { item: 'cooper_mallet', weight: 3 }, { item: 'iron_shod_staff', weight: 2 }, { item: 'boots_cellar_clogs', weight: 3 },
    { item: 'charm_lodestone', weight: 3 },
    { item: 'relic_flume_clasp', weight: 1 }, { item: 'relic_tally_cord', weight: 1 }, { item: 'relic_votive_macaque', weight: 1 },
  ] },
  lantern_vaults: { rolls: 3, entries: [
    { item: 'silver_ore', weight: 18, qty: [5, 10] }, { item: 'iron_bar', weight: 8, qty: [1, 2] },
    { item: 'stone_egg', weight: 10, qty: [2, 3] }, { item: 'vault_jade', weight: 4 }, { item: 'lamp_amber', weight: 4 },
    { item: 'vault_sword', weight: 3 }, { item: 'iron_shod_staff', weight: 3 }, { item: 'hat_vault_cowl', weight: 3 },
    { item: 'boots_vault_greaves', weight: 3 }, { item: 'charm_ore_bead', weight: 2 },
    { item: 'relic_lantern_cap', weight: 1 }, { item: 'relic_kettle_lid_bird', weight: 1 }, { item: 'relic_votive_fox', weight: 1 },
  ] },
  mistglass_seams: { rolls: 3, entries: [
    { item: 'mistglass', weight: 16, qty: [2, 4] }, { item: 'silver_bar', weight: 8, qty: [1, 2] },
    { item: 'mist_egg', weight: 12, qty: [1, 2] }, { item: 'fogspar', weight: 4 }, { item: 'veil_opal', weight: 2 },
    { item: 'fogpiercer_staff', weight: 3 }, { item: 'charm_ore_bead', weight: 2 },
    { item: 'relic_votive_heron', weight: 1 }, { item: 'relic_chime_string', weight: 1 }, { item: 'relic_mortar_trowel', weight: 1 },
  ] },
  ember_roots: { rolls: 3, entries: [
    { item: 'gold_ore', weight: 18, qty: [5, 10] }, { item: 'embershard', weight: 10, qty: [2, 4] },
    { item: 'ember_egg', weight: 12, qty: [1, 2] }, { item: 'cinder_garnet', weight: 4 },
    { item: 'emberwood_staff', weight: 3 }, { item: 'cinder_crescent', weight: 3 }, { item: 'hat_ember_hood', weight: 3 },
    { item: 'boots_cinderwalk', weight: 3 },
    { item: 'relic_water_clock_bowl', weight: 1 }, { item: 'relic_votive_bear', weight: 1 },
  ] },
  sleeping_deep: { rolls: 3, entries: [
    { item: 'moonsteel_ore', weight: 16, qty: [3, 6] }, { item: 'gold_bar', weight: 8, qty: [1, 2] },
    { item: 'heart_egg', weight: 12, qty: [1, 2] }, { item: 'dreamstone', weight: 4 }, { item: 'moonmilk_stone', weight: 5 },
    { item: 'heartstone_mallet', weight: 3 }, { item: 'hat_dreamers_cap', weight: 3 },
    { item: 'relic_votive_owl', weight: 1 }, { item: 'relic_bargain_tablet', weight: 1 },
  ] },
};

/** How the way down is found on a non-boss floor. */
export const STAIR_RULES = {
  /** Chance a broken rock reveals the stairs = biome.gen.stairRockChance + perRockBroken * rocksBrokenThisFloor. */
  perRockBroken: 0.012,
  /** When fewer than this share of the floor's original rocks remain, the next rock is guaranteed to hold them. */
  guaranteeBelowShare: 0.2,
  /** When the last monster on a floor dies and stairs are still hidden, they drop where it fell with this chance. */
  lastMonsterDrop: 0.5,
  /** Floors whose number ends in 5 or 9 start with the stairs already visible (a breather). */
  openFloors: [5, 9] as number[],
  /** Boss floors: the stairs and the boss chest appear when the boss is beaten. Floor 60 has no stairs down. */
  bossFloorsEvery: 10,
};

/** Lantern waypoints. */
export const WAYPOINT_RULES = {
  /** A waypoint stands near the arrival ladder on every multiple of 5. Lighting it is free and unlocks it for everyone. */
  every: 5,
  floors: [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55],
  /** At the Lodge rack (depths.lantern_rack) any lit waypoint is a start floor; floor 1 is always available. */
  startFloors: 'lit',
  /** Floors 31+ require this shared flag (Stone lantern relit). */
  lowerSealFlag: 'rite.stone',
  lowerSealFrom: 31,
};

/** What happens when a player's health reaches 0 in the Depths. */
export const DEFEAT_RULES = {
  /** The player wakes in the Delvers' Lodge, Garrick at the bedside, one hour later. */
  wakeAt: { map: 'hollow_stair', spot: 'lodge_bed' },
  timeSkipMinutes: 60,
  healthFraction: 0.5,
  energyFraction: 0.5,
  /** Lose up to this many randomly chosen stacks among items picked up since entering the Depths this visit. */
  lostStacks: 5,
  /** Each chosen stack loses this fraction (rounded up). Weapons, gear, tools, relics and boss drops are never lost. */
  lostFraction: 1,
  neverLose: ['weapon', 'gear', 'charm', 'tool', 'artifact'] as string[],
  /** No chimes are lost (chimes are shared in co-op; punishing everyone for one fall feels bad). */
  chimesLost: 0,
  /** Co-op: a downed player can be revived by a partner holding Interact for 3 s within 24 px (revives at 25% HP). */
  reviveSeconds: 3,
  reviveHealth: 0.25,
};
