/**
 * Bamboo maze (owner: map-wilds-a): a jittered cell grid joined by a randomized depth-first spanning tree (plus a few
 * loops), each link carved as a narrow winding trail. Use a layout builder (`layoutBuilder`) so it never moves.
 */
import type { MapBuilder } from '@/core/world';
import { Mask, trailMask, type Pt } from './grid';

export interface Maze {
  /** Corridor tiles. */
  paths: Mask;
  /** Jittered cell centres [i][j] -> tile. */
  centre(i: number, j: number): Pt;
  /** Cell centres along the tree route between two cells (inclusive). */
  route(a: [number, number], b: [number, number]): Pt[];
}

export function bambooMaze(m: MapBuilder, o: { x0: number; y0: number; cols: number; rows: number; step: number; jitter?: number; loops?: number; start: [number, number] }): Maze {
  const { cols, rows, step } = o;
  const jit = o.jitter ?? 1;
  const C: Pt[][] = [];
  for (let i = 0; i < cols; i++) { C.push([]); for (let j = 0; j < rows; j++) C[i]!.push([o.x0 + i * step + m.rng.int(-jit, jit), o.y0 + j * step + m.rng.int(-jit, jit)]); }
  const key = (i: number, j: number): number => i * rows + j;
  const adj = new Map<number, number[]>();
  const link = (a: number, b: number): void => { (adj.get(a) ?? adj.set(a, []).get(a)!).push(b); (adj.get(b) ?? adj.set(b, []).get(b)!).push(a); };
  const seen = new Set<number>();
  const stack: [number, number][] = [o.start];
  seen.add(key(...o.start));
  while (stack.length) {
    const [i, j] = stack[stack.length - 1]!;
    const n = ([[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]] as [number, number][])
      .filter(([a, b]) => a >= 0 && b >= 0 && a < cols && b < rows && !seen.has(key(a, b)));
    if (!n.length) { stack.pop(); continue; }
    const [a, b] = m.rng.pick(n);
    seen.add(key(a, b)); link(key(i, j), key(a, b)); stack.push([a, b]);
  }
  for (let l = 0; l < (o.loops ?? 0); l++) {
    const i = m.rng.int(0, cols - 2), j = m.rng.int(0, rows - 2);
    if (m.rng.chance(0.5)) link(key(i, j), key(i + 1, j)); else link(key(i, j), key(i, j + 1));
  }
  const paths = new Mask(m.width, m.height);
  const done = new Set<string>();
  for (const [a, ns] of adj) for (const b of ns) {
    const id = a < b ? `${a}-${b}` : `${b}-${a}`;
    if (done.has(id)) continue; done.add(id);
    const pa = C[Math.floor(a / rows)]![a % rows]!, pb = C[Math.floor(b / rows)]![b % rows]!;
    const mid: Pt = [(pa[0] + pb[0]) / 2 + m.rng.int(-2, 2), (pa[1] + pb[1]) / 2 + m.rng.int(-2, 2)];
    paths.union(trailMask(m, [pa, mid, pb], 1, 0.6));
  }
  return {
    paths,
    centre: (i, j) => C[i]![j]!,
    route(a, b) {
      const prev = new Map<number, number>(); const q = [key(...a)]; prev.set(key(...a), -1);
      for (let k = 0; k < q.length; k++) for (const n of adj.get(q[k]!) ?? []) if (!prev.has(n)) { prev.set(n, q[k]!); q.push(n); }
      const out: Pt[] = [];
      for (let c = key(...b); c !== -1 && c !== undefined; c = prev.get(c)!) out.unshift(C[Math.floor(c / rows)]![c % rows]!);
      return out;
    },
  };
}
