/** A live map instance: terrain grid, sparse tile layers, object occupancy, static features and an entity spatial hash. */
import { TILE, type Json, type Rect } from '@/core/types';
import type { MapDef, ObjectDef, TerrainDef } from '@/core/schema/world';
import type { Decor, Entity, IMap, MapLight, Spot, Warp, WorldObject, Zone } from '@/core/world';
import type { IPlayer } from '@/core/player';
import type { World } from './world';
import { freeze } from './journal';
import { ProtectedError, isProtectedObject } from './protect';

/** Concrete placed object. `state` is replaced (never mutated) on patch, so references stay valid. */
export class WObj implements WorldObject {
  constructor(
    public readonly uid: number,
    public readonly type: string,
    public readonly mapId: string,
    public readonly tx: number,
    public readonly ty: number,
    public state: Readonly<Record<string, Json>>,
    /** Placed by `MapDef.build` (saved + replicated; see protect.ts). */
    public readonly builtin = false,
  ) {}
}

const CELL = 64; // spatial hash cell size in px

export class WorldMap implements IMap {
  readonly width: number;
  readonly height: number;
  /** Terrain indices into the world's TerrainTable. */
  readonly grid: Uint16Array;
  /** uid of the object covering each tile (0 = none). */
  readonly occ: Int32Array;
  readonly objs = new Map<number, WObj>();
  readonly layers = new Map<string, Map<number, Json>>();
  readonly warps: Warp[] = [];
  readonly zones: Zone[] = [];
  readonly spots: Spot[] = [];
  readonly lights: MapLight[] = [];
  readonly decor: Decor[] = [];
  readonly entities: Entity[] = [];
  nextUid = 1;
  /** Bumps on every change; `walkVersion` only on changes that can affect walkability. */
  version = 0;
  walkVersion = 0;
  /** Bumps only when objects are inserted / removed (per-map behaviour lists cache on it). */
  objVersion = 0;
  private readonly cells = new Map<number, Entity[]>();
  private readonly cellOf = new Map<number, number>();

  constructor(
    readonly world: World,
    readonly id: string,
    readonly def: MapDef,
    readonly key: string,
    readonly params: Readonly<Record<string, Json>>,
    readonly seed: number,
    width: number,
    height: number,
  ) {
    this.width = Math.max(1, width | 0);
    this.height = Math.max(1, height | 0);
    this.grid = new Uint16Array(this.width * this.height);
    this.occ = new Int32Array(this.width * this.height);
  }

  // ------------------------------------------------------------ terrain
  inBounds(tx: number, ty: number): boolean { return tx >= 0 && ty >= 0 && tx < this.width && ty < this.height; }
  terrainAt(tx: number, ty: number): string {
    return this.inBounds(tx, ty) ? this.world.terrain.id(this.grid[ty * this.width + tx]!) : 'void';
  }
  terrainDef(tx: number, ty: number): TerrainDef {
    return this.world.terrain.def(this.inBounds(tx, ty) ? this.grid[ty * this.width + tx]! : 0);
  }
  setTerrain(tx: number, ty: number, terrain: string): void {
    if (!this.inBounds(tx, ty)) return;
    this.world.mutate({ op: 'terrain', map: this.id, tx, ty, terrain });
  }

  // ------------------------------------------------------------ tile data
  getTile<T = Json>(layer: string, tx: number, ty: number): T | undefined {
    return this.layers.get(layer)?.get(ty * this.width + tx) as T | undefined;
  }
  setTile(layer: string, tx: number, ty: number, value: Json | undefined): void {
    if (!this.inBounds(tx, ty)) return;
    this.world.mutate({ op: 'tile', map: this.id, layer, tx, ty, value });
  }
  *tiles<T = Json>(layer: string): Iterable<{ tx: number; ty: number; value: T }> {
    const l = this.layers.get(layer);
    if (!l) return;
    for (const [i, value] of [...l]) yield { tx: i % this.width, ty: Math.floor(i / this.width), value: value as T };
  }

  // ------------------------------------------------------------ objects
  objectAt(tx: number, ty: number): WorldObject | undefined {
    if (!this.inBounds(tx, ty)) return undefined;
    const uid = this.occ[ty * this.width + tx]!;
    return uid ? this.objs.get(uid) : undefined;
  }
  object(uid: number): WorldObject | undefined { return this.objs.get(uid); }
  objectsIn(area: Rect): WorldObject[] {
    const out: WorldObject[] = [];
    const x0 = Math.max(0, area.x), y0 = Math.max(0, area.y);
    const x1 = Math.min(this.width, area.x + area.w), y1 = Math.min(this.height, area.y + area.h);
    if ((x1 - x0) * (y1 - y0) > this.objs.size * 4) {
      for (const o of this.objs.values()) {
        const [w, h] = this.size(o.type);
        if (o.tx < x1 && o.tx + w > x0 && o.ty < y1 && o.ty + h > y0) out.push(o);
      }
      return out;
    }
    const seen = new Set<number>();
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const uid = this.occ[y * this.width + x]!;
      if (uid && !seen.has(uid)) { seen.add(uid); out.push(this.objs.get(uid)!); }
    }
    return out;
  }
  objectsOf(typeOrBehavior: string): WorldObject[] {
    const out: WorldObject[] = [];
    for (const o of this.objs.values()) {
      if (o.type === typeOrBehavior || this.world.objectDef(o.type).behavior === typeOrBehavior) out.push(o);
    }
    return out;
  }
  canPlace(type: string, tx: number, ty: number): boolean { return this.fits(this.world.objectDef(type), tx, ty, true); }
  placeObject(type: string, tx: number, ty: number, state?: Record<string, Json>, by?: IPlayer): WorldObject | null {
    return this.world.placeObjectOn(this, type, tx, ty, state, by);
  }
  patchObject(obj: WorldObject | number, patch: Record<string, Json | undefined>): void {
    const uid = typeof obj === 'number' ? obj : obj.uid;
    if (!this.objs.has(uid)) throw new Error(`[world] patchObject: no object ${uid} on ${this.id}`);
    this.world.mutate({ op: 'obj~', map: this.id, uid, patch });
  }
  /**
   * (authority) Remove an object. With a player `by`, a protected object (see `isProtected`) is refused with a
   * `ProtectedError` (an ActionError, code 'protected') BEFORE `onRemove` runs - so pickup code that removes first and
   * gives second cannot duplicate items. Systems removing on their own behalf (no `by`) are never refused.
   */
  removeObject(obj: WorldObject | number, by?: IPlayer): void { this.world.removeObjectOn(this, obj, by); }

  /**
   * Map-built fixtures players may not pick up, push or destroy (ARCHITECTURE §12): `state.fixed` / `state.protected`
   * always; otherwise objects placed by `MapDef.build` unless harvestable by nature (behaviours node/tree/forage/crop,
   * or ObjectDef tag 'harvestable') or carrying `state.loose`. Player-placed objects are never protected by default.
   */
  isProtected(obj: WorldObject | number): boolean {
    const o = typeof obj === 'number' ? this.objs.get(obj) : obj;
    return !!o && isProtectedObject(o, this.world.objectDef(o.type));
  }
  /** Whether `player` may remove (pick up / destroy) this object. Same rule for every co-op player. */
  canPlayerRemove(obj: WorldObject | number, _player?: IPlayer | null): boolean {
    const o = typeof obj === 'number' ? this.objs.get(obj) : obj;
    return !!o && !this.isProtected(o);
  }
  /** Throw the standard `ProtectedError` if `player` may not remove `obj` (for action handlers that check first). */
  assertRemovable(obj: WorldObject | number, player?: IPlayer | null): void {
    if (!this.canPlayerRemove(obj, player)) throw new ProtectedError();
  }

  /**
   * The object an interaction aimed at (tx, ty) reaches: the object on the tile, else a wall piece (tag 'wall') hung
   * on the wall tile directly above - wall pieces are used from the floor in front of them.
   */
  targetObjectAt(tx: number, ty: number): WorldObject | undefined {
    const o = this.objectAt(tx, ty);
    if (o) return o;
    const up = this.objectAt(tx, ty - 1);
    if (up && this.world.terrain.wall[this.grid[(ty - 1) * this.width + tx]!] && this.world.objectDef(up.type).tags?.includes('wall')) return up;
    return undefined;
  }

  /** Footprint size of an object type. */
  size(type: string): [number, number] { return this.world.objectDef(type).size ?? [1, 1]; }

  /**
   * Placement rules: in bounds, unoccupied, terrain buildable. Tags: 'water' = on water tiles only, 'on_water' = on
   * water tiles 4-adjacent to land (traps, jetties), 'anywhere' = any non-void tile, 'wall' = also on the LOWER face
   * row of a wall (wall tile with walkable non-wall floor directly below; every footprint tile on wall).
   */
  fits(def: ObjectDef, tx: number, ty: number, checkEntities: boolean): boolean {
    const [w, h] = def.size ?? [1, 1];
    const t = this.world.terrain;
    const tags = def.tags;
    const onWater = tags?.includes('water') ?? false;
    const onWaterEdge = tags?.includes('on_water') ?? false;
    const anywhere = tags?.includes('anywhere') ?? false;
    if (tags?.includes('wall') && this.onWallFace(tx, ty, w, h)) return true;
    for (let y = ty; y < ty + h; y++) for (let x = tx; x < tx + w; x++) {
      if (!this.inBounds(x, y)) return false;
      const i = y * this.width + x;
      if (this.occ[i]) return false;
      const ti = this.grid[i]!;
      if (anywhere) { if (ti === 0) return false; continue; }
      if (onWaterEdge) { if (!t.water[ti] || !this.besideLand(x, y)) return false; continue; }
      if (onWater ? !t.water[ti] : !t.buildable[ti] || t.solid[ti]) return false;
    }
    if (checkEntities && (def.solid ?? true)) {
      const x0 = tx * TILE, y0 = ty * TILE, x1 = (tx + w) * TILE, y1 = (ty + h) * TILE;
      for (const e of this.entities) {
        if (!e.solid && e.kind !== 'player') continue;
        if (e.x + e.w / 2 > x0 && e.x - e.w / 2 < x1 && e.y > y0 && e.y - e.h < y1) return false;
      }
    }
    return true;
  }

  /** Footprint entirely on free wall tiles whose bottom row faces walkable floor (wall pieces). */
  private onWallFace(tx: number, ty: number, w: number, h: number): boolean {
    const t = this.world.terrain;
    for (let y = ty; y < ty + h; y++) for (let x = tx; x < tx + w; x++) {
      if (!this.inBounds(x, y)) return false;
      const i = y * this.width + x;
      if (this.occ[i] || !t.wall[this.grid[i]!]) return false;
    }
    const fy = ty + h;
    if (fy >= this.height) return false;
    for (let x = tx; x < tx + w; x++) {
      const fi = this.grid[fy * this.width + x]!;
      if (t.wall[fi] || t.solid[fi] || fi === 0) return false;
    }
    return true;
  }
  /** A water tile with a non-water, non-void tile N/E/S/W of it. */
  private besideLand(x: number, y: number): boolean {
    const t = this.world.terrain;
    const land = (xx: number, yy: number): boolean => {
      if (!this.inBounds(xx, yy)) return false;
      const ti = this.grid[yy * this.width + xx]!;
      return ti !== 0 && !t.water[ti];
    };
    return land(x, y - 1) || land(x + 1, y) || land(x, y + 1) || land(x - 1, y);
  }

  // ------------------------------------------------------------ collision queries
  objectSolid(obj: WorldObject): boolean { return this.world.objectSolid(obj); }
  isSolid(tx: number, ty: number): boolean {
    if (!this.inBounds(tx, ty)) return true;
    const i = ty * this.width + tx;
    if (this.world.terrain.solid[this.grid[i]!]) return true;
    const uid = this.occ[i]!;
    return uid !== 0 && this.world.objectSolid(this.objs.get(uid)!);
  }
  isWater(tx: number, ty: number): boolean {
    return this.inBounds(tx, ty) && this.world.terrain.water[this.grid[ty * this.width + tx]!] === 1;
  }
  isFree(tx: number, ty: number): boolean { return !this.isSolid(tx, ty); }

  // ------------------------------------------------------------ static features
  spot(name: string): Spot | undefined { return this.spots.find((s) => s.name === name); }
  zone(id: string): Zone | undefined { return this.zones.find((z) => z.id === id); }
  zonesAt(tx: number, ty: number): Zone[] {
    return this.zones.filter((z) => tx >= z.area.x && ty >= z.area.y && tx < z.area.x + z.area.w && ty < z.area.y + z.area.h);
  }

  // ------------------------------------------------------------ raw state changes (no journaling; used by applyOp/builder)
  rawSetTerrain(tx: number, ty: number, idx: number): void {
    this.grid[ty * this.width + tx] = idx;
    this.version++; this.walkVersion++;
  }
  rawSetTile(layer: string, tx: number, ty: number, value: Json | undefined): void {
    let l = this.layers.get(layer);
    const i = ty * this.width + tx;
    if (value === undefined) { l?.delete(i); if (l && l.size === 0) this.layers.delete(layer); }
    else { if (!l) this.layers.set(layer, (l = new Map())); l.set(i, freeze(value)); }
    this.version++;
  }
  rawInsert(uid: number, type: string, tx: number, ty: number, state: Record<string, Json>, builtin = false): WObj {
    const [w, h] = this.size(type);
    const o = new WObj(uid, type, this.id, tx, ty, freeze(state), builtin);
    this.objs.set(uid, o);
    for (let y = ty; y < ty + h; y++) for (let x = tx; x < tx + w; x++) {
      if (this.inBounds(x, y)) this.occ[y * this.width + x] = uid;
    }
    if (uid >= this.nextUid) this.nextUid = uid + 1;
    this.version++; this.walkVersion++; this.objVersion++;
    return o;
  }
  rawRemove(uid: number): WObj | undefined {
    const o = this.objs.get(uid);
    if (!o) return undefined;
    const [w, h] = this.size(o.type);
    for (let y = o.ty; y < o.ty + h; y++) for (let x = o.tx; x < o.tx + w; x++) {
      if (this.inBounds(x, y) && this.occ[y * this.width + x] === uid) this.occ[y * this.width + x] = 0;
    }
    this.objs.delete(uid);
    this.version++; this.walkVersion++; this.objVersion++;
    return o;
  }

  // ------------------------------------------------------------ entity membership + spatial hash
  addEntity(e: Entity): void { if (!this.entities.includes(e)) { this.entities.push(e); this.rehash(e); } }
  removeEntity(e: Entity): void {
    const i = this.entities.indexOf(e);
    if (i >= 0) this.entities.splice(i, 1);
    const k = this.cellOf.get(e.id);
    if (k !== undefined) { this.unbucket(e, k); this.cellOf.delete(e.id); }
  }
  private cellKey(x: number, y: number): number {
    const cx = Math.max(0, Math.min(4095, Math.floor(x / CELL) + 8)), cy = Math.max(0, Math.min(4095, Math.floor(y / CELL) + 8));
    return cy * 4096 + cx;
  }
  private unbucket(e: Entity, k: number): void {
    const b = this.cells.get(k);
    if (!b) return;
    const i = b.indexOf(e);
    if (i >= 0) b.splice(i, 1);
    if (b.length === 0) this.cells.delete(k);
  }
  /** Re-bucket an entity after it moved. */
  rehash(e: Entity): void {
    const k = this.cellKey(e.x, e.y), old = this.cellOf.get(e.id);
    if (old === k) return;
    if (old !== undefined) this.unbucket(e, old);
    let b = this.cells.get(k);
    if (!b) this.cells.set(k, (b = []));
    b.push(e);
    this.cellOf.set(e.id, k);
  }
  rehashAll(): void { for (const e of this.entities) this.rehash(e); }
  /** Entities whose feet lie within radius of (x, y). Tolerates entities that moved up to one cell since the last rehash. */
  near(x: number, y: number, radius: number, kind?: string, out: Entity[] = []): Entity[] {
    const r = radius + CELL;
    const r2 = radius * radius;
    const cx0 = Math.floor((x - r) / CELL), cx1 = Math.floor((x + r) / CELL);
    const cy0 = Math.floor((y - r) / CELL), cy1 = Math.floor((y + r) / CELL);
    if ((cx1 - cx0 + 1) * (cy1 - cy0 + 1) > this.entities.length) {
      for (const e of this.entities) if ((!kind || e.kind === kind) && (e.x - x) ** 2 + (e.y - y) ** 2 <= r2) out.push(e);
      return out;
    }
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
      const b = this.cells.get(this.cellKey(cx * CELL, cy * CELL));
      if (!b) continue;
      for (const e of b) if ((!kind || e.kind === kind) && (e.x - x) ** 2 + (e.y - y) ** 2 <= r2) out.push(e);
    }
    return out;
  }
}
