/**
 * Hollow Stair fixtures: stairs, ladder, lantern waypoints, dead vault lanterns, chests, hazards and the cave-pool
 * marker. Behaviour ids and required behaviour: docs/design/depths.md §10 ("ids for system agents").
 * Owner: depthsdata.
 */
import type { ObjectDef } from '@/core/schema';

const warm = [1.0, 0.72, 0.38] as const;

const DEFS: ObjectDef[] = [
  // ── Travel ─────────────────────────────────────────────────────────────────
  {
    id: 'depths.stairs_down', name: 'Stairs Down', behavior: 'depths_stairs', props: { dir: 'down' },
    layer: 'floor', solid: false, prompt: 'Descend', shadow: 'none', tags: ['depths', 'travel'],
    light: { radius: 20, color: [0.55, 0.6, 0.8], intensity: 0.35, on: 'always' },
  },
  {
    id: 'depths.ladder_up', name: 'Ladder Up', behavior: 'depths_stairs', props: { dir: 'up' },
    layer: 'object', solid: true, prompt: 'Climb', shadow: 'none', tags: ['depths', 'travel'],
    light: { radius: 36, color: [0.9, 0.85, 0.7], intensity: 0.3, on: 'always' },
  },
  {
    id: 'depths.waypoint', name: 'Lantern Waypoint', behavior: 'waypoint',
    props: { every: 5, lit: false, fuel: 'none' }, size: [1, 1], layer: 'object', solid: true,
    prompt: 'Light', shadow: 'cast', tags: ['depths', 'travel', 'lantern'],
    // Emitted only while state.lit is true (behaviour gates it).
    light: { radius: 96, color: warm, intensity: 1.0, flicker: 0.25, on: 'always' },
  },
  {
    id: 'depths.lantern_rack', name: 'Delvers\' Lantern Rack', behavior: 'waypoint_select',
    props: { floors: [1, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55] }, size: [2, 1], layer: 'object', solid: true,
    prompt: 'Choose a lantern', shadow: 'cast', tags: ['depths', 'travel', 'lantern'],
    light: { radius: 64, color: warm, intensity: 0.8, flicker: 0.2, on: 'always' },
  },

  // ── Light and safety ───────────────────────────────────────────────────────
  {
    id: 'depths.vault_lantern', name: 'Dead Vault Lantern', behavior: 'vault_lantern',
    props: { lit: false, fuel: ['coal', 'tallow_lump', 'embershard'], safeRadius: 80, burnMinutes: 240, repels: 'haunt' },
    layer: 'object', solid: true, prompt: 'Relight', shadow: 'cast', tags: ['depths', 'lantern', 'safety'],
    light: { radius: 80, color: warm, intensity: 0.9, flicker: 0.3, on: 'always' },
  },

  // ── Loot ───────────────────────────────────────────────────────────────────
  {
    id: 'depths.chest', name: 'Old Delver\'s Chest', behavior: 'depths_chest', props: { table: 'auto', opened: false },
    layer: 'object', solid: true, prompt: 'Open', shadow: 'blob', tags: ['depths', 'loot'],
  },
  {
    id: 'depths.boss_chest', name: 'Warden-Sealed Chest', behavior: 'depths_chest', props: { table: 'boss', opened: false },
    size: [2, 1], layer: 'object', solid: true, prompt: 'Open', shadow: 'blob', tags: ['depths', 'loot', 'boss'],
    light: { radius: 40, color: [0.9, 0.85, 0.55], intensity: 0.6, on: 'always' },
  },

  // ── Hazards (behaviour 'depths_hazard'; props.kind selects the rule) ───────
  {
    id: 'depths.loose_ceiling', name: 'Loose Ceiling', behavior: 'depths_hazard',
    props: { kind: 'falling_dirt', trigger: 'proximity', radius: 16, warn: 0.8, damage: 6, rearm: 20 },
    layer: 'floor', solid: false, shadow: 'none', tags: ['depths', 'hazard'],
  },
  {
    id: 'depths.drip_slick', name: 'Drip Slick', behavior: 'depths_hazard',
    props: { kind: 'slick', slow: 0.6, slip: true },
    layer: 'floor', solid: false, shadow: 'none', size: [2, 2], tags: ['depths', 'hazard'],
  },
  {
    id: 'depths.mist_bank', name: 'Mist Bank', behavior: 'depths_hazard',
    props: { kind: 'mist_bank', visibility: 0.3, drift: 8, radius: 48 },
    layer: 'overhead', solid: false, shadow: 'none', size: [3, 3], tags: ['depths', 'hazard'],
  },
  {
    id: 'depths.steam_vent', name: 'Steam Vent', behavior: 'depths_hazard',
    props: { kind: 'steam', trigger: 'timer', period: 4.0, warn: 0.9, burst: 1.2, radius: 20, damage: 14, knockback: 32 },
    layer: 'floor', solid: false, shadow: 'none', tags: ['depths', 'hazard'],
    light: { radius: 18, color: [1.0, 0.55, 0.3], intensity: 0.4, flicker: 0.5, on: 'always' },
  },
  {
    id: 'depths.ember_crack', name: 'Ember Crack', behavior: 'depths_hazard',
    props: { kind: 'ember', trigger: 'timer', period: 6.0, warn: 1.0, burst: 0.8, radius: 16, damage: 18, burn: 3 },
    layer: 'floor', solid: false, shadow: 'none', size: [2, 1], tags: ['depths', 'hazard'],
    light: { radius: 22, color: [1.0, 0.35, 0.12], intensity: 0.6, flicker: 0.6, on: 'always' },
  },
  {
    id: 'depths.dream_pool', name: 'Dream Pool', behavior: 'depths_hazard',
    props: { kind: 'drowsy', slow: 0.5, drowsyAfter: 2.0, drowsyFor: 2.5 },
    layer: 'floor', solid: false, shadow: 'none', size: [2, 2], tags: ['depths', 'hazard'],
    light: { radius: 30, color: [0.65, 0.55, 1.0], intensity: 0.5, on: 'always' },
  },

  // ── Landmarks (behaviour `depths_landmark`, art src/art/depths/landmarks.art.ts) ─────────────────────────────
  {
    id: 'depths.gate_dolm', name: "Dolm's Gates", behavior: 'depths_landmark', size: [3, 1], layer: 'object', solid: true,
    props: { kind: 'gate', flag: 'rite.stone', lockedText: 'The Stair sleeps below. Wake the Stone lantern.' },
    shadow: 'none', tags: ['depths', 'landmark'],
  },
  {
    id: 'depths.deep_door', name: 'The Deep Door', behavior: 'depths_landmark', size: [3, 1], layer: 'object', solid: true,
    props: { kind: 'gate', flag: 'depths.deep_door', lockedText: 'Nine dots ring the round door. None of them are lit yet.' },
    shadow: 'none', tags: ['depths', 'landmark'],
  },
  {
    id: 'depths.firstflame', name: 'The Firstflame', behavior: 'depths_landmark', layer: 'object', solid: true,
    props: { kind: 'firstflame' }, shadow: 'cast', tags: ['depths', 'landmark', 'lantern'],
    light: { radius: 56, color: [1, 0.75, 0.45], intensity: 0.9, flicker: 0.1, on: 'always' },
  },

  // ── Water ──────────────────────────────────────────────────────────────────
  {
    id: 'depths.cave_pool', name: 'Cave Pool', behavior: 'marker', props: { water: 'cave', fishing: true },
    layer: 'floor', solid: false, shadow: 'none', tags: ['depths', 'water', 'fishing'],
  },
];

export default DEFS;
