/** Wild-tree seeds, nuts and tap products. Trees themselves: src/content/trees/wild.ts. Owner: wilddata. */
import type { ItemDef } from '@/core/schema';

export default [
  // ── Seeds and saplings (plant on any ground tile; see TreeDef.sapling) ──
  {
    id: 'cedar_cone', name: 'Cedar Cone', category: 'seed', price: 5, tags: ['tree_seed', 'season.autumn', 'season.winter', 'region.forest'],
    description: 'A small, tight cone that smells so strongly of cedar it scents your whole pocket.',
  },
  {
    id: 'pine_cone', name: 'Pine Cone', category: 'seed', price: 5, tags: ['tree_seed', 'fuel', 'region.forest', 'region.pass'],
    description: 'Its woody scales crackle open when you hold it near a fire.',
  },
  {
    id: 'maple_key', name: 'Maple Key', category: 'seed', price: 5, tags: ['tree_seed', 'region.forest', 'region.village'],
    description: 'A paired winged seed that spins down like a tiny whirligig when you drop it.',
  },
  {
    id: 'birch_catkin', name: 'Birch Catkin', category: 'seed', price: 5, tags: ['tree_seed', 'region.forest', 'region.lake'],
    description: 'A dangling yellow-brown tassel that sheds pollen like gold dust when shaken.',
  },
  {
    id: 'mistblossom_seed', name: 'Mistblossom Seed', category: 'seed', price: 60, tags: ['tree_seed', 'rare', 'spirit', 'region.village', 'region.ruins'],
    description: 'A pearl-grey stone the size of a cherry pit that is always faintly cool and damp.',
  },
  {
    id: 'bamboo_rhizome', name: 'Bamboo Rhizome', category: 'sapling', price: 20, tags: ['tree_seed', 'bamboo', 'region.grove'],
    description: 'A knuckled, pale root cutting with green buds already pushing from every joint.',
  },

  // ── Nuts (shaken from trees and found as forage; plantable) ──
  {
    id: 'wild_chestnut', name: 'Wild Chestnut', category: 'forage', price: 18, quality: true,
    tags: ['nut', 'forage', 'tree_seed', 'season.autumn', 'region.forest', 'region.village'],
    edible: { energy: 8 },
    description: 'A glossy brown nut that pops free of its prickly burr with a satisfying crack.',
  },
  {
    id: 'pine_nut', name: 'Pine Nut', category: 'forage', price: 22, quality: true,
    tags: ['nut', 'forage', 'season.autumn', 'region.forest', 'region.pass'],
    edible: { energy: 10 },
    description: 'A pale, buttery kernel no bigger than a rice grain, worth every cracked fingernail.',
  },
  {
    id: 'goldfan_nut', name: 'Goldfan Nut', category: 'forage', price: 30, quality: true,
    tags: ['nut', 'forage', 'tree_seed', 'season.autumn', 'region.village', 'region.ruins'],
    edible: { energy: 6 },
    description: 'Its soft yellow husk smells awful, but the green kernel inside roasts sweet as chestnut.',
  },

  // ── Tap products and blossoms ──
  {
    id: 'maple_syrup', name: 'Maple Syrup', category: 'artisan', price: 120, tags: ['sweet', 'tap', 'syrup'],
    edible: { energy: 30 },
    description: 'A jar of dark amber syrup that pours as slowly as an autumn afternoon.',
  },
  {
    id: 'cedar_balm', name: 'Cedar Balm', category: 'resource', price: 60, tags: ['tap', 'incense', 'resin'],
    description: 'A golden cedar gum so fragrant that a single bead freshens a whole wardrobe.',
  },
  {
    id: 'mistblossom_petal', name: 'Mistblossom Petal', category: 'flower', price: 25, quality: true,
    tags: ['flower', 'festival', 'spirit', 'season.spring', 'region.village', 'region.ruins'],
    description: 'A pale pink petal with a dewdrop that never seems to roll off.',
  },
  {
    id: 'goldfan_leaf', name: 'Goldfan Leaf', category: 'misc', price: 8, tags: ['leaf', 'decor', 'season.autumn'],
    description: 'A fan-shaped leaf the clear yellow of lamp oil, crisp at the edges.',
  },
] satisfies ItemDef[];
