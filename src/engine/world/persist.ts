/**
 * Save deltas and network snapshots of map instances.
 * Saves store only what differs from the deterministic build: terrain overrides, all tile data, objects that were
 * added/changed (+ keys of build objects that are gone) and persistent entities. Build objects are identified by
 * `type@tx,ty`, which survives edits to map code better than uids.
 */
import type { Json } from '@/core/types';
import type { MapSnapshot } from '@/core/world';
import type { WorldMap } from './map';
import { cloneJson, stableJson } from './journal';

/** `builtin` (placed by MapDef.build) is stored only when true; older saves derive it from the baseline. */
export interface SavedObject { uid: number; type: string; tx: number; ty: number; state: Record<string, Json>; builtin?: true }

export interface MapSave {
  nextUid: number;
  /** Terrain overrides: palette + flat [tx, ty, paletteIndex, ...]. */
  terrain?: { ids: string[]; cells: number[] };
  tiles?: Record<string, Json[]>;
  /** Build-object keys (`type@tx,ty`) that were removed or changed. */
  removed?: string[];
  objects?: SavedObject[];
  entities?: Record<string, Json>[];
  /** Saved template instance (`int.coop:<bid>`): rebuilt from these params, then the delta is applied. */
  template?: true;
  params?: Record<string, Json>;
}

interface Baseline { grid: Uint16Array; objs: Map<string, { uid: number; state: string }> }
const baselines = new WeakMap<WorldMap, Baseline>();

const keyOf = (o: { type: string; tx: number; ty: number }): string => `${o.type}@${o.tx},${o.ty}`;

/** Remember the freshly built state of a map so saves can be expressed as a delta. */
export function captureBaseline(map: WorldMap): void {
  const objs = new Map<string, { uid: number; state: string }>();
  for (const o of map.objs.values()) objs.set(keyOf(o), { uid: o.uid, state: stableJson(o.state) });
  baselines.set(map, { grid: map.grid.slice(), objs });
}

function tilesOf(map: WorldMap): Record<string, Json[]> | undefined {
  if (!map.layers.size) return undefined;
  const out: Record<string, Json[]> = {};
  for (const [layer, l] of map.layers) {
    const flat: Json[] = [];
    for (const [i, v] of l) flat.push(i % map.width, Math.floor(i / map.width), cloneJson(v));
    out[layer] = flat;
  }
  return out;
}

function putTiles(map: WorldMap, tiles: Record<string, Json[]> | undefined): void {
  for (const layer in tiles ?? {}) {
    const flat = tiles![layer]!;
    for (let i = 0; i + 2 < flat.length; i += 3) {
      const tx = flat[i] as number, ty = flat[i + 1] as number;
      if (map.inBounds(tx, ty)) map.rawSetTile(layer, tx, ty, cloneJson(flat[i + 2]!));
    }
  }
}

type ObjLike = { uid: number; type: string; tx: number; ty: number; state: Readonly<Record<string, Json>>; builtin?: boolean };
const objJson = (o: ObjLike): SavedObject => {
  const j: SavedObject = { uid: o.uid, type: o.type, tx: o.tx, ty: o.ty, state: cloneJson(o.state) as Record<string, Json> };
  if (o.builtin) j.builtin = true;
  return j;
};

/** Was a saved/snapshotted object built by the map (no flag: same key + uid as in the fresh build)? */
function builtinOf(o: { uid: number; type: string; tx: number; ty: number; builtin?: boolean }, built: Map<string, number> | undefined): boolean {
  if (o.builtin !== undefined) return o.builtin;
  return built?.get(keyOf(o)) === o.uid;
}

export function saveMap(map: WorldMap, entities: Record<string, Json>[]): MapSave {
  const base = baselines.get(map);
  const out: MapSave = { nextUid: map.nextUid };
  const t = map.world.terrain;
  // terrain overrides
  const ids: string[] = [], pal = new Map<number, number>(), cells: number[] = [];
  for (let i = 0; i < map.grid.length; i++) {
    const v = map.grid[i]!;
    if (base && base.grid[i] === v) continue;
    let p = pal.get(v);
    if (p === undefined) { p = ids.length; ids.push(t.id(v)); pal.set(v, p); }
    cells.push(i % map.width, Math.floor(i / map.width), p);
  }
  if (cells.length) out.terrain = { ids, cells };
  const tiles = tilesOf(map);
  if (tiles) out.tiles = tiles;
  // objects
  const unchanged = new Set<string>();
  const objects: SavedObject[] = [];
  for (const o of map.objs.values()) {
    const k = keyOf(o), b = base?.objs.get(k);
    if (b && b.uid === o.uid && b.state === stableJson(o.state)) unchanged.add(k);
    else objects.push(objJson(o));
  }
  const removed = base ? [...base.objs.keys()].filter((k) => !unchanged.has(k)) : [];
  if (removed.length) out.removed = removed;
  if (objects.length) out.objects = objects;
  if (entities.length) out.entities = entities;
  return out;
}

/** Apply a MapSave onto a freshly built map (before entities are spawned). */
export function restoreMap(map: WorldMap, s: MapSave): void {
  const t = map.world.terrain;
  const base = baselines.get(map);
  const built = base ? new Map([...base.objs].map(([k, v]) => [k, v.uid])) : undefined;
  if (s.terrain) {
    const idx = s.terrain.ids.map((id) => t.idx(id));
    const c = s.terrain.cells;
    for (let i = 0; i + 2 < c.length; i += 3) {
      if (map.inBounds(c[i]!, c[i + 1]!)) map.rawSetTerrain(c[i]!, c[i + 1]!, idx[c[i + 2]!]!);
    }
  }
  putTiles(map, s.tiles);
  if (s.removed?.length) {
    const byKey = new Map<string, number>();
    for (const o of map.objs.values()) byKey.set(keyOf(o), o.uid);
    for (const k of s.removed) { const uid = byKey.get(k); if (uid !== undefined) map.rawRemove(uid); }
  }
  map.nextUid = Math.max(map.nextUid, s.nextUid);
  for (const o of s.objects ?? []) {
    // a build object that now has this uid (map code changed): give it a fresh uid
    const clash = map.objs.get(o.uid);
    if (clash) { map.rawRemove(clash.uid); map.rawInsert(map.nextUid, clash.type, clash.tx, clash.ty, cloneJson(clash.state) as Record<string, Json>, clash.builtin); }
    // anything now under the saved object's footprint loses
    const [w, h] = map.size(o.type);
    for (const other of map.objectsIn({ x: o.tx, y: o.ty, w, h })) map.rawRemove(other.uid);
    map.rawInsert(o.uid, o.type, o.tx, o.ty, cloneJson(o.state), builtinOf(o, built));
  }
}

// ---------------------------------------------------------------- snapshots (full state, for multiplayer)

export function snapshotMap(map: WorldMap, entities: Record<string, Json>[]): MapSnapshot {
  const t = map.world.terrain;
  const ids: string[] = [], pal = new Map<number, number>(), rle: number[] = [];
  let run = -1, count = 0;
  for (let i = 0; i < map.grid.length; i++) {
    const v = map.grid[i]!;
    let p = pal.get(v);
    if (p === undefined) { p = ids.length; ids.push(t.id(v)); pal.set(v, p); }
    if (p === run) count++;
    else { if (count) rle.push(run, count); run = p; count = 1; }
  }
  if (count) rle.push(run, count);
  return {
    v: 1, id: map.id, seed: map.seed, params: cloneJson(map.params) as Record<string, Json>, nextUid: map.nextUid,
    terrain: { ids, rle }, tiles: tilesOf(map) ?? {},
    objects: [...map.objs.values()].sort((a, b) => a.uid - b.uid).map(objJson), entities,
  };
}

/** Overwrite a freshly built map with a snapshot's terrain, tiles and objects (entities are handled by the world). */
export function applySnapshot(map: WorldMap, s: MapSnapshot): void {
  const t = map.world.terrain;
  const idx = s.terrain.ids.map((id) => t.idx(id));
  let i = 0;
  for (let r = 0; r + 1 < s.terrain.rle.length; r += 2) {
    const v = idx[s.terrain.rle[r]!]!, n = s.terrain.rle[r + 1]!;
    for (let k = 0; k < n && i < map.grid.length; k++) map.grid[i++] = v;
  }
  for (const layer of [...map.layers.keys()]) map.layers.delete(layer);
  putTiles(map, s.tiles);
  // builtin flags travel in the snapshot; a host without them: derive from this client's deterministic build
  const built = new Map<string, number>();
  for (const o of map.objs.values()) if (o.builtin) built.set(keyOf(o), o.uid);
  for (const uid of [...map.objs.keys()]) map.rawRemove(uid);
  for (const o of s.objects) map.rawInsert(o.uid, o.type, o.tx, o.ty, cloneJson(o.state), builtinOf(o, built));
  map.nextUid = Math.max(map.nextUid, s.nextUid);
  map.version++; map.walkVersion++;
}
