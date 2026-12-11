/**
 * Villager agents (authority only): every villager is simulated at all times as a logical position (map + px) that
 * walks precomputed routes (world.findRoute across warps + A* within each map) at walking pace, whether or not its map
 * is loaded. When a map has players on it the villager is materialised as an `npc` entity that mirrors the agent;
 * otherwise it is despawned but keeps walking. Coarse state (map, tile, stop, doing) lives in the shared `npc` store.
 */
import type { Game } from '@/core/game';
import type { NpcDef, ScheduleStop } from '@/core/schema';
import type { Store } from '@/core/net';
import { TILE, type Dir, type TilePos } from '@/core/types';
import type { Entity, IMap, Warp } from '@/core/world';
import { activeStop, orderStops, pickSchedule } from './schedule';
import { MIN_PER_SEC, OFFSTAGE, UNSEEN_PACE, WALK_PX_PER_MIN, type AgentState, type NpcShared } from './types';
import { actOf, isSitting } from './anims';

interface Leg {
  map: string;
  path: TilePos[];
  /** Warp to take at the end of this leg (absent on the final leg). */
  warp?: Warp;
  /** Final leg only: snap onto this (solid) tile at the end - a seat or a bed. */
  seat?: TilePos;
}

interface Runtime {
  x: number;
  y: number;
  legs: Leg[];
  /** Remaining hops after the current leg (map ids + warps), resolved lazily on arrival. */
  hops: { map: string; warp: Warp }[];
  dest: { map: string; tx: number; ty: number; solid: boolean; snap: boolean } | null;
  ent: number | null;
  blockedT: number;
  ghostT: number;
  retryT: number;
  /** Player-facing / stepped-aside bookkeeping. */
  faceT: number;
  pushT: number;
  aside: boolean;
  holds: Map<string, number>;
  talking: { player: string; until: number } | null;
  storeT: number;
  /** Stop index waiting for a retry (no route / no path right now). */
  pending: number | null;
}

const feetX = (tx: number): number => tx * TILE + TILE / 2;
const feetY = (ty: number): number => ty * TILE + TILE - 2;
const tileX = (x: number): number => Math.floor(x / TILE);
const tileY = (y: number): number => Math.floor((y - 0.01) / TILE);

function dirOf(dx: number, dy: number, fallback: Dir): Dir {
  if (Math.abs(dx) < 1e-6 && Math.abs(dy) < 1e-6) return fallback;
  return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
}

export class Villagers {
  private readonly rt = new Map<string, Runtime>();
  private readonly warned = new Set<string>();
  /** Called after planDay / replan (authority): villager props follow today's plans (props.ts). */
  afterPlan: (() => void) | null = null;

  constructor(private readonly game: Game, private readonly store: Store<NpcShared>, private readonly defs: () => readonly NpcDef[]) {}

  // ================================================================ queries
  runtime(id: string): Runtime | undefined { return this.rt.get(id); }
  agent(id: string): AgentState | undefined { return this.store.value.agents[id]; }

  entityOf(id: string): Entity | undefined {
    const r = this.rt.get(id);
    if (r?.ent != null) { const e = this.game.world.entity(r.ent); if (e) return e; }
    for (const m of this.game.world.loaded()) for (const e of m.entities) if (e.kind === 'npc' && e.data.npc === id) return e;
    return undefined;
  }

  /** One-line runtime summary for the debug console. */
  describe(id: string): string {
    const r = this.rt.get(id);
    if (!r) return 'no runtime';
    const leg = r.legs[0];
    return `${leg ? `${leg.map} ${leg.path.length} steps${leg.warp ? ` -> ${leg.warp.to.map}` : ''}` : 'no leg'}, hops ${r.hops.map((h) => h.map).join('>') || '-'}, dest ${r.dest ? `${r.dest.map} ${r.dest.tx},${r.dest.ty}` : '-'}, blocked ${r.blockedT.toFixed(1)}s ghost ${r.ghostT.toFixed(1)}s retry ${r.retryT.toFixed(0)}`;
  }

  isHeld(id: string): boolean { const r = this.rt.get(id); return !!r && (r.holds.size > 0 || !!r.talking); }
  talkingWith(id: string): string | null {
    const r = this.rt.get(id);
    if (!r?.talking) return null;
    if (this.game.now > r.talking.until) { r.talking = null; return null; }
    return r.talking.player;
  }

  log(key: string, ...msg: unknown[]): void {
    if (this.warned.has(key)) return;
    this.warned.add(key);
    try { this.game.debug.log('npc', ...msg); } catch { /* no debug */ }
  }

  // ================================================================ control
  hold(id: string, reason: string): void {
    const r = this.ensure(id);
    if (!r) return;
    r.holds.set(reason, (r.holds.get(reason) ?? 0) + 1);
  }
  release(id: string, reason: string): void {
    const r = this.rt.get(id);
    if (!r) return;
    const n = (r.holds.get(reason) ?? 0) - 1;
    if (n > 0) r.holds.set(reason, n); else r.holds.delete(reason);
  }
  setTalking(id: string, player: string | null, seconds = 90): void {
    const r = this.ensure(id);
    if (!r) return;
    r.talking = player ? { player, until: this.game.now + seconds } : null;
  }

  /** Turn to face a world point (authority). */
  face(id: string, x: number, y: number): void {
    const r = this.rt.get(id);
    const a = this.agent(id);
    if (!r || !a) return;
    const f = dirOf(x - r.x, y - r.y, a.facing);
    if (f !== a.facing) this.store.patch(['agents', id, 'facing'], f);
    r.faceT = 1.2;
  }

  // ================================================================ planning
  /** (authority) Resolve every villager's day plan and put them at home. */
  planDay(): void {
    const dayIndex = this.game.clock.dayIndex;
    const agents: Record<string, AgentState> = {};
    for (const def of this.defs()) agents[def.id] = this.planOne(def, dayIndex);
    for (const r of this.rt.values()) { r.legs = []; r.hops = []; r.dest = null; r.talking = null; r.aside = false; r.pending = null; }
    this.store.update((d) => { d.day = dayIndex; d.agents = agents; });
    for (const id of Object.keys(agents)) this.syncRuntime(id, true);
    this.afterPlan?.();
  }

  /** (authority) Re-plan one villager now (after an override), keeping their position. */
  replan(id: string): void {
    const def = this.defs().find((d) => d.id === id);
    const prev = this.agent(id);
    if (!def) return;
    const next = this.planOne(def, this.game.clock.dayIndex);
    if (prev && prev.map !== OFFSTAGE) { next.map = prev.map; next.tx = prev.tx; next.ty = prev.ty; next.facing = prev.facing; }
    this.store.patch(['agents', id], next);
    const r = this.rt.get(id);
    if (r) { r.legs = []; r.hops = []; r.dest = null; r.pending = null; }
    this.syncRuntime(id, true);
    this.afterPlan?.();
  }

  private planOne(def: NpcDef, dayIndex: number): AgentState {
    const ov = this.store.value.overrides[def.id];
    let stops: ScheduleStop[];
    let plan: string;
    if (ov && (ov.day === dayIndex || ov.day === -1) && ov.stops) { stops = orderStops(ov.stops); plan = 'override'; }
    else {
      const s = pickSchedule(def, (c) => this.game.conditions.test(c));
      stops = orderStops(s?.stops ?? []);
      plan = s?.id ?? (s ? 'default' : 'none');
    }
    const home = this.resolve(def.home?.map, def.home?.spot);
    const start = home ?? this.resolve(stops[0]?.map, stops[0]?.spot);
    if (!home) this.log(`home:${def.id}`, `${def.id}: home ${def.home?.map}/${def.home?.spot} not found`);
    return {
      map: start ? start.map : OFFSTAGE, tx: start?.tx ?? 0, ty: start?.ty ?? 0, facing: 'down', stop: -1, arrived: true,
      doing: home ? 'sleep' : undefined, plan, stops,
    };
  }

  /** Map + spot -> tile, or null if the map/spot does not exist (logged once). */
  resolve(map: string | undefined, spot: string | undefined): { map: string; tx: number; ty: number; facing?: Dir } | null {
    if (!map || map === OFFSTAGE) return null;
    const w = this.game.world;
    if (!w.hasMap(map)) { this.log(`map:${map}`, `map "${map}" does not exist yet`); return null; }
    const m = w.map(map);
    const s = spot ? m.spot(spot) : undefined;
    if (!s) { this.log(`spot:${map}/${spot}`, `spot "${spot}" missing on ${map}`); return null; }
    return { map, tx: s.tx, ty: s.ty, facing: s.facing };
  }

  // ================================================================ simulation
  private ensure(id: string): Runtime | undefined {
    let r = this.rt.get(id);
    if (r) return r;
    const a = this.agent(id);
    if (!a) return undefined;
    r = {
      x: feetX(a.tx), y: feetY(a.ty), legs: [], hops: [], dest: null, ent: null, blockedT: 0, ghostT: 0, retryT: 0,
      faceT: 0, pushT: 0, aside: false, holds: new Map(), talking: null, storeT: 0, pending: null,
    };
    this.rt.set(id, r);
    // A villager caught mid-walk by a load resumes its route.
    if (!a.arrived && a.stop >= 0) this.route(id, a.stop);
    return r;
  }

  /** Reset runtime position from the store (after planning / snapping). */
  private syncRuntime(id: string, hard: boolean): void {
    const a = this.agent(id);
    const r = this.ensure(id);
    if (!a || !r) return;
    if (hard) { r.x = feetX(a.tx); r.y = feetY(a.ty); }
    this.syncEntity(id);
  }

  /** (authority) One fixed step for every villager. */
  step(dt: number): void {
    const clock = this.game.clock;
    if (this.store.value.day !== clock.dayIndex) this.planDay();
    const gm = clock.paused ? 0 : dt * MIN_PER_SEC * (clock.speed ?? 1);
    for (const def of this.defs()) {
      try { this.stepOne(def.id, dt, gm); } catch (err) { this.log(`step:${def.id}`, `${def.id} step failed`, err); }
    }
  }

  private stepOne(id: string, dt: number, gm: number): void {
    const a = this.agent(id);
    const r = this.ensure(id);
    if (!a || !r) return;
    // 1. Which stop should they be heading to?
    const idx = activeStop(a.stops, this.game.clock.minutes);
    if (idx !== a.stop && idx >= 0) {
      const late = this.game.clock.minutes - a.stops[idx]!.time;
      if (idx > a.stop + 1 || late > 120) this.snap(id, idx);
      else this.route(id, idx);
    }
    const cur = this.agent(id)!;
    if (cur.map === OFFSTAGE) { this.syncEntity(id); return; }
    // 2. Retry routes that could not be walked (they wait at the previous stop meanwhile).
    if (r.pending !== null) {
      r.retryT -= gm;
      if (r.retryT <= 0) { const p = r.pending; r.pending = null; this.route(id, p); }
    }
    // 3. Move (unless held or talking).
    const held = r.holds.size > 0 || (r.talking && this.game.now <= r.talking.until);
    if (r.talking && this.game.now > r.talking.until) r.talking = null;
    if (!held && r.legs.length) this.walk(id, cur, r, dt, gm);
    else if (!held) this.idle(id, r, dt);
    r.faceT = Math.max(0, r.faceT - dt);
    this.syncEntity(id);
  }

  /** Teleport straight to a stop (clock jumps, skipped stops). Unknown destinations fall back to the last valid one. */
  snap(id: string, idx: number): void {
    const a = this.agent(id)!;
    const r = this.ensure(id)!;
    r.legs = []; r.hops = []; r.dest = null; r.aside = false; r.pending = null;
    for (let i = idx; i >= 0; i--) {
      const s = a.stops[i]!;
      if (s.map === OFFSTAGE) { this.setAgent(id, { map: OFFSTAGE, stop: idx, arrived: true, doing: 'absent' }); return; }
      const t = this.resolve(s.map, s.spot);
      if (!t) continue;
      this.setAgent(id, { map: t.map, tx: t.tx, ty: t.ty, stop: idx, arrived: true, doing: s.doing, facing: s.facing ?? t.facing ?? 'down' });
      r.x = feetX(t.tx); r.y = feetY(t.ty);
      return;
    }
    this.setAgent(id, { stop: idx, arrived: true });
  }

  /** (debug/cutscene) Put a villager on a map tile now; they stay until their next stop begins. */
  teleport(id: string, map: string, tx: number, ty: number, facing?: Dir): void {
    const r = this.ensure(id);
    if (!r) return;
    r.legs = []; r.hops = []; r.dest = null; r.aside = false; r.pending = null;
    r.x = feetX(tx); r.y = feetY(ty);
    this.setAgent(id, { map, tx, ty, arrived: true, ...(facing ? { facing } : {}) });
    this.syncEntity(id);
  }

  /** Start walking to stop `idx`. Missing map/spot: wait where they are (logged once). */
  route(id: string, idx: number): void {
    const a = this.agent(id)!;
    const r = this.ensure(id)!;
    const stop = a.stops[idx];
    r.legs = []; r.hops = []; r.dest = null; r.blockedT = 0; r.aside = false; r.pending = null;
    if (!stop) return;
    if (stop.map === OFFSTAGE) { this.setAgent(id, { map: OFFSTAGE, stop: idx, arrived: true, doing: 'absent' }); return; }
    const t = this.resolve(stop.map, stop.spot);
    if (!t) { this.setAgent(id, { stop: idx, arrived: true }); return; }
    if (a.map === OFFSTAGE) {
      // Arriving in the valley (Fen's cart days, Sable's mist): appear at the stop.
      this.setAgent(id, { map: t.map, tx: t.tx, ty: t.ty, stop: idx, arrived: true, doing: stop.doing, facing: stop.facing ?? 'down' });
      r.x = feetX(t.tx); r.y = feetY(t.ty);
      return;
    }
    const dm = this.game.world.map(t.map);
    const kind = this.seatKind(dm, t.tx, t.ty);
    r.dest = { map: t.map, tx: t.tx, ty: t.ty, solid: kind !== null, snap: kind === 'seat' || kind === 'bed' };
    this.setAgent(id, { stop: idx, arrived: false });
    if (a.map !== t.map) {
      const hops = this.game.world.findRoute(a.map, t.map);
      if (!hops?.length) {
        this.log(`route:${a.map}>${t.map}`, `no warp route ${a.map} -> ${t.map}`);
        this.fallback(id, r);
        return;
      }
      r.hops = hops.slice();
    }
    this.nextLeg(id, r);
  }

  /** No way to walk there: jump if nobody can see it, else wait and retry later. */
  private fallback(id: string, r: Runtime): void {
    const a = this.agent(id)!;
    const watched = this.playersOn(a.map) || (r.dest ? this.playersOn(r.dest.map) : false);
    if (!watched && a.stop >= 0) { this.snap(id, a.stop); return; }
    r.legs = []; r.hops = []; r.dest = null;
    r.pending = a.stop;
    r.retryT = 10;
    this.setAgent(id, { arrived: true });
  }

  /** Plan the path on the current map: to the next warp, or to the destination. */
  private nextLeg(id: string, r: Runtime): void {
    const a = this.agent(id)!;
    const from = { tx: tileX(r.x), ty: tileY(r.y) };
    const hop = r.hops[0];
    if (hop && hop.map === a.map) {
      const goal = this.warpTile(hop.warp, from);
      const path = this.game.world.findPath(a.map, from, goal, { maxSteps: 40000 });
      if (!path) { this.log(`path:${id}:${a.map}`, `${id}: no path to warp on ${a.map}`); this.fallback(id, r); return; }
      r.legs = [{ map: a.map, path, warp: hop.warp }];
      return;
    }
    if (!r.dest) return;
    if (r.dest.map !== a.map) { this.log(`lost:${id}`, `${id}: route desync on ${a.map}`); this.fallback(id, r); return; }
    const goal = { tx: r.dest.tx, ty: r.dest.ty };
    const path = this.game.world.findPath(a.map, from, goal, { maxSteps: 40000, allowAdjacent: r.dest.solid });
    if (!path) { this.log(`path:${id}:${a.map}:${goal.tx},${goal.ty}`, `${id}: no path on ${a.map} to ${goal.tx},${goal.ty}`); this.fallback(id, r); return; }
    r.legs = [{ map: a.map, path, ...(r.dest.snap ? { seat: goal } : {}) }];
  }

  private warpTile(w: Warp, from: TilePos): TilePos {
    let best = { tx: w.area.x, ty: w.area.y };
    let bd = Infinity;
    for (let y = w.area.y; y < w.area.y + w.area.h; y++) for (let x = w.area.x; x < w.area.x + w.area.w; x++) {
      const d = Math.abs(x - from.tx) + Math.abs(y - from.ty);
      if (d < bd) { bd = d; best = { tx: x, ty: y }; }
    }
    return best;
  }

  private walk(id: string, a: AgentState, r: Runtime, dt: number, gm: number): void {
    const seen = this.playersOn(a.map);
    // Nobody on this map: hurry, so long cross-valley errands still keep the schedule (qa-town QT-N1).
    let budget = WALK_PX_PER_MIN * gm * (seen ? 1 : UNSEEN_PACE);
    let facing = a.facing;
    let moved = false;
    let guard = 0;
    while (budget > 1e-6 && r.legs.length && guard++ < 200) {
      const leg = r.legs[0]!;
      const wp = leg.path[0];
      if (!wp) { this.endLeg(id, r, leg); if (this.agent(id)!.map !== a.map) return; continue; }
      const tx = feetX(wp.tx), ty = feetY(wp.ty);
      const dx = tx - r.x, dy = ty - r.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 1e-3) { leg.path.shift(); continue; }
      facing = dirOf(dx, dy, facing);
      const stepLen = Math.min(budget, dist, seen ? 4 : Infinity);
      if (seen && r.ghostT <= 0) {
        const nx = r.x + (dx / dist) * stepLen, ny = r.y + (dy / dist) * stepLen;
        const blocker = this.blocker(id, a.map, r.x, r.y, nx, ny);
        if (blocker) { this.onBlocked(id, a, r, blocker, dt, facing); return; }
      }
      r.x += (dx / dist) * stepLen; r.y += (dy / dist) * stepLen;
      budget -= stepLen;
      moved = true;
      if (stepLen >= dist - 1e-6) { r.x = tx; r.y = ty; leg.path.shift(); }
    }
    r.ghostT = Math.max(0, r.ghostT - dt);
    if (moved) { r.blockedT = Math.max(0, r.blockedT - dt * 0.3); this.track(id, r, facing, dt); }
  }

  /** Something solid stands in the way: wait, then sidestep, then (never deadlock) pass through. */
  private onBlocked(id: string, a: AgentState, r: Runtime, b: { kind: 'player' | 'npc'; id: string; x: number; y: number }, dt: number, facing: Dir): void {
    r.blockedT += dt;
    if (facing !== a.facing) this.store.patch(['agents', id, 'facing'], facing);
    const yieldFirst = b.kind === 'npc' ? id > b.id : true;
    const sideAt = b.kind === 'player' ? 1.0 : yieldFirst ? 0.5 : 1.5;
    if (r.blockedT > sideAt && r.blockedT - dt <= sideAt) this.sidestep(id, a, r, b);
    if (r.blockedT > (b.kind === 'player' ? 4 : 2.5)) { r.ghostT = 1.5; r.blockedT = 0; }
  }

  private sidestep(id: string, a: AgentState, r: Runtime, b: { x: number; y: number }): void {
    const map = this.game.world.map(a.map);
    const cx = tileX(r.x), cy = tileY(r.y);
    const bx = b.x - r.x, by = b.y - r.y;
    const opts = Math.abs(bx) > Math.abs(by) ? [[0, -1], [0, 1]] : [[-1, 0], [1, 0]];
    for (const [ox, oy] of opts) {
      const tx = cx + ox!, ty = cy + oy!;
      if (!map.inBounds(tx, ty) || map.isSolid(tx, ty) || this.occupied(a.map, tx, ty, id)) continue;
      const leg = r.legs[0];
      if (!leg) return;
      const goal = leg.path[leg.path.length - 1];
      const rest = goal ? this.game.world.findPath(a.map, { tx, ty }, goal, { maxSteps: 20000, allowAdjacent: false }) : [];
      if (goal && !rest) continue;
      leg.path = [{ tx, ty }, ...(rest ?? [])];
      return;
    }
  }

  private occupied(mapId: string, tx: number, ty: number, self: string): boolean {
    for (const p of this.game.players.all()) {
      try { if (p.mapId === mapId && tileX(p.entity.x) === tx && tileY(p.entity.y) === ty) return true; } catch { /* no entity */ }
    }
    for (const [oid, o] of this.rt) {
      if (oid === self || this.agent(oid)?.map !== mapId) continue;
      if (tileX(o.x) === tx && tileY(o.y) === ty) return true;
    }
    return false;
  }

  /** Nearest thing in the way of a step from (x,y) to (nx,ny), if any. */
  private blocker(self: string, mapId: string, x: number, y: number, nx: number, ny: number): { kind: 'player' | 'npc'; id: string; x: number; y: number } | null {
    const R = 12;
    const ahead = (ox: number, oy: number): boolean => {
      const d1 = Math.hypot(ox - nx, oy - ny);
      return d1 < R && (nx - x) * (ox - x) + (ny - y) * (oy - y) > 0;
    };
    for (const p of this.game.players.all()) {
      let e: Entity | undefined;
      try { e = p.entity; } catch { e = undefined; }
      if (!e || p.mapId !== mapId || e.mapId !== mapId) continue;
      if (ahead(e.x, e.y)) return { kind: 'player', id: p.id, x: e.x, y: e.y };
    }
    for (const [oid, o] of this.rt) {
      if (oid === self || o.ent == null || this.agent(oid)?.map !== mapId) continue;
      if (ahead(o.x, o.y)) return { kind: 'npc', id: oid, x: o.x, y: o.y };
    }
    return null;
  }

  /** Reached the end of a leg: take the warp, or arrive. */
  private endLeg(id: string, r: Runtime, leg: Leg): void {
    r.legs.shift();
    const a = this.agent(id)!;
    if (leg.warp) {
      r.hops.shift();
      const to = leg.warp.to;
      const dest = this.game.world.map(to.map);
      const s = to.spot ? dest.spot(to.spot) : undefined;
      const tx = s?.tx ?? to.tx ?? dest.spot('default')?.tx ?? Math.floor(dest.width / 2);
      const ty = s?.ty ?? to.ty ?? dest.spot('default')?.ty ?? Math.floor(dest.height / 2);
      if (leg.warp.kind === 'door') {
        const near = this.playerNear(a.map, r.x, r.y, 96) || this.playerNear(to.map, feetX(tx), feetY(ty), 96);
        if (near) {
          try { this.game.audio.sfx('door.open', { x: r.x, y: r.y, mapId: a.map }); } catch { /* no audio */ }
          try { this.game.audio.sfx('door.open', { x: feetX(tx), y: feetY(ty), mapId: to.map }); } catch { /* no audio */ }
        }
      }
      r.x = feetX(tx); r.y = feetY(ty);
      this.setAgent(id, { map: to.map, tx, ty, facing: to.facing ?? s?.facing ?? a.facing });
      this.nextLeg(id, r);
      return;
    }
    // Final leg: arrive.
    const stop = a.stops[a.stop];
    let facing = stop?.facing ?? a.facing;
    if (leg.seat) { r.x = feetX(leg.seat.tx); r.y = feetY(leg.seat.ty); }
    else if (r.dest?.solid) facing = dirOf(feetX(r.dest.tx) - r.x, feetY(r.dest.ty) - r.y, facing); // stand at the counter, facing it
    r.dest = null;
    this.setAgent(id, { tx: tileX(r.x), ty: tileY(r.y), arrived: true, doing: stop?.doing, facing });
  }

  /** Idle at a stop: face players who come close; never trap a player who pushes into them. */
  private idle(id: string, r: Runtime, dt: number): void {
    const a = this.agent(id)!;
    if (!a.arrived || a.map === OFFSTAGE) return;
    const sleeping = a.doing === 'sleep' || a.doing === 'nap';
    let near: { x: number; y: number; d: number } | null = null;
    for (const p of this.game.players.all()) {
      let e: Entity | undefined;
      try { e = p.entity; } catch { e = undefined; }
      if (!e || p.mapId !== a.map || e.mapId !== a.map) continue;
      const d = Math.hypot(e.x - r.x, e.y - r.y);
      if (d < 28 && (!near || d < near.d)) near = { x: e.x, y: e.y, d };
    }
    if (near && !sleeping) {
      const f = dirOf(near.x - r.x, near.y - r.y, a.facing);
      if (f !== a.facing && r.faceT <= 0) this.store.patch(['agents', id, 'facing'], f);
      r.faceT = 0.8;
    } else if (r.faceT <= 0) {
      const want = a.stops[a.stop]?.facing;
      if (want && want !== a.facing) this.store.patch(['agents', id, 'facing'], want);
    }
    // A player pressed against a standing villager for a while: step aside (then come back later).
    if (near && near.d < 13 && !isSitting(a.doing, this.seatHere(a))) r.pushT += dt; else r.pushT = Math.max(0, r.pushT - dt);
    if (r.pushT > 1.5 && !r.aside) {
      r.pushT = 0;
      const map = this.game.world.map(a.map);
      const cx = tileX(r.x), cy = tileY(r.y);
      for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const tx = cx + ox, ty = cy + oy;
        if (!map.inBounds(tx, ty) || map.isSolid(tx, ty) || this.occupied(a.map, tx, ty, id)) continue;
        if (near && Math.hypot(feetX(tx) - near.x, feetY(ty) - near.y) < near.d) continue;
        r.aside = true;
        r.legs = [{ map: a.map, path: [{ tx, ty }] }];
        this.setAgent(id, { arrived: false });
        return;
      }
    }
    if (r.aside && !near && !r.legs.length) {
      r.aside = false;
      if (a.stop >= 0) this.route(id, a.stop);
    }
  }

  // ================================================================ store + entity mirroring
  private setAgent(id: string, patch: Partial<AgentState>): void {
    this.store.update((d) => {
      const a = d.agents[id];
      if (!a) return;
      for (const [k, v] of Object.entries(patch)) {
        if (v === undefined) delete (a as unknown as Record<string, unknown>)[k];
        else (a as unknown as Record<string, unknown>)[k] = v;
      }
    });
  }

  /** Write the tile to the store when it changes (throttled) and keep facing current. */
  private track(id: string, r: Runtime, facing: Dir, dt: number): void {
    const a = this.agent(id)!;
    r.storeT -= dt;
    const tx = tileX(r.x), ty = tileY(r.y);
    if (facing !== a.facing) this.store.patch(['agents', id, 'facing'], facing);
    if ((tx !== a.tx || ty !== a.ty) && r.storeT <= 0) {
      r.storeT = 0.25;
      this.setAgent(id, { tx, ty });
    }
  }

  playersOn(mapId: string): boolean {
    for (const p of this.game.players.all()) { try { if (p.mapId === mapId) return true; } catch { /* */ } }
    return false;
  }
  private playerNear(mapId: string, x: number, y: number, radius: number): boolean {
    for (const p of this.game.players.all()) {
      try { if (p.mapId === mapId && Math.hypot(p.entity.x - x, p.entity.y - y) <= radius) return true; } catch { /* */ }
    }
    return false;
  }

  /** Spawn / move / despawn the entity so it mirrors the agent on maps with players. */
  syncEntity(id: string): void {
    const a = this.agent(id);
    const r = this.rt.get(id);
    if (!a || !r) return;
    const w = this.game.world;
    const want = a.map !== OFFSTAGE && w.hasMap(a.map) && this.playersOn(a.map);
    let e = r.ent != null ? w.entity(r.ent) : undefined;
    if (e && (!want || e.mapId !== a.map)) { try { w.despawn(e); } catch { /* gone */ } e = undefined; r.ent = null; }
    if (!want) { r.ent = null; return; }
    const def = this.defs().find((d) => d.id === id);
    const moving = r.legs.length > 0 && !this.isHeld(id);
    const act = actOf(a.doing, a.arrived && !moving, a.arrived ? this.seatHere(a) : null);
    if (!e) {
      e = w.spawn({
        kind: 'npc', mapId: a.map, x: r.x, y: r.y, sprite: def?.sprite ?? `char.${id}`, anim: moving ? 'walk' : act,
        facing: a.facing, w: 10, h: 6, solid: true, persistent: false, data: { npc: id, act, mv: moving },
      });
      r.ent = e.id;
    }
    // Seated / lying on furniture: sort in front of it (feet at its bottom edge) and lift the sprite back up.
    let y = r.y, z = 0;
    if (!moving && (act === 'sit' || act === 'sleep')) {
      const o = w.map(a.map).objectAt(a.tx, a.ty);
      if (o) {
        const h = w.objectDef(o.type).size?.[1] ?? 1;
        y = (o.ty + h) * TILE + 1;
        z = Math.round(y - r.y + (act === 'sit' ? 2 : 0));
      }
    }
    e.x = r.x; e.y = y; e.facing = a.facing;
    if (e.data.act !== act || e.data.mv !== moving || (e.data.z ?? 0) !== z) w.patchEntity(e, { act, mv: moving, z });
  }

  private seatHere(a: AgentState): 'seat' | 'bed' | 'other' | null {
    const m = this.game.world.loaded().find((x: IMap) => x.id === a.map);
    return m ? this.seatKind(m, a.tx, a.ty) : null;
  }

  /** What solid thing occupies a tile: a seat, a bed, something else, or nothing (walkable). */
  seatKind(m: IMap, tx: number, ty: number): 'seat' | 'bed' | 'other' | null {
    if (!m.isSolid(tx, ty)) return null;
    const o = m.objectAt(tx, ty);
    if (!o) return 'other';
    const def = this.game.world.objectDef(o.type);
    if (def.behavior === 'seat' || (def.tags ?? []).includes('seat')) return 'seat';
    if (def.behavior === 'bed') return 'bed';
    return 'other';
  }

  /** Despawn villager entities nobody tracks (after a load / reset). */
  sweep(): void {
    for (const m of this.game.world.loaded()) {
      for (const e of [...m.entities]) {
        if (e.kind !== 'npc') continue;
        const r = this.rt.get(String(e.data.npc));
        if (!r || r.ent !== e.id) { try { this.game.world.despawn(e); } catch { /* */ } }
      }
    }
  }

  /** Forget runtime state (session end / tests). */
  reset(): void { this.rt.clear(); }
}
