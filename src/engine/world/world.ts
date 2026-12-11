/**
 * The authoritative world model (IWorld). Every mutation becomes a WorldOp that goes through ONE path (`applyOp`),
 * then notifies `onOp` (authority-produced ops, for replication) and `onChange` (all clients).
 */
import type { Dir, Json, Rect, TilePos, Unsub, Vec2 } from '@/core/types';
import { TILE } from '@/core/types';
import type { Game } from '@/core/game';
import type { IPlayer } from '@/core/player';
import type { IRenderer } from '@/core/render';
import type { MapDef, ObjectDef, TerrainDef } from '@/core/schema/world';
import type { ItemDef, ToolKind } from '@/core/schema/item';
import type {
  Entity, EntityKind, IMap, IWorld, MapSnapshot, ObjectBehavior, PathOpts, UseCtx, UseHandler, Warp, WorldObject, WorldOp,
  WorldTransition,
} from '@/core/world';
import { TerrainTable } from './terrain';
import { WorldMap, type WObj } from './map';
import { Builder, mapSeed } from './builder';
import { cloneJson, freeze, mergePatch } from './journal';
import { WEnt, entFromJson, entToJson, initToJson, type SpawnInit } from './entities';
import { moveEntity } from './collision';
import { findPath as astar, findRoute as bfsRoute } from './pathfind';
import { Dispatcher } from './dispatch';
import { ProtectedError } from './protect';
import { isHiddenEntity } from './entities';
import { buildSkeleton, skeletonCost, type RouteSkeleton } from './routes';
import { applySnapshot, captureBaseline, restoreMap, saveMap, snapshotMap, type MapSave } from './persist';
import './events';

export interface WorldSave { v: 1; seed: number; nextEntity: number; maps: Record<string, MapSave> }
/** `world.addSpeedModifier` factor at a feet point (1 = neutral). */
export type SpeedModifier = (mapId: string, x: number, y: number) => number;
type DrawHook = { fn: (map: IMap, r: IRenderer, visible: Rect) => void; order: number; seq: number };

/** Seconds between coarse simulation steps on maps without players. */
export const COARSE_STEP = 0.5;

export class World implements IWorld {
  readonly terrain: TerrainTable;
  private readonly maps = new Map<string, WorldMap>();
  private readonly ents = new Map<number, WEnt>();
  private readonly pending = new Map<string, MapSave>();
  private readonly probes = new Map<string, Warp[] | null>();
  private readonly skeletons = new Map<string, RouteSkeleton | null>();
  private readonly keepAlive = new Map<string, Set<string>>();
  /** Seconds since each loaded map last had players / activity (idle unloading). */
  private readonly idleFor = new Map<string, number>();
  private autoUnload: number | null = null;
  private autoUnloadClock = 0;
  private readonly coarse = new Map<string, number>();
  private readonly changeFns = new Set<(op: WorldOp) => void>();
  private readonly opFns = new Set<(op: WorldOp) => void>();
  private readonly hooks: DrawHook[] = [];
  private readonly behaviorMap = new Map<string, ObjectBehavior>();
  private readonly kindMap = new Map<string, EntityKind>();
  private readonly defCache = new Map<string, { src: ObjectDef | undefined; def: ObjectDef }>();
  private readonly dispatcher: Dispatcher;
  private nextEntity = 1;
  private _seed: number | undefined;
  private currentId: string | null = null;
  private localOverride: Entity | null | undefined = undefined;
  private transition: WorldTransition | null = null;
  private hookSeq = 0;
  private warned = new Set<string>();
  /** Explicit save opt-in/out of template instances (`setPersistent`). */
  private readonly persistIds = new Map<string, boolean>();
  private readonly speedMods: { fn: SpeedModifier; seq: number }[] = [];

  /** Bumps when behaviours are (re)registered: per-map hook lists rebuild. */
  private behaviorGen = 0;
  private readonly hookLists = new WeakMap<WorldMap, { ov: number; bg: number; tick: WObj[]; day: WObj[] }>();
  private readonly simScratch: WorldMap[] = [];
  private readonly entScratch: Entity[] = [];
  readonly behaviors = {
    register: (b: ObjectBehavior): void => { this.behaviorMap.set(b.id, b); this.behaviorGen++; },
    get: (id: string): ObjectBehavior | undefined => this.behaviorMap.get(id),
  };
  readonly entityKinds = {
    register: (k: EntityKind): void => { this.kindMap.set(k.id, k); },
    get: (id: string): EntityKind | undefined => this.kindMap.get(id),
  };

  constructor(readonly game: Game) {
    this.terrain = new TerrainTable(game.content?.terrains, (...a) => this.log(...a));
    this.dispatcher = new Dispatcher((id) => this.kindMap.get(id), (type) => this.behaviorOf(type), (...a) => this.log(...a));
  }

  log(...a: unknown[]): void { try { this.game.debug?.log('world', ...a.slice(a[0] === 'world' ? 1 : 0)); } catch { /* no debug service */ } }
  private warnOnce(key: string, ...a: unknown[]): void { if (!this.warned.has(key)) { this.warned.add(key); this.log(...a); } }
  private get isAuthority(): boolean { return this.game.net?.isAuthority ?? true; }
  private assertAuthority(what: string): void {
    if (!this.isAuthority) throw new Error(`[world] ${what} is authority-only (this client is a guest)`);
  }

  // ================================================================ seed + maps
  get seed(): number {
    if (this._seed === undefined) {
      const rng = this.game.rng;
      this._seed = (rng ? Math.floor(rng.stream('world.seed').next() * 0x7fffffff) : 0x2545f491) || 1;
    }
    return this._seed;
  }
  setSeed(seed: number): void { this._seed = seed >>> 0 || 1; this.probes.clear(); this.skeletons.clear(); }

  private splitId(id: string): { defId: string; key: string } {
    const i = id.indexOf(':');
    return i < 0 ? { defId: id, key: '' } : { defId: id.slice(0, i), key: id.slice(i + 1) };
  }
  private defFor(id: string): MapDef | undefined { return this.game.content?.maps?.find(this.splitId(id).defId); }
  hasMap(id: string): boolean { return this.maps.has(id) || !!this.defFor(id); }
  loaded(): WorldMap[] { return [...this.maps.values()]; }
  /** Loaded map or undefined (never instantiates). */
  peek(id: string): WorldMap | undefined { return this.maps.get(id); }

  map(id: string, params?: Record<string, Json>): WorldMap {
    const have = this.maps.get(id);
    if (have) return have;
    const save = this.pending.get(id);
    const m = this.build(id, params ?? (save?.params as Record<string, Json> | undefined) ?? {}, mapSeed(this.seed, id));
    this.maps.set(id, m);
    if (save) {
      this.pending.delete(id);
      restoreMap(m, save);
      for (const j of save.entities ?? []) this.insertEntity(entFromJson(j));
    }
    for (const e of this.ents.values()) if (e.mapId === id) m.addEntity(e);
    this.game.events?.emit('map:loaded', { mapId: id, fromSave: !!save });
    return m;
  }

  private build(id: string, params: Record<string, Json>, seed: number): WorldMap {
    const { key } = this.splitId(id);
    let def = this.defFor(id);
    if (!def) {
      this.log(`unknown map "${id}" - using a placeholder`);
      def = { id, name: 'Missing map', kind: 'outdoor', width: 24, height: 16, build: (b) => { b.fill('grass'); b.spot('default', 12, 8); } };
    }
    const m = new WorldMap(this, id, def, key, freeze(cloneJson(params)), seed, def.width, def.height);
    try { def.build(new Builder(m, seed), { key, params: cloneJson(params), game: this.game }); }
    catch (err) { this.log(`map "${id}" build threw`, err); }
    captureBaseline(m);
    return m;
  }

  unload(id: string): void {
    this.assertAuthority('unload');
    const m = this.maps.get(id);
    if (!m) return;
    if (m.entities.some((e) => e.kind === 'player')) { this.log(`unload("${id}") refused: players are on it`); return; }
    if (this.isPersistent(id)) this.pending.set(id, this.saveOf(m));
    for (const e of [...m.entities]) this.ents.delete(e.id);
    this.maps.delete(id);
    this.coarse.delete(id);
    this.idleFor.delete(id);
    this.game.events?.emit('map:unloaded', { mapId: id });
  }

  // ================================================================ idle unloading (opt-in)
  /** Keep a map loaded for `reason` (`keep=false` releases that reason). Idle unloading never drops kept maps. */
  setKeepAlive(mapId: string, reason: string, keep = true): void {
    let s = this.keepAlive.get(mapId);
    if (keep) { if (!s) this.keepAlive.set(mapId, (s = new Set())); s.add(reason); }
    else if (s) { s.delete(reason); if (!s.size) this.keepAlive.delete(mapId); }
  }
  keepAliveReasons(mapId: string): string[] { return [...(this.keepAlive.get(mapId) ?? [])]; }

  /**
   * Why a loaded map may NOT be unloaded right now (null = eligible): template instance (their owners unload them),
   * the local view's map, players on it, a keep-alive reason, an entity whose kind simulates (walking NPCs, animals),
   * or an object whose behaviour ticks (machines). Saved deltas restore lazily on the next `map(id)`.
   */
  unloadBlocker(id: string): string | null {
    const m = this.maps.get(id);
    if (!m) return 'not loaded';
    if (m.def.template) return 'template';
    if (this.currentId === id || this.localEntity()?.mapId === id) return 'current';
    if (this.localPlayersOn(m)) return 'players';
    const keep = this.keepAlive.get(id);
    if (keep?.size) return `keep:${[...keep][0]}`;
    for (const e of m.entities) if (this.kindMap.get(e.kind)?.simulate) return `entity:${e.kind}`;
    for (const o of m.objs.values()) { const b = this.behaviorOf(o.type); if (b?.ticks && b.onTick) return `ticks:${b.id}`; }
    return null;
  }

  /** (authority) Unload every eligible map idle for at least `idleSeconds` (0 = now). Returns the unloaded ids. */
  unloadIdle(idleSeconds = 0): string[] {
    if (!this.isAuthority) return [];
    const out: string[] = [];
    for (const id of [...this.maps.keys()]) {
      if ((this.idleFor.get(id) ?? 0) < idleSeconds || this.unloadBlocker(id)) continue;
      this.unload(id);
      if (!this.maps.has(id)) out.push(id);
    }
    if (out.length) this.log(`unloaded idle maps: ${out.join(', ')}`);
    return out;
  }
  /** Opt in to automatic idle unloading (checked every 5 s on the authority); null turns it off (default). */
  setAutoUnload(idleSeconds: number | null): void { this.autoUnload = idleSeconds === null ? null : Math.max(0, idleSeconds); }

  // ================================================================ route skeletons
  /** Cached route skeleton of a map (built once from the map's static build; null for unknown maps). */
  routeSkeleton(mapId: string): RouteSkeleton | null {
    if (this.skeletons.has(mapId)) return this.skeletons.get(mapId)!;
    let sk: RouteSkeleton | null = null;
    const loaded = this.maps.get(mapId);
    if (loaded || this.defFor(mapId)) {
      const m = loaded ?? this.build(mapId, {}, mapSeed(this.seed, mapId));
      sk = buildSkeleton(m);
      if (!loaded && !this.probes.has(mapId)) this.probes.set(mapId, m.warps);
    }
    this.skeletons.set(mapId, sk);
    return sk;
  }
  /** Walking cost in tiles between two places of a map (spot names, `warp:<i>`, `warp:<toMapId>`); null = unknown. */
  routeCost(mapId: string, from: string, to: string): number | null {
    const sk = this.routeSkeleton(mapId);
    return sk ? skeletonCost(sk, from, to) : null;
  }

  // ================================================================ saved template instances
  /**
   * Is this map saved? Ordinary maps: always. Template instances (`int.coop:<bid>`, `depths:12`): when opted in with
   * `setPersistent(id)`, instantiated with `params.persistent === true`, restored from a save, or by default for
   * interiors (`int.*` templates). Opt out with `setPersistent(id, false)` / `params.persistent === false`.
   */
  isPersistent(mapId: string): boolean {
    const { defId } = this.splitId(mapId);
    const def = this.defFor(mapId);
    if (!def?.template) return true;
    const explicit = this.persistIds.get(mapId);
    if (explicit !== undefined) return explicit;
    const p = this.maps.get(mapId)?.params?.persistent ?? this.pending.get(mapId)?.params?.persistent;
    if (typeof p === 'boolean') return p;
    if (this.pending.has(mapId)) return true;
    return defId.startsWith('int.');
  }
  /** Opt a template instance in (or out) of saves: its terrain/tile data, objects and persistent entities are kept. */
  setPersistent(mapId: string, on = true): void {
    this.persistIds.set(mapId, on);
    if (!on) this.pending.delete(mapId);
  }
  private saveOf(m: WorldMap): MapSave {
    const s = saveMap(m, this.persistentOn(m.id));
    if (m.def.template) { s.template = true; s.params = cloneJson(m.params) as Record<string, Json>; }
    return s;
  }

  // ================================================================ movement speed
  /**
   * Add a walking-speed factor (every client; the controller asks for its own player's feet): `fn(mapId, x, y)`
   * returns a multiplier (1 = neutral; non-finite or negative values are ignored). Product of all modifiers ×
   * terrain speed. -> Unsub
   *   world.addSpeedModifier((mapId, x, y) => isDepthsMap(mapId) && onSlick(x, y) ? 0.6 : 1)
   */
  addSpeedModifier(fn: SpeedModifier): Unsub {
    const h = { fn, seq: this.hookSeq++ };
    this.speedMods.push(h);
    return () => { const i = this.speedMods.indexOf(h); if (i >= 0) this.speedMods.splice(i, 1); };
  }

  /** Make sure every map with saved-but-not-restored data is instantiated (before overnight steps). */
  restorePending(): void { for (const id of [...this.pending.keys()]) this.map(id); }

  // ================================================================ objects
  objectDef(type: string): ObjectDef {
    const src = this.game.content?.objects?.find(type);
    const c = this.defCache.get(type);
    if (c && c.src === src) return c.def;
    if (!src) this.warnOnce(`obj:${type}`, `unknown object type "${type}" - placeholder used`);
    const s: ObjectDef = src ?? { id: type, name: type };
    const layer = s.layer ?? 'object';
    const def: ObjectDef = freeze({
      ...s, size: s.size ?? [1, 1], layer, solid: s.solid ?? layer !== 'floor', sprite: s.sprite ?? `obj.${type}`,
      remove: s.remove ?? (s.item ? 'hand' : 'none'),
    });
    this.defCache.set(type, { src, def });
    return def;
  }
  behaviorOf(type: string): ObjectBehavior | undefined {
    const b = this.objectDef(type).behavior;
    return b ? this.behaviorMap.get(b) : undefined;
  }
  objectSolid(obj: WorldObject): boolean {
    const def = this.objectDef(obj.type);
    const b = def.behavior ? this.behaviorMap.get(def.behavior) : undefined;
    if (b?.solid) { try { return b.solid(obj, def); } catch (err) { this.warnOnce(`solid:${def.behavior}`, 'behavior.solid threw', err); } }
    return def.solid !== false;
  }

  placeObjectOn(m: WorldMap, type: string, tx: number, ty: number, state?: Record<string, Json>, by?: IPlayer): WorldObject | null {
    this.assertAuthority('placeObject');
    if (!m.canPlace(type, tx, ty)) return null;
    const uid = m.nextUid;
    this.mutate({ op: 'obj+', map: m.id, obj: { uid, type, tx, ty, state: cloneJson(state ?? {}) } });
    const obj = m.objs.get(uid)!;
    const b = this.behaviorOf(type);
    if (b?.onPlace) { try { b.onPlace(obj, this.game, by); } catch (err) { this.log(`${b.id}.onPlace threw`, err); } }
    return obj;
  }

  removeObjectOn(m: WorldMap, obj: WorldObject | number, by?: IPlayer): void {
    this.assertAuthority('removeObject');
    const o = m.objs.get(typeof obj === 'number' ? obj : obj.uid);
    if (!o) return;
    if (by && m.isProtected(o)) throw new ProtectedError();
    const b = this.behaviorOf(o.type);
    if (b?.onRemove) { try { b.onRemove(o, this.game, by); } catch (err) { this.log(`${b.id}.onRemove threw`, err); } }
    if (m.objs.has(o.uid)) this.mutate({ op: 'obj-', map: m.id, uid: o.uid });
  }

  // ================================================================ journal
  /** Journal + apply an op produced on this client. Throws on guests. */
  mutate(op: WorldOp): void {
    this.assertAuthority(`world op ${op.op}`);
    if (!this.applyOp(op)) return;
    for (const fn of [...this.opFns]) fn(op);
    this.notify(op);
  }
  /** Apply an op received from the authority (never re-emitted on onOp). */
  applyRemote(op: WorldOp): void { if (this.applyOp(op)) this.notify(op); }
  onOp(fn: (op: WorldOp) => void): Unsub { this.opFns.add(fn); return () => this.opFns.delete(fn); }
  onChange(fn: (op: WorldOp) => void): Unsub { this.changeFns.add(fn); return () => this.changeFns.delete(fn); }
  private notify(op: WorldOp): void {
    for (const fn of [...this.changeFns]) { try { fn(op); } catch (err) { this.log('onChange listener threw', err); } }
  }

  /** The single place where world state changes. Returns false if the op did not apply (e.g. map not loaded here). */
  private applyOp(op: WorldOp): boolean {
    switch (op.op) {
      case 'terrain': {
        const m = this.maps.get(op.map);
        if (!m || !m.inBounds(op.tx, op.ty)) return false;
        m.rawSetTerrain(op.tx, op.ty, this.terrain.idx(op.terrain));
        return true;
      }
      case 'tile': {
        const m = this.maps.get(op.map);
        if (!m || !m.inBounds(op.tx, op.ty)) return false;
        m.rawSetTile(op.layer, op.tx, op.ty, cloneJson(op.value));
        return true;
      }
      case 'obj+': {
        const m = this.maps.get(op.map);
        if (!m) return false;
        if (m.objs.has(op.obj.uid)) m.rawRemove(op.obj.uid);
        m.rawInsert(op.obj.uid, op.obj.type, op.obj.tx, op.obj.ty, cloneJson(op.obj.state));
        return true;
      }
      case 'obj~': {
        const o = this.maps.get(op.map)?.objs.get(op.uid);
        if (!o) return false;
        const prev = o.state;
        o.state = freeze(mergePatch(prev, op.patch));
        const m = this.maps.get(op.map)!;
        m.version++; m.walkVersion++;
        const b = this.behaviorOf(o.type);
        if (b?.onStateChange) { try { b.onStateChange(o, prev, this.game); } catch (err) { this.log(`${b.id}.onStateChange threw`, err); } }
        return true;
      }
      case 'obj-': return !!this.maps.get(op.map)?.rawRemove(op.uid);
      case 'ent+': {
        const e = entFromJson(op.ent);
        const old = this.ents.get(e.id);
        if (old) this.detach(old);
        this.insertEntity(e);
        return true;
      }
      case 'ent~': {
        const e = this.ents.get(op.id);
        if (!e) return false;
        e.data = freeze(mergePatch(e.data, op.patch));
        return true;
      }
      case 'ent-': {
        const e = this.ents.get(op.id);
        if (!e) return false;
        this.detach(e);
        return true;
      }
      case 'ent>': {
        const e = this.ents.get(op.id);
        if (!e) return false;
        this.maps.get(e.mapId)?.removeEntity(e);
        e.mapId = op.map; e.x = op.x; e.y = op.y; e.vx = 0; e.vy = 0;
        this.maps.get(op.map)?.addEntity(e);
        return true;
      }
    }
  }

  private insertEntity(e: WEnt): void {
    this.ents.set(e.id, e);
    if (e.id >= this.nextEntity) this.nextEntity = e.id + 1;
    this.maps.get(e.mapId)?.addEntity(e);
  }
  private detach(e: WEnt): void {
    this.maps.get(e.mapId)?.removeEntity(e);
    this.ents.delete(e.id);
  }

  // ================================================================ entities
  spawn(init: SpawnInit): Entity {
    this.assertAuthority('spawn');
    if (!this.maps.has(init.mapId) && this.defFor(init.mapId)) this.map(init.mapId);
    const id = this.nextEntity++;
    this.mutate({ op: 'ent+', map: init.mapId, ent: initToJson(id, init) });
    return this.ents.get(id)!;
  }
  despawn(e: Entity | number): void {
    this.assertAuthority('despawn');
    const id = typeof e === 'number' ? e : e.id;
    if (this.ents.has(id)) this.mutate({ op: 'ent-', id });
  }
  patchEntity(e: Entity | number, patch: Record<string, Json | undefined>): void {
    this.assertAuthority('patchEntity');
    const id = typeof e === 'number' ? e : e.id;
    if (!this.ents.has(id)) throw new Error(`[world] patchEntity: no entity ${id}`);
    this.mutate({ op: 'ent~', id, patch });
  }
  teleport(e: Entity, mapId: string, x: number, y: number, facing?: Dir): void {
    if (!this.maps.has(mapId) && this.defFor(mapId)) this.map(mapId);
    const op: WorldOp = { op: 'ent>', id: e.id, map: mapId, x, y };
    if (this.isAuthority) this.mutate(op);
    else if (this.kindMap.get(e.kind)?.netMove === 'owner' && e === this.localEntity()) {
      // owner-moved entity on a guest: apply locally; the net layer replicates the player's own position/map
      if (this.applyOp(op)) this.notify(op);
    } else this.assertAuthority('teleport');
    if (facing) e.facing = facing;
  }
  entity(id: number): Entity | undefined { return this.ents.get(id); }
  /** All entities (any map). */
  allEntities(): Entity[] { return [...this.ents.values()]; }
  entitiesNear(mapId: string, x: number, y: number, radius: number, kind?: string): Entity[] {
    const m = this.maps.get(mapId);
    if (m) return m.near(x, y, radius, kind);
    const r2 = radius * radius;
    return [...this.ents.values()].filter((e) => e.mapId === mapId && (!kind || e.kind === kind) && (e.x - x) ** 2 + (e.y - y) ** 2 <= r2);
  }
  move(e: Entity, dx: number, dy: number, opts?: { ignoreEntities?: boolean; flying?: boolean }): Vec2 {
    return moveEntity(this.maps.get(e.mapId), e, dx, dy, opts);
  }
  private persistentOn(mapId: string): Record<string, Json>[] {
    return [...this.ents.values()].filter((e) => e.mapId === mapId && e.persistent).map(entToJson);
  }

  // ================================================================ simulation drivers
  private localPlayersOn(m: WorldMap): boolean {
    if (m.entities.some((e) => e.kind === 'player')) return true;
    try { return (this.game.players?.onMap(m.id).length ?? 0) > 0; } catch { return false; }
  }
  /**
   * (authority) Fixed-step entity simulation: full rate on maps with players, coarse steps elsewhere. Allocation-free
   * per step (scratch arrays); maps without entities cost one check. Also drives idle-unload bookkeeping.
   */
  simulateEntities(dt: number): void {
    const maps = this.simScratch;
    maps.length = 0;
    for (const m of this.maps.values()) maps.push(m);
    for (let mi = 0; mi < maps.length; mi++) {
      const m = maps[mi]!;
      const players = this.localPlayersOn(m);
      this.idleFor.set(m.id, players ? 0 : (this.idleFor.get(m.id) ?? 0) + dt);
      if (!m.entities.length) continue;
      let step = dt;
      if (!players) {
        const acc = (this.coarse.get(m.id) ?? 0) + dt;
        if (acc < COARSE_STEP - 1e-9) { this.coarse.set(m.id, acc); continue; }
        this.coarse.set(m.id, 0);
        step = Math.min(acc, 1);
      }
      const list = this.entScratch;
      list.length = 0;
      for (const e of m.entities) list.push(e);
      let moved = false;
      for (let i = 0; i < list.length; i++) {
        const e = list[i]!;
        const k = this.kindMap.get(e.kind);
        if (!k?.simulate || !this.ents.has(e.id)) continue;
        moved = true;
        try { k.simulate(e, step, this.game); } catch (err) { this.warnOnce(`sim:${e.kind}`, `${e.kind}.simulate threw`, err); }
      }
      if (moved) m.rehashAll();
    }
    maps.length = 0;
    if (this.autoUnload !== null) {
      this.autoUnloadClock += dt;
      if (this.autoUnloadClock >= 5) { this.autoUnloadClock = 0; this.unloadIdle(this.autoUnload); }
    }
  }
  /** (all clients) Per-frame visual update of entities on the current map. */
  animateEntities(dt: number): void {
    const m = this.maps.get(this.current.id);
    if (!m) return;
    const list = this.entScratch;
    list.length = 0;
    for (const e of m.entities) list.push(e);
    for (let i = 0; i < list.length; i++) {
      const e = list[i]!;
      const k = this.kindMap.get(e.kind);
      if (k?.animate) { try { k.animate(e, dt, this.game); } catch (err) { this.warnOnce(`anim:${e.kind}`, `${e.kind}.animate threw`, err); } }
      else e.animTime += dt;
    }
    list.length = 0;
    m.rehashAll();
  }
  /** Objects of a map whose behaviour ticks / has onDayEnd (cached until objects or behaviours change). */
  private hooked(m: WorldMap): { tick: WObj[]; day: WObj[] } {
    let c = this.hookLists.get(m);
    if (c && c.ov === m.objVersion && c.bg === this.behaviorGen) return c;
    const tick: WObj[] = [], day: WObj[] = [];
    for (const o of m.objs.values()) {
      const b = this.behaviorOf(o.type);
      if (!b) continue;
      if (b.ticks && b.onTick) tick.push(o);
      if (b.onDayEnd) day.push(o);
    }
    c = { ov: m.objVersion, bg: this.behaviorGen, tick, day };
    this.hookLists.set(m, c);
    return c;
  }
  /** (authority) Overnight step for every object behaviour with onDayEnd. */
  dayEnd(): void {
    this.restorePending();
    for (const m of [...this.maps.values()]) {
      for (const o of [...this.hooked(m).day]) {
        const live = m.objs.get(o.uid);
        if (!live) continue;
        const b = this.behaviorOf(live.type);
        if (!b?.onDayEnd) continue;
        try { b.onDayEnd(live, this.game); } catch (err) { this.warnOnce(`day:${b.id}`, `${b.id}.onDayEnd threw`, err); }
      }
    }
  }
  /** (authority) 10-minute step for behaviours with `ticks: true`. */
  tick(minutes: number): void {
    for (const m of [...this.maps.values()]) {
      for (const o of [...this.hooked(m).tick]) {
        const live = m.objs.get(o.uid);
        if (!live) continue;
        const b = this.behaviorOf(live.type);
        if (!b?.ticks || !b.onTick) continue;
        try { b.onTick(live, this.game, minutes); } catch (err) { this.warnOnce(`tick:${b.id}`, `${b.id}.onTick threw`, err); }
      }
    }
  }

  // ================================================================ paths
  findPath(mapId: string, from: TilePos, to: TilePos, opts?: PathOpts): TilePos[] | null {
    const m = this.map(mapId);
    this.checkWalkKeys(m);
    return astar(m, from, to, opts);
  }

  /**
   * Passability hook (QT-E1): behaviour `solid()` may depend on state outside the map (the day's weather opens the
   * spirit-path veils, §12). Register a key function; when its value changes for a map, that map's cached A* walk grid
   * is rebuilt. The day's weather is a built-in key. Returns an unsubscribe function.
   *   world.addWalkKey((mapId) => mapId === 'cedarhush' && veilsOpen() ? 1 : 0)
   */
  addWalkKey(fn: (mapId: string) => string | number | boolean | null | undefined): () => void {
    this.walkKeyFns.push(fn);
    return () => { const i = this.walkKeyFns.indexOf(fn); if (i >= 0) this.walkKeyFns.splice(i, 1); };
  }
  private readonly walkKeyFns: ((mapId: string) => string | number | boolean | null | undefined)[] = [
    () => { try { return this.game.clock?.weather ?? ''; } catch { return ''; } },
  ];
  private readonly walkKeys = new WeakMap<WorldMap, string>();
  private checkWalkKeys(m: WorldMap): void {
    let key = '';
    for (const fn of this.walkKeyFns) { let v: unknown = ''; try { v = fn(m.id); } catch { v = ''; } key += `${String(v)}|`; }
    const prev = this.walkKeys.get(m);
    if (prev === key) return;
    this.walkKeys.set(m, key);
    if (prev !== undefined) m.walkVersion++;
  }
  /** Warps of a map without instantiating it (a throwaway build is cached). */
  warpsOf(mapId: string): readonly Warp[] | null {
    const m = this.maps.get(mapId);
    if (m) return m.warps;
    if (this.probes.has(mapId)) return this.probes.get(mapId)!;
    const ok = !!this.defFor(mapId);
    const warps = ok ? this.build(mapId, {}, mapSeed(this.seed, mapId)).warps : null;
    this.probes.set(mapId, warps);
    return warps;
  }
  findRoute(fromMap: string, toMap: string): { map: string; warp: Warp }[] | null {
    return bfsRoute(fromMap, toMap, (id) => this.warpsOf(id), (w) => {
      if (!w.requires) return true;
      try { return this.game.flags?.has(w.requires) ?? false; } catch { return false; }
    });
  }

  // ================================================================ local view + travel
  localEntity(): Entity | null {
    if (this.localOverride !== undefined) return this.localOverride;
    try { return this.game.player?.entity ?? null; } catch { return null; }
  }
  setLocalEntity(e: Entity | null): void { this.localOverride = e; }
  get current(): WorldMap {
    const e = this.localEntity();
    if (e && (this.maps.has(e.mapId) || this.defFor(e.mapId))) { this.currentId = e.mapId; return this.map(e.mapId); }
    if (!this.currentId) this.currentId = this.defaultMapId();
    return this.map(this.currentId);
  }
  private defaultMapId(): string {
    const p = this.game.debug?.params?.map;
    if (p && this.defFor(p)) return p;
    for (const id of ['farm', 'dev.sample']) if (this.defFor(id)) return id;
    return this.game.content?.maps?.all().find((d) => !d.template)?.id ?? 'void';
  }
  setTransition(fn: WorldTransition | null): void { this.transition = fn; }

  /** Resolve a travel target to a feet position (tile bottom-centre area) and facing. */
  resolveTarget(m: WorldMap, to: { spot?: string; tx?: number; ty?: number; facing?: Dir }): { x: number; y: number; facing?: Dir } {
    let tx = to.tx, ty = to.ty, facing = to.facing;
    if (to.spot) {
      const s = m.spot(to.spot);
      if (s) { tx ??= s.tx; ty ??= s.ty; facing ??= s.facing; } else this.log(`spot "${to.spot}" not found on ${m.id}`);
    }
    if (tx === undefined || ty === undefined) {
      const s = m.spot('default') ?? m.spots[0];
      tx = s?.tx ?? Math.floor(m.width / 2); ty = s?.ty ?? Math.floor(m.height / 2);
      facing ??= s?.facing;
    }
    return { x: tx * TILE + TILE / 2, y: ty * TILE + TILE - 2, facing };
  }

  async travel(mapId: string, to: { spot?: string; tx?: number; ty?: number; facing?: Dir }, opts?: { transition?: 'fade' | 'none' | 'door' }): Promise<void> {
    const from = this.currentId;
    const dest = this.map(mapId);
    const target = this.resolveTarget(dest, to);
    const swap = (): void => {
      if (from) this.game.events?.emit('map:leave', { mapId: from });
      const e = this.localEntity();
      if (e) this.teleport(e, mapId, target.x, target.y, target.facing);
      this.currentId = mapId;
      this.game.events?.emit('map:enter', { mapId, from });
    };
    const kind = opts?.transition ?? 'fade';
    if (this.transition && kind !== 'none') {
      let swapped = false;
      await this.transition(kind, () => { if (!swapped) { swapped = true; swap(); } }, { from, to: mapId });
      if (!swapped) swap();
    } else swap();
  }

  // ================================================================ dispatch
  onTool(kind: ToolKind, handler: UseHandler, priority?: number): Unsub { return this.dispatcher.onTool(kind, handler, priority); }
  onItem(match: (def: ItemDef) => boolean, handler: UseHandler, priority?: number): Unsub { return this.dispatcher.onItem(match, handler, priority); }
  onInteract(handler: UseHandler, priority?: number): Unsub { return this.dispatcher.onInteract(handler, priority); }
  private fillCtx(ctx: UseCtx, hook: 'onUse' | 'onInteract'): UseCtx {
    // interact reaches a wall piece hung on the wall tile above an empty floor tile (tools only hit the tile itself)
    const tm = ctx.map as Partial<WorldMap>;
    const object = ctx.object ?? (hook === 'onInteract' && tm.targetObjectAt ? tm.targetObjectAt(ctx.tx, ctx.ty) : ctx.map.objectAt(ctx.tx, ctx.ty));
    let entity = ctx.entity;
    if (!entity) {
      const self = ctx.player?.entity;
      // hidden entities (cutscenes) are local to a client: skip them only for that client's own requests
      const skipHidden = ctx.player?.isLocal === true;
      let best = Infinity;
      const x0 = ctx.tx * TILE, y0 = ctx.ty * TILE;
      for (const e of ctx.map.entities) {
        if (e === self || (skipHidden && isHiddenEntity(e)) || !this.kindMap.get(e.kind)?.[hook]) continue;
        const hit = (e.x + e.w / 2 > x0 && e.x - e.w / 2 < x0 + TILE && e.y > y0 && e.y - e.h < y0 + TILE) || Math.hypot(e.x - ctx.px, e.y - ctx.py) < 10;
        const d = Math.hypot(e.x - ctx.px, e.y - ctx.py);
        if (hit && d < best) { best = d; entity = e; }
      }
    }
    return { ...ctx, ...(object ? { object } : {}), ...(entity ? { entity } : {}) };
  }
  dispatchUse(ctx: UseCtx): boolean { this.assertAuthority('dispatchUse'); return this.dispatcher.use(this.fillCtx(ctx, 'onUse')); }
  dispatchInteract(ctx: UseCtx): boolean { this.assertAuthority('dispatchInteract'); return this.dispatcher.interact(this.fillCtx(ctx, 'onInteract')); }

  // ================================================================ view hooks + misc
  addDrawHook(fn: (map: IMap, r: IRenderer, visible: Rect) => void, order = 0): Unsub {
    const h: DrawHook = { fn, order, seq: this.hookSeq++ };
    this.hooks.push(h);
    this.hooks.sort((a, b) => a.order - b.order || a.seq - b.seq);
    return () => { const i = this.hooks.indexOf(h); if (i >= 0) this.hooks.splice(i, 1); };
  }
  drawHooks(): readonly DrawHook[] { return this.hooks; }
  terrainDef(id: string): TerrainDef { return this.terrain.defOf(id); }
  speedAt(mapId: string, x: number, y: number): number {
    const m = this.maps.get(mapId);
    let s = m ? m.terrainDef(Math.floor(x / TILE), Math.floor((y - 0.01) / TILE)).speed ?? 1 : 1;
    for (let i = 0; i < this.speedMods.length; i++) {
      const h = this.speedMods[i]!;
      let f = 1;
      try { f = h.fn(mapId, x, y); } catch (err) { this.warnOnce(`speed:${h.seq}`, 'speed modifier threw', err); }
      if (typeof f === 'number' && Number.isFinite(f) && f >= 0) s *= f;
    }
    return s;
  }

  // ================================================================ snapshots + saves
  snapshotMap(id: string): MapSnapshot {
    return snapshotMap(this.map(id), this.map(id).entities.map(entToJson));
  }
  hydrateMap(s: MapSnapshot): WorldMap {
    const old = this.maps.get(s.id);
    if (old) { for (const e of [...old.entities]) this.ents.delete(e.id); this.maps.delete(s.id); }
    for (const e of [...this.ents.values()]) if (e.mapId === s.id) this.ents.delete(e.id);
    const m = this.build(s.id, s.params, s.seed);
    applySnapshot(m, s);
    this.maps.set(s.id, m);
    this.pending.delete(s.id);
    for (const j of s.entities) { const e = entFromJson(j); const prev = this.ents.get(e.id); if (prev) this.detach(prev); this.insertEntity(e); }
    this.game.events?.emit('map:loaded', { mapId: s.id, fromSave: false });
    return m;
  }

  saveData(): WorldSave {
    const maps: Record<string, MapSave> = {};
    for (const [id, s] of this.pending) maps[id] = cloneJson(s);
    for (const m of this.maps.values()) if (this.isPersistent(m.id)) maps[m.id] = this.saveOf(m);
    // persistent entities parked on maps that are not loaded
    for (const e of this.ents.values()) {
      if (!e.persistent || this.maps.has(e.mapId)) continue;
      const def = this.defFor(e.mapId);
      if (!def || !this.isPersistent(e.mapId)) continue;
      const s = (maps[e.mapId] ??= { nextUid: 1 });
      (s.entities ??= []).push(entToJson(e));
    }
    // Y-04: the saved counter only has to clear the SAVED entity ids; transient ones (players, monsters) respawn on
    // load, so saving the live counter drifted it up on every save/load round trip.
    let next = 1;
    for (const id in maps) for (const j of maps[id]!.entities ?? []) next = Math.max(next, ((j.id as number) | 0) + 1);
    return { v: 1, seed: this.seed, nextEntity: next, maps };
  }

  /** Reset and load saved data (undefined = brand-new world). Maps restore lazily when next requested. */
  loadData(data: WorldSave | undefined): void {
    this.maps.clear(); this.ents.clear(); this.pending.clear(); this.probes.clear(); this.coarse.clear();
    this.skeletons.clear(); this.idleFor.clear(); this.persistIds.clear();
    this.currentId = null;
    this._seed = undefined;
    this.nextEntity = 1;
    if (!data) return;
    this._seed = data.seed;
    this.nextEntity = Math.max(1, data.nextEntity | 0);
    for (const id in data.maps ?? {}) {
      this.pending.set(id, data.maps[id]!);
      for (const j of data.maps[id]!.entities ?? []) this.nextEntity = Math.max(this.nextEntity, ((j.id as number) | 0) + 1);
    }
  }
}

/** Create the world and wire it to the game's events and save system. */
export function createWorld(game: Game): World {
  const w = new World(game);
  game.events?.onAuthority('day:end', () => w.dayEnd(), -10);
  game.events?.onAuthority('time:tick', (e) => w.tick(e.minutes));
  game.save?.registerSlice('world', {
    save: () => w.saveData() as unknown as Json,
    load: (d) => w.loadData(d as unknown as WorldSave | undefined),
  });
  return w;
}
