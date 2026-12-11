/**
 * Behaviour `seat`: benches, cushions, stools, picnic mats. State `{ sit: { [slot]: playerId } }`.
 *  - Seats per object: `props.seats`, else the footprint width (a 2x1 bench seats two).
 *  - interact (authority): takes the free slot nearest the player. The OWNING client sees itself in `sit`, snaps onto
 *    the seat, faces `props.facing` (default down), locks movement and shows the `sit.<dir>` pose; any move input
 *    calls `wb.stand` and steps off in front of the seat.
 *  - Sitting restores a little energy every 10 game minutes (authority, `time:tick`); stale sitters are cleared.
 */
import type { Game } from '@/core/game';
import type { ObjectDef } from '@/core/schema/world';
import type { IPlayer } from '@/core/player';
import { DIR_VEC, TILE, type Dir, type PlayerId } from '@/core/types';
import type { IMap, ObjectBehavior, WorldObject } from '@/core/world';
import type { Runtime } from './runtime';
import { toolPickup } from './pickup';
import { size } from './util';

/** Energy restored per 10 game minutes while sitting. */
export const SIT_REGEN = 3;

export type Sitters = Record<string, PlayerId>;

export function sittersOf(o: WorldObject): Sitters {
  const s = o.state.sit;
  return s && typeof s === 'object' && !Array.isArray(s) ? (s as Sitters) : {};
}

export function seatCount(def: ObjectDef): number {
  const n = def.props?.seats;
  return typeof n === 'number' && n > 0 ? Math.floor(n) : Math.max(1, size(def)[0]);
}

export function seatFacing(o: WorldObject, def: ObjectDef): Dir {
  const f = (o.state.facing ?? def.props?.facing) as Dir | undefined;
  return f && DIR_VEC[f] ? f : 'down';
}

/** Feet position of a sitter in slot `i`. */
export function seatPoint(o: WorldObject, def: ObjectDef, i: number): { x: number; y: number } {
  const [w, h] = size(def);
  const n = seatCount(def);
  const x = (o.tx + (w / n) * (i + 0.5)) * TILE;
  // on a solid bench the sitter is drawn just in front of it (feet past its bottom edge, so y-sorting puts the body
  // over the seat); cushions and mats are sat on
  const solid = def.solid !== false && def.layer !== 'floor';
  const y = solid ? (o.ty + h) * TILE + 1 : (o.ty + h) * TILE - 3 - (h > 1 ? (h - 1) * TILE / 2 : 0);
  return { x, y };
}

/** Which seat (and slot) a player occupies on a map, if any. */
export function seatOf(rt: Runtime, map: IMap, pid: PlayerId): { o: WorldObject; slot: number } | null {
  for (const o of rt.objects(map, 'seat')) {
    const s = sittersOf(o);
    for (const k in s) if (s[k] === pid) return { o, slot: Number(k) };
  }
  return null;
}

/** (authority) Remove a player from every seat on a map. */
/**
 * (authority) The players provider's replicated pose API (`players.setPose`), when present: every client then draws
 * the `sit.<dir>` pose from the avatar store. The local per-frame pose below stays as the fallback.
 */
export function setSitPose(game: Game, pid: PlayerId, dir: Dir | null): void {
  if (!game.systems.has('players')) return;
  const svc = (game.systems.get('players') as unknown as { service?: { setPose?(p: PlayerId, pose: unknown): void; poseOf?(p: PlayerId): { anim?: string } | null } }).service;
  if (!svc?.setPose) return;
  try {
    if (dir) svc.setPose(pid, { anim: 'sit', dir });
    else if (svc.poseOf?.(pid)?.anim === 'sit') svc.setPose(pid, null);
  } catch { /* optional */ }
}

export function standUp(map: IMap, pid: PlayerId, game?: Game): boolean {
  let any = false;
  for (const o of map.objectsOf('seat')) {
    const s = sittersOf(o);
    const keys = Object.keys(s).filter((k) => s[k] === pid);
    if (!keys.length) continue;
    const next: Sitters = { ...s };
    for (const k of keys) delete next[k];
    map.patchObject(o, { sit: Object.keys(next).length ? next : undefined });
    any = true;
  }
  if (any && game) setSitPose(game, pid, null);
  return any;
}

export function seatBehavior(rt: Runtime): ObjectBehavior {
  const game = rt.game;
  return {
    id: 'seat',
    prompt(o, def, _g, player) {
      const s = sittersOf(o);
      if (Object.values(s).includes(player.id)) return null;
      return Object.keys(s).length < seatCount(def) ? (def.prompt ?? 'Sit') : null;
    },
    onInteract(o, ctx) {
      const def = game.world.objectDef(o.type);
      const s = sittersOf(o);
      const me = ctx.player.id;
      if (Object.values(s).includes(me)) return true;
      const n = seatCount(def);
      const px = ctx.player.entity?.x ?? ctx.px;
      let best = -1, bestD = Infinity;
      for (let i = 0; i < n; i++) {
        if (s[String(i)]) continue;
        const d = Math.abs(seatPoint(o, def, i).x - px);
        if (d < bestD) { bestD = d; best = i; }
      }
      if (best < 0) { ctx.player.notify("There's no room left to sit."); return true; }
      standUp(ctx.map, me);
      const fresh = ctx.map.object(o.uid) ?? o;
      ctx.map.patchObject(fresh, { sit: { ...sittersOf(fresh), [String(best)]: me } });
      setSitPose(game, me, seatFacing(o, def));
      return true;
    },
    onUse(o, ctx) { return toolPickup(o, ctx); },
  };
}

/** (authority) Every 10 minutes: regen for sitters, clear sitters who left. */
export function seatTick(game: Game): void {
  for (const map of game.world.loaded()) {
    for (const o of map.objectsOf('seat')) {
      const s = sittersOf(o);
      const keys = Object.keys(s);
      if (!keys.length) continue;
      const def = game.world.objectDef(o.type);
      const stale: string[] = [];
      for (const k of keys) {
        const p = game.players.get(s[k]);
        const e = p?.entity;
        const pt = seatPoint(o, def, Number(k));
        if (!p || !e || e.mapId !== map.id || Math.hypot(e.x - pt.x, e.y - pt.y) > 12) { stale.push(k); continue; }
        if (p.energy < p.maxEnergy) p.restore(SIT_REGEN);
      }
      if (stale.length) {
        const next: Sitters = { ...s };
        for (const k of stale) delete next[k];
        map.patchObject(o, { sit: Object.keys(next).length ? next : undefined });
      }
    }
  }
}

/** Free tile to step onto when standing up: in front of the seat, else the move direction, else any side. */
export function standSpot(map: IMap, o: WorldObject, def: ObjectDef, slot: number, prefer?: Dir): { x: number; y: number; facing: Dir } {
  const pt = seatPoint(o, def, slot);
  const tx = Math.floor(pt.x / TILE), ty = Math.floor((pt.y - 1) / TILE);
  const face = seatFacing(o, def);
  const order: Dir[] = [];
  if (prefer) order.push(prefer);
  for (const d of [face, 'down', 'left', 'right', 'up'] as Dir[]) if (!order.includes(d)) order.push(d);
  for (const d of order) {
    const v = DIR_VEC[d];
    // step past the whole footprint in that direction
    const [w, h] = size(def);
    let nx = tx + v.x, ny = ty + v.y;
    if (v.y > 0) ny = o.ty + h; else if (v.y < 0) ny = o.ty - 1;
    if (v.x > 0) nx = Math.max(nx, o.tx + w); else if (v.x < 0) nx = Math.min(nx, o.tx - 1);
    if (map.inBounds(nx, ny) && map.isFree(nx, ny)) return { x: nx * TILE + TILE / 2, y: ny * TILE + TILE - 2, facing: d };
  }
  return { x: pt.x, y: pt.y + 4, facing: face };
}

interface PlayerLocalLike { pose?: string; dir?: Dir; sheet?: string; resolved?: unknown }

/**
 * (every client, per frame) Snap/lock the LOCAL sitter, stand on move input, and show the sit pose for every
 * sitter on the current map (remote avatars included).
 */
export function updateSeats(rt: Runtime, stand: () => Promise<unknown>, resolvePose: ((sheet: string, dir: Dir, e: { sprite: string }) => unknown) | null): void {
  const game = rt.game;
  let p: IPlayer | undefined;
  try { p = game.player; } catch { p = undefined; }
  const e = p?.entity;
  if (!p || !e || !e.mapId) return;
  let map: IMap;
  try { map = game.world.map(e.mapId); } catch { return; }
  const mine = seatOf(rt, map, p.id);
  const now = game.now;
  if (mine && now > rt.standRequested) {
    const def = game.world.objectDef(mine.o.type);
    const pt = seatPoint(mine.o, def, mine.slot);
    const face = seatFacing(mine.o, def);
    if (!rt.seatLocked) { p.lock('wb.seat'); rt.seatLocked = true; }
    if (Math.abs(e.x - pt.x) > 0.5 || Math.abs(e.y - pt.y) > 0.5) game.world.teleport(e, e.mapId, pt.x, pt.y, face);
    e.facing = face; e.vx = 0; e.vy = 0;
    const blocking = !!(game as Partial<Game>).ui?.blocking;
    const mv = !blocking ? game.input?.move() : null;
    if (mv && Math.hypot(mv.x, mv.y) > 0.5) {
      const dir: Dir = Math.abs(mv.x) > Math.abs(mv.y) ? (mv.x > 0 ? 'right' : 'left') : (mv.y > 0 ? 'down' : 'up');
      const spot = standSpot(map, mine.o, def, mine.slot, dir);
      rt.standRequested = now + 1.5;
      p.unlock('wb.seat'); rt.seatLocked = false;
      game.world.teleport(e, e.mapId, spot.x, spot.y, spot.facing);
      e.facing = spot.facing;
      void stand().catch(() => {});
    }
  } else if (!mine && rt.seatLocked) {
    p.unlock('wb.seat'); rt.seatLocked = false;
  }
  if (!mine) rt.standRequested = 0;

  // sit pose for every sitter on this map
  if (!resolvePose) return;
  for (const o of rt.objects(map, 'seat')) {
    const s = sittersOf(o);
    for (const k in s) {
      if (s[k] === p.id && now <= rt.standRequested) continue;
      let pe;
      try { pe = game.players.get(s[k])?.entity; } catch { pe = undefined; }
      if (!pe || pe.mapId !== map.id) continue;
      const L = pe.local as PlayerLocalLike;
      L.resolved = resolvePose(L.sheet ?? pe.sprite, pe.facing, pe);
      L.pose = 'sit'; L.dir = pe.facing;
    }
  }
}
