/**
 * Monster core (authority): the `Mon` context, state changes, targeting (aggro, quiet_step, threat, leash),
 * steering (separation, path-following, fliers), attack hit tests, damage intake, death (drops, xp, splits).
 * Archetype brains live in ai-*.ts, bosses in boss*.ts; drawing in draw.ts.
 */
import { COMBAT } from '@/content/monsters/_combat';
import type { IPlayer } from '@/core/player';
import type { MonsterDef } from '@/core/schema';
import type { Json } from '@/core/types';
import { TILE, type TilePos } from '@/core/types';
import type { Entity, IMap } from '@/core/world';
import { angDiff, bodyOf, clearWalk, dirOfAngle, isFreeTile, lineOfSight, moveFlying, radiusOf, segDist } from './geom';
import { hurtPlayer, playersIn } from './hurt';
import { effectsOf, fightersOn, fx, monstersOn, type Runtime } from './runtime';

export type Props = Readonly<Record<string, number | string | boolean>>;

export interface Ai {
  st: string;
  t: number;
  cd: number;
  home: { x: number; y: number };
  tgt: string | null;
  threat: Record<string, number>;
  contrib: Record<string, true>;
  kb: { vx: number; vy: number; t: number } | null;
  stun: number;
  hitSet: string[];
  lock: { x: number; y: number; ang: number; d: number };
  path: TilePos[] | null;
  pathT: number;
  wander: { x: number; y: number; t: number };
  /** Free per-archetype numbers. */
  n: Record<string, number>;
  /** Telegraph bookkeeping (tests assert windup ≥ telegraph before any strike). */
  windupStart: number;
  windupLen: number;
  lastStrikeWindup: number;
  /** Boss bookkeeping. */
  boss?: { cds: Record<string, number>; next: number; atk: string | null; phase: number; adds: number[]; extra: Record<string, number> };
}

export interface Mon {
  e: Entity;
  def: MonsterDef;
  p: Props;
  ai: Ai;
  rt: Runtime;
  map: IMap;
  flying: boolean;
  dmgMult: number;
  /** Per-biome pressure (BiomeDef.gen aggroMult / pack / tempo / bite; depths.md §5, fix-depths QD-09). */
  pressure: Pressure;
}

/**
 * How hard a biome presses (read from `BiomeDef.gen`, all optional, neutral = 1 / 0):
 *   aggroMult  × every monster's aggro radius            pack   px: a monster that spots you calls its neighbours
 *   tempo      attack cooldowns run this much faster     bite   × monster damage
 *   noise      px: breaking a rock / jar is heard this far (no line of sight needed); idle monsters come to look
 *   stun       poise: × the hit-stun a player's hit inflicts, and knockback × (0.5 + 0.5·stun) (< 1: deeper monsters
 *              shrug off a flurry and answer it)
 * Telegraphs are never touched: pressure changes how often and how many, never how fair.
 */
export interface Pressure { aggro: number; pack: number; tempo: number; bite: number; stun: number; noise: number }
export const NO_PRESSURE: Readonly<Pressure> = Object.freeze({ aggro: 1, pack: 0, tempo: 1, bite: 1, stun: 1, noise: 0 });

/** Pressure of the biome a map belongs to (Depths floors only; everything else is neutral). */
export function pressureOf(rt: Runtime, mapId: string, boss = false): Pressure {
  const f = /^depths:(\d+)/.exec(mapId);
  const floor = f ? Number(f[1]) : 0;
  // bosses and their arenas (adds) are tuned set pieces: no biome pressure on boss floors
  if (!f || boss || floor % 10 === 0) return { ...NO_PRESSURE };
  let gen: Record<string, unknown> | undefined;
  try { gen = rt.game.content.biomes?.all().find((b) => floor >= b.floors[0] && floor <= b.floors[1])?.gen; } catch { gen = undefined; }
  const n = (k: string, d: number, lo: number, hi: number) => { const v = gen?.[k]; return typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; };
  return { aggro: n('aggroMult', 1, 0.5, 2.5), pack: n('pack', 0, 0, 240), tempo: n('tempo', 1, 0.5, 2), bite: n('bite', 1, 0.5, 2), stun: n('stun', 1, 0, 1), noise: n('noise', 0, 0, 320) };
}

export interface Brain {
  init?(m: Mon): void;
  tick(m: Mon, dt: number): void;
  onHit?(m: Mon, by: IPlayer | null, dmg: number): void;
  /** Untargetable right now (burrowed, faded, roosting high …). */
  hidden?(m: Mon): boolean;
}

export const num = (p: Props, k: string, d: number): number => (typeof p[k] === 'number' ? (p[k] as number) : d);
export const flag = (p: Props, k: string): boolean => p[k] === true;
export const str = (p: Props, k: string, d: string): string => (typeof p[k] === 'string' ? (p[k] as string) : d);

export function telegraphOf(m: Mon): number { return Math.max(COMBAT.minTelegraph, num(m.p, 'telegraph', 0.5)); }

/** Resolve (and cache) the Mon context of a monster entity. */
export function monOf(rt: Runtime, e: Entity): Mon | null {
  const L = e.local as { mon?: Mon };
  if (L.mon && L.mon.e === e) { L.mon.map = rt.game.world.map(e.mapId); return L.mon; }
  const def = rt.game.content.monsters.find(String(e.data.m ?? ''));
  if (!def) return null;
  const ai: Ai = {
    st: String(e.data.st ?? 'idle'), t: 0, cd: 0.6 + Math.random() * 0.6, home: { x: e.x, y: e.y }, tgt: null, threat: {}, contrib: {},
    kb: null, stun: 0, hitSet: [], lock: { x: e.x, y: e.y, ang: 0, d: 0 }, path: null, pathT: 0, wander: { x: e.x, y: e.y, t: 0 },
    n: {}, windupStart: -1, windupLen: 0, lastStrikeWindup: Infinity,
  };
  const pressure = pressureOf(rt, e.mapId, !!def.boss);
  const m: Mon = {
    e, def, p: (def.aiProps ?? {}) as Props, ai, rt, map: rt.game.world.map(e.mapId), flying: !!def.flying,
    dmgMult: (typeof e.data.dm === 'number' ? (e.data.dm as number) : 1) * pressure.bite, pressure,
  };
  L.mon = m;
  return m;
}

/** Change state: resets the state clock and replicates `st` (+ extra fields; undefined deletes). */
export function setState(m: Mon, st: string, extra: Record<string, Json | undefined> = {}): void {
  const prev = m.ai.st;
  m.ai.st = st;
  m.ai.t = 0;
  if (st === 'windup') { m.ai.windupStart = m.rt.time; }
  if (st === 'attack' || st === 'active') { m.ai.hitSet = []; m.ai.lastStrikeWindup = m.ai.windupStart >= 0 ? m.rt.time - m.ai.windupStart : 0; }
  const patch: Record<string, Json | undefined> = { st, sq: ((m.e.data.sq as number) ?? 0) + 1, ...extra };
  if (prev === 'windup' && st !== 'windup' && !('mk' in extra)) { patch.mk = undefined; }
  m.rt.game.world.patchEntity(m.e, patch);
}

/** Start a telegraph: marker kind + geometry replicated so every client draws the warning. */
export function startWindup(m: Mon, len: number, marker: { mk: string; x: number; y: number; ang?: number; r?: number; arc?: number }, extra: Record<string, Json | undefined> = {}): void {
  const tl = Math.max(COMBAT.minTelegraph, len);
  m.ai.windupLen = tl;
  m.ai.lock = { x: marker.x, y: marker.y, ang: marker.ang ?? 0, d: marker.r ?? 0 };
  setState(m, 'windup', {
    mk: marker.mk, tx: Math.round(marker.x), ty: Math.round(marker.y), ang: Math.round((marker.ang ?? 0) * 100) / 100,
    mr: Math.round(marker.r ?? 0), arc: marker.arc ?? 0, wu: tl, ...extra,
  });
  m.e.facing = dirOfAngle(Math.atan2(marker.y - m.e.y, marker.x - m.e.x));
}

// ------------------------------------------------------------------ targeting

/** Aggro radius against a player (quiet_step ×0.6). */
export function aggroFor(m: Mon, p: IPlayer): number {
  const base = (m.def.aggro ?? 96) * (m.pressure?.aggro ?? 1);
  return effectsOf(m.rt.game, p).has('quiet_step') ? base * 0.6 : base;
}

const LEASH_MIN = 180;

/**
 * Target selection: the last hitter while it keeps hitting (threat, 4 s), else the nearest player inside aggro.
 * Leashing: beyond max(180, aggro × 2.5) from home with no recent hits → drop the target.
 */
export function findTarget(m: Mon): IPlayer | null {
  const { rt, e, ai } = m;
  const players = fightersOn(rt.game, e.mapId);
  if (!players.length) { ai.tgt = null; return null; }
  const leash = Math.max(LEASH_MIN, (m.def.aggro ?? 96) * 2.5);
  const farFromHome = Math.hypot(e.x - ai.home.x, e.y - ai.home.y) > leash;
  let best: IPlayer | null = null, bestScore = Infinity;
  for (const p of players) {
    const d = Math.hypot(p.entity.x - e.x, p.entity.y - e.y);
    const hitAgo = rt.time - (ai.threat[p.id] ?? -99);
    const engaged = ai.tgt === p.id && d < aggroFor(m, p) * 1.6;
    if (hitAgo < 4) { const score = d - 200; if (score < bestScore) { best = p; bestScore = score; } continue; }
    if (farFromHome) continue;
    if (d <= aggroFor(m, p) || engaged) {
      if (!m.flying && !m.p.phaseThroughWalls && d > 24 && !engaged && !lineOfSight(m.map, e.x, e.y - 4, p.entity.x, p.entity.y - 6)) continue;
      if (d < bestScore) { best = p; bestScore = d; }
    }
  }
  const fresh = !!best && ai.tgt !== best.id;
  ai.tgt = best?.id ?? null;
  if (fresh && best) rally(m, best);
  return best;
}

/**
 * Noise (biome `noise` px): a rock or jar breaking at (x, y) is heard by every idle regular within the radius, walls or
 * not; they hunt the player who made it for ~6 s (then keep them while within 1.6 × aggro, else wander home).
 */
export function hear(rt: Runtime, mapId: string, x: number, y: number, p: IPlayer): number {
  const r = pressureOf(rt, mapId).noise;
  if (r <= 0) return 0;
  let n = 0;
  for (const o of monstersOn(rt.game, mapId)) {
    if (o.data.boss || DEAF.has(String(o.data.st ?? '')) || Math.hypot(o.x - x, o.y - y) > r) continue;
    const om = monOf(rt, o);
    if (!om || om.ai.tgt) continue;
    om.ai.tgt = p.id;
    om.ai.threat[p.id] = rt.time + 2;
    n++;
  }
  return n;
}

/** States a rally never wakes: traps stay traps (disguised mimics), sleepers and bosses keep their own rules. */
const DEAF = new Set(['disguised', 'dormant', 'die', 'calm', 'hidden', 'burrowed']);

/**
 * Packs converge (biome `pack` px): the monster that spots a player calls every idle neighbour within `pack` px that
 * can see it; they take the same target for 4 s (then keep it while within 1.6 × aggro, like any engaged monster).
 */
export function rally(m: Mon, p: IPlayer): void {
  const r = m.pressure?.pack ?? 0;
  if (r <= 0 || m.def.boss) return;
  for (const o of monstersNear(m, r)) {
    if (o.data.boss || DEAF.has(String(o.data.st ?? ''))) continue;
    const om = monOf(m.rt, o);
    if (!om || om.ai.tgt) continue;
    if (!om.flying && !lineOfSight(m.map, m.e.x, m.e.y - 4, o.x, o.y - 4)) continue;
    om.ai.tgt = p.id;
    om.ai.threat[p.id] = m.rt.time;
  }
}

export function targetPlayer(m: Mon): IPlayer | null {
  if (!m.ai.tgt) return null;
  const p = m.rt.game.players.get(m.ai.tgt);
  if (!p || p.health <= 0 || p.asleep || p.entity.mapId !== m.e.mapId) return null;
  return p;
}

export function distTo(m: Mon, x: number, y: number): number { return Math.hypot(x - m.e.x, y - m.e.y); }

// ------------------------------------------------------------------ steering

const SEP_R = 14;

/** Move toward (x,y) at `speed` px/s with separation from other monsters and path-following around walls. */
export function steer(m: Mon, x: number, y: number, speed: number, dt: number, opts: { away?: boolean; ghost?: boolean; noPath?: boolean } = {}): number {
  const { e, ai, map } = m;
  let gx = x, gy = y;
  if (!opts.away && !m.flying && !opts.ghost && !opts.noPath) {
    const blocked = !clearWalk(map, e.x, e.y - 3, x, y - 3);   // rocks and jars too (qa-depths QD-03)
    if (blocked) {
      ai.pathT -= dt;
      if (!ai.path || ai.pathT <= 0) {
        ai.pathT = 0.7;
        try {
          ai.path = m.rt.game.world.findPath(e.mapId, { tx: Math.floor(e.x / TILE), ty: Math.floor((e.y - 1) / TILE) },
            { tx: Math.floor(x / TILE), ty: Math.floor((y - 1) / TILE) }, { maxSteps: 600, allowAdjacent: true }) ?? null;
        } catch { ai.path = null; }
      }
      while (ai.path && ai.path.length) {
        const n = ai.path[0];
        const px = n.tx * TILE + TILE / 2, py = n.ty * TILE + TILE - 3;
        if (Math.hypot(px - e.x, py - e.y) < 4) { ai.path.shift(); continue; }
        gx = px; gy = py; break;
      }
    } else ai.path = null;
  }
  let dx = gx - e.x, dy = gy - e.y;
  if (opts.away) { dx = -dx; dy = -dy; }
  const d = Math.hypot(dx, dy);
  let vx = d > 0.5 ? dx / d : 0, vy = d > 0.5 ? dy / d : 0;
  // separation: packs spread out instead of stacking
  let sx = 0, sy = 0;
  for (const o of m.map.entities) {
    if (o === e || o.kind !== 'monster') continue;
    const ox = e.x - o.x, oy = e.y - o.y;
    const od = Math.hypot(ox, oy);
    if (od > SEP_R + 4 || od <= 0.01) continue;
    const k = (SEP_R + 4 - od) / (SEP_R + 4);
    sx += (ox / od) * k; sy += (oy / od) * k;
  }
  vx += sx * 1.4; vy += sy * 1.4;
  const vl = Math.hypot(vx, vy);
  if (vl < 0.01) return d;
  const step = Math.min(speed * dt, opts.away ? speed * dt : Math.max(0, d) + 2);
  moveBy(m, (vx / vl) * step, (vy / vl) * step, opts.ghost);
  if (Math.abs(vx) > 0.1 || Math.abs(vy) > 0.1) e.facing = dirOfAngle(Math.atan2(vy, vx));
  e.vx = (vx / vl) * speed; e.vy = (vy / vl) * speed;
  return d;
}

/**
 * Where a ground monster that moves in discrete steps (hops) should aim to reach (x, y): the point itself when the
 * walk is clear, else the next tile of a path around walls, rocks and water (cached like `steer`). qa-depths QD-03.
 */
export function aimAround(m: Mon, x: number, y: number): { x: number; y: number } {
  const { e, ai, map } = m;
  if (m.flying || clearWalk(map, e.x, e.y - 3, x, y - 3)) { ai.path = null; return { x, y }; }
  {
    try {
      ai.path = m.rt.game.world.findPath(e.mapId, { tx: Math.floor(e.x / TILE), ty: Math.floor((e.y - 1) / TILE) },
        { tx: Math.floor(x / TILE), ty: Math.floor((y - 1) / TILE) }, { maxSteps: 600, allowAdjacent: true }) ?? null;
    } catch { ai.path = null; }
  }
  while (ai.path && ai.path.length) {
    const n = ai.path[0]!;
    const px = n.tx * TILE + TILE / 2, py = n.ty * TILE + TILE - 3;
    if (Math.hypot(px - e.x, py - e.y) < 5) { ai.path.shift(); continue; }
    return { x: px, y: py };
  }
  return { x, y };
}

/** Raw displacement with the right collision for the monster (ground / flying / ghost). Returns true if blocked. */
export function moveBy(m: Mon, dx: number, dy: number, ghost = false): boolean {
  const { e, map } = m;
  let moved;
  if (ghost) moved = moveFlying(map, e, dx, dy, true);
  else if (m.flying) moved = moveFlying(map, e, dx, dy, false);
  else moved = m.rt.game.world.move(e, dx, dy, { ignoreEntities: true });
  return Math.abs(moved.x - dx) > 0.3 || Math.abs(moved.y - dy) > 0.3;
}

/** Push a monster (knockback slide over COMBAT.knockbackTime). */
export function knock(m: Mon, ux: number, uy: number, px: number): void {
  if (px <= 0.5 || m.def.boss) return;
  const v = px / COMBAT.knockbackTime;
  m.ai.kb = { vx: ux * v * 2, vy: uy * v * 2, t: COMBAT.knockbackTime };
}

/** A random walkable point near home (wandering). */
export function wanderPoint(m: Mon, radius: number): { x: number; y: number } {
  const rng = m.rt.game.rng;
  for (let i = 0; i < 6; i++) {
    const a = rng.range(0, Math.PI * 2), r = rng.range(8, radius);
    const x = m.ai.home.x + Math.cos(a) * r, y = m.ai.home.y + Math.sin(a) * r;
    if (m.flying || isFreeTile(m.map, Math.floor(x / TILE), Math.floor((y - 1) / TILE))) return { x, y };
  }
  return { x: m.ai.home.x, y: m.ai.home.y };
}

// ------------------------------------------------------------------ attacks

/** Damage every player inside a circle once per attack. Returns how many were hit. */
export function strikeCircle(m: Mon, x: number, y: number, r: number, mult = 1, knockPx?: number): number {
  let n = 0;
  for (const p of playersIn(m.rt, m.e.mapId, x, y, r)) n += strikeOne(m, p, x, y, mult, knockPx);
  return n;
}

/** Damage players within `r` of the segment (dashes, sweeps). */
export function strikeSegment(m: Mon, ax: number, ay: number, bx: number, by: number, r: number, mult = 1): number {
  let n = 0;
  for (const p of fightersOn(m.rt.game, m.e.mapId)) {
    const b = bodyOf(p.entity);
    if (segDist(ax, ay, bx, by, b.x, b.y) <= r + 5) n += strikeOne(m, p, m.e.x, m.e.y, mult);
  }
  return n;
}

/** Damage players inside a sector (sweeps, cones). */
export function strikeSector(m: Mon, x: number, y: number, ang: number, half: number, reach: number, mult = 1): number {
  let n = 0;
  for (const p of fightersOn(m.rt.game, m.e.mapId)) {
    const b = bodyOf(p.entity);
    const d = Math.hypot(b.x - x, b.y - y);
    if (d > reach + 5) continue;
    if (d > 8 && Math.abs(angDiff(Math.atan2(b.y - y, b.x - x), ang)) > half) continue;
    n += strikeOne(m, p, x, y, mult);
  }
  return n;
}

function strikeOne(m: Mon, p: IPlayer, fromX: number, fromY: number, mult: number, knockPx?: number): number {
  if (m.ai.hitSet.includes(p.id)) return 0;
  if (!lineOfSight(m.map, fromX, fromY - 2, p.entity.x, p.entity.y - 6) && !flag(m.p, 'phaseThroughWalls')) return 0;
  m.ai.hitSet.push(p.id);
  m.rt.strikes?.push({ t: m.rt.time, monster: m.def.id, windup: m.ai.lastStrikeWindup, state: m.ai.st });
  const dealt = hurtPlayer(m.rt, p, m.def.damage * m.dmgMult * mult, { x: fromX, y: fromY, monster: m.def.id, kind: 'melee', source: m.e, knock: knockPx });
  return dealt > 0 ? 1 : 0;
}

// ------------------------------------------------------------------ status effects shared by brains

export function inLight(m: Mon, x: number, y: number): boolean {
  return lightAt(m.rt, m.e.mapId, x, y) !== null;
}

/** The light circle covering a point (lit vault lanterns, glowing players), or null. */
export function lightAt(rt: Runtime, mapId: string, x: number, y: number): { x: number; y: number; r: number; player?: string } | null {
  for (const l of lightsOn(rt, mapId)) if (Math.hypot(l.x - x, l.y - y) <= l.r) return l;
  return null;
}

/** Light sources monsters care about: lit vault lanterns (safe circles) and players carrying light. */
const lightCache = new WeakMap<Runtime, Map<string, { t: number; v: { x: number; y: number; r: number; player?: string }[] }>>();

export function lightsOn(rt: Runtime, mapId: string): { x: number; y: number; r: number; player?: string }[] {
  let per = lightCache.get(rt);
  if (!per) { per = new Map(); lightCache.set(rt, per); }
  const hit = per.get(mapId);
  if (hit && rt.time - hit.t < 0.25) return hit.v;
  const v = computeLights(rt, mapId);
  per.set(mapId, { t: rt.time, v });
  return v;
}

function computeLights(rt: Runtime, mapId: string): { x: number; y: number; r: number; player?: string }[] {
  const out: { x: number; y: number; r: number; player?: string }[] = [];
  let map: IMap;
  try { map = rt.game.world.map(mapId); } catch { return out; }
  for (const o of map.objectsOf('vault_lantern')) {
    if (!lanternLit(rt, o.state)) continue;
    const def = rt.game.world.objectDef(o.type);
    const r = typeof def.props?.safeRadius === 'number' ? (def.props.safeRadius as number) : 80;
    out.push({ x: o.tx * TILE + TILE / 2, y: o.ty * TILE + TILE / 2, r });
  }
  for (const p of fightersOn(rt.game, mapId)) {
    const g = effectsOf(rt.game, p).get('glow');
    if (g) out.push({ x: p.entity.x, y: p.entity.y - 6, r: g * 0.6, player: p.id });
  }
  return out;
}

export function lanternLit(rt: Runtime, state: Readonly<Record<string, Json>>): boolean {
  if (state.lit === true) return true;
  const until = state.litUntil;
  if (typeof until !== 'number' || until <= 0) return false;
  const clock = rt.game.clock;
  const abs = clock.dayIndex * 1440 + clock.minutes;
  return until > abs || (until < 3000 && until > clock.minutes);
}

// ------------------------------------------------------------------ bookkeeping hooks installed by other modules

export function monstersNear(m: Mon, r: number): Entity[] {
  return monstersOn(m.rt.game, m.e.mapId).filter((o) => o !== m.e && Math.hypot(o.x - m.e.x, o.y - m.e.y) <= r);
}

export function emit(m: Mon, preset: string, x: number, y: number, opts: Record<string, unknown> = {}): void {
  try { fx(m.rt.game)?.emit(preset, x, y, { mapId: m.e.mapId, ...opts }); } catch { /* fx optional */ }
}

export { radiusOf };
