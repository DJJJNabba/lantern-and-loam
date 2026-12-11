/**
 * Typed event bus contract. OWNED BY THE ORCHESTRATOR - do not edit.
 *
 * Systems add their own events WITHOUT editing this file, via declaration merging in a file they own:
 *
 *   declare module '@/core/events' {
 *     interface GameEvents { 'crop:harvested': { player: PlayerId; crop: string; tx: number; ty: number; mapId: string } }
 *   }
 *
 * Events are LOCAL to a client. In multiplayer the core lifecycle events below fire on every client (guests derive them
 * from replicated state). Handlers that MUTATE game state must be registered with `onAuthority` so they only run on the
 * host / in solo play.
 */
import type { GameDate, ItemStack, PlayerId, Season, Unsub, Weather } from './types';

export interface GameEvents {
  /** Fired once all providers + systems are initialised and state is ready (new game, loaded or joined). */
  'game:ready': { mode: 'solo' | 'host' | 'guest'; isNew: boolean };
  /** Every 10 in-game minutes. */
  'time:tick': { minutes: number };
  'time:hour': { hour: number };
  /** Overnight simulation step for the day that just ended (authority handlers grow crops, run machines overnight, ...). */
  'day:end': { date: GameDate };
  /** Morning of a new day; weather for the day is final. */
  'day:start': { date: GameDate; weather: Weather; dayIndex: number };
  'season:change': { season: Season; year: number };
  'weather:change': { weather: Weather; previous: Weather };
  /** The LOCAL player's view moved to another map. */
  'map:enter': { mapId: string; from: string | null };
  'map:leave': { mapId: string };
  /** Any player changed map (authority + everyone, via replicated player state). */
  'player:map': { player: PlayerId; mapId: string; from: string | null };
  'player:join': { player: PlayerId; name: string };
  'player:leave': { player: PlayerId };
  /** A player gained an item (authority). */
  'item:gain': { player: PlayerId; stack: ItemStack; source?: string };
  /** Shared wallet changed. */
  'money:change': { money: number; delta: number; reason?: string };
  /** A flag in the shared flag store changed. */
  'flag:set': { flag: string; value: boolean };
  'ui:open': { screen: string };
  'ui:close': { screen: string };
  /** Display/orientation/scale changed. */
  'view:resize': { w: number; h: number; uiW: number; uiH: number };
  'settings:change': { key: string };

  // ---- Standard gameplay events (authority emits; quests, almanac, skills and achievements listen).
  /** Award skill xp. Emitted by whichever system caused it; the skills system applies it. */
  'skill:xp': { player: PlayerId; skill: string; amount: number; source?: string };
  'item:shipped': { item: string; qty: number; quality: number; value: number };
  'item:crafted': { player: PlayerId; item: string; qty: number; recipe: string; kind: 'craft' | 'cook' | 'brew' | 'machine' };
  'item:sold': { player: PlayerId; item: string; qty: number; value: number; shop: string };
  'item:bought': { player: PlayerId; item: string; qty: number; cost: number; shop: string };
  'item:eaten': { player: PlayerId; item: string };
  'crop:planted': { player: PlayerId; crop: string; mapId: string; tx: number; ty: number };
  'crop:harvested': { player: PlayerId; crop: string; item: string; qty: number; quality: number; mapId: string; tx: number; ty: number };
  'fish:caught': { player: PlayerId; fish: string; size: number; quality: number; mapId: string; legendary: boolean };
  'forage:picked': { player: PlayerId; item: string; mapId: string };
  'node:broken': { player: PlayerId; node: string; mapId: string; tx: number; ty: number };
  'tree:felled': { player: PlayerId; tree: string; mapId: string };
  'monster:slain': { player: PlayerId; monster: string; mapId: string };
  'floor:reached': { player: PlayerId; floor: number };
  'npc:talked': { player: PlayerId; npc: string };
  'npc:gifted': { player: PlayerId; npc: string; item: string; taste: 'love' | 'like' | 'neutral' | 'dislike' | 'hate' };
  'npc:hearts': { player: PlayerId; npc: string; hearts: number };
  'quest:started': { quest: string };
  'quest:completed': { quest: string };
  'rite:offered': { rite: string; offering: string; player: PlayerId };
  'rite:relit': { rite: string };
  'animal:product': { player: PlayerId; animal: string; item: string };
  'building:built': { building: string };
  'festival:start': { festival: string };
  'festival:end': { festival: string };
  'lore:found': { player: PlayerId; lore: string };
}

export interface ListenOpts {
  /** Higher runs first. Default 0. */
  priority?: number;
  /** Only run when this client is the authority (solo or host). */
  authority?: boolean;
  once?: boolean;
}

export interface IEventBus {
  on<K extends keyof GameEvents>(type: K, fn: (e: GameEvents[K]) => void | Promise<void>, opts?: ListenOpts): Unsub;
  /** Sugar for `on(type, fn, { authority: true, priority })`. Use for every handler that mutates game state. */
  onAuthority<K extends keyof GameEvents>(type: K, fn: (e: GameEvents[K]) => void | Promise<void>, priority?: number): Unsub;
  /** Synchronous dispatch. A throwing handler is logged and does not stop the others. */
  emit<K extends keyof GameEvents>(type: K, payload: GameEvents[K]): void;
  /** Sequential dispatch awaiting async handlers (used for day transitions, cutscene gates). */
  emitAsync<K extends keyof GameEvents>(type: K, payload: GameEvents[K]): Promise<void>;
}
