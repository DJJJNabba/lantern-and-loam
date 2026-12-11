/**
 * Wild trees and bamboo. hp assumes a worn axe deals ~1 damage per swing (copper 2, iron 3, silver 4, moonsteel 5).
 * Stage days: sapling stages until mature (sprite frames 0..stages.length). Tap = tapper output and days per yield.
 * Shake = rolled when the player shakes a mature tree (once per day per tree) and for the daily seed drop.
 * Owner: wilddata. Rhythms explained in docs/design/wilds.md §Trees.
 */
import type { TreeDef } from '@/core/schema';

export default [
  {
    id: 'cedar', name: 'Mountain Cedar', kind: 'wild', evergreen: true, sapling: 'cedar_cone',
    stages: [4, 5, 6, 7], hp: 12,
    drops: [
      { item: 'wood', qty: [10, 14] },
      { item: 'hardwood', qty: [1, 2], chance: 0.5 },
      { item: 'cedar_cone', qty: [1, 2], chance: 0.6 },
    ],
    tap: { item: 'cedar_balm', days: 7 },
    shake: [
      { item: 'cedar_cone', chance: 0.25 },
      { item: 'moss', chance: 0.15, when: { weather: ['mist', 'rain'] } },
    ],
  },
  {
    id: 'pine', name: 'Crag Pine', kind: 'wild', evergreen: true, sapling: 'pine_cone',
    stages: [3, 4, 5, 6], hp: 10,
    drops: [
      { item: 'wood', qty: [8, 12] },
      { item: 'pine_cone', qty: [1, 3], chance: 0.7 },
      { item: 'resin', chance: 0.3 },
    ],
    tap: { item: 'resin', days: 5 },
    shake: [
      { item: 'pine_cone', chance: 0.3 },
      { item: 'pine_nut', chance: 0.2, when: { season: 'autumn' } },
    ],
  },
  {
    id: 'maple', name: 'Ember Maple', kind: 'wild', sapling: 'maple_key',
    stages: [4, 5, 6, 7], hp: 12,
    drops: [
      { item: 'wood', qty: [8, 12] },
      { item: 'hardwood', qty: [1, 3], chance: 0.6 },
      { item: 'maple_key', qty: [1, 2], chance: 0.6 },
    ],
    tap: { item: 'maple_syrup', days: 8 },
    shake: [
      { item: 'maple_key', chance: 0.3, when: { season: ['spring', 'summer'] } },
      { item: 'ember_leaf', chance: 0.35, when: { season: 'autumn' } },
    ],
  },
  {
    id: 'birch', name: 'Paper Birch', kind: 'wild', sapling: 'birch_catkin',
    stages: [3, 3, 4, 5], hp: 8,
    drops: [
      { item: 'wood', qty: [6, 10] },
      { item: 'birch_catkin', qty: [1, 2], chance: 0.6 },
    ],
    tap: { item: 'sap', days: 2 },
    shake: [
      { item: 'birch_catkin', chance: 0.3, when: { season: ['spring', 'summer'] } },
    ],
  },
  {
    id: 'chestnut', name: 'Wild Chestnut', kind: 'wild', sapling: 'wild_chestnut',
    stages: [5, 6, 7, 8], hp: 14,
    drops: [
      { item: 'wood', qty: [8, 12] },
      { item: 'hardwood', qty: [2, 4] },
      { item: 'wild_chestnut', qty: [1, 3], chance: 0.5, when: { season: 'autumn' } },
    ],
    shake: [
      { item: 'wild_chestnut', qty: [1, 2], chance: 0.6, when: { season: 'autumn' } },
    ],
  },
  {
    id: 'mistblossom', name: 'Mistblossom', kind: 'wild', sapling: 'mistblossom_seed',
    stages: [6, 7, 8, 9], hp: 14,
    drops: [
      { item: 'wood', qty: [6, 10] },
      { item: 'hardwood', qty: [1, 2] },
      { item: 'mistblossom_seed', chance: 0.25 },
    ],
    shake: [
      { item: 'mistblossom_petal', qty: [1, 3], chance: 0.7, when: { season: 'spring' } },
      { item: 'mistblossom_seed', chance: 0.05, when: { season: 'summer' } },
    ],
  },
  {
    id: 'goldfan', name: 'Goldfan', kind: 'wild', sapling: 'goldfan_nut',
    stages: [6, 7, 8, 9], hp: 16,
    drops: [
      { item: 'wood', qty: [8, 12] },
      { item: 'hardwood', qty: [2, 3] },
      { item: 'goldfan_nut', qty: [1, 2], chance: 0.5, when: { season: 'autumn' } },
    ],
    shake: [
      { item: 'goldfan_nut', chance: 0.5, when: { season: 'autumn' } },
      { item: 'goldfan_leaf', chance: 0.4, when: { season: 'autumn' } },
    ],
  },
  {
    id: 'bamboo', name: 'Whisperstalk Bamboo', kind: 'bamboo', evergreen: true, sapling: 'bamboo_rhizome',
    stages: [2, 2, 3], hp: 4,
    drops: [
      { item: 'bamboo', qty: [3, 5] },
      { item: 'bamboo_rhizome', chance: 0.1 },
    ],
    shake: [
      { item: 'bamboo_shoot', chance: 0.2, when: { season: 'spring' } },
    ],
  },
] satisfies TreeDef[];
