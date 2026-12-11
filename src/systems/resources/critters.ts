/**
 * Catchable critters (entity kind 'critter', non-solid, non-persistent) from `CRITTER_SPAWNS`
 * (src/content/items/wild_critters.ts). The authority keeps a handful alive around players on outdoor maps
 * (by region, season, time, weather), moves them (`motion`: flutter, hover, blink, crawl, hop, skate), makes them flee
 * from players who come near quickly, and resolves bug-net catches (`net` tool): item to `ctx.player`, foraging xp,
 * event 'critter:caught'. Every client animates and draws them (no per-critter replication beyond position + data).
 * entity.data = { item, motion, hx, hy, life, flee?, z? }.
 */
import type { Game } from '@/core/game';
import type { IPlayer } from '@/core/player';
import type { LightSpec } from '@/core/schema/common';
import type { SpriteCmd } from '@/core/render';
import { TILE, type PlayerId } from '@/core/types';
import type { Entity, EntityKind, IMap, UseCtx } from '@/core/world';
import { CRITTER_SPAWNS, type CritterSpawn } from '@/content/items/wild_critters';
import { local } from './local';
import { NATURAL, emit, giveXp, isOutdoor, num, safeTest, sfx, str, whereMatches } from './util';

declare module '@/core/events' {
  interface GameEvents {
    /** A player caught a critter with the bug net (authority). */
    'critter:caught': { player: PlayerId; item: string; mapId: string };
  }
}

export const CRITTER = 'critter';
const FLYERS = new Set(['flutter', 'hover', 'blink']);
/** Critters kept alive near players per map (more fireflies at night). */
const TARGET = 3, TARGET_NIGHT_GLOW = 6;
const NET_RADIUS = 22;

/** Spawn rows valid on this map right now (tested for `player`). */
export function validSpawns(game: Game, map: IMap, player?: IPlayer): CritterSpawn[] {
  if (!isOutdoor(map)) return [];
  const season = game.clock.season;
  return CRITTER_SPAWNS.filter((s) => whereMatches(s.where, map) && s.seasons.includes(season) && (!s.when || safeTest(game, s.when, player)));
}

/** Pick a spawn point for a motion style near (cx, cy); null if nothing suits. */
function spawnPoint(game: Game, map: IMap, s: CritterSpawn, cx: number, cy: number, near: boolean): { x: number; y: number; z: number } | null {
  const rng = game.rng;
  const item = s.item;
  const wantsTrunk = /cicada|stag|horn_beetle/.test(item);
  const wantsLog = /woodlouse|ladybird/.test(item);
  for (let tries = 0; tries < 24; tries++) {
    const a = rng.range(0, Math.PI * 2);
    const d = near ? rng.range(0, 1.5) * TILE : rng.range(4, 10) * TILE;
    const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
    const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
    if (!map.inBounds(tx, ty)) continue;
    if (s.motion === 'skate') {
      if (map.isWater(tx, ty)) return { x, y, z: 0 };
      continue;
    }
    if (wantsTrunk || wantsLog) {
      const objs = map.objectsIn({ x: tx - 3, y: ty - 3, w: 7, h: 7 });
      const host = objs.find((o) => {
        const def = game.world.objectDef(o.type);
        return wantsTrunk ? def.behavior === 'tree' && !o.state.stump && num(o.state.stage, 4) >= 3 : def.behavior === 'node' || def.behavior === 'tree';
      });
      if (host) return { x: host.tx * TILE + TILE / 2 + rng.range(-2, 2), y: host.ty * TILE + TILE - 1, z: wantsTrunk ? rng.range(8, 16) : 0 };
      if (tries < 16) continue;
    }
    if (FLYERS.has(s.motion)) return { x, y, z: 0 };
    if (NATURAL.has(map.terrainAt(tx, ty)) && map.isFree(tx, ty)) return { x, y, z: 0 };
  }
  return null;
}

/** (authority) Spawn one critter of a row near a point. */
export function spawnCritter(game: Game, map: IMap, s: CritterSpawn, cx: number, cy: number, near = false, pinned = false): Entity | null {
  const p = spawnPoint(game, map, s, cx, cy, near);
  if (!p) return null;
  return game.world.spawn({
    kind: CRITTER, mapId: map.id, x: p.x, y: p.y, w: 6, h: 4, solid: false, persistent: false, sprite: '', anim: 'idle',
    data: { item: s.item, motion: s.motion, hx: p.x, hy: p.y, life: pinned ? 1e9 : game.rng.range(60, 150), ...(p.z ? { z: Math.round(p.z) } : {}), ...(pinned ? { pinned: true } : {}) },
  });
}

/** (authority) A shaken tree sometimes drops a critter. */
export function critterFromTree(game: Game, map: IMap, x: number, y: number): void {
  const rows = validSpawns(game, map).filter((s) => s.motion === 'crawl' || s.motion === 'flutter' || s.motion === 'hop');
  if (!rows.length) return;
  const s = game.rng.weighted(rows, (r) => r.weight);
  if (s) spawnCritter(game, map, { ...s, item: s.item }, x, y + 4, true);
}

/** (authority) Population upkeep, called every ~2 s. */
export function critterUpkeep(game: Game): void {
  for (const map of game.world.loaded()) {
    if (!isOutdoor(map)) continue;
    const players = game.players.onMap(map.id).filter((p) => p.entity);
    const critters = map.entities.filter((e) => e.kind === CRITTER);
    if (!players.length) { for (const c of critters) if (!c.data.pinned) game.world.despawn(c); continue; }
    const rows = validSpawns(game, map, players[0]);
    const valid = new Set(rows.map((r) => r.item));
    for (const c of critters) {
      const far = players.every((p) => Math.hypot(p.entity.x - c.x, p.entity.y - c.y) > 20 * TILE);
      if (c.data.pinned) continue;
      if (far || !valid.has(str(c.data.item))) game.world.despawn(c);
    }
    const alive = map.entities.filter((e) => e.kind === CRITTER && !e.data.pinned).length;
    const night = rows.some((r) => r.motion === 'blink');
    if (!rows.length || alive >= (night ? TARGET_NIGHT_GLOW : TARGET)) continue;
    const s = night && game.rng.chance(0.6) ? rows.find((r) => r.motion === 'blink')! : game.rng.weighted(rows, (r) => r.weight);
    const p = game.rng.pick(players);
    if (s) spawnCritter(game, map, s, p.entity.x, p.entity.y);
  }
}

// ------------------------------------------------------------------------------------------------ simulation

function playerThreat(game: Game, e: Entity): { dx: number; dy: number; d: number } | null {
  const l = local(game);
  let best: { dx: number; dy: number; d: number } | null = null;
  for (const p of game.players.onMap(e.mapId)) {
    const pe = p.entity;
    if (!pe) continue;
    const dx = e.x - pe.x, dy = e.y - pe.y, d = Math.hypot(dx, dy);
    const speed = l.lastPos.get(pe.id)?.speed ?? 0;
    if ((d < 34 && speed > 45) || d < 13) if (!best || d < best.d) best = { dx, dy, d };
  }
  return best;
}

function simulate(e: Entity, dt: number, game: Game): void {
  const d = e.data;
  const motion = str(d.motion);
  const L = e.local as { tx?: number; ty?: number; wait?: number; t?: number; life?: number };
  L.t = (L.t ?? 0) + dt;
  const life = (L.life ?? num(d.life, 90)) - dt;
  L.life = life;
  if (!d.flee) {
    const th = playerThreat(game, e);
    if (th) {
      const n = Math.max(1, th.d);
      game.world.patchEntity(e, { flee: 1 });
      e.vx = (th.dx / n) * (FLYERS.has(motion) ? 70 : 38);
      e.vy = (th.dy / n) * (FLYERS.has(motion) ? 50 : 26);
      L.wait = FLYERS.has(motion) ? 1.6 : 0.9;
    } else if (life <= 0) { game.world.patchEntity(e, { flee: 1 }); e.vx = 30; e.vy = -12; L.wait = 2; }
  }
  if (d.flee) {
    L.wait = (L.wait ?? 1) - dt;
    e.x += e.vx * dt; e.y += e.vy * dt;
    if (L.wait <= 0) {
      if (FLYERS.has(motion) || life <= 0) { game.world.despawn(e); return; }
      game.world.patchEntity(e, { flee: undefined, hx: Math.round(e.x), hy: Math.round(e.y) });
      e.vx = 0; e.vy = 0;
    }
    return;
  }
  // wander around home
  L.wait = (L.wait ?? 0) - dt;
  const hx = num(d.hx, e.x), hy = num(d.hy, e.y);
  if (L.wait <= 0 || L.tx === undefined) {
    const r = motion === 'crawl' ? 10 : motion === 'hop' ? 18 : motion === 'skate' ? 22 : 30;
    if (motion === 'flutter') {
      const map = game.world.map(e.mapId);
      const flowers = (map.decor ?? []).filter((f) => f.sprite.includes('flower') && Math.abs(f.x - hx) < 64 && Math.abs(f.y - hy) < 64);
      const f = flowers.length && game.rng.chance(0.7) ? game.rng.pick(flowers) : null;
      L.tx = f ? f.x : hx + game.rng.range(-r, r); L.ty = f ? f.y - 2 : hy + game.rng.range(-r, r);
    } else { L.tx = hx + game.rng.range(-r, r); L.ty = hy + game.rng.range(-r * 0.6, r * 0.6); }
    if (motion === 'skate') {
      const map = game.world.map(e.mapId);
      if (!map.isWater(Math.floor(L.tx / TILE), Math.floor(L.ty / TILE))) { L.tx = e.x; L.ty = e.y; }
    }
    L.wait = motion === 'hover' ? game.rng.range(0.6, 1.8) : motion === 'crawl' ? game.rng.range(1.5, 4) : game.rng.range(1.2, 3);
  }
  const sp = motion === 'flutter' ? 16 : motion === 'hover' ? 70 : motion === 'blink' ? 7 : motion === 'skate' ? 26 : motion === 'hop' ? 30 : 5;
  const dx = L.tx - e.x, dy = (L.ty ?? e.y) - e.y, dist = Math.hypot(dx, dy);
  const step = Math.min(dist, sp * dt);
  if (motion === 'hop' && L.wait > 0.6) { e.vx = 0; e.vy = 0; return; }
  if (dist > 0.5) {
    e.vx = (dx / dist) * sp; e.vy = (dy / dist) * sp;
    e.x += (dx / dist) * step; e.y += (dy / dist) * step;
    if (dx) e.facing = dx < 0 ? 'left' : 'right';
  } else { e.vx = 0; e.vy = 0; }
}

// ------------------------------------------------------------------------------------------------ catching

/** (authority) Catch a critter for a player. */
export function catchCritter(game: Game, e: Entity, p: IPlayer): boolean {
  const item = str(e.data.item);
  if (!item) return false;
  const z = num(e.data.z) + (FLYERS.has(str(e.data.motion)) ? 8 : 0);
  const { x, y, mapId } = e;
  game.world.despawn(e);
  p.give(item, 1, { source: 'net' });
  try { game.fx?.itemFly(item, x, y - z, p.id, { mapId }); } catch { /* optional */ }
  emit(game, 'sparkle', x, y - z, { mapId, count: 5 });
  sfx(game, 'res.net', { x, y, mapId });
  giveXp(game, p, 'foraging', 4, 'net');
  game.events.emit('critter:caught', { player: p.id, item, mapId });
  return true;
}

/** onTool('net') fallback: catch the nearest critter around the target point. */
export function netHandler(game: Game): (ctx: UseCtx) => boolean {
  return (ctx) => {
    let best: Entity | null = null, bd = NET_RADIUS;
    for (const e of ctx.map.entities) {
      if (e.kind !== CRITTER) continue;
      const d = Math.min(Math.hypot(e.x - ctx.px, e.y - ctx.py), Math.hypot(e.x - (ctx.tx * TILE + 8), e.y - (ctx.ty * TILE + 8)));
      if (d < bd) { bd = d; best = e; }
    }
    if (best) return catchCritter(game, best, ctx.player);
    sfx(game, 'tool.sickle', { x: ctx.px, y: ctx.py, mapId: ctx.map.id, pitch: 1.4, volume: 0.5 });
    return false;
  };
}

// ------------------------------------------------------------------------------------------------ view

const SHAPES: Record<string, string> = {
  teaback_jewel_beetle: 'res.critter.jewel', cedar_horn_beetle: 'res.critter.horn', lacquer_stag: 'res.critter.stag',
  bell_cicada: 'res.critter.cicada', prayerleaf_mantis: 'res.critter.mantis', pillstone_woodlouse: 'res.critter.louse',
  hearth_ladybird: 'res.critter.ladybird', chime_cricket: 'res.critter.cricket', frost_springtail: 'res.critter.springtail',
  tarn_strider: 'res.critter.strider', jade_darner: 'res.critter.darner', lanternfall_skimmer: 'res.critter.skimmer',
  petal_hoverfly: 'res.critter.hoverfly',
};
const cmd: SpriteCmd = { sprite: '', x: 0, y: 0 };
const hash = (s: string): number => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); };

function heightOf(e: Entity, t: number): number {
  const motion = str(e.data.motion);
  const base = num(e.data.z);
  if (motion === 'flutter') return 9 + Math.sin(t * 2.3 + e.id) * 4 + Math.abs(Math.sin(t * 9 + e.id)) * 2 + (e.data.flee ? t % 4 * 6 : 0);
  if (motion === 'hover') return 11 + Math.sin(t * 1.7 + e.id) * 2;
  if (motion === 'blink') return 10 + Math.sin(t * 0.9 + e.id) * 5;
  if (motion === 'hop') return Math.hypot(e.vx, e.vy) > 1 ? Math.abs(Math.sin(t * 10)) * 6 : 0;
  return base;
}

export function critterKind(game: Game): EntityKind {
  return {
    id: CRITTER,
    netMove: 'authority',
    simulate,
    animate(e, dt) { e.animTime += dt; },
    onUse(e, ctx) { return ctx.tool === 'net' ? catchCritter(game, e, ctx.player) : false; },
    light(e): LightSpec | null {
      if (str(e.data.motion) !== 'blink') return null;
      const on = Math.sin(e.animTime * 2.1 + e.id * 1.7) > -0.2;
      return on ? { radius: 16, color: [0.85, 1, 0.45], intensity: 0.55, on: 'dark' } : null;
    },
    draw(e, r) {
      const motion = str(e.data.motion);
      const item = str(e.data.item);
      const t = e.animTime;
      const z = heightOf(e, t);
      const c = cmd;
      c.frame = 0; c.layer = 'sorted'; c.sortY = e.y; c.flipX = e.facing === 'left'; c.scaleX = 1; c.scaleY = 1; c.rot = 0;
      c.alpha = 1; c.pal = undefined; c.sway = undefined; c.outline = null; c.tint = undefined; c.flash = 0; c.lit = true;
      c.x = e.x; c.y = e.y; c.z = z; c.shadow = z > 2 ? 'blob' : 'none';
      if (motion === 'blink') {
        const on = Math.sin(t * 2.1 + e.id * 1.7) > -0.2;
        c.sprite = 'fx.weather.firefly'; c.frame = on ? 0 : 1; c.shadow = 'none'; c.lit = false;
        r.sprite(c);
        if (on) { c.sprite = 'fx.weather.glow'; c.frame = 0; c.layer = 'glow'; c.alpha = 0.8; r.sprite(c); }
        c.lit = true;
        return;
      }
      if (motion === 'flutter') {
        if (item === 'mist_moth') { c.sprite = 'fx.weather.moth'; c.frame = Math.floor(t * 10) % 2; }
        else { const way = hash(item) % 3; c.sprite = 'fx.weather.butterfly'; c.frame = way * 2 + (Math.floor(t * 9 + e.id) % 2); }
        r.sprite(c);
        return;
      }
      const sprite = SHAPES[item] ?? 'res.critter.jewel';
      if (!game.sprites?.has(sprite)) { c.sprite = 'fx.shape.px2'; c.tint = [0.25, 0.2, 0.15]; r.sprite(c); return; }
      c.sprite = sprite;
      const moving = Math.hypot(e.vx, e.vy) > 1;
      c.frame = motion === 'hover' ? Math.floor(t * 18) % 2 : moving ? Math.floor(t * 8) % 2 : 0;
      r.sprite(c);
    },
  };
}

/** Track player speeds for flee checks (authority simulate). */
export function trackPlayers(game: Game, dt: number): void {
  const l = local(game);
  for (const p of game.players.all()) {
    const e = p.entity;
    if (!e) continue;
    const prev = l.lastPos.get(e.id);
    const sp = prev ? Math.hypot(e.x - prev.x, e.y - prev.y) / Math.max(dt, 1e-3) : 0;
    l.lastPos.set(e.id, { x: e.x, y: e.y, speed: prev ? prev.speed * 0.7 + sp * 0.3 : 0 });
  }
}
