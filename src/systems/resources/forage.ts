/**
 * Foraging: behaviour 'forage' (objects `forage.pickup` / `forage.dig_spot` / `forage.glow`, state
 * { item, quality, rule, day }) and the daily spawn pass (docs/design/wilds.md §3.3), deterministic per map and day
 * through `game.rng.stream('forage:<map>:<day>')`.
 * - Rules (`content.forage`) match a map by id or region, season and `when` (time windows are ignored for spawning:
 *   night rules spawn in the morning and stay hidden + unpickable outside their window).
 * - Budget per map: new/day, cap, mist bonus (table below; unknown maps use their region's row).
 * - Unpicked forage expires after 3 days, at the end of its season, or the next morning its `when` no longer holds.
 */
import type { Game } from '@/core/game';
import type { IPlayer } from '@/core/player';
import type { Condition } from '@/core/schema/common';
import type { ForageDef } from '@/core/schema/life';
import type { IRng } from '@/core/services';
import type { Json, Quality, Season } from '@/core/types';
import type { IMap, ObjectBehavior, ObjectView, UseCtx, WorldObject } from '@/core/world';
import { objKey } from './local';
import { NATURAL, emit, giveXp, isOutdoor, isTilled, nearBuilding, num, objectBase, regionOf, safeTest, sfx, skillLevel, skillMod, str, whereMatches } from './util';

export interface Budget { min: number; max: number; cap: number; mist: number }

/** wilds.md §3.3 */
export const BUDGETS: Record<string, Budget> = {
  farm: { min: 1, max: 2, cap: 6, mist: 1 },
  terrace_road: { min: 0, max: 1, cap: 3, mist: 0 },
  kettlewick: { min: 1, max: 2, cap: 5, mist: 0 },
  cedarhush: { min: 3, max: 5, cap: 12, mist: 2 },
  mirror_tarn: { min: 2, max: 3, cap: 7, mist: 1 },
  paddies: { min: 1, max: 2, cap: 5, mist: 1 },
  high_pasture: { min: 2, max: 3, cap: 8, mist: 1 },
  whisperstalk: { min: 2, max: 3, cap: 8, mist: 2 },
  steamrest: { min: 1, max: 2, cap: 5, mist: 0 },
  shrine_ruins: { min: 1, max: 2, cap: 6, mist: 2 },
  cloudgate: { min: 1, max: 2, cap: 5, mist: 1 },
  spirit_glade: { min: 0, max: 0, cap: 8, mist: 4 },
};
/** Fallback by region for maps not in the table (dev maps, new areas). */
const REGION_BUDGET: Record<string, string> = {
  farm: 'farm', village: 'kettlewick', forest: 'cedarhush', lake: 'mirror_tarn', paddies: 'paddies', pasture: 'high_pasture',
  grove: 'whisperstalk', springs: 'steamrest', ruins: 'shrine_ruins', pass: 'cloudgate',
};
export const EXPIRE_DAYS = 3;
const SHORE_REGIONS = new Set(['lake']);
const BANK_REGIONS = new Set(['paddies']);

export function budgetOf(map: IMap): Budget | null {
  const b = BUDGETS[map.id] ?? BUDGETS[map.id.split(':')[0]] ?? BUDGETS[REGION_BUDGET[regionOf(map)] ?? ''];
  return b ?? null;
}

/** Strip `time` windows from a condition (spawn-time test). */
export function stripTime(c: Condition): Condition {
  const { time: _t, all, any, not, ...rest } = c;
  const out: Condition = { ...rest };
  if (all) out.all = all.map(stripTime);
  if (any) out.any = any.map(stripTime);
  if (not) out.not = stripTime(not);
  return out;
}
/** Does the condition restrict the time of day anywhere? */
export function hasTime(c: Condition | undefined): boolean {
  if (!c) return false;
  return !!c.time || !!c.all?.some(hasTime) || !!c.any?.some(hasTime) || hasTime(c.not);
}

/** Rules that may spawn on this map today (season + `when` without time windows). */
export function rulesFor(game: Game, map: IMap, season: Season): ForageDef[] {
  return game.content.forage.filter((r) => whereMatches(r.where, map) && r.seasons.includes(season) && (!r.when || safeTest(game, stripTime(r.when))));
}

/** Visible/pickable right now (night rules only inside their window). */
export function forageVisible(game: Game, obj: WorldObject): boolean {
  const rule = game.content.forage.find(str(obj.state.rule));
  if (!rule?.when || !hasTime(rule.when)) return true;
  return safeTest(game, rule.when);
}

function shoreOk(map: IMap, tx: number, ty: number, r: number): boolean {
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (!map.inBounds(tx + dx, ty + dy)) continue;
    if (map.isWater(tx + dx, ty + dy) || map.terrainAt(tx + dx, ty + dy) === 'paddy') return true;
  }
  return false;
}

/** Tiles where forage may appear on this map today (zones `forage*` restrict when present). */
export function forageTiles(game: Game, map: IMap, on?: readonly string[]): [number, number][] {
  const zones = map.zones.filter((z) => z.id.startsWith('forage'));
  const region = regionOf(map);
  const blocked = new Set<string>();
  for (const w of map.warps) for (let y = w.area.y - 1; y <= w.area.y + w.area.h; y++) for (let x = w.area.x - 1; x <= w.area.x + w.area.w; x++) blocked.add(`${x},${y}`);
  const out: [number, number][] = [];
  const allowed = on ? new Set(on) : NATURAL;
  for (let ty = 1; ty < map.height - 1; ty++) {
    for (let tx = 1; tx < map.width - 1; tx++) {
      if (!allowed.has(map.terrainAt(tx, ty))) continue;
      if (zones.length && !zones.some((z) => tx >= z.area.x && tx < z.area.x + z.area.w && ty >= z.area.y && ty < z.area.y + z.area.h)) continue;
      if (map.objectAt(tx, ty) || !map.isFree(tx, ty) || blocked.has(`${tx},${ty}`)) continue;
      if (SHORE_REGIONS.has(region) && !shoreOk(map, tx, ty, 2)) continue;
      if (BANK_REGIONS.has(region) && !shoreOk(map, tx, ty, 1)) continue;
      if (isTilled(game, map, tx, ty) || nearBuilding(game, map, tx, ty, 1)) continue;
      out.push([tx, ty]);
    }
  }
  return out;
}

/** (authority) Expire stale forage on a map. */
export function expireForage(game: Game, map: IMap, today: number, season: Season): number {
  let n = 0;
  for (const o of map.objectsOf('forage')) {
    const rule = game.content.forage.find(str(o.state.rule));
    const day = num(o.state.day, today);
    const stale = !rule || !rule.seasons.includes(season) || today - day >= EXPIRE_DAYS || today < day
      || (!!rule.when && !safeTest(game, stripTime(rule.when)));
    if (stale && rule === undefined && !o.state.rule) continue; // author-placed pickups without a rule stay
    if (stale) { map.removeObject(o); n++; }
  }
  return n;
}

/** (authority) The morning spawn pass for one map. Returns the number of forage objects placed. */
export function spawnForage(game: Game, map: IMap, today: number, season: Season, rng: IRng, opts: { first?: boolean } = {}): number {
  if (!isOutdoor(map)) return 0;
  const b = budgetOf(map);
  if (!b) return 0;
  const existing = map.objectsOf('forage').length;
  const misty = game.clock.weather === 'mist';
  let want = rng.int(b.min, b.max) + (misty ? b.mist : 0) + (opts.first ? 1 : 0);
  want = Math.max(0, Math.min(want, b.cap - existing));
  const rules = rulesFor(game, map, season);
  const extraShoots = map.id === 'whisperstalk' && season === 'spring' ? 2 : 0;
  if ((!want || !rules.length) && !extraShoots) return 0;
  const pools = new Map<string, [number, number][]>();
  const tilesFor = (r: ForageDef) => {
    const key = r.on?.join(',') ?? '';
    let p = pools.get(key);
    if (!p) { p = rng.shuffle(forageTiles(game, map, r.on)); pools.set(key, p); }
    return p;
  };
  const place = (r: ForageDef): boolean => {
    const pool = tilesFor(r);
    while (pool.length) {
      const [tx, ty] = pool.pop()!;
      if (map.objectAt(tx, ty)) continue;
      const obj = map.placeObject(r.object ?? 'forage.pickup', tx, ty, { item: r.item, quality: 0, rule: r.id, day: today });
      if (obj) return true;
    }
    return false;
  };
  let placed = 0;
  for (let i = 0; i < want && rules.length; i++) {
    const r = rng.weighted(rules, (x) => x.weight);
    if (r && place(r)) placed++;
  }
  const shoot = extraShoots ? game.content.forage.find('bamboo_shoot') : undefined;
  for (let i = 0; i < extraShoots && shoot; i++) if (place(shoot)) placed++;
  // Mist-Reader (foraging.10a): on mist days extra spirit forage on every map (over the budget cap).
  if (misty && rules.length) {
    let extra = 0;
    for (const p of game.players?.all() ?? []) extra = Math.max(extra, Math.floor(skillMod(game, p, 'forage.mist_extra', 0)));
    const spirit = rules.filter((r) => r.object === 'forage.glow' || /glow|spirit/.test(r.id));
    for (let i = 0; i < extra; i++) { const r = rng.weighted(spirit.length ? spirit : rules, (x) => x.weight); if (r && place(r)) placed++; }
  }
  return placed;
}

/** Quality for a pick: the spawn's own roll, raised by the picker's (effective) foraging level; on mist days at least
 *  `forage.mist_min_quality` (Foraging 6). */
export function pickQuality(game: Game, player: IPlayer, base: number): Quality {
  const lvl = skillLevel(game, player, 'foraging');
  const r = game.rng.next();
  let q = 0;
  if (r < lvl / 40) q = 3; else if (r < lvl / 15) q = 2; else if (r < 0.04 + lvl / 8) q = 1;
  if (game.clock.weather === 'mist') q = Math.max(q, Math.min(3, Math.floor(skillMod(game, player, 'forage.mist_min_quality', 0))));
  return Math.max(q, Math.max(0, Math.min(3, Math.floor(base)))) as Quality;
}

/** (authority) Pick a forage object for a player. */
export function pickForage(game: Game, obj: WorldObject, ctx: UseCtx): boolean {
  const item = str(obj.state.item);
  if (!item) return false;
  const def = game.content.items.find(item);
  const rule = game.content.forage.find(str(obj.state.rule));
  const q = def?.quality === false ? 0 : pickQuality(game, ctx.player, num(obj.state.quality));
  const { x, y } = objectBase(obj);
  const map = ctx.map;
  map.patchObject(obj, { picked: 1 });
  map.removeObject(obj, ctx.player);
  ctx.player.give(item, 1, { ...(q ? { quality: q } : {}), source: 'forage' });
  try { game.fx?.itemFly(item, x, y - 10, ctx.player.id, { mapId: map.id }); } catch { /* optional */ }
  game.events.emit('forage:picked', { player: ctx.player.id, item, mapId: map.id });
  giveXp(game, ctx.player, 'foraging', rule?.xp ?? 3, 'forage');
  return true;
}

function forageFx(game: Game, obj: WorldObject, prev: Readonly<Record<string, Json>>): void {
  if (!obj.state.picked || prev.picked) return;
  const def = game.world.objectDef(obj.type);
  const { x, y } = objectBase(obj);
  const L = { local: true, mapId: obj.mapId };
  if (def.props?.tool === 'hoe') { emit(game, 'dirt', x, y - 3, { ...L, count: 10 }); sfx(game, 'tool.hoe', { x, y, mapId: obj.mapId, local: true }); }
  emit(game, 'leaves', x, y - 2, { ...L, count: 6, z: 2 });
  if (obj.type === 'forage.glow') emit(game, 'spirit', x, y - 6, { ...L, count: 8 });
  else emit(game, 'sparkle', x, y - 8, { ...L, count: 3 });
  sfx(game, 'res.forage', { x, y, mapId: obj.mapId, local: true, vary: 0.08 });
}

export function forageBehavior(game: Game): ObjectBehavior {
  const digNeedsHoe = (obj: WorldObject): boolean => {
    const p = game.world.objectDef(obj.type).props ?? {};
    return p.tool === 'hoe' && p.handOk !== true;
  };
  return {
    id: 'forage',
    onInteract(obj, ctx) {
      if (!forageVisible(game, obj)) return false;
      if (digNeedsHoe(obj) && ctx.tool !== 'hoe') { ctx.player.notify('Something wriggles under the soil. Dig it up with a hoe.', { kind: 'info' }); return true; }
      return pickForage(game, obj, ctx);
    },
    onUse(obj, ctx) {
      if (!forageVisible(game, obj)) return false;
      if (digNeedsHoe(obj) && ctx.tool !== 'hoe') return false;
      return pickForage(game, obj, ctx);
    },
    solid: () => false,
    view(obj, def): ObjectView | null {
      if (!forageVisible(game, obj)) return { hidden: true };
      const s = game.fx?.popScale?.(objKey(obj.mapId, obj.uid));
      const v: ObjectView = s && (s.sx !== 1 || s.sy !== 1) ? { scaleX: s.sx, scaleY: s.sy } : {};
      const item = str(obj.state.item);
      if (def.props?.drawItem && item) {
        const idef = game.content.items.find(item);
        v.extras = [{ sprite: idef?.sprite ?? `item.${item}`, dx: -8, dy: -19, bob: def.props?.bob === true }];
      }
      return v;
    },
    prompt(obj, def) {
      if (!forageVisible(game, obj)) return null;
      return def.prompt ?? 'Pick';
    },
    onStateChange(obj, prev) { forageFx(game, obj, prev); },
  };
}

