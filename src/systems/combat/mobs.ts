/**
 * The `monster` entity kind (authority simulate), monster damage intake, death (drops, xp, splits, clouds, floor
 * bookkeeping, boss victory), spawning and Depths floor population (the seam with the `depths` system).
 */
import { BOSS_SCRIPTS } from '@/content/monsters/depths_bosses';
import type { Game } from '@/core/game';
import type { IPlayer } from '@/core/player';
import type { MonsterDef } from '@/core/schema';
import type { Json } from '@/core/types';
import { TILE } from '@/core/types';
import type { Entity, EntityKind, IMap } from '@/core/world';
import { charge, chase, hop, wander } from './ai-basic';
import { burrow, haunt, ranged, swoop } from './ai-special';
import { bossBrain, checkPhase, scriptOf } from './boss';
import { isFreeTile } from './geom';
import { spawnZone } from './hazards';
import { type Brain, type Mon, flag, knock, monOf, moveBy, num, setState, str } from './monster';
import { fightersOn, fx, monstersOn, sfx, type Runtime } from './runtime';
import type { PopulateOpts } from './types';
import { monsterFamily } from '@/systems/soundscape/families';

export const BRAINS: Record<string, Brain> = { wander, chase, hop, ranged, burrow, swoop, charge, haunt, boss: bossBrain };

export function brainOf(m: Mon): Brain { return BRAINS[m.def.ai] ?? wander; }

/** Untargetable right now (burrowed, faded, roosting, dormant boss …) or dying. */
export function untargetable(rt: Runtime, e: Entity): boolean {
  const st = String(e.data.st ?? '');
  if (st === 'die' || st === 'calm') return true;
  const m = monOf(rt, e);
  if (!m) return true;
  return !!brainOf(m).hidden?.(m);
}

export function monsterKind(rt: Runtime): EntityKind {
  rt.knock = (e, dx, dy, px) => { const m = monOf(rt, e); if (m) knock(m, dx, dy, px); };
  return {
    id: 'monster',
    netMove: 'authority',
    simulate(e, dt, game) {
      const m = monOf(rt, e);
      if (!m) { game.world.despawn(e); return; }
      rt.dtLast = dt;
      const ai = m.ai;
      const brain = brainOf(m);
      if (!ai.n.__init) { ai.n.__init = 1; brain.init?.(m); }
      ai.t += dt;
      if (ai.st === 'die' || ai.st === 'calm') {
        if (ai.t >= (m.def.boss ? 2.6 : 0.55)) game.world.despawn(e);
        return;
      }
      if (ai.kb) {
        const k = Math.max(0, ai.kb.t / 0.15);
        moveBy(m, ai.kb.vx * k * dt, ai.kb.vy * k * dt);
        ai.kb.t -= dt;
        if (ai.kb.t <= 0) ai.kb = null;
      }
      // biome tempo: cooldowns between attacks run faster (telegraphs unchanged)
      if (m.pressure.tempo !== 1 && ai.cd > 0) ai.cd -= dt * (m.pressure.tempo - 1);
      if (ai.stun > 0) {
        ai.stun -= dt;
        if (ai.st !== 'attack' && ai.st !== 'active') return;
      }
      brain.tick(m, dt);
      if (ai.st !== 'attack' && ai.st !== 'active' && ai.st !== 'hidden' && ai.st !== 'faded') separate(m, dt);
      keepOutOfWalls(m);
    },
  };
}

/**
 * QD-18: a ground monster's centre never ends a step inside a wall tile (a charge / knockback / separation edge case,
 * or a spawn on a wall face): it goes back to its last good spot, or to the nearest open tile if it never had one.
 */
function keepOutOfWalls(m: Mon): void {
  const { e, ai, map } = m;
  if (m.flying || m.def.boss || m.def.ai === 'burrow' || flag(m.p, 'phaseThroughWalls')) return;
  const tx = Math.floor(e.x / TILE), ty = Math.floor((e.y - 1) / TILE);
  const inWall = !map.inBounds(tx, ty) || (map.terrainDef?.(tx, ty) as { kind?: string } | undefined)?.kind === 'wall';
  if (!inWall) { ai.n.gx = e.x; ai.n.gy = e.y; return; }
  if (ai.n.gx !== undefined && ai.n.gy !== undefined) { e.x = ai.n.gx; e.y = ai.n.gy; ai.kb = null; return; }
  for (let r = 1; r <= 3; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (isFreeTile(map, tx + dx, ty + dy)) { e.x = (tx + dx) * TILE + TILE / 2; e.y = (ty + dy) * TILE + TILE - 2; ai.kb = null; ai.n.gx = e.x; ai.n.gy = e.y; return; }
  }
}

/** Gentle push apart so packs never stack on one spot (on top of the steering separation). */
function separate(m: Mon, dt: number): void {
  const e = m.e;
  let px = 0, py = 0;
  for (const o of m.map.entities) {
    if (o === e || o.kind !== 'monster' || o.data.st === 'hidden' || o.data.st === 'die') continue;
    const min = (Math.max(o.w, 8) + Math.max(e.w, 8)) * 0.45;
    const dx = e.x - o.x, dy = e.y - o.y;
    const d = Math.hypot(dx, dy);
    if (d >= min) continue;
    // coincident (two pack-mates that charged to the same point): each picks its own direction by id
    if (d < 0.5) { const a = e.id * 2.399; px += Math.cos(a) * min; py += Math.sin(a) * min; continue; }
    px += (dx / d) * (min - d); py += (dy / d) * (min - d);
  }
  const l = Math.hypot(px, py);
  if (l < 0.01) return;
  const step = Math.min(l, 40 * dt);
  // pressed against a wall: slide sideways instead (packs must never end up stacked in a corner)
  if (moveBy(m, (px / l) * step, (py / l) * step)) moveBy(m, (-py / l) * step, (px / l) * step);
}

// ---------------------------------------------------------------------- damage

export interface DamageOpts {
  dmg: number;
  crit?: boolean;
  by?: IPlayer | null;
  fromX?: number;
  fromY?: number;
  /** Knockback px before weight. */
  kb?: number;
  stun?: boolean;
}

/** (authority) Apply damage to a monster. Returns null when it cannot be hit right now. */
export function damageMonster(rt: Runtime, e: Entity, o: DamageOpts): { dmg: number; kill: boolean } | null {
  const m = monOf(rt, e);
  if (!m || untargetable(rt, e)) return null;
  const game = rt.game;
  const ai = m.ai;
  const hp0 = Number(e.data.hp) || 0;
  const dmg = Math.max(1, Math.round(o.dmg));
  const hp = Math.max(0, hp0 - dmg);
  game.world.patchEntity(e, { hp, hs: ((e.data.hs as number) ?? 0) + 1, ld: dmg, lc: o.crit ? 1 : 0 });
  if (o.by) { ai.threat[o.by.id] = rt.time; ai.contrib[o.by.id] = true; if (!ai.tgt) ai.tgt = o.by.id; }
  brainOf(m).onHit?.(m, o.by ?? null, dmg);
  if (o.kb && o.fromX !== undefined && o.fromY !== undefined) {
    const dx = e.x - o.fromX, dy = e.y - o.fromY, d = Math.hypot(dx, dy) || 1;
    // biome poise (`stun`): deeper monsters are pushed less far, so a flurry does not shove them out of their own swing
    knock(m, dx / d, dy / d, o.kb * (1 - Math.max(0, Math.min(1, num(m.p, 'weight', 0)))) * (0.5 + 0.5 * m.pressure.stun));
  }
  if (o.stun !== false && !m.def.boss) ai.stun = Math.max(ai.stun, 0.25 * m.pressure.stun);
  if (hp <= 0) { kill(rt, m, o.by ?? null); return { dmg, kill: true }; }
  if (m.def.boss) checkPhase(m);
  return { dmg, kill: false };
}

// ---------------------------------------------------------------------- death

function kill(rt: Runtime, m: Mon, killer: IPlayer | null): void {
  const game = rt.game;
  const { e, def } = m;
  const calm = !!def.boss && flag(m.p, 'calmNotKill');
  setState(m, calm ? 'calm' : 'die', { mk: undefined, atk: undefined });
  m.ai.kb = null;
  // credit: everyone who hit it and is still on the map (shared kills count for both)
  const credited = new Set<string>(Object.keys(m.ai.contrib));
  if (killer) credited.add(killer.id);
  const onMap = new Set(fightersOn(game, e.mapId).map((p) => p.id).concat(game.players.onMap(e.mapId).map((p) => p.id)));
  const xp = Math.round(def.xp * (e.data.echo ? 0.5 : 1));
  for (const pid of credited) {
    if (!onMap.has(pid) && pid !== killer?.id) continue;
    game.events.emit('monster:slain', { player: pid, monster: def.id, mapId: e.mapId });
    if (xp > 0) game.events.emit('skill:xp', { player: pid, skill: 'combat', amount: xp, source: `monster:${def.id}` });
  }
  sfx(game, def.boss ? 'monster.die' : `monster.${monsterFamily(def)}.die`, { x: e.x, y: e.y, mapId: e.mapId, pitch: def.boss ? 0.6 : 0.9 + Math.random() * 0.3 });
  if (def.boss) { rt.victory?.(m, killer, [...credited]); return; }
  rollDrops(rt, def, e, killer);
  // prism mite: split once into smaller mites
  const into = str(m.p, 'splitInto', '');
  const gen = Number(e.data.gen ?? 0);
  if (into && gen < num(m.p, 'splitGenerations', 1)) {
    for (let i = 0; i < num(m.p, 'splitCount', 2); i++) {
      const a = (i / num(m.p, 'splitCount', 2)) * Math.PI * 2 + 0.6;
      // never into a wall / rock / water (qa-depths QD-17): fall back to where the parent stood
      let sx = e.x + Math.cos(a) * 8, sy = e.y + Math.sin(a) * 6;
      if (!isFreeTile(m.map, Math.floor(sx / TILE), Math.floor((sy - 1) / TILE))) { sx = e.x + Math.cos(a) * 2; sy = e.y; }
      const c = spawnMonster(rt, e.mapId, into, sx, sy, { awake: true, data: { gen: gen + 1 } });
      if (c) { const hp = num(m.p, 'splitHp', 18); game.world.patchEntity(c, { hp, mhp: hp }); }
    }
  }
  if (flag(m.p, 'deathCloud')) {
    spawnZone(rt, e.mapId, e.x, e.y - 4, { z: 'ash', r: num(m.p, 'cloudRadius', 32), act: 1.2, v: num(m.p, 'cloudBlind', 2), dmg: num(m.p, 'cloudDamage', 0), src: def.id });
  }
  floorKill(rt, e);
}

/** Roll a monster's drop table; items arc out of the body as world drops. */
export function rollDrops(rt: Runtime, def: Pick<MonsterDef, 'drops'>, e: Entity, killer: IPlayer | null, scale = 1): { id: string; qty: number }[] {
  const game = rt.game;
  const out: { id: string; qty: number }[] = [];
  for (const d of def.drops ?? []) {
    if (d.when && killer && !game.conditions.test(d.when, killer)) continue;
    if (!game.rng.chance(d.chance ?? 1)) continue;
    let qty = Array.isArray(d.qty) ? game.rng.int(d.qty[0], d.qty[1]) : d.qty ?? 1;
    qty = Math.max(0, Math.floor(qty * scale));
    if (qty <= 0) continue;
    out.push({ id: d.item, qty });
    dropItem(game, e.mapId, e.x, e.y - 4, d.item, qty, killer);
  }
  return out;
}

function dropItem(game: Game, mapId: string, x: number, y: number, id: string, qty: number, killer: IPlayer | null): void {
  if (!game.content.items.find(id)) { game.debug.log('combat', `drop of unknown item ${id}`); return; }
  if (game.systems.has('players')) {
    const a = game.rng.range(0, Math.PI * 2);
    const ok = game.systems.get('players').spawnDrop(mapId, x, y, { id, qty }, { scatter: true, vx: Math.cos(a) * 30, vy: Math.sin(a) * 20 });
    if (ok) return;
  }
  killer?.give(id, qty, { source: 'monster' });
}

// ---------------------------------------------------------------------- spawning

function initialState(def: MonsterDef, awake: boolean): string {
  const p = def.aiProps ?? {};
  if (def.boss || def.ai === 'boss') return 'dormant';
  if (awake) return 'idle';
  if (typeof p.disguise === 'string') return 'disguised';
  if (typeof p.dormantUntilNear === 'number') return 'dormant';
  if (p.sleeps === true) return 'sleep';
  if (p.roost === true) return 'roost';
  return 'idle';
}

export function spawnMonster(rt: Runtime, mapId: string, id: string, x: number, y: number, opts: { echo?: boolean; awake?: boolean; data?: Record<string, Json> } = {}): Entity | null {
  const game = rt.game;
  const def = game.content.monsters.find(id);
  if (!def) { game.debug.log('combat', `unknown monster ${id}`); return null; }
  const [w, h] = def.size ?? [12, 10];
  let echo = false;
  if (def.boss) {
    const flagId = BOSS_SCRIPTS[String(def.aiProps?.script ?? def.id)]?.flag;
    echo = opts.echo ?? (!!flagId && game.flags.has(flagId));
  }
  const hp = Math.max(1, Math.round(def.hp * (echo ? 0.6 : 1)));
  const data: Record<string, Json> = { m: id, hp, mhp: hp, st: initialState(def, !!opts.awake), sq: 0, hs: 0 };
  if (def.boss) { data.boss = 1; data.ph = 1; }
  if (echo) { data.echo = 1; data.dm = 0.8; }
  Object.assign(data, opts.data ?? {});
  // QD-18: never spawn a ground monster on a blocked tile (wall face, rock): nudge to the nearest open tile
  if (!def.flying && !def.boss) {
    const map = game.world.map(mapId);
    const tx = Math.floor(x / TILE), ty = Math.floor((y - 1) / TILE);
    if (!isFreeTile(map, tx, ty)) {
      search: for (let r = 1; r <= 3; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (isFreeTile(map, tx + dx, ty + dy)) { x = (tx + dx) * TILE + TILE / 2; y = (ty + dy) * TILE + TILE - 2; break search; }
      }
    }
  }
  return game.world.spawn({
    kind: 'monster', mapId, x, y, w: Math.min(w, 30), h: Math.min(h, 24), solid: false, sprite: def.sprite ?? `monster.${id}`, anim: 'idle', facing: 'down', data,
  });
}

// ---------------------------------------------------------------------- Depths floors

interface DepthsLike { spawnPoints?(mapId: string, kind?: string): unknown }

function depthsApi(game: Game): DepthsLike | null {
  try { return game.systems.has('depths') ? (game.systems as unknown as { get(id: string): DepthsLike }).get('depths') : null; } catch { return null; }
}

function toPoints(v: unknown): { x: number; y: number }[] {
  if (!Array.isArray(v)) return [];
  const out: { x: number; y: number }[] = [];
  for (const p of v) {
    if (!p || typeof p !== 'object') continue;
    const o = p as Record<string, unknown>;
    if (typeof o.x === 'number' && typeof o.y === 'number') out.push({ x: o.x, y: o.y });
    else if (typeof o.tx === 'number' && typeof o.ty === 'number') out.push({ x: o.tx * TILE + TILE / 2, y: o.ty * TILE + TILE - 2 });
  }
  return out;
}

export function floorOf(game: Game, mapId: string): number {
  const m = /^depths:(\d+)/.exec(mapId);
  if (m) return Number(m[1]);
  try { const map = game.world.map(mapId); const f = Number(map.params?.floor ?? map.key); return Number.isFinite(f) && f > 0 ? f : 0; } catch { return 0; }
}

export function biomeOf(game: Game, floor: number): { id: string; floors: [number, number]; gen?: Record<string, unknown> } | undefined {
  return game.content.biomes?.all().find((b) => floor >= b.floors[0] && floor <= b.floors[1]);
}

/** Free floor points away from arrival spots (fallback when the depths system offers no spawn points). */
function randomPoints(game: Game, map: IMap, n: number): { x: number; y: number }[] {
  const rng = game.rng;
  const avoid = map.spots.filter((s) => /from|entry|ladder|start|arrive|up/i.test(s.name)).map((s) => ({ x: s.tx * TILE + 8, y: s.ty * TILE + 8 }));
  for (const o of map.objectsOf('depths_stairs')) avoid.push({ x: o.tx * TILE + 8, y: o.ty * TILE + 8 });
  const out: { x: number; y: number }[] = [];
  for (let tries = 0; tries < n * 40 && out.length < n; tries++) {
    const tx = rng.int(1, map.width - 2), ty = rng.int(1, map.height - 2);
    if (!isFreeTile(map, tx, ty)) continue;
    const x = tx * TILE + TILE / 2, y = ty * TILE + TILE - 2;
    if (avoid.some((a) => Math.hypot(a.x - x, a.y - y) < 80)) continue;
    if (fightersOn(game, map.id).some((p) => Math.hypot(p.entity.x - x, p.entity.y - y) < 96)) continue;
    if (out.some((o) => Math.hypot(o.x - x, o.y - y) < 20)) continue;
    out.push({ x, y });
  }
  return out;
}

export function populate(rt: Runtime, mapId: string, opts: PopulateOpts = {}): Entity[] {
  const game = rt.game;
  if (rt.session.value.floors?.[mapId]) return [];
  const map = game.world.map(mapId);
  const floor = opts.floor ?? floorOf(game, mapId);
  const biome = opts.biome ? game.content.biomes?.find(opts.biome) : biomeOf(game, floor);
  const record = (budget: number, spawned: number) => rt.session.update((d) => {
    d.floors[mapId] = { budget, spawned, killed: 0, respawns: 0, cleared: false, floor, biome: biome?.id ?? '' };
  });
  const out: Entity[] = [];
  const depths = depthsApi(game);
  // the depths system knows which spawn points are still alive this descent (kills, beaten bosses): trust it
  const fromDepths = !opts.points && typeof depths?.spawnPoints === 'function';
  // boss floors: only the guardian
  if (floor > 0 && floor % 10 === 0) {
    const boss = game.content.monsters.all().find((d) => d.boss && d.spawn?.some((s) => s.floors && s.floors[0] <= floor && s.floors[1] >= floor));
    if (boss) {
      const pts = opts.points ?? toPoints(depths?.spawnPoints?.(mapId, 'boss'));
      const spot = map.spot('boss') ?? map.spot('arena');
      // no boss point from depths = already beaten this descent (a rebuilt floor): do not raise it again
      const p = pts[0] ?? (fromDepths ? null : spot ? { x: spot.tx * TILE + 8, y: spot.ty * TILE + 14 } : { x: (map.width * TILE) / 2, y: (map.height * TILE) / 2 });
      const e = p ? spawnMonster(rt, mapId, boss.id, p.x, p.y) : null;
      if (e) out.push(e);
    }
    record(0, 0);
    return out;
  }
  if (floor % 5 === 0 && !opts.force) { record(0, 0); return out; }
  const gen = (biome?.gen ?? {}) as Record<string, unknown>;
  const base = typeof gen.monsters === 'number' ? gen.monsters : 4;
  let budget = opts.budget ?? base + Math.floor((floor - (biome?.floors[0] ?? floor)) / 2);
  const pool = candidates(game, biome?.id, floor);
  let pts = opts.points ?? toPoints(depths?.spawnPoints?.(mapId, 'regular'));
  // one monster per surviving depths spawn point (a rebuilt floor keeps only its survivors, never stacked)
  if (fromDepths) budget = Math.min(budget, pts.length);
  else if (!pts.length) pts = randomPoints(game, map, budget);
  pts = game.rng.shuffle([...pts]);
  for (let i = 0; i < budget && pool.length; i++) {
    const pick = game.rng.weighted(pool, (c) => c.w);
    const p = pts[i % Math.max(1, pts.length)];
    if (!pick || !p) break;
    const jx = i >= pts.length ? game.rng.range(-10, 10) : 0;
    const e = spawnMonster(rt, mapId, pick.def.id, p.x + jx, p.y);
    if (e) out.push(e);
  }
  record(budget, out.length);
  return out;
}

function candidates(game: Game, biome: string | undefined, floor: number): { def: MonsterDef; w: number }[] {
  const out: { def: MonsterDef; w: number }[] = [];
  for (const def of game.content.monsters.all()) {
    if (def.boss) continue;
    let w = 0;
    for (const s of def.spawn ?? []) {
      if (s.biome && biome && !s.biome.includes(biome)) continue;
      if (s.biome && !biome) continue;
      if (s.floors && (floor < s.floors[0] || floor > s.floors[1])) continue;
      if (s.when && !game.conditions.test(s.when)) continue;
      w = Math.max(w, s.weight);
    }
    if (w > 0) out.push({ def, w });
  }
  return out;
}

function floorKill(rt: Runtime, e: Entity): void {
  const f = rt.session.value.floors?.[e.mapId];
  if (!f) return;
  rt.session.update((d) => { d.floors[e.mapId].killed += 1; });
  const alive = monstersOn(rt.game, e.mapId).filter((o) => o !== e && !o.data.boss);
  if (!alive.length && !f.cleared) {
    rt.session.update((d) => { d.floors[e.mapId].cleared = true; });
    rt.game.events.emit('combat:floorCleared', { mapId: e.mapId, x: e.x, y: e.y });
  }
}

/** Gentle respawns: a floor that has been thinned below half its budget slowly refills (at most budget/2 times). */
export function tickRespawns(rt: Runtime): void {
  const game = rt.game;
  const floors = rt.session.value.floors ?? {};
  for (const [mapId, f] of Object.entries(floors)) {
    if (f.budget <= 0 || f.cleared || f.respawns >= Math.ceil(f.budget / 2)) continue;
    if (!game.world.hasMap(mapId) || !fightersOn(game, mapId).length) continue;
    const alive = monstersOn(game, mapId).length;
    if (alive >= f.budget * 0.5) continue;
    rt.respawnT[mapId] = (rt.respawnT[mapId] ?? 0) + 5;
    if (rt.respawnT[mapId] < 60) continue;
    rt.respawnT[mapId] = 0;
    const map = game.world.map(mapId);
    const pool = candidates(game, f.biome, f.floor);
    const p = randomPoints(game, map, 1)[0];
    const pick = game.rng.weighted(pool, (c) => c.w);
    if (!p || !pick) continue;
    if (spawnMonster(rt, mapId, pick.def.id, p.x, p.y)) rt.session.update((d) => { d.floors[mapId].respawns += 1; });
  }
}

export function emitDeathFx(game: Game, e: Entity): void {
  try { fx(game)?.emit('poof', e.x, e.y - 4, { count: 10, mapId: e.mapId, local: true }); } catch { /* optional */ }
}

export { scriptOf };
