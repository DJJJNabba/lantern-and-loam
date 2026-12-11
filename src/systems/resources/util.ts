/** Shared helpers of the resources system: drops, xp, tool power, tile maths, cosmetic guards. */
import type { Game } from '@/core/game';
import type { IPlayer } from '@/core/player';
import type { Drop } from '@/core/schema/common';
import type { ObjectDef } from '@/core/schema/world';
import type { IRng, SfxOpts, EmitOpts } from '@/core/services';
import { SEASONS, TILE, type ItemStack, type Season } from '@/core/types';
import type { IMap, UseCtx, WorldObject } from '@/core/world';

export const DAYS_PER_SEASON = 28;

/** Season of a 0-based day index (day 0 = spring 1, year 1). */
export const seasonOfDay = (dayIndex: number): Season => SEASONS[Math.floor(Math.max(0, dayIndex) / DAYS_PER_SEASON) % 4];

export const num = (v: unknown, d = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);
export const str = (v: unknown, d = ''): string => (typeof v === 'string' ? v : d);

/** Footprint centre (x) and bottom (y) of an object in world px. */
export function objectBase(obj: WorldObject, def?: ObjectDef): { x: number; y: number } {
  const [w, h] = def?.size ?? [1, 1];
  return { x: (obj.tx + w / 2) * TILE, y: (obj.ty + h) * TILE };
}

/**
 * Share of `ToolSpec.power` dealt to nodes and trees. Tool power is [2, 3, 5, 7, 10] for axes/pickaxes while the node
 * and tree hp in content assume ~1 damage per worn swing (wilds.md); 0.75 lands the worn axe at 6-11 swings per mature
 * tree and 2 per field stone (integration pass, wave 4).
 */
export const POWER_SHARE = 0.75;

/** Damage per swing: ToolSpec.power x POWER_SHARE, else tier + 1 (worn 1 .. moonsteel 5). Charge adds half per level. */
export function toolDamage(ctx: UseCtx): number {
  const spec = ctx.item?.tool;
  if (!spec) return 1;
  const base = spec.power !== undefined ? spec.power * POWER_SHARE : spec.tier + 1;
  return Math.max(1, Math.round(base * (1 + 0.5 * Math.max(0, ctx.charge)) * 4) / 4);
}

/**
 * Map-built fixtures players may not break (ARCHITECTURE §12): the world's `map.canPlayerRemove` when it exists, else
 * `state.fixed` / `state.protected` (village trees and fences carry them).
 */
export function isFixedFor(map: IMap, obj: WorldObject, player?: IPlayer): boolean {
  const m = map as IMap & { canPlayerRemove?(o: WorldObject, p?: IPlayer | null): boolean };
  if (typeof m.canPlayerRemove === 'function') {
    try { return !m.canPlayerRemove(obj, player ?? null); } catch { /* fall through */ }
  }
  return obj.state.fixed === true || obj.state.protected === true;
}

/** Spirit-path veil (`node.bramble` with `state.veil`, ARCHITECTURE §12). */
export const isVeil = (obj: WorldObject): boolean => obj.state.veil === true;
/** Flag the spirit paths wait for: the Grove lantern relit (orchestrator decision, final wave). */
export const VEIL_FLAG = 'rite.grove';
/** Veils part on mist days, once the Grove lantern burns again. */
export function veilOpen(game: Game): boolean {
  try { return game.clock.weather === 'mist' && !!game.flags?.has(VEIL_FLAG); } catch { return false; }
}

/** Roll a drop table on the authority rng. `when` conditions are tested for the acting player. */
export function rollDrops(game: Game, drops: readonly Drop[] | undefined, rng: IRng, player?: IPlayer, mult = 1): ItemStack[] {
  const out: ItemStack[] = [];
  for (const d of drops ?? []) {
    if (d.when && !safeTest(game, d.when, player)) continue;
    // Delving 7: stone eggs (tag `geode`) turn up more often (`geode.chance`).
    const egg = d.chance !== undefined && player && game.content.items.find(d.item)?.tags?.includes('geode');
    if (d.chance !== undefined && !rng.chance(Math.min(1, d.chance * (egg ? skillMod(game, player, 'geode.chance', 1) : 1)))) continue;
    let q = Array.isArray(d.qty) ? rng.int(d.qty[0], d.qty[1]) : (d.qty ?? 1);
    q = Math.max(0, Math.round(q * mult));
    if (q <= 0) continue;
    const prev = out.find((s) => s.id === d.item);
    if (prev) prev.qty += q; else out.push({ id: d.item, qty: q });
  }
  return out;
}

export function safeTest(game: Game, cond: Parameters<Game['conditions']['test']>[0], player?: IPlayer): boolean {
  try { return game.conditions.test(cond, player); } catch { return false; }
}

/**
 * (authority) Give drops as item entities that hop out of (x, y) and magnet into players. Stacks are split into a few
 * pieces so a felled tree showers wood. Without the players system the items go straight to `player`.
 */
export function scatterDrops(game: Game, mapId: string, x: number, y: number, stacks: readonly ItemStack[], player?: IPlayer, opts: { spread?: number; dir?: number } = {}): void {
  const api = game.systems.has('players') ? game.systems.get('players') : null;
  for (const s of stacks) {
    if (!api) { player?.give(s.id, s.qty, { ...(s.quality ? { quality: s.quality } : {}), source: 'resources' }); continue; }
    const pieces = Math.min(s.qty, s.qty > 6 ? 5 : s.qty);
    let left = s.qty;
    for (let i = 0; i < pieces; i++) {
      const q = i === pieces - 1 ? left : Math.max(1, Math.floor(s.qty / pieces));
      left -= q;
      const spread = opts.spread ?? 6;
      const a = opts.dir !== undefined ? opts.dir + game.rng.range(-0.8, 0.8) : game.rng.range(0, Math.PI * 2);
      const sp = game.rng.range(14, 34);
      const ox = game.rng.range(-spread, spread), oy = game.rng.range(-spread * 0.4, spread * 0.4);
      const e = api.spawnDrop(mapId, x + ox, y + oy, { id: s.id, qty: q, ...(s.quality ? { quality: s.quality } : {}) },
        { vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6 });
      if (!e) player?.give(s.id, q, { source: 'resources' });
    }
  }
}

export function giveXp(game: Game, player: IPlayer, skill: string, amount: number, source: string): void {
  if (amount > 0) game.events.emit('skill:xp', { player: player.id, skill, amount, source });
}

/** Effective skill level (level + buff/gear stat) via the skills system when present — for numbers like quality. */
export function skillLevel(game: Game, player: IPlayer, skill: string): number {
  if (!game.systems.has('skills')) return 0;
  try { return game.systems.get('skills').effectiveLevel(player, skill) ?? 0; } catch { return 0; }
}

/** Skills modifier hook (`skills.modifier(player, key)`), `neutral` when the skills system is missing. */
export function skillMod(game: Game, player: IPlayer | string | null | undefined, key: string, neutral: number): number {
  if (!player || !game.systems.has('skills')) return neutral;
  try { const v = game.systems.get('skills').modifier(player, key); return Number.isFinite(v) ? v : neutral; } catch { return neutral; }
}

// ------------------------------------------------------------------------------------------- cosmetics (guarded)

export function sfx(game: Game, id: string, opts?: SfxOpts): void {
  try { game.audio?.sfx(id, opts); } catch { /* audio optional */ }
}
export function emit(game: Game, preset: string, x: number, y: number, opts?: EmitOpts): void {
  try { game.fx?.emit(preset, x, y, opts); } catch { /* fx optional */ }
}
export function pop(game: Game, key: string, amount?: number, seconds?: number): void {
  try { game.fx?.pop?.(key, amount, seconds); } catch { /* fx optional */ }
}
export function reduceMotion(game: Game): boolean {
  try { return !!game.settings?.get('reduceMotion', false); } catch { return false; }
}
export function shake(game: Game, mapId: string, intensity: number, seconds: number): void {
  try { if (game.world?.current?.id === mapId) game.fx?.shake(intensity, seconds); } catch { /* optional */ }
}

/** Map region id ('' if none). */
export const regionOf = (map: IMap): string => map.def.region ?? '';
/** `where` lists hold region ids or map ids (template maps match by the part before ':'). */
export function whereMatches(where: readonly string[], map: IMap): boolean {
  const base = map.id.split(':')[0];
  return where.includes(map.id) || where.includes(base) || (!!map.def.region && where.includes(map.def.region));
}
export const isOutdoor = (map: IMap): boolean => map.def.kind === 'outdoor';
/** Wild = outdoor and not the farm region. */
export const isWild = (map: IMap): boolean => isOutdoor(map) && regionOf(map) !== 'farm';

/** Natural ground terrains (forage, weeds and seedlings may appear here). */
export const NATURAL = new Set(['grass', 'grass_lush', 'dirt', 'mud', 'sand', 'gravel', 'snow']);

/** True if a system ('farming') or the soil layer says the tile is tilled. */
export function isTilled(game: Game, map: IMap, tx: number, ty: number): boolean {
  if (game.systems.has('farming')) { try { if (game.systems.get('farming').isTilled(map.id, tx, ty)) return true; } catch { /* ignore */ } }
  return map.getTile('soil', tx, ty) !== undefined;
}

/** Any building-ish object within `r` tiles (behaviour 'building', or footprint ≥ 3 wide). */
export function nearBuilding(game: Game, map: IMap, tx: number, ty: number, r = 2): boolean {
  for (const o of map.objectsIn({ x: tx - r - 4, y: ty - r - 4, w: 2 * r + 9, h: 2 * r + 9 })) {
    const def = game.world.objectDef(o.type);
    const [w, h] = def.size ?? [1, 1];
    if (def.behavior !== 'building' && w < 3) continue;
    if (tx >= o.tx - r && tx < o.tx + w + r && ty >= o.ty - r && ty < o.ty + h + r) return true;
  }
  return false;
}

/** 8-neighbour offsets. */
export const AROUND: readonly [number, number][] = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];
export const ORTHO: readonly [number, number][] = [[0, -1], [1, 0], [0, 1], [-1, 0]];
