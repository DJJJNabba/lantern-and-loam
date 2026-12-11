/** Small shared helpers of the depths system: moving players, gear effects, game minutes, spots. */
import type { Game } from '@/core/game';
import type { IPlayer } from '@/core/player';
import type { Dir, ItemStack, PlayerId } from '@/core/types';
import { TILE } from '@/core/types';
import type { IMap } from '@/core/world';

export interface Place { map: string; spot?: string; tx?: number; ty?: number; facing?: Dir }

interface PlayersExt {
  sendTravel?(pid: PlayerId, place: { map: string; spot?: string; tx?: number; ty?: number; facing?: Dir }, transition?: 'fade' | 'none' | 'door'): void;
}

/** skills.modifier(player, key) (hook table), `neutral` without the skills system. */
export function skillMod(game: Game, p: IPlayer | PlayerId | null | undefined, key: string, neutral: number): number {
  if (!p || !game.systems.has('skills')) return neutral;
  try { const v = game.systems.get('skills').modifier(p, key); return Number.isFinite(v) ? v : neutral; } catch { return neutral; }
}

export function log(game: Game, ...a: unknown[]): void { try { game.debug?.log('depths', ...a); } catch { /* no debug */ } }

/** Is this player driven by a connected remote client (so their own client must perform travel)? */
export function isRemote(game: Game, pid: PlayerId): boolean {
  if (pid === game.net.localId) return false;
  return (game.net.peers ?? []).some((p) => p.id === pid);
}

/** Resolve a place on a map to a walkable tile (spot -> tile -> 'default' -> centre). */
export function resolveTile(m: IMap, place: Omit<Place, 'map'>): { tx: number; ty: number; facing: Dir } {
  if (place.tx !== undefined && place.ty !== undefined) return { tx: place.tx, ty: place.ty, facing: place.facing ?? 'down' };
  const s = (place.spot ? m.spot(place.spot) : undefined) ?? m.spot('arrive') ?? m.spot('default') ?? m.spots[0];
  return s ? { tx: s.tx, ty: s.ty, facing: place.facing ?? s.facing ?? 'down' } : { tx: Math.floor(m.width / 2), ty: Math.floor(m.height / 2), facing: 'down' };
}

/**
 * (authority) Move a player to a place. Connected clients travel themselves (fade); the local player too (through
 * the players service's travel signal); players without a client (tests, a host-side bot) are teleported here.
 */
export function movePlayer(game: Game, p: IPlayer, place: Place, transition: 'fade' | 'none' | 'door' = 'fade'): void {
  const svc = game.players as unknown as PlayersExt;
  const w = game.world;
  if ((p.isLocal || isRemote(game, p.id)) && typeof svc.sendTravel === 'function') {
    svc.sendTravel(p.id, { map: place.map, spot: place.spot, tx: place.tx, ty: place.ty, facing: place.facing }, transition);
    return;
  }
  if (p.isLocal) { void w.travel(place.map, { spot: place.spot, tx: place.tx, ty: place.ty, facing: place.facing }, { transition }).catch((e) => log(game, 'travel failed', e)); return; }
  const m = w.map(place.map);
  const t = resolveTile(m, place);
  try { w.teleport(p.entity, m.id, t.tx * TILE + TILE / 2, t.ty * TILE + TILE - 2, t.facing); } catch (e) { log(game, 'teleport failed', e); }
}

/** Absolute game minute (days × 1440 + minutes) - shared by every client through the clock store. */
export function nowMinutes(game: Game): number {
  try { return game.clock.dayIndex * 1440 + game.clock.minutes; } catch { return 0; }
}

/** Items a player has equipped (gear slots), when the players service exposes them. */
export function gearOf(p: IPlayer): string[] {
  const st = (p as unknown as { store?: { value?: { gear?: Record<string, string | { id: string } | null> } } }).store?.value?.gear;
  if (!st) return [];
  return Object.values(st).map((v) => (typeof v === 'string' ? v : v?.id)).filter((v): v is string => !!v);
}

/** True when the player holds or wears something with this named effect (depths.md §6.3). */
export function hasEffect(game: Game, p: IPlayer, effect: string): boolean {
  const ids = [p.held?.id, ...gearOf(p)].filter((v): v is string => !!v);
  for (const id of ids) {
    const d = game.content.items.find(id);
    if (!d) continue;
    if (d.gear?.effect === effect || d.effect?.id === effect) return true;
  }
  return false;
}

/**
 * Radius of the light a player carries below: a bare candle-stub glow (CARRIED_BASE) everyone has, and a much wider
 * pool for a hand lantern / `glow` gear (value × LANTERN_SCALE) so a lantern is clearly worth carrying (glue2 pass).
 * QD-13 (fix-depths): the hand lantern and a weapon share the hand. A lantern in the bag while the hand holds
 * something else hangs on the belt and still gives BELT_SHARE of its extra light (`pocket` = item ids carried, local
 * player only); a `glow` item in a gear slot (charm) gives the full radius like holding it.
 */
export const CARRIED_BASE = 68;
export const LANTERN_SCALE = 1.6;
export const BELT_SHARE = 0.5;
export function carriedLight(game: Game, held: string | null | undefined, gear: readonly string[] = [], pocket: readonly string[] = []): number {
  const glowOf = (id: string | null | undefined): number => {
    const d = id ? game.content.items.find(id) : undefined;
    if (!d || !(d.effect?.id === 'glow' || d.gear?.effect === 'glow' || d.tool?.kind === 'lantern')) return 0;
    return Math.round((d.effect?.value ?? 56) * LANTERN_SCALE);
  };
  let r = CARRIED_BASE;
  for (const id of [held, ...gear]) r = Math.max(r, glowOf(id));
  if (r === CARRIED_BASE) for (const id of pocket) {
    const g = glowOf(id);
    if (g > CARRIED_BASE) r = Math.max(r, Math.round(CARRIED_BASE + (g - CARRIED_BASE) * BELT_SHARE));
  }
  return r;
}

/** Item ids a player carries in the bag (for the belt lantern; local player only, cheap). */
export function pocketOf(p: IPlayer): string[] {
  const out: string[] = [];
  try { for (const s of p.inventory.slots) if (s && !out.includes(s.id)) out.push(s.id); } catch { /* no inventory */ }
  return out;
}

export function stackLabel(game: Game, s: ItemStack): string {
  const name = game.content.items.find(s.id)?.name ?? s.id;
  return s.qty > 1 ? `${s.qty} ${name}` : name;
}

/** Nearest free floor tile to (tx, ty) within `r` tiles (for stairs / chests that pop out). */
export function freeTileNear(m: IMap, tx: number, ty: number, r = 3, type = 'depths.stairs_down'): { tx: number; ty: number } | null {
  for (let d = 0; d <= r; d++) {
    for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== d) continue;
      const x = tx + dx, y = ty + dy;
      if (m.inBounds(x, y) && m.canPlace(type, x, y)) return { tx: x, ty: y };
    }
  }
  return null;
}
