/**
 * Breakable resource nodes of the Hollow Stair. Each NodeDef id is also an ObjectDef id (behaviour 'node'),
 * generated in src/content/objects/depths_nodes.ts. Spawn weights are relative within a floor's pick.
 * Pickaxe power by tier: worn 2, copper 3, iron 5, silver 7, moonsteel 10 (see items/tools.ts).
 * Owner: depthsdata. Design doc: docs/design/depths.md §5.
 */
import type { Drop, NodeDef } from '@/core/schema';

const B = {
  cellars: 'root_cellars', drip: 'drip_galleries', vaults: 'lantern_vaults',
  seams: 'mistglass_seams', ember: 'ember_roots', deep: 'sleeping_deep',
} as const;

const dxp = (amount: number) => ({ skill: 'delving', amount });

/** Small relic chances shared by plain rocks of each biome. */
const relics = (ids: string[], chance: number): Drop[] => ids.map((item) => ({ item, chance }));

const DEFS: NodeDef[] = [
  // ── Plain rocks, one per biome ─────────────────────────────────────────────
  {
    id: 'depths.rock_cellar', name: 'Cellar Rock', tool: 'pickaxe', tier: 0, hp: 3, xp: dxp(1),
    drops: [
      { item: 'stone', qty: [1, 2] }, { item: 'clay', chance: 0.1 }, { item: 'copper_ore', chance: 0.06 },
      { item: 'coal', chance: 0.02 }, { item: 'stone_egg', chance: 0.025 }, { item: 'cellar_quartz', chance: 0.01 },
      ...relics(['relic_mason_mark_stone', 'relic_wick_trimmer', 'relic_votive_toad'], 0.003),
    ],
    spawn: [{ biome: [B.cellars], weight: 100 }],
  },
  {
    id: 'depths.rock_drip', name: 'Dripstone Boulder', tool: 'pickaxe', tier: 0, hp: 5, xp: dxp(2),
    drops: [
      { item: 'stone', qty: [1, 3] }, { item: 'iron_ore', chance: 0.05 }, { item: 'copper_ore', chance: 0.05 },
      { item: 'coal', chance: 0.03 }, { item: 'stone_egg', chance: 0.03 }, { item: 'drip_calcite', chance: 0.01 },
      ...relics(['relic_flume_clasp', 'relic_sluice_peg', 'relic_plumb_bob'], 0.003),
    ],
    spawn: [{ biome: [B.drip], weight: 100 }],
  },
  {
    id: 'depths.rock_vault', name: 'Fallen Masonry', tool: 'pickaxe', tier: 0, hp: 7, xp: dxp(3),
    drops: [
      { item: 'stone', qty: [2, 3] }, { item: 'silver_ore', chance: 0.04 }, { item: 'iron_ore', chance: 0.05 },
      { item: 'coal', chance: 0.04 }, { item: 'stone_egg', chance: 0.035 }, { item: 'bellstone', chance: 0.008 },
      ...relics(['relic_step_keystone', 'relic_lantern_cap', 'relic_votive_badger', 'relic_votive_fox'], 0.003),
    ],
    spawn: [{ biome: [B.vaults], weight: 100 }],
  },
  {
    id: 'depths.rock_seam', name: 'Crystal-Crusted Rock', tool: 'pickaxe', tier: 1, hp: 9, xp: dxp(4),
    drops: [
      { item: 'stone', qty: [2, 3] }, { item: 'silver_ore', chance: 0.05 }, { item: 'mistglass', chance: 0.04 },
      { item: 'coal', chance: 0.04 }, { item: 'mist_egg', chance: 0.03 },
      ...relics(['relic_mortar_trowel', 'relic_votive_serow', 'relic_chime_string'], 0.003),
    ],
    spawn: [{ biome: [B.seams], weight: 100 }],
  },
  {
    id: 'depths.rock_ember', name: 'Basalt Clinker', tool: 'pickaxe', tier: 1, hp: 12, xp: dxp(5),
    drops: [
      { item: 'stone', qty: [2, 4] }, { item: 'gold_ore', chance: 0.04 }, { item: 'coal', chance: 0.1 },
      { item: 'embershard', chance: 0.03 }, { item: 'ember_egg', chance: 0.03 },
      ...relics(['relic_water_clock_bowl', 'relic_votive_bear'], 0.003),
    ],
    spawn: [{ biome: [B.ember], weight: 100 }],
  },
  {
    id: 'depths.rock_deep', name: 'Moonmilk Mound', tool: 'pickaxe', tier: 2, hp: 15, xp: dxp(6),
    drops: [
      { item: 'stone', qty: [2, 4] }, { item: 'moonsteel_ore', chance: 0.03 }, { item: 'gold_ore', chance: 0.04 },
      { item: 'coal', chance: 0.06 }, { item: 'heart_egg', chance: 0.025 }, { item: 'moonmilk_stone', chance: 0.01 },
      ...relics(['relic_bargain_tablet', 'relic_votive_owl'], 0.002),
    ],
    spawn: [{ biome: [B.deep], weight: 100 }],
  },

  // ── Ore veins ──────────────────────────────────────────────────────────────
  {
    id: 'depths.vein_copper', name: 'Copper Vein', tool: 'pickaxe', tier: 0, hp: 5, xp: dxp(3),
    drops: [{ item: 'copper_ore', qty: [2, 3] }, { item: 'stone', chance: 0.5 }],
    spawn: [{ floors: [1, 10], weight: 18 }, { floors: [11, 20], weight: 10 }, { floors: [21, 30], weight: 4 }],
  },
  {
    id: 'depths.vein_iron', name: 'Iron Vein', tool: 'pickaxe', tier: 0, hp: 8, xp: dxp(5),
    drops: [{ item: 'iron_ore', qty: [2, 3] }, { item: 'stone', chance: 0.5 }],
    spawn: [{ floors: [7, 10], weight: 4 }, { floors: [11, 20], weight: 16 }, { floors: [21, 30], weight: 9 }, { floors: [31, 40], weight: 4 }],
  },
  {
    id: 'depths.vein_silver', name: 'Silver Vein', tool: 'pickaxe', tier: 1, hp: 12, xp: dxp(8),
    drops: [{ item: 'silver_ore', qty: [2, 3] }, { item: 'stone', chance: 0.5 }],
    spawn: [{ floors: [18, 20], weight: 3 }, { floors: [21, 30], weight: 15 }, { floors: [31, 40], weight: 12 }, { floors: [41, 50], weight: 4 }],
  },
  {
    id: 'depths.vein_gold', name: 'Gold Vein', tool: 'pickaxe', tier: 2, hp: 18, xp: dxp(12),
    drops: [{ item: 'gold_ore', qty: [2, 3] }, { item: 'stone', chance: 0.5 }],
    spawn: [{ floors: [36, 40], weight: 3 }, { floors: [41, 50], weight: 15 }, { floors: [51, 60], weight: 8 }],
  },
  {
    id: 'depths.vein_moonsteel', name: 'Moonsteel Knot', tool: 'pickaxe', tier: 3, hp: 26, xp: dxp(18),
    drops: [{ item: 'moonsteel_ore', qty: [1, 3] }, { item: 'moonmilk_stone', chance: 0.05 }],
    spawn: [{ floors: [48, 50], weight: 2 }, { floors: [51, 60], weight: 12 }],
  },
  {
    id: 'depths.seam_coal', name: 'Coal Seam', tool: 'pickaxe', tier: 0, hp: 6, xp: dxp(3),
    drops: [{ item: 'coal', qty: [1, 3] }, { item: 'stone', chance: 0.3 }],
    spawn: [{ floors: [4, 20], weight: 6 }, { floors: [21, 40], weight: 7 }, { floors: [41, 50], weight: 12 }, { floors: [51, 60], weight: 6 }],
  },

  // ── Gem clusters, one per biome ────────────────────────────────────────────
  {
    id: 'depths.gem_cellar', name: 'Quartz Pocket', tool: 'pickaxe', tier: 0, hp: 6, xp: dxp(6),
    drops: [
      { item: 'cellar_quartz', chance: 0.6 }, { item: 'ochre_nodule', chance: 0.4 }, { item: 'loam_agate', chance: 0.18 },
      { item: 'stone_egg', chance: 0.2 },
    ],
    spawn: [{ biome: [B.cellars], weight: 4 }],
  },
  {
    id: 'depths.gem_drip', name: 'Calcite Bloom', tool: 'pickaxe', tier: 0, hp: 9, xp: dxp(8),
    drops: [
      { item: 'drip_calcite', chance: 0.55 }, { item: 'glowmoss_jasper', chance: 0.35 }, { item: 'cave_pearl', chance: 0.12 },
      { item: 'stone_egg', chance: 0.25 },
    ],
    spawn: [{ biome: [B.drip], weight: 4 }],
  },
  {
    id: 'depths.gem_vault', name: 'Jade-Shot Pillar Base', tool: 'pickaxe', tier: 1, hp: 12, xp: dxp(10),
    drops: [
      { item: 'bellstone', chance: 0.5 }, { item: 'lamp_amber', chance: 0.3 }, { item: 'vault_jade', chance: 0.2 },
      { item: 'stone_egg', chance: 0.25 },
    ],
    spawn: [{ biome: [B.vaults], weight: 4 }],
  },
  {
    id: 'depths.gem_seam', name: 'Fogspar Cluster', tool: 'pickaxe', tier: 2, hp: 16, xp: dxp(14),
    drops: [{ item: 'fogspar', chance: 0.55 }, { item: 'veil_opal', chance: 0.15 }, { item: 'mistglass', qty: [1, 2] }, { item: 'mist_egg', chance: 0.25 }],
    spawn: [{ biome: [B.seams], weight: 4 }],
  },
  {
    id: 'depths.gem_ember', name: 'Garnet Geode Wall', tool: 'pickaxe', tier: 2, hp: 20, xp: dxp(16),
    drops: [{ item: 'cinder_garnet', chance: 0.4 }, { item: 'smokeglass', chance: 0.55 }, { item: 'ember_egg', chance: 0.25 }],
    spawn: [{ biome: [B.ember], weight: 4 }],
  },
  {
    id: 'depths.gem_deep', name: 'Dreaming Cluster', tool: 'pickaxe', tier: 3, hp: 24, xp: dxp(20),
    drops: [
      { item: 'moonmilk_stone', chance: 0.55 }, { item: 'dreamstone', chance: 0.3 }, { item: 'warden_eye', chance: 0.01 },
      { item: 'heart_egg', chance: 0.25 },
    ],
    spawn: [{ biome: [B.deep], weight: 4 }],
  },

  // ── Special seams ──────────────────────────────────────────────────────────
  {
    id: 'depths.seam_mistglass', name: 'Mistglass Seam', tool: 'pickaxe', tier: 2, hp: 14, xp: dxp(10),
    drops: [{ item: 'mistglass', qty: [1, 3] }, { item: 'fogspar', chance: 0.05 }],
    spawn: [{ biome: [B.seams], weight: 14 }, { biome: [B.deep], weight: 3 }],
  },
  {
    id: 'depths.seam_ember', name: 'Embershard Root', tool: 'pickaxe', tier: 2, hp: 18, xp: dxp(12),
    drops: [{ item: 'embershard', qty: [1, 3] }, { item: 'coal', chance: 0.4 }],
    spawn: [{ biome: [B.ember], weight: 14 }, { biome: [B.deep], weight: 3 }],
  },

  // ── Sickle node ────────────────────────────────────────────────────────────
  {
    id: 'depths.glowmoss_clump', name: 'Glow-Moss Clump', tool: 'sickle', tier: 0, hp: 1, xp: { skill: 'foraging', amount: 2 },
    drops: [{ item: 'fiber', qty: [1, 2] }, { item: 'moss_tuft', chance: 0.4 }, { item: 'glow_slime', chance: 0.05 }],
    spawn: [{ biome: [B.drip], weight: 12 }, { biome: [B.cellars], floors: [6, 10], weight: 3 }],
  },

  // ── Containers (break with pickaxe or any weapon) ──────────────────────────
  {
    id: 'depths.storage_jar', name: 'Storage Jar', tool: 'pickaxe', tier: 0, hp: 1, xp: dxp(1),
    drops: [
      { item: 'clay', chance: 0.4 }, { item: 'coal', chance: 0.2 }, { item: 'copper_ore', qty: [2, 3], chance: 0.2 },
      { item: 'stone_egg', chance: 0.1 }, { item: 'mimic_brine', chance: 0.05 },
      ...relics(['relic_crackle_tea_bowl', 'relic_mica_pane', 'relic_votive_macaque', 'relic_leaf_press_seal', 'relic_tally_cord'], 0.008),
    ],
    spawn: [{ biome: [B.cellars], weight: 14 }, { biome: [B.drip], weight: 3 }, { biome: [B.vaults], weight: 6 }],
  },
  {
    id: 'depths.supply_crate', name: 'Delver\'s Crate', tool: 'pickaxe', tier: 0, hp: 2, xp: dxp(1),
    drops: [
      { item: 'wood', qty: [1, 3] }, { item: 'coal', chance: 0.3 }, { item: 'fiber', chance: 0.3 },
      { item: 'iron_ore', qty: [2, 4], chance: 0.15, when: { custom: { id: 'depths.floor_at_least', args: 11 } } },
      { item: 'gold_ore', qty: [2, 3], chance: 0.1, when: { custom: { id: 'depths.floor_at_least', args: 41 } } },
      ...relics(['relic_lantern_hook', 'relic_mark_chisel', 'relic_oil_ladle', 'relic_votive_moth', 'relic_kettle_lid_bird',
        'relic_spring_spout', 'relic_offering_cup'], 0.006),
    ],
    spawn: [{ floors: [1, 60], weight: 4 }],
  },
];

export default DEFS;
