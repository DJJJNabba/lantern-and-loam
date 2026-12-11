/** Store shapes + public API of system `almanac` (the Almanac and Dorian's Archive). */
import type { IPlayer } from '@/core/player';
import type { PlayerId, Season } from '@/core/types';
import type { Completion } from './logic';

export type DiscoverKind = 'item' | 'fish' | 'monster' | 'lore' | 'dish' | 'critter';

/** Shared store `almanac` (farm-wide collection log). */
export interface AlmanacState {
  /** Items ever obtained: count obtained + first dayIndex + who first. */
  goods: Record<string, { n: number; d: number; by: PlayerId }>;
  /** Fish records: caught count, record size (cm), where/when first caught. */
  fish: Record<string, { n: number; max: number; map: string; season: Season; t: number; d: number }>;
  /** Dishes/brews cooked by anyone: count made. */
  cooked: Record<string, number>;
  /** Monsters slain farm-wide. */
  monsters: Record<string, number>;
  /** Lore texts found (first finder, dayIndex). */
  lore: Record<string, { by: PlayerId; d: number }>;
  /** Milestones paid: '<page>:<pct>' -> dayIndex. */
  milestones: Record<string, number>;
}

/** Per-player store `almanac.rec` (public): lifetime counters for the Records page. */
export interface RecordsState {
  c: Record<string, number>;
  deepest: number;
}

/** Shared store `archive`: what the museum holds. */
export interface ArchiveState {
  donated: Record<string, { by: PlayerId; d: number }>;
  /** Completed sets -> dayIndex. */
  sets: Record<string, number>;
  /** Mineral cabinet milestones paid (count -> dayIndex). */
  cabinet: Record<string, number>;
  first: number;
}

export interface ArchiveSetProgress { id: string; name: string; blurb: string; have: number; total: number; done: boolean; relics: string[] }
export interface ArchiveProgress { donated: number; total: number; relics: number; relicTotal: number; minerals: number; mineralTotal: number; sets: ArchiveSetProgress[] }

export interface AlmanacApi {
  /** (authority) Record a discovery. Item kinds also count toward goods pages. `info` carries fish size etc. */
  discover(player: IPlayer | PlayerId, kind: DiscoverKind, id: string, info?: { qty?: number; size?: number; map?: string }): void;
  has(kind: DiscoverKind, id: string): boolean;
  /** Times obtained / caught / cooked / slain (0 if never). */
  count(kind: DiscoverKind, id: string): number;
  /** Goods page completion (or the whole almanac with no page). */
  completion(page?: string): Completion;
  archiveProgress(): ArchiveProgress;
  isDonated(itemId: string): boolean;
  /** Item is donatable and the Archive still lacks it. */
  wanted(itemId: string): boolean;
  /** Lifetime record counter of a player. */
  record(player: IPlayer | PlayerId, key: string): number;
  /** (local) Open the Almanac tab (optionally on a sub-page id: goods, villagers, bestiary, lore, calendar, records). */
  open(page?: string, opts?: { goods?: string; sel?: string }): void;
  /** (local) Read a found lore text in the reading view. */
  read(lore: string): void;
  /** (local) Open the Archive donation screen. */
  openDonate(): void;
  /** (local) Invoker of action `archive.donate`. */
  donate(slot: number): Promise<{ item: string; set: string | null; setDone: boolean }>;
}

declare module '@/core/game' {
  interface SystemApis { almanac: AlmanacApi }
}
