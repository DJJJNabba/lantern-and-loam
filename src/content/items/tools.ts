/**
 * Player tools. Six tiered tools (worn -> copper -> iron -> silver -> moonsteel) plus four single-tier tools.
 * Ids: `<tool>_worn|_copper|_iron|_silver|_moonsteel` for hoe, watering_can, axe, pickaxe, sickle, fishing_rod;
 * `shears`, `milk_pail`, `bug_net`, `hand_lantern`.
 * Owner: depthsdata. Design doc: docs/design/depths.md §7 (spec meaning, charge areas, upgrade costs).
 */
import type { ItemDef, ToolKind } from '@/core/schema';

export const TOOL_TIERS = ['worn', 'copper', 'iron', 'silver', 'moonsteel'] as const;
export type ToolTierName = typeof TOOL_TIERS[number];

/** The six tool lines that come in five tiers. */
export const TIERED_TOOLS = ['hoe', 'watering_can', 'axe', 'pickaxe', 'sickle', 'fishing_rod'] as const;

/**
 * Forge upgrade costs at Hask Forge (Hale). Upgrading from tier N-1 to tier N of any tiered tool. The tool is
 * handed over and returned after `days` mornings (the player is without it meanwhile).
 */
export const TOOL_UPGRADES: { to: ToolTierName; tier: number; bars: { id: string; qty: number }[]; chimes: number; days: number }[] = [
  { to: 'copper', tier: 1, bars: [{ id: 'copper_bar', qty: 5 }], chimes: 500, days: 2 },
  { to: 'iron', tier: 2, bars: [{ id: 'iron_bar', qty: 5 }], chimes: 1500, days: 2 },
  { to: 'silver', tier: 3, bars: [{ id: 'silver_bar', qty: 5 }], chimes: 3500, days: 2 },
  { to: 'moonsteel', tier: 4, bars: [{ id: 'moonsteel_bar', qty: 5 }, { id: 'gold_bar', qty: 1 }], chimes: 8000, days: 2 },
];

/** Charge-level areas (tiles) for hoe, kettle-can and sickle when held. Index = charge level (0 = single tile). */
export const CHARGE_AREAS: [number, number][] = [[1, 1], [1, 3], [1, 5], [3, 3], [3, 5]];

type Line = {
  kind: ToolKind; base: string; noun: string;
  power?: number[]; energy: number[]; capacity?: number[]; charge: number[];
  desc: string[];
};

const LINES: Line[] = [
  {
    kind: 'hoe', base: 'hoe', noun: 'Hoe', power: [1, 2, 3, 4, 5], energy: [2, 2, 2, 2, 2], charge: [0, 1, 2, 3, 4],
    desc: [
      'Your grandmother\'s hoe, its ash handle polished dark where her hands rested.',
      'The copper-shod blade bites the soil with a bright little chink on every stone.',
      'An iron hoe heavy enough to turn sod in one clean, wet-smelling stroke.',
      'The silver edge slides through clay as if the ground were cutting itself.',
      'A moonsteel hoe that hums faintly when it touches soil that has never been tilled.',
    ],
  },
  {
    kind: 'watering_can', base: 'watering_can', noun: 'Kettle-Can', energy: [2, 2, 2, 2, 2],
    capacity: [40, 55, 70, 85, 100], charge: [0, 1, 2, 3, 4],
    desc: [
      'A dented kettle-can with a spout that dribbles on your left boot.',
      'A copper kettle-can that sloshes with a deep, full gurgle when you walk.',
      'An iron-banded kettle-can with a rose that scatters water fine as spring rain.',
      'A silver kettle-can whose spout sings a thin note while it pours.',
      'A moonsteel kettle-can that keeps its water cold and sweet all day.',
    ],
  },
  {
    kind: 'axe', base: 'axe', noun: 'Axe', power: [2, 3, 5, 7, 10], energy: [2, 2, 2, 2, 2], charge: [0, 0, 1, 1, 2],
    desc: [
      'A worn axe with a loose wedge that clacks on every backswing.',
      'A copper-bitted axe that throws pale chips smelling of fresh cedar.',
      'An iron axe that lands with a deep thock you feel in your shoulders.',
      'A silver axe so keen that hardwood sighs apart along the grain.',
      'A moonsteel axe that leaves a faint frost on every cut face.',
    ],
  },
  {
    kind: 'pickaxe', base: 'pickaxe', noun: 'Pickaxe', power: [2, 3, 5, 7, 10], energy: [2, 2, 2, 2, 2], charge: [0, 0, 1, 1, 2],
    desc: [
      'A blunt old pick whose head rings flat and tinny against rock.',
      'A copper-headed pick that strikes green sparks from cellar stone.',
      'An iron pick with a long spike that sinks into rock with a satisfying crunch.',
      'A silver pick that rings like a bell when it finds a seam of ore.',
      'A moonsteel pick so true that stone splits along lines you did not know were there.',
    ],
  },
  {
    kind: 'sickle', base: 'sickle', noun: 'Sickle', power: [1, 2, 3, 4, 5], energy: [1, 1, 1, 1, 1], charge: [0, 1, 2, 3, 4],
    desc: [
      'A small worn sickle that leaves your hand smelling of cut grass.',
      'A copper sickle with a hooked tip that hisses through wet stalks.',
      'An iron sickle with a serrated inner edge that never snags on reeds.',
      'A silver sickle that flashes like a fish when it swings in sunlight.',
      'A moonsteel sickle that cuts a whole sheaf with a single soft whisper.',
    ],
  },
  {
    kind: 'fishing_rod', base: 'fishing_rod', noun: 'Fishing Rod', power: [1, 2, 3, 4, 5], energy: [2, 2, 2, 2, 2],
    capacity: [0, 0, 1, 1, 2], charge: [3, 3, 4, 4, 5],
    desc: [
      'A bamboo rod with a cracked ferrule bound in fraying thread.',
      'A rod with copper guides that tick quietly as the line runs through them.',
      'A split-cane rod with an iron reel that clicks like a cricket.',
      'A silver-fitted rod with enough backbone to turn a sulking fish in the reeds.',
      'A moonsteel-fitted rod so light the tip trembles at a fish\'s breath.',
    ],
  },
];

const TIER_NAME = ['Worn', 'Copper', 'Iron', 'Silver', 'Moonsteel'];

function tiered(): ItemDef[] {
  const out: ItemDef[] = [];
  for (const l of LINES) {
    for (let t = 0; t < 5; t++) {
      out.push({
        id: `${l.base}_${TOOL_TIERS[t]}`,
        name: `${TIER_NAME[t]} ${l.noun}`,
        description: l.desc[t],
        category: 'tool',
        price: 0,
        stack: 1,
        tags: ['tool', `tool.${l.kind}`, `tier.${TOOL_TIERS[t]}`],
        tool: {
          kind: l.kind, tier: t,
          ...(l.power ? { power: l.power[t] } : {}),
          energy: l.energy[t],
          ...(l.capacity ? { capacity: l.capacity[t] } : {}),
          charge: l.charge[t],
        },
      });
    }
  }
  return out;
}

const DEFS: ItemDef[] = [
  ...tiered(),
  {
    id: 'shears', name: 'Shears', category: 'tool', price: 0, buyPrice: 900, stack: 1,
    description: 'Spring-backed shears that snip with a crisp, oiled click.',
    tags: ['tool', 'tool.shears'], tool: { kind: 'shears', tier: 0, energy: 2 },
  },
  {
    id: 'milk_pail', name: 'Milk Pail', category: 'tool', price: 0, buyPrice: 1000, stack: 1,
    description: 'A cedar pail with a rope handle that smells of warm milk and hay.',
    tags: ['tool', 'tool.pail'], tool: { kind: 'pail', tier: 0, energy: 2 },
  },
  {
    id: 'bug_net', name: 'Bug Net', category: 'tool', price: 0, buyPrice: 400, stack: 1,
    description: 'A gauze net on a bamboo hoop that hums when you sweep it fast.',
    tags: ['tool', 'tool.net'], tool: { kind: 'net', tier: 0, energy: 1, power: 1 },
  },
  {
    id: 'hand_lantern', name: 'Hand Lantern', category: 'tool', price: 0, buyPrice: 600, stack: 1,
    description: 'A paper hand lantern on a short pole whose candle smells of beeswax.',
    tags: ['tool', 'tool.lantern', 'light'], tool: { kind: 'lantern', tier: 0, power: 5, energy: 0 },
    effect: { id: 'glow', value: 80 },
  },
];

export default DEFS;
