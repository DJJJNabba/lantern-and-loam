/**
 * Store shapes of the player service.
 *  - 'player' (per-player, private, saved): backpack, hotbar, energy/health, buffs, counters, sleep state, home, position.
 *  - 'avatar' (per-player, PUBLIC, saved): what other clients need to draw you (name, look, map, held item, action).
 */
import type { BuffSpec } from '@/core/schema/common';
import type { CharacterLook } from '@/core/schema/npc';
import type { Dir, ItemStack } from '@/core/types';

export const BACKPACK_SIZE = 36;
export const HOTBAR_SIZE = 12;
export const START_ENERGY = 270;
export const START_HEALTH = 100;

export type ActiveBuff = BuffSpec & { source: string; left: number };

/** A place on a map (a spot name or a tile). */
export interface Place { map: string; spot?: string; tx?: number; ty?: number; facing?: Dir }

export interface PlayerState {
  slots: (ItemStack | null)[];
  hotbar: number;
  energy: number;
  maxEnergy: number;
  health: number;
  maxHealth: number;
  buffs: ActiveBuff[];
  /** Lifetime counters ('crops_harvested', 'items_eaten' ...). */
  stats: Record<string, number>;
  /** Equipped gear by slot ('hat' | 'boots' | 'charm'): item stacks whose ItemDef.gear adds stats. */
  gear: Record<string, ItemStack | null>;
  /** In bed (or passed out) waiting for the day to end. */
  asleep: boolean;
  /** Passed out (02:00 or zero energy): wakes with half energy. */
  collapsed: boolean;
  /** Where this player wakes up. null = the default spawn point. */
  home: Place | null;
  /** Last known position (written by the authority about once a second; used when the session resumes). */
  pos: { map: string; x: number; y: number; facing: Dir } | null;
  /** The starter kit was handed out (host on new game, every co-op guest on their first join). */
  kit?: boolean;
  /** One-shot: wake where you are next morning instead of at `home` (the Depths took the 02:00 pass-out, QD-08). */
  wakeInPlace?: boolean;
}

/**
 * A body pose set by a system through `players.setPose` (seats, beds, fishing, cutscenes, festivals). Replicated in
 * the public `avatar` store so every client draws it. `anim` is a §9 pose name ('sit', 'sleep', 'cheer', 'hold',
 * 'cast', 'hurt' ...) or any anim name on the character sheet ('wave.down'); the facing suffix is added when the
 * sheet has one.
 */
export interface PoseState {
  anim: string;
  /** Facing while posed (default: the avatar's facing). */
  dir?: Dir;
  /** Lock movement + tools of the posed player (their own client) while the pose lasts. */
  lock?: boolean;
  /** Draw the body at this world point instead of the entity's feet (sleeping IN the bed). */
  x?: number;
  y?: number;
  /** Rotate the body (radians), e.g. lying down on a sheet without a `sleep` anim. */
  rot?: number;
  /** Auto-clear after this many ms (cheer, hurt). Omitted = until cleared. */
  ms?: number;
  /** Emote bubble shown while posed (`ui.emote.<id>`). */
  emote?: string;
  /** Hide the held item while posed (default true for sit/sleep). */
  hideHeld?: boolean;
  /** Changes on every setPose (restarts the anim on every client). */
  seq: number;
}

/** What other clients see of a player (also drives remote animation). */
export interface AvatarState {
  name: string;
  look: CharacterLook;
  map: string;
  /** Item id of the held stack (hotbar selection) or null. */
  held: string | null;
  /** Last action performed, for remote animation: seq increments on every use. */
  act: { kind: 'use' | 'interact' | 'eat' | 'place'; item: string | null; facing: Dir; seq: number } | null;
  asleep: boolean;
  /** Pose override (players.setPose), or null. Optional for old saves. */
  pose?: PoseState | null;
  /** Coarse energy band for other clients' cosmetics: 0 fine, 1 tired (droopy idle), 2 exhausted (sweat). */
  tired?: 0 | 1 | 2;
  /**
   * Vitals for other clients' UI (QA-COOP-04): [energy, maxEnergy, health, maxHealth], whole numbers, synced by the
   * authority about twice a second. Optional for old saves.
   */
  vit?: [number, number, number, number];
  /** Passed out (02:00 / exhausted / hurt) and waiting for the morning. */
  collapsed?: boolean;
}

export const initialPlayer = (): PlayerState => ({
  slots: new Array(BACKPACK_SIZE).fill(null),
  hotbar: 0,
  energy: START_ENERGY, maxEnergy: START_ENERGY,
  health: START_HEALTH, maxHealth: START_HEALTH,
  buffs: [], stats: {}, gear: {},
  asleep: false, collapsed: false, home: null, pos: null,
});

export const initialAvatar = (): AvatarState => ({
  name: 'Farmer', look: {}, map: '', held: null, act: null, asleep: false, pose: null, tired: 0,
});

/** Energy below which a player is "tired" (slower, droopy idle) and "exhausted" (sweat, much slower). */
export const TIRED_ENERGY = 40;
export const EXHAUSTED_ENERGY = 15;

/** Starter kit for a brand-new save (hotbar order). */
export const STARTER_KIT: readonly { id: string; qty: number }[] = [
  { id: 'hoe_worn', qty: 1 },
  { id: 'watering_can_worn', qty: 1 },
  { id: 'axe_worn', qty: 1 },
  { id: 'pickaxe_worn', qty: 1 },
  { id: 'sickle_worn', qty: 1 },
  { id: 'radish_seeds', qty: 15 },
];

export const START_MONEY = 500;
