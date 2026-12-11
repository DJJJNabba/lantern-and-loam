/**
 * Stores and shared helpers of the menu system.
 *  - 'menu' (per-player, private, saved): favourite-locked backpack slots (+ gear when no players provider exists).
 * Equipment normally lives in the players' 'player' store (`gear.hat|boots|charm|charm2`), where `IPlayer.stat()` reads it.
 */
import type { Game } from '@/core/game';
import type { PlayerStore, Store } from '@/core/net';
import type { IInventory, IPlayer } from '@/core/player';
import type { ItemDef } from '@/core/schema/item';
import type { ItemStack, Json } from '@/core/types';
import { playersOf } from '@/engine/players';

export const HOTBAR = 12;
export const BAG = 36;

/** Equipment slots shown in the Bag tab. Both charm slots accept `GearSpec.slot === 'charm'`. */
export const GEAR_SLOTS = ['hat', 'boots', 'charm', 'charm2'] as const;
export type GearKey = (typeof GEAR_SLOTS)[number];
export const GEAR_GHOST: Readonly<Record<GearKey, string>> = {
  hat: 'ui.icon.star', boots: 'ui.icon.leaf', charm: 'ui.icon.lantern', charm2: 'ui.icon.lantern',
};
export const GEAR_LABEL: Readonly<Record<GearKey, string>> = { hat: 'Hat', boots: 'Boots', charm: 'Charm', charm2: 'Charm' };

export interface MenuPlayerState {
  /** Favourite-locked backpack slot indices (protected from trash, drop, sort, quick-stack and move-all). */
  locked: number[];
  /** Fallback equipment store, only used when the players provider is missing (tests / degraded boots). */
  gear: Record<string, ItemStack | null>;
}

export const initialMenuPlayer = (): MenuPlayerState => ({ locked: [], gear: {} });

/** Inventory reference accepted by the menu actions (same as `player.moveItem`). */
export type InvRef = 'self' | number | { kind: string; [k: string]: Json };

/** Session-only: who is looking into which container (`<mapId>:<uid>` -> player ids). Drives the open lid. */
export interface ChestViewers { open: Record<string, string[]> }

export interface MenuStores { menu: PlayerStore<MenuPlayerState>; viewers: Store<ChestViewers> }

export function declareStores(game: Game): MenuStores {
  return {
    menu: game.state.perPlayer<MenuPlayerState>('menu', initialMenuPlayer, { version: 1 }),
    viewers: game.state.shared<ChestViewers>('menu.viewers', () => ({ open: {} }), { persist: false }),
  };
}

export const viewerKey = (mapId: string, uid: number): string => `${mapId}:${uid}`;

/** Resolve an inventory ref for a player on the authority (reach-checked by the players system). */
export function resolveInv(game: Game, ref: InvRef | undefined | null, player: IPlayer): IInventory | null {
  if (ref === undefined || ref === null || ref === 'self') return player.inventory;
  if (!game.systems.has('players')) return null;
  try { return game.systems.get('players').resolveInventory(ref as never, player.id); } catch { return null; }
}

/** Equipment accessor: the players' 'player' store when available, else the menu store fallback. */
export function gearAccess(game: Game, stores: MenuStores, pid: string): {
  read(): Readonly<Record<string, ItemStack | null>>;
  write(key: GearKey, stack: ItemStack | null): void;
} {
  const svc = playersOf(game)?.service;
  if (svc) {
    const st = svc.playerStore.of(pid);
    return {
      read: () => st.value.gear ?? {},
      write: (key, stack) => {
        if (!st.value.gear) st.patch(['gear'], { [key]: stack as unknown as Json });
        else st.patch(['gear', key], stack as unknown as Json);
      },
    };
  }
  const st = stores.menu.of(pid);
  return { read: () => st.value.gear ?? {}, write: (key, stack) => st.patch(['gear', key], stack as unknown as Json) };
}

/** Gear of any player readable on this client (local player always). */
export function readGear(game: Game, stores: MenuStores, pid: string): Readonly<Record<string, ItemStack | null>> {
  try { return gearAccess(game, stores, pid).read(); } catch { return {}; }
}

/** Which equipment key a def may go into (charms: either charm slot). */
export function gearKeysFor(def: ItemDef | undefined): GearKey[] {
  const s = def?.gear?.slot;
  if (s === 'hat') return ['hat'];
  if (s === 'boots') return ['boots'];
  if (s === 'charm') return ['charm', 'charm2'];
  return [];
}

export function isGearKey(k: unknown): k is GearKey { return typeof k === 'string' && (GEAR_SLOTS as readonly string[]).includes(k); }

/** Category sort order (kept in step with the kernel inventory's sort). */
export const CATEGORY_ORDER = ['tool', 'weapon', 'gear', 'charm', 'seed', 'sapling', 'crop', 'forage', 'flower', 'fish', 'animal_product',
  'tea', 'artisan', 'cooked', 'ore', 'bar', 'mineral', 'gem', 'artifact', 'resource', 'craftable', 'furniture', 'bait', 'fertilizer',
  'feed', 'book', 'key', 'misc'];
