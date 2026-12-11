/**
 * Animal entities (kind `animal`): spawned only on loaded maps from the store (the logical animal lives in the
 * `ranching` store and is simulated overnight either way), wandering their home or the fenced pasture.
 *  - authority: reconcile entities <-> store, wander AI (A* paths, fences and closed gates block them), come home at
 *    dusk through the open hatch, sleep at night in their stall; species personalities (hens peck, ducks waddle to
 *    water and paddle, goats hop, cattle graze slowly, rabbits loaf).
 *  - every client: `act` from entity data drives the anim; hearts when `pet` bumps; drawing in ./draw.ts.
 * Entity data: { aid, sp, baby, act, pet, name }.
 */
import type { Game } from '@/core/game';
import type { Dir, TilePos } from '@/core/types';
import type { Entity, IMap } from '@/core/world';
import { CURFEW, DUSK, WALKERS, type RanchCore } from './core';
import { isGrown, type AnimalRec } from './model';

const TILE = 16;

interface Persona { speed: number; idle: [number, number]; eat: number; sleepDay: number; radius: number }
export const PERSONA: Record<string, Persona> = {
  hen: { speed: 20, idle: [0.8, 2.6], eat: 0.45, sleepDay: 0, radius: 5 },
  duck: { speed: 17, idle: [1.2, 3.2], eat: 0.25, sleepDay: 0.02, radius: 7 },
  angora_rabbit: { speed: 24, idle: [2.5, 7], eat: 0.2, sleepDay: 0.25, radius: 4 },
  goat: { speed: 24, idle: [1, 3], eat: 0.3, sleepDay: 0.03, radius: 7 },
  shaggy_cow: { speed: 11, idle: [2.5, 6], eat: 0.55, sleepDay: 0.05, radius: 5 },
};
const P = (sp: string): Persona => PERSONA[sp] ?? PERSONA.hen!;

interface Ai { mode: 'idle' | 'walk' | 'eat' | 'sleep' | 'happy' | 'swim' | 'home'; t: number; path: TilePos[]; stuck: number; lx: number; ly: number; swim?: { x: number; y: number } }
const ai = (e: Entity): Ai => (e.local.ai as Ai) ?? (e.local.ai = { mode: 'idle', t: Math.random() * 2, path: [], stuck: 0, lx: e.x, ly: e.y } as Ai);

const night = (m: number): boolean => m >= 20 * 60 || m < 6 * 60;

/** Where an animal belongs right now: map id + spawn tile, or null (no entity: koi, moths, unknown home). */
export function placeOf(core: RanchCore, a: AnimalRec): { map: string; tx: number; ty: number } | null {
  if (!WALKERS.has(a.species)) return null;
  const h = core.home(a.home);
  if (!h) return null;
  if (a.out) return h.front ? { map: h.map, tx: h.front.tx, ty: h.front.ty } : null;
  if (!h.interior) return null;
  return { map: h.interior, tx: -1, ty: -1 };
}

function stallOf(core: RanchCore, map: IMap, a: AnimalRec): { tx: number; ty: number } {
  const n = core.slotOf(a) + 1;
  const s = map.spot(`stall.${n}`) ?? map.spot('entry') ?? map.spot('default');
  return s ? { tx: s.tx, ty: s.ty } : { tx: Math.floor(map.width / 2), ty: Math.floor(map.height / 2) };
}

/** (authority) Make entities match the store on every loaded map. `byAid` caches aid -> entity id. */
export function reconcile(game: Game, core: RanchCore, byAid: Map<string, number>): void {
  const w = game.world;
  const loaded = new Set(w.loaded().map((m) => m.id));
  const seen = new Set<string>();
  for (const a of core.animals()) {
    seen.add(a.id);
    const want = placeOf(core, a);
    let e = byAid.has(a.id) ? w.entity(byAid.get(a.id)!) : undefined;
    if (e && (!want || e.mapId !== want.map)) {
      // leaving outdoors -> inside (or the reverse): only when its map changed
      w.despawn(e); byAid.delete(a.id); e = undefined;
    }
    if (!want || !loaded.has(want.map)) continue;
    const def = core.def(a.species);
    const baby = !!def && !isGrown(a, def);
    if (!e) {
      const map = w.map(want.map);
      const t = want.tx >= 0 ? { tx: want.tx, ty: want.ty } : stallOf(core, map, a);
      e = w.spawn({
        kind: 'animal', mapId: want.map, x: t.tx * TILE + 8 + (want.tx >= 0 ? (Math.random() - 0.5) * 20 : 0), y: t.ty * TILE + 13 + (want.tx >= 0 ? Math.random() * 10 : 0), facing: 'down',
        sprite: `animal.${a.species}${baby ? '.baby' : ''}`, anim: 'idle', w: baby ? 8 : a.species === 'shaggy_cow' ? 14 : 10, h: 6, solid: false, persistent: false,
        data: { aid: a.id, sp: a.species, baby, act: night(game.clock.minutes) && !a.out ? 'sleep' : 'idle', pet: 0, name: a.name },
      });
      byAid.set(a.id, e.id);
    } else {
      const patch: Record<string, string | boolean | undefined> = {};
      if (e.data.baby !== baby) patch.baby = baby;
      if (e.data.name !== a.name) patch.name = a.name;
      if (Object.keys(patch).length) { w.patchEntity(e, patch); e.sprite = `animal.${a.species}${baby ? '.baby' : ''}`; }
    }
  }
  for (const [aid, id] of byAid) {
    if (seen.has(aid)) continue;
    const e = w.entity(id);
    if (e) w.despawn(e);
    byAid.delete(aid);
  }
  // strays (e.g. after a reload) that the cache does not know
  for (const m of w.loaded()) for (const e of m.entities) {
    if (e.kind !== 'animal') continue;
    const aid = e.data.aid as string;
    if (byAid.get(aid) !== e.id) { if (!core.animal(aid) || byAid.has(aid)) w.despawn(e); else byAid.set(aid, e.id); }
  }
}

function setAct(game: Game, e: Entity, act: string): void { if (e.data.act !== act) game.world.patchEntity(e, { act }); }

function face(e: Entity, dx: number, dy: number): void {
  if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) return;
  const d: Dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
  e.facing = d;
}

const rand = (a: number, b: number): number => a + Math.random() * (b - a);

/** Random walkable target near `from` (within `r` tiles), staying within `leash` tiles of `home` when given. */
function pickTarget(map: IMap, from: TilePos, r: number, home: TilePos | null, leash: number, prefer?: (tx: number, ty: number) => boolean): TilePos | null {
  let best: TilePos | null = null;
  for (let i = 0; i < 14; i++) {
    const tx = from.tx + Math.round(rand(-r, r)), ty = from.ty + Math.round(rand(-r, r));
    if (!map.inBounds(tx, ty) || !map.isFree(tx, ty) || map.isWater(tx, ty)) continue;
    if (home && Math.abs(tx - home.tx) + Math.abs(ty - home.ty) > leash) continue;
    if (map.warps.some((w) => tx >= w.area.x && tx < w.area.x + w.area.w && ty >= w.area.y && ty < w.area.y + w.area.h)) continue;
    best = { tx, ty };
    if (!prefer || prefer(tx, ty)) return best;
  }
  return best;
}

const waterNear = (map: IMap, tx: number, ty: number): boolean => map.isWater(tx + 1, ty) || map.isWater(tx - 1, ty) || map.isWater(tx, ty + 1) || map.isWater(tx, ty - 1);

/** (authority) Per-entity step. */
export function simulateAnimal(game: Game, core: RanchCore, e: Entity, dt: number): void {
  const a = core.animal(e.data.aid as string);
  if (!a) return;
  const s = ai(e);
  const per = P(a.species);
  const map = game.world.map(e.mapId);
  const m = game.clock.minutes;
  const h = core.home(a.home);
  const outdoors = !!h && e.mapId === h.map;
  s.t -= dt;

  // dusk: head for the door when the hatch is open
  if (outdoors && h?.front && core.hatchOpen(h.bid) && m >= DUSK && s.mode !== 'home') { s.mode = 'home'; s.path = []; s.t = 0; }
  if (s.mode === 'home' && h?.front) {
    const gx = h.front.tx * TILE + 8, gy = h.front.ty * TILE + 12;
    if (Math.hypot(gx - e.x, gy - e.y) < 10 || m >= CURFEW) { core.comeHome(a.id); return; }
    if (!s.path.length && s.t <= 0) {
      s.path = game.world.findPath(e.mapId, tileOf(e), h.front, { maxSteps: 1500 }) ?? [];
      s.t = s.path.length ? 0 : 1.5;
      if (!s.path.length) { e.x += Math.sign(gx - e.x) * Math.min(Math.abs(gx - e.x), per.speed * dt); e.y += Math.sign(gy - e.y) * Math.min(Math.abs(gy - e.y), per.speed * dt); }
    }
    walk(game, e, s, per.speed * 1.2, dt);
    return;
  }

  // night indoors: back to the stall and sleep
  if (!outdoors && night(m)) {
    const st = stallOf(core, map, a);
    const gx = st.tx * TILE + 8, gy = st.ty * TILE + 13;
    if (Math.hypot(gx - e.x, gy - e.y) > 6) {
      if (!s.path.length && s.t <= 0) { s.path = game.world.findPath(e.mapId, tileOf(e), st, { maxSteps: 600 }) ?? []; s.t = 2; }
      s.mode = 'walk';
      if (!walk(game, e, s, per.speed, dt)) { e.x = gx; e.y = gy; }
      return;
    }
    s.mode = 'sleep'; setAct(game, e, 'sleep'); e.vx = 0; e.vy = 0; e.facing = 'down';
    return;
  }

  switch (s.mode) {
    case 'walk':
      if (!walk(game, e, s, per.speed, dt)) { s.mode = 'idle'; s.t = rand(...per.idle); }
      return;
    case 'swim': {
      const sw = s.swim!;
      e.x += (sw.x - e.x) * Math.min(1, dt * 1.5); e.y += (sw.y - e.y) * Math.min(1, dt * 1.5);
      setAct(game, e, 'swim');
      if (s.t <= 0) { s.mode = 'walk'; s.path = s.swim ? [{ tx: Math.floor(s.lx / TILE), ty: Math.floor((s.ly - 1) / TILE) }] : []; s.swim = undefined; }
      return;
    }
    case 'happy':
      setAct(game, e, 'happy');
      if (s.t <= 0) { s.mode = 'idle'; s.t = rand(0.5, 1.5); }
      return;
    case 'eat':
    case 'sleep':
      if (s.t <= 0) { s.mode = 'idle'; s.t = rand(...per.idle); }
      return;
    default: break;
  }
  // idle -> decide
  setAct(game, e, 'idle');
  e.vx = 0; e.vy = 0;
  if (s.t > 0) return;
  const r = Math.random();
  if (r < per.eat) { s.mode = 'eat'; s.t = rand(1.2, a.species === 'shaggy_cow' ? 5 : 2.6); setAct(game, e, 'eat'); return; }
  if (r < per.eat + per.sleepDay) { s.mode = 'sleep'; s.t = rand(4, 10); setAct(game, e, 'sleep'); return; }
  const from = tileOf(e);
  // ducks paddle: hop into adjacent water now and then
  if (a.species === 'duck' && outdoors && waterNear(map, from.tx, from.ty) && Math.random() < 0.6) {
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => map.isWater(from.tx + dx!, from.ty + dy!));
    const [dx, dy] = dirs[Math.floor(Math.random() * dirs.length)]!;
    s.mode = 'swim'; s.t = rand(3, 7); s.lx = e.x; s.ly = e.y;
    s.swim = { x: (from.tx + dx!) * TILE + 8 + rand(-4, 4), y: (from.ty + dy!) * TILE + 12 + rand(-3, 2) };
    face(e, dx!, dy!);
    return;
  }
  const leash = outdoors && h?.front ? 12 : 99;
  const prefer = a.species === 'duck' && outdoors ? (tx: number, ty: number) => waterNear(map, tx, ty) : undefined;
  const target = pickTarget(map, from, a.species === 'duck' && outdoors ? 9 : per.radius, outdoors && h?.front ? h.front : null, leash, prefer);
  if (!target) { s.t = rand(...per.idle); return; }
  const path = game.world.findPath(e.mapId, from, target, { maxSteps: 500 });
  if (!path || !path.length) { s.t = rand(0.5, 1.5); return; }
  s.path = path; s.mode = 'walk'; s.stuck = 0;
}

/** Follow `s.path`; returns false when done or stuck. */
function walk(game: Game, e: Entity, s: Ai, speed: number, dt: number): boolean {
  const next = s.path[0];
  if (!next) { e.vx = 0; e.vy = 0; return false; }
  const gx = next.tx * TILE + 8, gy = next.ty * TILE + 13;
  const dx = gx - e.x, dy = gy - e.y, d = Math.hypot(dx, dy);
  if (d < 2) { s.path.shift(); return s.path.length > 0; }
  const step = Math.min(d, speed * dt);
  const mx = (dx / d) * step, my = (dy / d) * step;
  const moved = game.world.move(e, mx, my, { ignoreEntities: true });
  e.vx = mx / Math.max(dt, 1e-4); e.vy = my / Math.max(dt, 1e-4);
  face(e, mx, my);
  setAct(game, e, 'walk');
  if (Math.hypot(moved.x, moved.y) < step * 0.2) { s.stuck += dt; if (s.stuck > 1) { s.path = []; s.stuck = 0; return false; } } else s.stuck = 0;
  return true;
}

export const tileOf = (e: Entity): TilePos => ({ tx: Math.floor(e.x / TILE), ty: Math.floor((e.y - 1) / TILE) });

/** (authority) Make a petted entity do its happy hop. */
export function cheer(e: Entity): void { const s = ai(e); s.mode = 'happy'; s.t = 1.3; s.path = []; }
