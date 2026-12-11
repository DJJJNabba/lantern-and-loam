/**
 * Player + inventory contract. OWNED BY THE ORCHESTRATOR.
 * There can be several players. `game.player` is the LOCAL one (camera/UI); gameplay code handling an action must use
 * `ctx.player`. Mutators are authority-only.
 */
import type { Dir, ItemStack, PlayerId, Quality, TilePos, Unsub } from './types';
import type { BuffSpec } from './schema/common';
import type { CharacterLook } from './schema/npc';
import type { Entity } from './world';

/** A fixed-size list of item slots (player backpack, chest, machine hopper, shop cart). */
export interface IInventory {
  readonly size: number;
  readonly slots: readonly (ItemStack | null)[];
  get(slot: number): ItemStack | null;
  /** Total quantity of an item id (any quality), or of items matching a 'tag:x' / 'category:x' selector. */
  count(idOrSelector: string): number;
  has(idOrSelector: string, qty?: number): boolean;
  /** How many of this stack would fit. */
  room(stack: ItemStack): number;
  /** (authority) Add, merging into matching stacks first. Returns the quantity that did NOT fit. */
  add(stack: ItemStack): number;
  /** (authority) Remove up to qty (lowest quality first). Returns the quantity actually removed. */
  remove(idOrSelector: string, qty: number): number;
  /** (authority) */
  set(slot: number, stack: ItemStack | null): void;
  /** (authority) Move/merge/swap between slots, optionally into another inventory. */
  move(from: number, to: number, target?: IInventory, qty?: number): void;
  /** (authority) Sort by category then name, merging stacks. */
  sort(): void;
  onChange(fn: () => void): Unsub;
}

export interface IPlayer {
  readonly id: PlayerId;
  readonly isLocal: boolean;
  readonly name: string;
  readonly look: CharacterLook;
  /** Avatar entity (kind 'player'). Position is owned by the player's own client. */
  readonly entity: Entity;
  readonly mapId: string;
  readonly facing: Dir;
  /** 36 slots; the first 12 are the hotbar. */
  readonly inventory: IInventory;
  readonly hotbar: number;
  /** Currently held stack (hotbar selection), or null. */
  readonly held: ItemStack | null;
  readonly energy: number;
  readonly maxEnergy: number;
  readonly health: number;
  readonly maxHealth: number;
  /** Tile the player is aiming at (in front of them, or the pointer/tap target if within reach). */
  readonly target: TilePos;
  /** True while a cutscene/tool animation/menu forbids control. */
  readonly locked: boolean;
  readonly buffs: readonly (BuffSpec & { source: string; left: number })[];
  /** Sleeping in bed (waiting for the day to end) / collapsed from exhaustion. */
  readonly asleep?: boolean;
  readonly collapsed?: boolean;
  /** Lifetime counters snapshot. */
  readonly stats?: Readonly<Record<string, number>>;
  /** Sum of gear + buff modifiers for a stat key (0 if none). */
  stat(key: string): number;

  // --- authority-only mutators
  /** Give items; anything that does not fit is dropped at the player's feet. Returns qty that had to be dropped. */
  give(id: string, qty?: number, opts?: { quality?: Quality; meta?: ItemStack['meta']; silent?: boolean; source?: string }): number;
  /** Remove items by id / selector. Returns true if the full quantity was removed. */
  take(idOrSelector: string, qty?: number): boolean;
  /** Remove qty from the held stack. */
  consumeHeld(qty?: number): void;
  useEnergy(amount: number): void;
  restore(energy: number, health?: number): void;
  damage(amount: number, source?: string): void;
  addBuff(buff: BuffSpec, source: string): void;
  /** Lifetime counters ('crops_harvested', 'fish_caught' ...). */
  count(statId: string, add?: number): number;
  /** Show a toast on THIS player's screen. */
  notify(text: string, opts?: { icon?: string; kind?: 'info' | 'good' | 'bad' | 'item' }): void;
  /** Lock/unlock control (ref-counted by reason). Local-only effect. */
  lock(reason: string): void;
  unlock(reason: string): void;
}

export interface IPlayers {
  /** The local player. Same object as `game.player`. */
  readonly local: IPlayer;
  all(): IPlayer[];
  get(id: PlayerId): IPlayer | undefined;
  onMap(mapId: string): IPlayer[];
}

/** The farm's shared purse (all co-op players share money). */
export interface IWallet {
  readonly money: number;
  /** (authority) */
  add(amount: number, reason?: string): void;
  /** (authority) Returns false (and spends nothing) if there is not enough. */
  spend(amount: number, reason?: string): boolean;
  /** Lifetime earnings. */
  readonly earned: number;
}
