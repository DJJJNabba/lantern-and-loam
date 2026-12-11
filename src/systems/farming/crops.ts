/**
 * Crops: the `crop` / `crop_log` object behaviours, planting (onItem for `ItemDef.plants`), harvesting (hand + sickle),
 * the nightly growth pass and season changes. All mutation runs on the authority (handlers get `ctx.player`).
 */
import type { CropDef } from '@/core/schema/farm';
import { QUALITY_NAMES, TILE, type Quality, type Season } from '@/core/types';
import type { IPlayer } from '@/core/player';
import type { IMap, ObjectBehavior, ObjectView, UseCtx, WorldObject } from '@/core/world';
import type { Farm } from './farm';
import {
  cropFrame, daysToRipe, graceNight, growNight, hasTag, inSeason, isBush, isRipe, nextSeason, rollQuality, rollYield,
  seasonChange, stageIndex, type CropState,
} from './growth';
import { CROP_BEHAVIOR, CROP_OBJECT, DAYS_HINT_LEVEL, HARVEST_LADDER_SECONDS, LOG_BEHAVIOR, type CropInfo } from './types';

type Patch = Record<string, string | number | boolean | null | undefined>;

const tileX = (tx: number): number => tx * TILE + TILE / 2;
const tileY = (ty: number): number => ty * TILE + TILE / 2;

function sfx(farm: Farm, id: string, x: number, y: number, mapId: string, opts: { pitch?: number; volume?: number; vary?: number } = {}): void {
  try { if (farm.game.content.sfx.has(id) || !farm.game.content.sfx.size) farm.game.audio?.sfx(id, { x, y, mapId, ...opts }); } catch { /* audio optional */ }
}
function fx(farm: Farm, preset: string, x: number, y: number, mapId: string, opts: Record<string, unknown> = {}): void {
  try { farm.game.fx?.emit(preset, x, y, { mapId, ...opts }); } catch { /* fx optional */ }
}

/** Farming level of a player through the skills API (0 if the system is missing). */
export function farmingLevel(farm: Farm, p: IPlayer | string): number {
  const g = farm.game;
  if (!g.systems.has('skills')) return 0;
  // Effective level (level + farming buff/gear) counts for quality numbers (skills hook table).
  try { return g.systems.get('skills').effectiveLevel(p, 'farming') || 0; } catch { return 0; }
}

// ---------------------------------------------------------------------------------------------- info

export function cropInfo(farm: Farm, map: IMap, o: WorldObject): CropInfo | null {
  const s = farm.cropState(o);
  const def = farm.cropDef(s.crop);
  if (!def) return null;
  const season = farm.game.clock.season;
  const gh = farm.glasshouse(map, o.tx, o.ty);
  const speed = farm.speedOf(map, o.tx, o.ty);
  const ripe = isRipe(def, s, season, gh, speed);
  const k = stageIndex(def, s.days, speed);
  const dormant = isBush(def) && !gh && !inSeason(def, season) && !s.dead;
  return {
    crop: def.id, name: def.name, kind: def.kind, stage: k, stages: def.stages.length, ripe, dead: !!s.dead,
    picked: !!s.picked, dormant, daysLeft: dormant ? null : daysToRipe(def, s, speed),
    watered: !!farm.soil(map, o.tx, o.ty)?.watered, flooded: farm.flooded(map, o.tx, o.ty), needsWater: def.water !== 'none',
  };
}

// ---------------------------------------------------------------------------------------------- planting

/** Poetic season names (GDD §3.1) for player-facing text. */
const SEASON_NAME: Record<string, string> = { spring: 'Mistbloom', summer: 'Highsun', autumn: 'Lanternfall', winter: 'Stillsnow' };

/** Why a seed cannot go here, or null if it can. Also returns the log object to plant into for log crops. */
function plantCheck(farm: Farm, map: IMap, tx: number, ty: number, def: CropDef): { why: string | null; log?: WorldObject } {
  const gh = farm.glasshouse(map, tx, ty);
  if (hasTag(def, 'glasshouse_only') && !gh) return { why: `${def.name} only grows in the glasshouse.` };
  if (!gh && !isBush(def) && !inSeason(def, farm.game.clock.season)) {
    const when = (def.seasons ?? []).map((x) => SEASON_NAME[x] ?? x).join(' and ');
    return { why: `${def.name} won't take in ${SEASON_NAME[farm.game.clock.season] ?? farm.game.clock.season}.${when ? ` Sow it in ${when}.` : ''}` };
  }
  const o = map.objectAt(tx, ty);
  if (def.kind === 'log') {
    if (!o || farm.objDef(o.type).behavior !== LOG_BEHAVIOR) return { why: 'Spawn needs a mushroom log.' };
    if (typeof o.state.crop === 'string' && !o.state.dead) return { why: 'This log is already seeded.' };
    return { why: null, log: o };
  }
  if (o) return { why: farm.isCropCarrier(o) ? null : 'Something is in the way.' };
  if (def.kind === 'paddy') return farm.isPaddy(map, tx, ty) ? { why: null } : { why: `${def.name} must be planted in a paddy.` };
  if (farm.isPaddy(map, tx, ty)) return { why: `${def.name} would drown in the paddy.` };
  if (!farm.soil(map, tx, ty)) return { why: 'Seeds go in tilled soil.' };
  return { why: null };
}

/** (authority) Plant a crop for a player. Returns an error message or null on success. */
export function plant(farm: Farm, map: IMap, tx: number, ty: number, def: CropDef, by: IPlayer | null): string | null {
  const chk = plantCheck(farm, map, tx, ty, def);
  if (chk.why) return chk.why;
  const existing = map.objectAt(tx, ty);
  if (existing && !chk.log) return 'Something is already growing here.';
  const state: Record<string, string | number | boolean> = {
    crop: def.id, days: 0, qs: farm.game.rng.int(0, 1e6), planted: farm.game.clock.dayIndex,
  };
  if (by) state.by = by.id;
  if (chk.log) {
    const clear: Patch = { dead: undefined, picked: undefined, regrow: undefined, n: undefined, need: undefined, wd: undefined, grace: undefined };
    map.patchObject(chk.log, { ...clear, ...state });
  } else if (!map.placeObject(CROP_OBJECT, tx, ty, state, by ?? undefined)) return 'You cannot plant there.';
  const x = tileX(tx), y = tileY(ty) + 4;
  fx(farm, 'dirt', x, y, map.id, { count: 4, scale: 0.6 });
  sfx(farm, 'seed.plant', x, y, map.id, { vary: 0.08 });
  try { farm.game.fx?.pop?.(farm.cropKey(map.id, tx, ty), 0.6); } catch { /* */ }
  if (by) farm.game.events.emit('crop:planted', { player: by.id, crop: def.id, mapId: map.id, tx, ty });
  return null;
}

/** onItem handler for seeds (`ItemDef.plants`). */
export function seedHandler(farm: Farm) {
  return (ctx: UseCtx): boolean => {
    const def = farm.cropDef(ctx.item?.plants);
    if (!def) return false;
    const err = plant(farm, ctx.map, ctx.tx, ctx.ty, def, ctx.player);
    if (err) {
      // Planting on an occupied crop tile is a no-op, not an error toast.
      if (!farm.cropObject(ctx.map, ctx.tx, ctx.ty)) ctx.player.notify(err, { kind: 'bad' });
      return true;
    }
    ctx.player.consumeHeld(1);
    return true;
  };
}

/** onItem handler for fertilizers (`ItemDef.effect` quality/speed/retain/mist): applied to tilled soil until harvest. */
export function fertilizerHandler(farm: Farm) {
  return (ctx: UseCtx): boolean => {
    const { map, tx, ty } = ctx;
    const s = farm.soil(map, tx, ty);
    if (!s) { ctx.player.notify('Fertilizer goes on tilled soil.', { kind: 'bad' }); return true; }
    if (s.fert) { ctx.player.notify('This soil is already fertilized.', { kind: 'bad' }); return true; }
    const c = farm.cropObject(map, tx, ty);
    if (c) {
      const def = farm.cropDef(farm.cropState(c).crop);
      if (def && farm.cropState(c).days >= def.stages.reduce((a, b) => a + b, 0)) { ctx.player.notify('Too late to feed this one.', { kind: 'bad' }); return true; }
    }
    farm.setSoil(map, tx, ty, { ...s, fert: ctx.item!.id });
    ctx.player.consumeHeld(1);
    const x = tileX(tx), y = tileY(ty);
    fx(farm, 'soil_dry', x, y, map.id, { count: 6 });
    sfx(farm, 'fertilizer.spread', x, y, map.id, { vary: 0.08 });
    return true;
  };
}

// ---------------------------------------------------------------------------------------------- harvest

/** (authority) Harvest a ripe crop for a player. Returns true if something was picked. */
export function harvest(farm: Farm, map: IMap, o: WorldObject, player: IPlayer, tool: 'hand' | 'sickle'): boolean {
  const g = farm.game;
  const s = farm.cropState(o);
  const def = farm.cropDef(s.crop);
  if (!def) return false;
  const gh = farm.glasshouse(map, o.tx, o.ty);
  const speed = farm.speedOf(map, o.tx, o.ty);
  if (!isRipe(def, s, g.clock.season, gh, speed)) return false;
  if (def.harvest === 'sickle' && tool !== 'sickle') { player.notify(`${def.name} needs a sickle.`, { kind: 'info' }); return false; }
  const n = s.n ?? 0;
  const rng = g.rng.stream(`farming.harvest:${map.id}:${o.tx},${o.ty}:${s.qs ?? 0}:${n}:${g.clock.dayIndex}`);
  const rand = () => rng.next();
  let qty = rollYield(def, rand);
  const fert = farm.fertEffect(farm.soil(map, o.tx, o.ty));
  const misty = farm.misty(map, o.tx, o.ty, rand);
  let quality = rollQuality({
    level: farmingLevel(farm, player),
    fert: fert?.id === 'quality' ? fert.value : 0,
    mist: misty && (def.mist ?? 0) > 0 ? (def.mist ?? 0) * 0.5 : 0,
    pest: def.kind === 'paddy' ? farm.providerPest(map, o.tx, o.ty) * 0.5 : 0,
    cared: def.water === 'daily' && (s.need ?? 0) > 0 && (s.wd ?? 0) >= (s.need ?? 0),
  }, rand) as Quality;
  const produce = g.content.items.find(def.produce) ? def.produce : def.id;
  // Teacraft perks/levels on tea leaves (skills hook table): mist-morning floor, Lantern Grade radiant, extra leaf.
  if (g.content.items.find(produce)?.tags?.includes('tea_leaf')) {
    if (misty) quality = Math.max(quality, Math.min(3, Math.floor(farm.skill(player, 'tea.mist_min_quality', 0)))) as Quality;
    if (misty && farm.skill(player, 'tea.radiant_any_mist', 0) > 0 && rand() < 0.15) quality = 3;
    if (isBush(def) && rand() < farm.skill(player, 'bush.extra_leaf', 0)) qty += 1;
  }
  player.give(produce, qty, { ...(quality ? { quality } : {}), source: 'harvest', silent: true });
  try { player.count('crops_harvested', qty); } catch { /* */ }

  // Regrow or clear. Fertilizer is used up by a final harvest; regrowers keep it.
  if (def.regrowDays) {
    // Cultivar Keeper: bushes flush a day sooner (bush.flush_days is additive, negative = sooner).
    const regrow = isBush(def) ? Math.max(1, def.regrowDays + Math.round(farm.skill(player, 'bush.flush_days', 0))) : def.regrowDays;
    map.patchObject(o, { picked: true, regrow, n: n + 1, need: 0, wd: 0 });
  }
  else if (farm.objDef(o.type).behavior === LOG_BEHAVIOR) {
    map.patchObject(o, { crop: undefined, days: undefined, n: undefined, need: undefined, wd: undefined, qs: undefined, planted: undefined, by: undefined, picked: undefined, regrow: undefined });
  } else {
    map.removeObject(o, player);
    const soil = farm.soil(map, o.tx, o.ty);
    if (soil?.fert) farm.setSoil(map, o.tx, o.ty, { ...soil, fert: undefined });
  }

  // Juice (authority positional fx/sfx are mirrored to everyone on the map).
  const x = tileX(o.tx), y = tileY(o.ty);
  const now = g.now || 0;
  const lad = farm.ladder.get(player.id);
  const step = lad && now - lad.t <= HARVEST_LADDER_SECONDS ? Math.min(7, lad.i + 1) : 0;
  farm.ladder.set(player.id, { t: now, i: step });
  sfx(farm, g.content.sfx.has(`harvest.pop.${step}`) ? `harvest.pop.${step}` : 'harvest.pop', x, y, map.id, { vary: 0.02 });
  try { g.fx?.pop?.(farm.cropKey(map.id, o.tx, o.ty), 1); } catch { /* */ }
  for (let i = 0; i < Math.min(qty, 3); i++) {
    try { g.fx?.itemFly(produce, x, y - 10, player.id, { mapId: map.id, delay: i * 0.08 }); } catch { /* */ }
  }
  fx(farm, def.kind === 'paddy' ? 'splash' : 'leaves', x, y, map.id, { count: 5, z: 6 });
  if (quality > 0) {
    fx(farm, 'sparkle', x, y - 8, map.id, { count: 4 + quality * 3 });
    try { g.fx?.text(QUALITY_NAMES[quality], x, y - 22, { mapId: map.id, font: 'small', color: quality === 3 ? [0.75, 0.95, 1, 1] : [1, 0.86, 0.38, 1] }); } catch { /* */ }
  }
  g.events.emit('crop:harvested', { player: player.id, crop: def.id, item: produce, qty, quality, mapId: map.id, tx: o.tx, ty: o.ty });
  g.events.emit('skill:xp', { player: player.id, skill: 'farming', amount: def.xp, source: `harvest:${def.id}` });
  if (g.content.items.find(produce)?.tags?.includes('tea_leaf')) {
    g.events.emit('skill:xp', { player: player.id, skill: 'teacraft', amount: Math.max(1, Math.round(def.xp / 2)), source: `harvest:${def.id}` });
  }
  return true;
}

// ---------------------------------------------------------------------------------------------- behaviours

function cropView(farm: Farm, o: WorldObject, g: Farm['game']): ObjectView | null {
  const s = farm.cropState(o);
  const def = farm.cropDef(s.crop);
  if (!def) return null;
  const map = g.world.map(o.mapId);
  const pop = g.fx?.popScale?.(farm.cropKey(o.mapId, o.tx, o.ty)) ?? { sx: 1, sy: 1 };
  if (s.dead) return { sprite: 'crop._dead', frame: (o.tx * 7 + o.ty) % 2, scaleX: pop.sx, scaleY: pop.sy };
  const gh = farm.glasshouse(map, o.tx, o.ty);
  const frame = cropFrame(def, s, farm.layout(def), g.clock.season, gh, farm.speedOf(map, o.tx, o.ty));
  const v: ObjectView = { sprite: def.sprite ?? `crop.${def.id}`, frame, scaleX: pop.sx, scaleY: pop.sy };
  if (farm.soil(map, o.tx, o.ty)?.watered) v.pal = 'wet';
  return v;
}

function interact(farm: Farm, o: WorldObject, ctx: UseCtx): boolean {
  const s = farm.cropState(o);
  const def = farm.cropDef(s.crop);
  if (!def) return false;
  if (s.dead) {
    if (farm.objDef(o.type).behavior === LOG_BEHAVIOR) { ctx.map.patchObject(o, { crop: undefined, dead: undefined, days: undefined }); return true; }
    return false;
  }
  if (harvest(farm, ctx.map, o, ctx.player, ctx.tool === 'sickle' ? 'sickle' : 'hand')) return true;
  // Not ripe: a little wiggle and a note for this player.
  try { farm.game.fx?.pop?.(farm.cropKey(o.mapId, o.tx, o.ty), 0.35); } catch { /* */ }
  const info = cropInfo(farm, ctx.map, o);
  if (info && def.harvest !== 'sickle') ctx.player.notify(describe(farm, info, ctx.player), { kind: 'info' });
  return farm.objDef(o.type).behavior === LOG_BEHAVIOR;
}

/** One-line description of a crop for tooltips / notes. */
export function describe(farm: Farm, info: CropInfo, viewer: IPlayer | string): string {
  if (info.dead) return `${info.name} (withered)`;
  if (info.dormant) return `${info.name} - resting until its season`;
  if (info.ripe) return `${info.name} - ripe!`;
  const lvl = farm.game.systems.has('skills') ? farmingLevel(farm, viewer) : DAYS_HINT_LEVEL;
  const d = info.daysLeft;
  let when = 'growing';
  if (d !== null) when = lvl >= DAYS_HINT_LEVEL ? `ripe in ${d} day${d === 1 ? '' : 's'}` : d <= 1 ? 'almost ready' : 'growing';
  const thirsty = info.needsWater && !info.watered && info.kind !== 'paddy' ? ', thirsty' : '';
  const dry = info.kind === 'paddy' && !info.flooded ? ', paddy is dry' : '';
  return `${info.name} - ${when}${thirsty}${dry}`;
}

export function cropBehavior(farm: Farm): ObjectBehavior {
  const g = farm.game;
  return {
    id: CROP_BEHAVIOR,
    view: (o) => cropView(farm, o, g),
    solid(o) {
      const s = farm.cropState(o);
      const def = farm.cropDef(s.crop);
      return !!def && def.kind === 'trellis' && !s.dead && stageIndex(def, s.days) >= 2;
    },
    prompt(o, _def, game) {
      const s = farm.cropState(o);
      const def = farm.cropDef(s.crop);
      if (!def || s.dead) return null;
      const map = game.world.map(o.mapId);
      return isRipe(def, s, game.clock.season, farm.glasshouse(map, o.tx, o.ty), farm.speedOf(map, o.tx, o.ty)) && def.harvest === 'hand' ? 'Harvest' : null;
    },
    onInteract: (o, ctx) => interact(farm, o, ctx),
    onStateChange(o, prev, game) {
      // Every client: squash when picked / when the plant grows a stage overnight is not visible; pop on harvest.
      if ((o.state.n ?? 0) !== (prev.n ?? 0) && game.world.current?.id === o.mapId) {
        try { game.fx?.pop?.(farm.cropKey(o.mapId, o.tx, o.ty), 1); } catch { /* */ }
      }
    },
  };
}

/** Mushroom log: an object that holds a `log` crop in its own state. Draws `crop.<id>` (frames include the log). */
export function logBehavior(farm: Farm): ObjectBehavior {
  const g = farm.game;
  return {
    id: LOG_BEHAVIOR,
    view: (o) => (typeof o.state.crop === 'string' ? cropView(farm, o, g) : null),
    prompt(o, _def, game) {
      if (typeof o.state.crop !== 'string') return null;
      const s = farm.cropState(o);
      const def = farm.cropDef(s.crop);
      if (!def) return null;
      if (s.dead) return 'Clear';
      return isRipe(def, s, game.clock.season, false) ? 'Harvest' : null;
    },
    onInteract: (o, ctx) => (typeof o.state.crop === 'string' ? interact(farm, o, ctx) : false),
  };
}

// ---------------------------------------------------------------------------------------------- night

/** (authority) Nightly growth on one map. `season` = the season of the day that just ended. */
export function growMap(farm: Farm, map: IMap, season: Season, opts: { dayIndex: number; lastDay: boolean; force?: boolean }): void {
  const g = farm.game;
  const rng = g.rng.stream(`farming.grow:${opts.dayIndex}:${map.id}`);
  const rand = () => rng.next();
  const next = nextSeason(season);
  for (const o of farm.crops(map)) {
    const s = farm.cropState(o);
    const def = farm.cropDef(s.crop);
    if (!def || s.dead) continue;
    const soil = farm.soil(map, o.tx, o.ty);
    const gh = farm.glasshouse(map, o.tx, o.ty);
    const needsLit = hasTag(def, 'needs_light');
    const lit = needsLit || (opts.lastDay && !gh && !isBush(def)) || (s.grace ?? 0) > 0 ? farm.lit(map, o.tx, o.ty) : false;
    const env = {
      season, glasshouse: gh,
      watered: opts.force || !!soil?.watered || (def.kind === 'log'),
      flooded: opts.force || farm.flooded(map, o.tx, o.ty) || (farm.outdoor(map) && (g.clock.weather === 'rain' || g.clock.weather === 'storm')),
      lit: opts.force || lit,
      misty: farm.misty(map, o.tx, o.ty, rand),
      speed: soil ? farm.speedOf(map, o.tx, o.ty) : 0,
      rand,
    };
    let patch: Patch = { ...growNight(def, s, env) };
    let cur: CropState = { ...s, ...(patch as Partial<CropState>) };
    if (cur.grace) { const gp = graceNight(def, cur, season); patch = { ...patch, ...gp }; cur = { ...cur, ...(gp as Partial<CropState>) }; }
    if (opts.lastDay && !opts.force) patch = { ...patch, ...seasonChange(def, cur, next, { glasshouse: gh, lit }) };
    const keys = Object.keys(patch).filter((k) => (s as unknown as Record<string, unknown>)[k] !== patch[k]);
    if (keys.length) {
      const p: Patch = {};
      for (const k of keys) p[k] = patch[k];
      map.patchObject(o, p);
    }
  }
}

/** (authority) Overnight soil: dry out, keep moisture (retain), revert neglected empty soil. Runs after growth. */
export function soilNight(farm: Farm, map: IMap, dayIndex: number): void {
  const rng = farm.game.rng.stream(`farming.soil:${dayIndex}:${map.id}`);
  const list = [...map.tiles<Record<string, unknown>>('soil')];
  // Terrace Keeper (farming.10b): soil next to a flowing flume never dries — for the crop's planter, else any keeper.
  const keepers = (farm.game.players?.all() ?? []).filter((p) => farm.skill(p, 'soil.flume_never_dries', 0) > 0).map((p) => p.id);
  const byFlume = (tx: number, ty: number): boolean => [[0, -1], [1, 0], [0, 1], [-1, 0]].some(([dx, dy]) => farm.flowingAt(map, tx + dx!, ty + dy!));
  for (const { tx, ty } of list) {
    const s = farm.soil(map, tx, ty);
    if (!s) continue;
    const obj = map.objectAt(tx, ty);
    const planted = !!obj;
    let idle = planted || s.watered || s.fert ? 0 : (s.idle ?? 0) + 1;
    if (!planted && idle >= 3 && rng.next() < 0.5) { farm.setSoil(map, tx, ty, undefined); continue; }
    const e = farm.fertEffect(s);
    const owner = typeof obj?.state.by === 'string' ? obj.state.by : null;
    const keeper = owner ? farm.skill(owner, 'soil.flume_never_dries', 0) > 0 : keepers.length > 0;
    const keep = !!s.watered && ((keeper && byFlume(tx, ty)) || (e?.id === 'retain' && rng.next() < e.value));
    if (idle > 9) idle = 9;
    if (s.watered !== keep || (s.idle ?? 0) !== idle) farm.setSoil(map, tx, ty, { ...s, watered: keep, idle });
  }
}

/** (authority) Morning crows: a gentle chance that a crow pecks up a few fresh seeds no scare-chime protects. */
export function crows(farm: Farm, map: IMap, dayIndex: number): number {
  if (!farm.outdoor(map)) return 0;
  const rng = farm.game.rng.stream(`farming.crows:${dayIndex}:${map.id}`);
  const fresh = farm.crops(map).filter((o) => {
    const s = farm.cropState(o);
    const def = farm.cropDef(s.crop);
    return !!def && !s.dead && def.kind !== 'log' && def.kind !== 'bush' && stageIndex(def, s.days) === 0 && !s.picked;
  });
  if (fresh.length < 4 || !rng.chance(0.3)) return 0;
  const exposed = fresh.filter((o) => rng.next() >= farm.pest(map, o.tx, o.ty));
  if (!exposed.length) return 0;
  rng.shuffle(exposed);
  const eat = exposed.slice(0, Math.min(exposed.length, 1 + Math.floor(fresh.length / 10), 3));
  for (const o of eat) {
    const x = tileX(o.tx), y = tileY(o.ty);
    map.removeObject(o);
    fx(farm, 'feathers', x, y, map.id, { count: 4 });
  }
  if (eat.length) {
    const o = eat[0]!;
    sfx(farm, 'crow.caw', tileX(o.tx), tileY(o.ty), map.id);
    for (const p of farm.game.players?.all() ?? []) {
      try { p.notify(`A crow pecked up ${eat.length === 1 ? 'a seed' : `${eat.length} seeds`} in the night. A scare-chime would keep them off.`, { kind: 'info' }); } catch { /* */ }
    }
  }
  return eat.length;
}

/** (authority) Gentle luck: now and then one growing crop on a map gets an extra day (a sprout in the dew). */
export function dewLuck(farm: Farm, map: IMap, dayIndex: number): void {
  const rng = farm.game.rng.stream(`farming.dew:${dayIndex}:${map.id}`);
  if (!rng.chance(0.04)) return;
  const growing = farm.crops(map).filter((o) => {
    const s = farm.cropState(o); const def = farm.cropDef(s.crop);
    return !!def && !s.dead && !s.picked && s.days < def.stages.reduce((a, b) => a + b, 0) - 1;
  });
  if (!growing.length) return;
  const o = rng.pick(growing);
  map.patchObject(o, { days: (farm.cropState(o).days ?? 0) + 1 });
  fx(farm, 'sparkle', tileX(o.tx), tileY(o.ty) - 6, map.id, { count: 6 });
}

