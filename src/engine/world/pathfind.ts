/** A* over a map's tiles (8-neighbour, no corner cutting) and BFS routing across maps through warps. */
import { TILE, type TilePos } from '@/core/types';
import type { PathOpts, Warp } from '@/core/world';
import type { WorldMap } from './map';

const SQRT2 = Math.SQRT2;
const DEFAULT_MAX = 6000;

interface WalkCache { version: number; walk: Uint8Array }
const caches = new WeakMap<WorldMap, WalkCache>();

/** Cached walkability grid (1 = walkable), rebuilt when the map's walkVersion changes. */
export function walkGrid(map: WorldMap): Uint8Array {
  let c = caches.get(map);
  if (c && c.version === map.walkVersion) return c.walk;
  const walk = c && c.walk.length === map.width * map.height ? c.walk : new Uint8Array(map.width * map.height);
  for (let ty = 0; ty < map.height; ty++) for (let tx = 0; tx < map.width; tx++) walk[ty * map.width + tx] = map.isSolid(tx, ty) ? 0 : 1;
  c = { version: map.walkVersion, walk };
  caches.set(map, c);
  return walk;
}

/** Binary min-heap of node indices keyed by an external f-score array. */
class Heap {
  private items: number[] = [];
  constructor(private readonly f: Float64Array) {}
  get size(): number { return this.items.length; }
  push(n: number): void {
    const a = this.items; a.push(n);
    let i = a.length - 1;
    while (i > 0) { const p = (i - 1) >> 1; if (this.f[a[p]!]! <= this.f[n]!) break; a[i] = a[p]!; i = p; }
    a[i] = n;
  }
  pop(): number {
    const a = this.items, top = a[0]!, last = a.pop()!;
    if (a.length) {
      let i = 0;
      for (;;) {
        const l = i * 2 + 1, r = l + 1;
        let m = i, mv = this.f[last]!;
        if (l < a.length && this.f[a[l]!]! < mv) { m = l; mv = this.f[a[l]!]!; }
        if (r < a.length && this.f[a[r]!]! < mv) m = r;
        if (m === i) break;
        a[i] = a[m]!; i = m;
      }
      a[i] = last;
    }
    return top;
  }
}

export function findPath(map: WorldMap, from: TilePos, to: TilePos, opts: PathOpts = {}, ignoreEntityId?: number): TilePos[] | null {
  const W = map.width, H = map.height;
  if (!map.inBounds(from.tx, from.ty) || !map.inBounds(to.tx, to.ty)) return null;
  if (from.tx === to.tx && from.ty === to.ty) return [];
  const base = walkGrid(map);
  let blockedByEnt: Set<number> | null = null;
  if (opts.avoidEntities) {
    blockedByEnt = new Set();
    for (const e of map.entities) {
      if (!e.solid || e.id === ignoreEntityId) continue;
      const i = Math.floor(e.y / TILE - 0.01) * W + Math.floor(e.x / TILE);
      blockedByEnt.add(i);
    }
  }
  const start = from.ty * W + from.tx;
  const walkable = (i: number): boolean => base[i] === 1 && !(blockedByEnt?.has(i) && i !== start);
  const goalOk = (x: number, y: number): boolean => opts.allowAdjacent
    ? Math.abs(x - to.tx) + Math.abs(y - to.ty) <= 1 && (walkable(y * W + x))
    : x === to.tx && y === to.ty;
  if (!opts.allowAdjacent && !walkable(to.ty * W + to.tx)) return null;
  if (goalOk(from.tx, from.ty)) return [];

  const g = new Float64Array(W * H).fill(Infinity);
  const f = new Float64Array(W * H).fill(Infinity);
  const came = new Int32Array(W * H).fill(-1);
  const closed = new Uint8Array(W * H);
  const heap = new Heap(f);
  const h = (x: number, y: number): number => {
    const dx = Math.abs(x - to.tx), dy = Math.abs(y - to.ty);
    return dx + dy + (SQRT2 - 2) * Math.min(dx, dy);
  };
  g[start] = 0; f[start] = h(from.tx, from.ty); heap.push(start);
  const maxSteps = opts.maxSteps ?? DEFAULT_MAX;
  let steps = 0;
  while (heap.size) {
    const cur = heap.pop();
    if (closed[cur]) continue;
    closed[cur] = 1;
    const cx = cur % W, cy = (cur - cx) / W;
    if (goalOk(cx, cy)) {
      const out: TilePos[] = [];
      for (let n = cur; n !== start; n = came[n]!) out.push({ tx: n % W, ty: Math.floor(n / W) });
      return out.reverse();
    }
    if (++steps > maxSteps) return null;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const n = ny * W + nx;
      if (closed[n] || !walkable(n)) continue;
      // no corner cutting: both orthogonal neighbours must be walkable for a diagonal step
      if (dx && dy && (!walkable(cy * W + nx) || !walkable(ny * W + cx))) continue;
      const ng = g[cur]! + (dx && dy ? SQRT2 : 1);
      if (ng < g[n]!) { g[n] = ng; f[n] = ng + h(nx, ny); came[n] = cur; heap.push(n); }
    }
  }
  return null;
}

/** BFS over the warp graph. `warpsOf` returns null for maps that cannot be inspected; `canPass` filters locked warps. */
export function findRoute(
  fromMap: string, toMap: string,
  warpsOf: (mapId: string) => readonly Warp[] | null,
  canPass: (w: Warp) => boolean,
): { map: string; warp: Warp }[] | null {
  if (fromMap === toMap) return [];
  const prev = new Map<string, { map: string; warp: Warp }>();
  const seen = new Set([fromMap]);
  const queue = [fromMap];
  while (queue.length) {
    const cur = queue.shift()!;
    for (const w of warpsOf(cur) ?? []) {
      const next = w.to.map;
      if (seen.has(next) || !canPass(w)) continue;
      seen.add(next);
      prev.set(next, { map: cur, warp: w });
      if (next === toMap) {
        const out: { map: string; warp: Warp }[] = [];
        for (let m = toMap; m !== fromMap; m = prev.get(m)!.map) out.push(prev.get(m)!);
        return out.reverse();
      }
      queue.push(next);
    }
  }
  return null;
}
