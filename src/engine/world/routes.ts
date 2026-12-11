/**
 * Route skeletons: walking distances (in tiles, 8-neighbour, no corner cutting) between every named place of a map -
 * its spots and its warps - computed ONCE from the map's static walkability and cached as a small matrix, so the NPC
 * system can estimate off-screen travel time without keeping maps loaded (`world.routeCost`).
 *
 * Place names: a spot name (`market`, `from.farm`, `door.teahouse`), `warp:<index>` (index in `map.warps`), or
 * `warp:<targetMapId>` (the first warp leading to that map). A place inside a solid tile (a bed, a counter spot) is
 * entered from its cheapest walkable neighbour.
 */
import type { WorldMap } from './map';
import { walkGrid } from './pathfind';

export interface RouteSkeleton {
  readonly mapId: string;
  readonly names: readonly string[];
  /** names.length² costs in tiles (Infinity = unreachable). */
  readonly cost: Float32Array;
  /** ms spent building it (diagnostics). */
  readonly ms: number;
}

const STRAIGHT = 10, DIAG = 14;

/** Build the skeleton of a (freshly built) map. */
export function buildSkeleton(map: WorldMap): RouteSkeleton {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const names: string[] = [];
  const tiles: number[] = [];
  const W = map.width, H = map.height;
  const add = (name: string, tx: number, ty: number): void => {
    if (tx < 0 || ty < 0 || tx >= W || ty >= H || names.includes(name)) return;
    names.push(name); tiles.push(ty * W + tx);
  };
  for (const s of map.spots) add(s.name, s.tx, s.ty);
  map.warps.forEach((w, i) => {
    const cx = Math.min(W - 1, Math.max(0, w.area.x + Math.floor((w.area.w - 1) / 2)));
    const cy = Math.min(H - 1, Math.max(0, w.area.y + Math.floor((w.area.h - 1) / 2)));
    add(`warp:${i}`, cx, cy);
    add(`warp:${w.to.map}`, cx, cy);
  });
  const n = names.length;
  const cost = new Float32Array(n * n).fill(Infinity);
  const walk = walkGrid(map);
  const dist = new Int32Array(W * H);
  const heap = new IntHeap(dist);
  const INF = 0x3fffffff;
  for (let a = 0; a < n; a++) {
    dist.fill(INF);
    heap.clear();
    const s = tiles[a]!;
    // start on the place's tile, or step out of a solid one onto its walkable neighbours
    if (walk[s]) { dist[s] = 0; heap.push(s); }
    else forNeighbours(s, W, H, walk, (j, c) => { if (walk[j] && c < dist[j]!) { dist[j] = c; heap.push(j); } });
    while (heap.size) {
      const i = heap.pop();
      const d = dist[i]!;
      forNeighbours(i, W, H, walk, (j, c) => {
        if (!walk[j]) return;
        const nd = d + c;
        if (nd < dist[j]!) { dist[j] = nd; heap.push(j); }
      });
    }
    for (let b = 0; b < n; b++) {
      const g = tiles[b]!;
      let best = walk[g] ? dist[g]! : INF;
      if (!walk[g]) forNeighbours(g, W, H, walk, (j, c) => { if (walk[j] && dist[j]! + c < best) best = dist[j]! + c; });
      cost[a * n + b] = a === b ? 0 : best >= INF ? Infinity : best / STRAIGHT;
    }
  }
  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  return { mapId: map.id, names, cost, ms: t1 - t0 };
}

/** Cost between two place names of a skeleton (null = unknown name or unreachable). */
export function skeletonCost(sk: RouteSkeleton, from: string, to: string): number | null {
  const a = sk.names.indexOf(from), b = sk.names.indexOf(to);
  if (a < 0 || b < 0) return null;
  const c = sk.cost[a * sk.names.length + b]!;
  return Number.isFinite(c) ? c : null;
}

/** 8 neighbours; diagonals only when both orthogonal tiles are walkable (no corner cutting). */
function forNeighbours(i: number, W: number, H: number, walk: Uint8Array, fn: (j: number, c: number) => void): void {
  const x = i % W, y = (i - x) / W;
  const l = x > 0, r = x < W - 1, u = y > 0, d = y < H - 1;
  if (l) fn(i - 1, STRAIGHT);
  if (r) fn(i + 1, STRAIGHT);
  if (u) fn(i - W, STRAIGHT);
  if (d) fn(i + W, STRAIGHT);
  if (u && l && walk[i - W] && walk[i - 1]) fn(i - W - 1, DIAG);
  if (u && r && walk[i - W] && walk[i + 1]) fn(i - W + 1, DIAG);
  if (d && l && walk[i + W] && walk[i - 1]) fn(i + W - 1, DIAG);
  if (d && r && walk[i + W] && walk[i + 1]) fn(i + W + 1, DIAG);
}

/** Binary min-heap of tile indices keyed by `key[i]` (duplicates allowed; stale entries are cheap). */
class IntHeap {
  private a = new Int32Array(1024);
  size = 0;
  constructor(private readonly key: Int32Array) {}
  clear(): void { this.size = 0; }
  push(v: number): void {
    if (this.size === this.a.length) { const b = new Int32Array(this.a.length * 2); b.set(this.a); this.a = b; }
    const a = this.a, k = this.key[v]!;
    let i = this.size++;
    while (i > 0) { const p = (i - 1) >> 1; if (this.key[a[p]!]! <= k) break; a[i] = a[p]!; i = p; }
    a[i] = v;
  }
  pop(): number {
    const a = this.a, top = a[0]!, last = a[--this.size]!;
    if (this.size > 0) {
      const k = this.key[last]!;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1;
        if (l >= this.size) break;
        const r = l + 1;
        const c = r < this.size && this.key[a[r]!]! < this.key[a[l]!]! ? r : l;
        if (this.key[a[c]!]! >= k) break;
        a[i] = a[c]!; i = c;
      }
      a[i] = last;
    }
    return top;
  }
}
