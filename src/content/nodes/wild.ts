/**
 * Outdoor resource nodes (no mine spawn tables: map builders and the daily regrowth pass place them).
 * Each id is also an ObjectDef id (src/content/objects/wild_nodes.ts, behavior 'node').
 * hp assumes tool power worn 1 / copper 2 / iron 3 / silver 4 / moonsteel 5. Owner: wilddata.
 */
import type { NodeDef } from '@/core/schema';

const FORAGING = (amount: number) => ({ skill: 'foraging', amount });
const MINING = (amount: number) => ({ skill: 'delving', amount });

export default [
  // ── Rocks (pickaxe) ──
  {
    id: 'node.rock_small', name: 'Pebble Pile', tool: 'pickaxe', hp: 1, xp: MINING(1),
    drops: [
      { item: 'stone', qty: [1, 2] },
      { item: 'clay', chance: 0.05 },
      { item: 'coal', chance: 0.02 },
    ],
  },
  {
    id: 'node.rock_large', name: 'Field Stone', tool: 'pickaxe', hp: 3, xp: MINING(3),
    drops: [
      { item: 'stone', qty: [3, 5] },
      { item: 'coal', chance: 0.06 },
      { item: 'clay', chance: 0.08 },
    ],
  },
  {
    id: 'node.rock_mossy', name: 'Mossy Stone', tool: 'pickaxe', hp: 3, xp: MINING(3),
    drops: [
      { item: 'stone', qty: [2, 4] },
      { item: 'moss', qty: [1, 2] },
      { item: 'mistmote_lichen', chance: 0.1, when: { weather: 'mist' } },
    ],
  },
  {
    id: 'node.boulder', name: 'Terrace Boulder', tool: 'pickaxe', tier: 2, hp: 12, xp: MINING(15),
    drops: [
      { item: 'stone', qty: [14, 20] },
      { item: 'coal', qty: [1, 2], chance: 0.3 },
      { item: 'clay', qty: [1, 3], chance: 0.3 },
    ],
  },
  {
    id: 'node.clay_deposit', name: 'Clay Bank', tool: 'pickaxe', hp: 2, xp: MINING(2),
    drops: [
      { item: 'clay', qty: [2, 4] },
      { item: 'stone', chance: 0.3 },
    ],
  },

  // ── Wood (axe) ──
  {
    id: 'node.twig', name: 'Fallen Branch', tool: 'axe', hp: 1, xp: FORAGING(1),
    drops: [
      { item: 'wood', qty: [1, 2] },
      { item: 'moss', chance: 0.05 },
    ],
  },
  {
    id: 'node.stump', name: 'Old Stump', tool: 'axe', tier: 1, hp: 6, xp: FORAGING(8),
    drops: [
      { item: 'hardwood', qty: [2, 3] },
      { item: 'wood', qty: [1, 3] },
      { item: 'moss', chance: 0.3 },
    ],
  },
  {
    id: 'node.log', name: 'Mossy Log', tool: 'axe', tier: 2, hp: 12, xp: FORAGING(20),
    drops: [
      { item: 'hardwood', qty: [6, 8] },
      { item: 'moss', qty: [1, 3] },
      { item: 'russet_bolete', chance: 0.25, when: { season: 'autumn' } },
    ],
  },
  {
    id: 'node.charred_stump', name: 'Lightning Stump', tool: 'axe', hp: 4, xp: FORAGING(6),
    drops: [
      { item: 'coal', qty: [1, 3] },
      { item: 'wood', qty: [1, 2] },
    ],
  },
  {
    id: 'node.bamboo_stand', name: 'Bamboo Stand', tool: 'axe', hp: 4, xp: FORAGING(4),
    drops: [
      { item: 'bamboo', qty: [3, 5] },
      { item: 'bamboo_shoot', chance: 0.15, when: { season: 'spring' } },
      { item: 'bamboo_rhizome', chance: 0.03 },
    ],
  },

  // ── Brush (sickle; any tool works for weeds per the tool system's choice) ──
  {
    id: 'node.weeds', name: 'Weeds', tool: 'sickle', hp: 1, xp: FORAGING(1),
    drops: [
      { item: 'fiber', chance: 0.6 },
      { item: 'moss', chance: 0.03 },
    ],
  },
  {
    id: 'node.brush', name: 'Thick Brush', tool: 'sickle', hp: 2, xp: FORAGING(2),
    drops: [
      { item: 'fiber', qty: [2, 3] },
      { item: 'wood', chance: 0.3 },
    ],
  },
  {
    id: 'node.bramble', name: 'Bramble Thicket', tool: 'sickle', tier: 1, hp: 4, xp: FORAGING(5),
    drops: [
      { item: 'fiber', qty: [2, 4] },
      { item: 'wood', chance: 0.4 },
      { item: 'hillbramble_berry', qty: [1, 2], chance: 0.5, when: { season: 'summer' } },
      { item: 'thornhip', chance: 0.4, when: { season: ['autumn', 'winter'] } },
    ],
  },
  {
    id: 'node.reed_bed', name: 'Reed Bed', tool: 'sickle', hp: 2, xp: FORAGING(2),
    drops: [
      { item: 'reed', qty: [2, 4] },
      { item: 'fiber', chance: 0.4 },
    ],
  },
] satisfies NodeDef[];
