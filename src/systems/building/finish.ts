/**
 * Finishing Ilka's jobs (authority, overnight): new buildings, coop/barn upgrades, farmhouse tiers (with the old
 * interior's things carried over), terrace walls (rubble cleared, slumped courses relaid) and the glasshouse.
 */
import type { Game } from '@/core/game';
import type { Json } from '@/core/types';
import type { IMap, WorldObject } from '@/core/world';
import { Builder, mapSeed, WorldMap, type World } from '@/engine/world';
import type { BuildingCore } from './core';
import { FARMHOUSE_TIERS, buildingDef, objectIdOf, terraceDef } from './data';
import type { Job } from './types';

const TILE = 16;

export interface Finished { kind: Job['kind']; target: string; bid?: string; text: string }

/** (authority) Complete the current job. Returns what happened (null when there was nothing to do). */
export function finishJob(core: BuildingCore): Finished | null {
  const job = core.s.job;
  if (!job) return null;
  const game = core.game;
  let res: Finished | null = null;
  try {
    if (job.kind === 'build') res = finishBuild(core, job);
    else if (job.kind === 'upgrade') res = job.bid === 'farmhouse' ? finishFarmhouse(core, job) : finishUpgrade(core, job);
    else res = finishTerrace(core, Number(job.target.split('.')[1]));
  } catch (e) { game.debug.log('building', 'finishing failed', e); }
  core.store.update((d) => { d.job = null; });
  if (res) game.events.emit('building:built', { building: job.target });
  return res;
}

function finishBuild(core: BuildingCore, job: Job): Finished | null {
  const game = core.game;
  const def = buildingDef(game, job.target);
  if (!def) return null;
  const map = game.world.map(job.map);
  if (job.site !== undefined && map.object(job.site)) map.removeObject(job.site);
  // anything dropped on the site meanwhile is nudged off (never silently lost)
  for (let y = job.ty; y < job.ty + def.size[1]; y++) for (let x = job.tx; x < job.tx + def.size[0]; x++) {
    const o = map.objectAt(x, y);
    if (o) map.removeObject(o);
  }
  const bid = core.placeBuilding(def.id, map.id, job.tx, job.ty);
  if (!bid) return null;
  const cx = (job.tx + def.size[0] / 2) * TILE, cy = (job.ty + def.size[1]) * TILE;
  core.addBeat({ key: `built.${bid}`, kind: 'built', map: map.id, x: cx, y: cy - def.size[1] * 8, text: `Ilka finished your ${def.name}!` });
  return { kind: 'build', target: def.id, bid, text: `Ilka finished your ${def.name}!` };
}

/** Swap a building's exterior object in place, keeping its state (minus the scaffold flag). */
function swapObject(map: IMap, o: WorldObject, type: string): WorldObject | null {
  const state: Record<string, Json> = {};
  for (const [k, v] of Object.entries(o.state)) if (k !== 'upgrading') state[k] = v as Json;
  const { tx, ty } = o;
  map.removeObject(o);
  return map.placeObject(type, tx, ty, state);
}

function finishUpgrade(core: BuildingCore, job: Job): Finished | null {
  const game = core.game;
  const def = buildingDef(game, job.target);
  const rec = job.bid ? core.s.buildings[job.bid] : undefined;
  if (!def || !rec || !job.bid) return null;
  const map = game.world.map(rec.map);
  const old = map.object(rec.uid);
  const oldInterior = core.home(job.bid)?.interior;
  if (!old) return null;
  const o = swapObject(map, old, objectIdOf(def));
  if (!o) return null;
  core.store.update((d) => { const r = d.buildings[job.bid!]!; r.id = def.id; r.uid = o.uid; });
  if (oldInterior && game.world.hasMap(oldInterior)) { try { game.world.unload(oldInterior); } catch { /* someone inside */ } }
  return { kind: 'upgrade', target: def.id, bid: job.bid, text: `Your ${def.name} is ready - more room for everyone!` };
}

// ------------------------------------------------------------------------------------------------ farmhouse

export function interiorOfTier(tier: number): string { return tier <= 1 ? 'int.farmhouse' : `int.farmhouse_${tier}`; }

function finishFarmhouse(core: BuildingCore, job: Job): Finished | null {
  const game = core.game;
  const fh = core.farmhouse();
  const def = buildingDef(game, job.target);
  if (!fh || !def) return null;
  const from = interiorOfTier(fh.tier), toTier = FARMHOUSE_TIERS[def.id] ?? fh.tier + 1, to = interiorOfTier(toTier);
  const o = swapObject(fh.map, fh.obj, objectIdOf(def));
  if (!o) return null;
  if (game.content.maps.has(from) && game.content.maps.has(to)) carryOver(game, from, to);
  for (let t = 2; t <= toTier; t++) game.flags.set(`farmhouse.tier.${t}`, true);
  moveHomes(game, from, to);
  return { kind: 'upgrade', target: def.id, bid: 'farmhouse', text: `Your ${def.name.replace('Farmhouse with ', '').toLowerCase()} is finished. Home feels bigger already.` };
}

/** Object keys (`type@tx,ty`) a map's build() places, from a throwaway build (null if it cannot be probed). */
export function probeBuild(game: Game, mapId: string): Set<string> | null {
  try {
    const def = game.content.maps.find(mapId);
    const w = game.world as unknown as World;
    if (!def) return null;
    const seed = mapSeed(w.seed ?? 0, mapId);
    const m = new WorldMap(w, mapId, def, '', {}, seed, def.width, def.height);
    def.build(new Builder(m, seed), { key: '', params: {}, game });
    const out = new Set<string>();
    for (const o of m.objs.values()) out.add(`${o.type}@${o.tx},${o.ty}`);
    return out;
  } catch (e) { game.debug.log('building', `probe ${mapId} failed`, e); return null; }
}

/** A chest ObjectDef id for stashing things that do not fit. */
function chestType(game: Game): string | null {
  const defs = game.content.objects.all();
  return (defs.find((d) => d.behavior === 'chest' && d.item === 'chest') ?? defs.find((d) => d.behavior === 'chest'))?.id ?? null;
}

type Stack = { id: string; qty: number; quality?: number; meta?: Record<string, Json> };

/**
 * (authority) Carry the player's things from one interior to another:
 *  - built objects present in both at the same tile get the old state (chest contents, toggles);
 *  - player-placed objects move to the same tile when free, otherwise go into a stash chest by the entry;
 *  - contents of built containers that vanished also go to the stash.
 * Returns counts for tests.
 */
export function carryOver(game: Game, fromId: string, toId: string): { moved: number; copied: number; stashed: number } {
  const w = game.world;
  const from = w.map(fromId), to = w.map(toId);
  const base = probeBuild(game, fromId);
  const stash: Stack[] = [];
  let moved = 0, copied = 0;
  const pushItems = (items: Json | undefined) => {
    if (!Array.isArray(items)) return;
    for (const s of items) if (s && typeof s === 'object' && !Array.isArray(s) && typeof (s as Stack).id === 'string') stash.push(s as unknown as Stack);
  };
  for (const o of [...from.objectsIn({ x: 0, y: 0, w: from.width, h: from.height })]) {
    const key = `${o.type}@${o.tx},${o.ty}`;
    const def = w.objectDef(o.type);
    const built = base ? base.has(key) : !def.item;
    if (built) {
      const twin = to.objectAt(o.tx, o.ty);
      if (twin && twin.type === o.type && twin.tx === o.tx && twin.ty === o.ty) {
        if (Object.keys(o.state).length) { to.patchObject(twin, { ...(o.state as Record<string, Json>) }); copied++; }
      } else pushItems(o.state.items);
      continue;
    }
    const state = { ...(o.state as Record<string, Json>) };
    from.removeObject(o);
    if (to.canPlace(o.type, o.tx, o.ty) && to.placeObject(o.type, o.tx, o.ty, state)) { moved++; continue; }
    pushItems(state.items);
    if (def.item) stash.push({ id: def.item, qty: 1 });
  }
  if (stash.length) placeStash(game, to, stash);
  return { moved, copied, stashed: stash.length };
}

function placeStash(game: Game, map: IMap, stash: Stack[]): void {
  const type = chestType(game);
  const entry = map.spot('entry') ?? map.spot('default');
  const ex = entry?.tx ?? Math.floor(map.width / 2), ey = entry?.ty ?? Math.floor(map.height / 2);
  if (type) {
    for (let r = 1; r < 8; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const x = ex + dx, y = ey + dy;
      if (!map.inBounds(x, y) || !map.isFree(x, y) || map.warps.some((wp) => x >= wp.area.x && x < wp.area.x + wp.area.w && y >= wp.area.y && y < wp.area.y + wp.area.h)) continue;
      const slots: (Stack | null)[] = [...stash];
      while (slots.length < 36) slots.push(null);
      if (map.placeObject(type, x, y, { items: slots as unknown as Json, label: 'Moving box' })) return;
    }
  }
  game.debug.log('building', 'no room for the moving box; items dropped by the entry');
}

/** Players whose bed (home) was in the old interior now wake in the new one. */
function moveHomes(game: Game, from: string, to: string): void {
  if (!game.systems.has('players')) return;
  try {
    const st = game.state.perPlayer<{ home?: { map: string } | null }>('player', () => ({ home: null }));
    for (const p of game.players.all()) {
      const s = st.of(p);
      if (s.value.home?.map === from) s.update((d) => { d.home = { map: to, spot: 'bed' } as never; });
    }
  } catch (e) { game.debug.log('building', 'moving homes failed', e); }
}

// ------------------------------------------------------------------------------------------------ terraces

/** (authority) Rebuild terrace wall n on the real farm: flag, rubble gone, slumped courses relaid. */
export function finishTerrace(core: BuildingCore, n: number): Finished | null {
  const game = core.game;
  const t = terraceDef(n);
  if (!t) return null;
  const flag = `farm.terrace.${n}`;
  game.flags.set(flag, true);
  core.store.update((d) => { d.terraces[String(n)] = game.clock.dayIndex; });
  if (!(game as Partial<Game>).world || !game.world.hasMap('farm')) return { kind: 'terrace', target: `terrace.${n}`, text: `${t.name} - done.` };
  const map = game.world.map('farm');
  const res = restoreTerrace(game, map, n);
  const spot = map.spot(`stairs.terrace.${n}`);
  const sx = (t.stairsX + 1) * TILE, sy = (spot?.ty ?? t.wallBase + 5) * TILE;
  core.addBeat({ key: `terrace.${n}`, kind: 'terrace', map: map.id, x: sx, y: sy, to: { x: sx, y: (t.wallBase - 4) * TILE }, text: `The ${n === 2 ? 'Middle' : 'Upper'} Step is open again.` });
  game.debug.log('building', `terrace ${n}: removed ${res.removed} rubble, relaid ${res.relaid} tiles`);
  return { kind: 'terrace', target: `terrace.${n}`, text: `Ilka rebuilt the wall. The ${n === 2 ? 'Middle' : 'Upper'} Step is open!` };
}

/** Clear rubble for `farm.terrace.<n>` and relay the slumped wall rows (pure world mutation; tests call it). */
export function restoreTerrace(game: Game, map: IMap, n: number): { removed: number; relaid: number } {
  const t = terraceDef(n);
  const flag = `farm.terrace.${n}`;
  let removed = 0, relaid = 0;
  for (const o of map.objectsIn({ x: 0, y: 0, w: map.width, h: map.height })) {
    if (o.state.rubble === flag) { map.removeObject(o); removed++; }
  }
  if (!t) return { removed, relaid };
  for (const x0 of t.slumps) for (let x = x0; x < x0 + t.slumpW; x++) {
    let cap = -1;
    for (let y = t.wallBase - 6; y <= t.wallBase + 4; y++) {
      if (map.terrainAt(x, y) === 'terrace_wall' && map.terrainAt(x, y - 1) !== 'terrace_wall') { cap = y; break; }
    }
    if (cap < 0) continue;
    for (let k = 1; k <= 2; k++) {
      const y = cap + k;
      const tid = map.terrainAt(x, y);
      if (tid === 'terrace_wall' || tid === 'stairs_stone') continue;
      const o = map.objectAt(x, y);
      if (o) map.removeObject(o);
      map.setTerrain(x, y, 'terrace_wall');
      relaid++;
    }
  }
  return { removed, relaid };
}

// ------------------------------------------------------------------------------------------------ glasshouse

/** (authority) Swap the ruined glasshouse for the restored one (Loam boon). Returns true if it changed. */
export function restoreGlasshouse(core: BuildingCore): boolean {
  const game = core.game;
  if (!(game as Partial<Game>).world || !game.world.hasMap('farm') || !game.content.objects.has('build.glasshouse')) return false;
  const map = game.world.map('farm');
  const ruin = map.objectsOf('build.glasshouse_ruined')[0] ?? map.objectsIn({ x: 0, y: 0, w: map.width, h: map.height }).find((o) => o.type === 'build.glasshouse_ruined');
  if (!ruin) return false;
  const { tx, ty } = ruin;
  map.removeObject(ruin);
  const o = map.placeObject('build.glasshouse', tx, ty, {});
  if (!o) { map.placeObject('build.glasshouse_ruined', tx, ty, {}); return false; }
  // the glasshouse stands on the upper step: the Loam boon clears the way up as well (README_farm)
  if (!game.flags.has('farm.terrace.3')) finishTerrace(core, 3);
  if (!game.flags.has('farm.terrace.2')) { game.flags.set('farm.terrace.2', true); restoreTerrace(game, map, 2); core.store.update((d) => { d.terraces['2'] ??= game.clock.dayIndex; }); }
  core.addBeat({ key: 'glasshouse', kind: 'glasshouse', map: 'farm', x: (tx + 3.5) * TILE, y: (ty + 6) * TILE, to: { x: (tx + 3.5) * TILE, y: (ty + 3) * TILE }, text: 'The old glasshouse stands whole again.' });
  return true;
}
