/**
 * Festival talk: priority lines per villager while a festival is open, and "talk to the host to join".
 *
 * HOOK: `npc.addInteractHook` (npc system). The hook only acts while a festival is open on the villager's map and the
 * player holds nothing giftable; everything else falls through to the npc system untouched.
 */
import type { Game } from '@/core/game';
import type { IPlayer } from '@/core/player';
import type { NpcDef } from '@/core/schema';
import type { Entity } from '@/core/world';
import { safeMap, type Festivals } from './festivals';

const FEST_TALK_POINTS = 15;

/** Stable 32-bit hash (FNV-1a) for deterministic line picks. */
export function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** Does a dialogue condition name exactly this date (top level or inside all/any)? */
function onDate(w: unknown, season: string, day: number): boolean {
  if (!w || typeof w !== 'object') return false;
  const o = w as Record<string, unknown>;
  if (o.season === season && o.day === day) return true;
  for (const k of ['all', 'any']) { const v = o[k]; if (Array.isArray(v) && v.some((x) => onDate(x, season, day))) return true; }
  return false;
}

const pulledCache = new WeakMap<object, Map<string, (string | string[])[]>>();
/** The villager's own festival-day lines from src/content/dialogue (written by the dialogue authors). */
export function pulledLines(fest: Festivals, festival: string, npc: string): (string | string[])[] {
  const def = fest.def(festival);
  if (!def) return [];
  let m = pulledCache.get(fest);
  if (!m) pulledCache.set(fest, (m = new Map()));
  const key = `${festival}:${npc}`;
  let v = m.get(key);
  if (!v) {
    const d = fest.game.content.dialogue.find(npc);
    v = (d?.lines ?? []).filter((l) => !l.choices?.length && onDate(l.when, def.season, def.day)).map((l) => (l.text.length === 1 ? l.text[0]! : [...l.text]));
    m.set(key, v);
  }
  return v;
}

/** Pages of the festival line `npc` says to `pid` today (deterministic), or null. */
export function festivalLine(fest: Festivals, pid: string, npc: string): string[] | null {
  const a = fest.active;
  if (!a) return null;
  const lines = [...(fest.module(a.id)?.talk?.[npc] ?? []), ...pulledLines(fest, a.id, npc)];
  if (!lines.length) return null;
  const pick = lines[hash(`${pid}:${npc}:${a.day}`) % lines.length]!;
  return Array.isArray(pick) ? pick : [pick];
}

export function voiceOf(def: NpcDef | undefined): string {
  if (!def) return 'voice.soft';
  if (def.age === 'child') return 'voice.high';
  if (def.age === 'elder') return 'voice.low';
  return ['tobin', 'maribel', 'berto', 'posy', 'bram', 'garrick'].includes(def.id) ? 'voice.warm' : 'voice.soft';
}

function giftable(game: Game, stack: { id: string } | null | undefined): boolean {
  if (!stack) return false;
  const d = game.content.items.find(stack.id);
  if (!d) return false;
  return !['tool', 'weapon', 'key'].includes(d.category as string);
}

/** Activities a villager hosts that are joinable now. */
export function hostedNow(fest: Festivals, npc: string): string[] {
  const a = fest.active;
  if (!a || a.phase !== 'open') return [];
  const def = fest.def(a.id);
  const mod = fest.module(a.id);
  if (!def || !mod) return [];
  return mod.activities.filter((x) => x.host === npc && fest.joinable(a.id, x, def)).map((x) => x.id);
}

/** Is this villager the festival's host (or an activity host)? */
export function isHost(fest: Festivals, npc: string): boolean {
  const a = fest.active;
  const mod = a ? fest.module(a.id) : undefined;
  return !!mod && (mod.host === npc || mod.activities.some((x) => x.host === npc));
}

/** (authority) Say the festival line if unheard. Returns true when it spoke. */
export function chat(fest: Festivals, player: IPlayer, npc: string): boolean {
  const game = fest.game;
  const a = fest.active;
  if (!a || !fest.isOpen()) return false;
  if ((a.heard[player.id] ?? []).includes(npc)) return false;
  const pages = festivalLine(fest, player.id, npc);
  if (!pages) return false;
  fest.store.update((d) => { if (d.active) (d.active.heard[player.id] ??= []).push(npc); });
  if (game.systems.has('npc')) { try { game.systems.get('npc').addFriendship(player, npc, FEST_TALK_POINTS, 'festival talk'); } catch { /* */ } }
  game.events.emit('npc:talked', { player: player.id, npc });
  fest.sendSay({ npc, pages }, { player: player.id });
  return true;
}

/** Install the festival interact hook through the npc system's public `addInteractHook` (authority interact +
 *  every-client prompt). Idempotent per game. */
const installed = new WeakSet<object>();
export function installNpcHook(fest: Festivals): void {
  const game = fest.game;
  if (installed.has(game) || !game.systems.has('npc')) return;
  const npcApi = game.systems.get('npc') as { addInteractHook?: (h: { interact?: (p: IPlayer, npc: string, stack: { id: string } | null, e: Entity) => boolean; prompt?: (p: IPlayer, npc: string, e: Entity) => string | null }) => () => void };
  if (!npcApi.addInteractHook) return;
  installed.add(game);
  const venueOf = (e: Entity): boolean => !!fest.active && fest.isOpen() && fest.def(fest.active.id)?.map === e.mapId;
  npcApi.addInteractHook({
    interact(player, npc, stack, e) {
      if (!npc || !venueOf(e) || giftable(game, stack)) return false;
      if (isHost(fest, npc) && fest.active?.phase === 'open') { fest.sendHost({ npc }, { player: player.id }); return true; }
      return chat(fest, player, npc);
    },
    prompt(player, npc, e) {
      if (!npc || !venueOf(e) || fest.active?.phase !== 'open' || !isHost(fest, npc)) return null;
      let held = null;
      try { held = player.held; } catch { held = null; }
      if (held && giftable(game, held)) return null;
      return hostedNow(fest, npc).length ? 'Join' : 'Talk';
    },
  });
  void safeMap;
}
