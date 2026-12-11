/**
 * The generator's working grid (local floor coordinates, region-sized) and the carving / connectivity tools every
 * biome style shares. Pure: no world, no content.
 */
import type { Rand } from './rand';

export const WALL = 0;
export const FLOOR = 1;
export const WATER = 2;
/** Walkable crossing over water (terrain bridge_wood / bridge_wood_ns). */
export const BRIDGE = 3;

/** Tag bits. */
export const T_ROUTE = 1;      // main walking route: kept clear of solid objects
export const T_RESERVED = 2;   // ladder/stairs/spots surroundings: nothing placed
export const T_ROOM = 4;       // inside a room / chamber
export const T_ACCENT = 8;     // secondary floor terrain
export const T_LOCKED = 16;    // never carved or filled by later passes (set pieces, arenas)
export const T_HALL = 32;      // built floor (vault halls / lantern hall): use the built terrain
export const T_ISLAND = 64;    // may stay disconnected (decorative)

export interface Pt { x: number; y: number }

export class Grid {
  readonly c: Uint8Array;
  readonly tag: Uint8Array;
  /** Border thickness that is never carved (top is thicker so the top row of rooms still gets a wall face). */
  readonly border = { top: 3, left: 2, right: 2, bottom: 2 };
  constructor(readonly w: number, readonly h: number) {
    this.c = new Uint8Array(w * h);
    this.tag = new Uint8Array(w * h);
  }
  in(x: number, y: number): boolean { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
  inner(x: number, y: number): boolean {
    const b = this.border;
    return x >= b.left && y >= b.top && x < this.w - b.right && y < this.h - b.bottom;
  }
  i(x: number, y: number): number { return y * this.w + x; }
  get(x: number, y: number): number { return this.in(x, y) ? this.c[y * this.w + x]! : WALL; }
  /** Write a cell (inner area only, never over LOCKED cells unless `force`). */
  set(x: number, y: number, v: number, force = false): boolean {
    if (!this.inner(x, y)) return false;
    const i = y * this.w + x;
    if (!force && this.tag[i]! & T_LOCKED) return false;
    this.c[i] = v;
    return true;
  }
  has(x: number, y: number, bit: number): boolean { return this.in(x, y) && (this.tag[y * this.w + x]! & bit) !== 0; }
  mark(x: number, y: number, bit: number): void { if (this.in(x, y)) this.tag[y * this.w + x]! |= bit; }
  unmark(x: number, y: number, bit: number): void { if (this.in(x, y)) this.tag[y * this.w + x]! &= ~bit; }
  /** Walkable terrain (floor or bridge). */
  walk(x: number, y: number): boolean { const v = this.get(x, y); return v === FLOOR || v === BRIDGE; }
  /** Anything but wall. */
  open(x: number, y: number): boolean { return this.get(x, y) !== WALL; }
  count(v: number): number { let n = 0; for (const c of this.c) if (c === v) n++; return n; }
  /** Share of the inner area that is not wall. */
  openShare(): number {
    let open = 0, all = 0;
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      if (!this.inner(x, y)) continue;
      all++;
      if (this.c[y * this.w + x] !== WALL) open++;
    }
    return all ? open / all : 0;
  }
  wallsAround8(x: number, y: number): number {
    let n = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && this.get(x + dx, y + dy) === WALL) n++;
    return n;
  }
  touchesWall4(x: number, y: number): boolean {
    return this.get(x, y - 1) === WALL || this.get(x + 1, y) === WALL || this.get(x, y + 1) === WALL || this.get(x - 1, y) === WALL;
  }
}

// ------------------------------------------------------------------------------------------------ carving

/** Stamp a `w`×`w` square of `v` with its top-left near (x,y) (w odd: centred). Water becomes bridge when walking. */
export function stamp(g: Grid, x: number, y: number, w: number, v = FLOOR): void {
  const a = -Math.floor((w - 1) / 2);
  for (let dy = a; dy < a + w; dy++) for (let dx = a; dx < a + w; dx++) {
    const cx = x + dx, cy = y + dy;
    if (v === FLOOR && g.get(cx, cy) === WATER) g.set(cx, cy, BRIDGE);
    else if (v === FLOOR && g.get(cx, cy) === BRIDGE) continue;
    else g.set(cx, cy, v);
  }
}

export function carveRect(g: Grid, x: number, y: number, w: number, h: number, v = FLOOR): void {
  for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) g.set(xx, yy, v);
}

/** Ellipse centred on (cx, cy) with radii rx, ry (cell centres inside). */
export function carveEllipse(g: Grid, cx: number, cy: number, rx: number, ry: number, v = FLOOR): Pt[] {
  const out: Pt[] = [];
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
    const dx = (x - cx) / Math.max(0.5, rx), dy = (y - cy) / Math.max(0.5, ry);
    if (dx * dx + dy * dy <= 1 && g.set(x, y, v)) out.push({ x, y });
  }
  return out;
}

/** Organic blob: an ellipse whose radius wobbles with angle (`rough` 0..0.5). */
export function carveBlob(g: Grid, r: Rand, cx: number, cy: number, rx: number, ry: number, rough = 0.25, v = FLOOR): Pt[] {
  const p1 = r.range(0, Math.PI * 2), p2 = r.range(0, Math.PI * 2), p3 = r.range(0, Math.PI * 2);
  const out: Pt[] = [];
  const R = Math.max(rx, ry) * (1 + rough) + 1;
  for (let y = Math.floor(cy - R); y <= Math.ceil(cy + R); y++) for (let x = Math.floor(cx - R); x <= Math.ceil(cx + R); x++) {
    const a = Math.atan2(y - cy, x - cx);
    const k = 1 + rough * (0.55 * Math.sin(a * 2 + p1) + 0.3 * Math.sin(a * 3 + p2) + 0.15 * Math.sin(a * 5 + p3));
    const dx = (x - cx) / (rx * k), dy = (y - cy) / (ry * k);
    if (dx * dx + dy * dy <= 1 && g.set(x, y, v)) out.push({ x, y });
  }
  return out;
}

/**
 * Tunnel from a to b stamping `width` squares. Modes: 'L' (axis-aligned elbow), 'line' (straight), 'wander'
 * (drunk walk drawn toward b). Returns the centre cells walked (for route marking).
 */
export function tunnel(g: Grid, r: Rand, a: Pt, b: Pt, width: number, mode: 'L' | 'line' | 'wander' = 'L'): Pt[] {
  const path: Pt[] = [];
  const put = (x: number, y: number): void => { stamp(g, x, y, width); path.push({ x, y }); };
  if (mode === 'L') {
    const hFirst = r.chance(0.5);
    let x = a.x, y = a.y;
    const stepX = (): void => { while (x !== b.x) { x += Math.sign(b.x - x); put(x, y); } };
    const stepY = (): void => { while (y !== b.y) { y += Math.sign(b.y - y); put(x, y); } };
    put(x, y);
    if (hFirst) { stepX(); stepY(); } else { stepY(); stepX(); }
    return path;
  }
  if (mode === 'line') {
    // straight line, but every step axis-aligned so a 2×2 body can follow it
    const n = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y), 1);
    let px = a.x, py = a.y;
    put(px, py);
    for (let k = 1; k <= n; k++) {
      const x = Math.round(a.x + ((b.x - a.x) * k) / n), y = Math.round(a.y + ((b.y - a.y) * k) / n);
      if (x !== px && y !== py) put(x, py);
      put(x, y);
      px = x; py = y;
    }
    return path;
  }
  let x = a.x, y = a.y;
  put(x, y);
  const limit = (Math.abs(b.x - a.x) + Math.abs(b.y - a.y)) * 4 + 20;
  for (let k = 0; k < limit && (x !== b.x || y !== b.y); k++) {
    const dx = b.x - x, dy = b.y - y;
    if (r.chance(0.72)) {
      if (Math.abs(dx) > Math.abs(dy) || (Math.abs(dx) === Math.abs(dy) && r.chance(0.5))) x += Math.sign(dx); else y += Math.sign(dy);
    } else if (r.chance(0.5)) { y += r.chance(0.5) ? 1 : -1; } else { x += r.chance(0.5) ? 1 : -1; }
    x = Math.max(g.border.left, Math.min(g.w - g.border.right - 1, x));
    y = Math.max(g.border.top, Math.min(g.h - g.border.bottom - 1, y));
    put(x, y);
  }
  if (x !== b.x || y !== b.y) path.push(...tunnel(g, r, { x, y }, b, width, 'L'));
  return path;
}

// ------------------------------------------------------------------------------------------------ connectivity

/** 4-connected components of walkable cells. Returns labels (0 = none) and sizes indexed by label. */
export function components(g: Grid, passable: (x: number, y: number) => boolean = (x, y) => g.walk(x, y)): { label: Int32Array; sizes: number[] } {
  const label = new Int32Array(g.w * g.h);
  const sizes: number[] = [0];
  const stack: number[] = [];
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
    const i = y * g.w + x;
    if (label[i] || !passable(x, y)) continue;
    const id = sizes.length;
    let n = 0;
    label[i] = id; stack.push(i);
    while (stack.length) {
      const j = stack.pop()!;
      n++;
      const jx = j % g.w, jy = (j - jx) / g.w;
      const nb = [[jx + 1, jy], [jx - 1, jy], [jx, jy + 1], [jx, jy - 1]] as const;
      for (const [nx, ny] of nb) {
        if (!g.in(nx, ny)) continue;
        const k = ny * g.w + nx;
        if (!label[k] && passable(nx, ny)) { label[k] = id; stack.push(k); }
      }
    }
    sizes.push(n);
  }
  return { label, sizes };
}

/** BFS distances (cells) from a start over `passable`; -1 = unreachable. */
export function distances(g: Grid, start: Pt, passable: (x: number, y: number) => boolean = (x, y) => g.walk(x, y)): Int32Array {
  const d = new Int32Array(g.w * g.h).fill(-1);
  if (!g.in(start.x, start.y)) return d;
  const q = new Int32Array(g.w * g.h);
  let h = 0, t = 0;
  const s = start.y * g.w + start.x;
  d[s] = 0; q[t++] = s;
  while (h < t) {
    const j = q[h++]!;
    const jx = j % g.w, jy = (j - jx) / g.w;
    const nb = [[jx + 1, jy], [jx - 1, jy], [jx, jy + 1], [jx, jy - 1]] as const;
    for (const [nx, ny] of nb) {
      if (!g.in(nx, ny)) continue;
      const k = ny * g.w + nx;
      if (d[k] === -1 && passable(nx, ny)) { d[k] = d[j]! + 1; q[t++] = k; }
    }
  }
  return d;
}

/** Fill tiny disconnected bits, tunnel every remaining component into the largest. Returns the tunnel cells. */
export function connectAll(g: Grid, r: Rand, width: number, mode: 'L' | 'line' | 'wander', minKeep = 8): Pt[] {
  const carved: Pt[] = [];
  for (let iter = 0; iter < 40; iter++) {
    const { label, sizes } = components(g, (x, y) => g.walk(x, y) && !g.has(x, y, T_ISLAND));
    if (sizes.length <= 2) break;
    let main = 1;
    for (let k = 2; k < sizes.length; k++) if (sizes[k]! > sizes[main]!) main = k;
    // pick the smallest other component and attach it
    let other = -1;
    for (let k = 1; k < sizes.length; k++) if (k !== main && (other < 0 || sizes[k]! < sizes[other]!)) other = k;
    const mine: Pt[] = [], theirs: Pt[] = [];
    for (let i = 0; i < label.length; i++) {
      if (label[i] === other) mine.push({ x: i % g.w, y: Math.floor(i / g.w) });
      else if (label[i] === main) theirs.push({ x: i % g.w, y: Math.floor(i / g.w) });
    }
    if (sizes[other]! < minKeep && !mine.some((p) => g.has(p.x, p.y, T_LOCKED))) {
      for (const p of mine) g.set(p.x, p.y, WALL);
      continue;
    }
    // closest pair (subsampled for speed)
    const stepA = Math.max(1, Math.floor(mine.length / 80)), stepB = Math.max(1, Math.floor(theirs.length / 400));
    let best = Infinity, pa = mine[0]!, pb = theirs[0]!;
    for (let ia = 0; ia < mine.length; ia += stepA) for (let ib = 0; ib < theirs.length; ib += stepB) {
      const a = mine[ia]!, b = theirs[ib]!;
      const d = Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
      if (d < best) { best = d; pa = a; pb = b; }
    }
    carved.push(...tunnel(g, r, pa, pb, width, mode));
  }
  return carved;
}

/**
 * Wall thickness for the cave wall art (a cap row + two face rows): vertical wall runs bounded by open cells above
 * and below must be >= 3 tall, horizontal runs between open cells >= 2 wide; thinner bits are opened.
 */
export function thicken(g: Grid, minV = 3, minH = 2): number {
  let opened = 0;
  for (let pass = 0; pass < 6; pass++) {
    let changed = 0;
    for (let x = 0; x < g.w; x++) {
      let y = 0;
      while (y < g.h) {
        if (g.get(x, y) !== WALL) { y++; continue; }
        const y0 = y;
        while (y < g.h && g.get(x, y) === WALL) y++;
        const len = y - y0;
        if (y0 > 0 && y < g.h && g.open(x, y0 - 1) && g.open(x, y) && len < minV) {
          // between two stretches of water the gap becomes water too (never an island of floor)
          const v = g.get(x, y0 - 1) === WATER && g.get(x, y) === WATER ? WATER : FLOOR;
          for (let k = y0; k < y; k++) if (g.set(x, k, v)) changed++;
        }
      }
    }
    for (let y = 0; y < g.h; y++) {
      let x = 0;
      while (x < g.w) {
        if (g.get(x, y) !== WALL) { x++; continue; }
        const x0 = x;
        while (x < g.w && g.get(x, y) === WALL) x++;
        if (x0 > 0 && x < g.w && g.open(x0 - 1, y) && g.open(x, y) && x - x0 < minH) {
          const v = g.get(x0 - 1, y) === WATER && g.get(x, y) === WATER ? WATER : FLOOR;
          for (let k = x0; k < x; k++) if (g.set(k, y, v)) changed++;
        }
      }
    }
    opened += changed;
    if (!changed) break;
  }
  return opened;
}

/**
 * 2×2 lanes: wherever two 2×2-walkable blocks touch only diagonally (a 1-wide pinch where a tunnel meets a room),
 * carve the wall of an intermediate block so a body two tiles wide can pass. Returns cells carved.
 */
export function fatJoin(g: Grid, iterations = 6): number {
  let carved = 0;
  const W = g.w;
  for (let it = 0; it < iterations; it++) {
    const valid = new Uint8Array(W * g.h);
    for (let y = 0; y < g.h - 1; y++) for (let x = 0; x < W - 1; x++) {
      if (g.walk(x, y) && g.walk(x + 1, y) && g.walk(x, y + 1) && g.walk(x + 1, y + 1)) valid[y * W + x] = 1;
    }
    let changed = 0;
    const carvable = (x: number, y: number) => g.walk(x, y) || (g.get(x, y) === WALL && g.inner(x, y) && !g.has(x, y, T_LOCKED));
    // 1-wide pinches: a walkable cell inside no 2×2 block gets the cheapest block around it carved out
    for (let y = 0; y < g.h; y++) for (let x = 0; x < W; x++) {
      if (!g.walk(x, y) || g.has(x, y, T_LOCKED)) continue;
      const covered = [[0, 0], [-1, 0], [0, -1], [-1, -1]].some(([ox, oy]) => g.in(x + ox!, y + oy!) && valid[(y + oy!) * W + x + ox!]);
      if (covered) continue;
      let best: [number, number] | null = null, cost = 9;
      for (const [ox, oy] of [[0, 0], [-1, 0], [0, -1], [-1, -1]] as const) {
        const bx = x + ox, by = y + oy;
        const cells = [[bx, by], [bx + 1, by], [bx, by + 1], [bx + 1, by + 1]] as const;
        if (!cells.every(([px, py]) => carvable(px, py))) continue;
        const c = cells.filter(([px, py]) => !g.walk(px, py)).length;
        if (c < cost) { cost = c; best = [bx, by]; }
      }
      if (!best) continue;
      for (const [px, py] of [[best[0], best[1]], [best[0] + 1, best[1]], [best[0], best[1] + 1], [best[0] + 1, best[1] + 1]] as const) {
        if (!g.walk(px, py)) { g.set(px, py, FLOOR); changed++; }
      }
      valid[best[1] * W + best[0]] = 1;
    }
    const comp = components(g, (x, y) => valid[y * W + x] === 1).label;
    for (let y = 0; y < g.h - 1; y++) for (let x = 0; x < W - 1; x++) {
      if (!valid[y * W + x]) continue;
      for (const dy of [1, -1]) {
        const bx = x + 1, by = y + dy;
        if (!g.in(bx, by) || !valid[by * W + bx] || comp[by * W + bx] === comp[y * W + x]) continue;
        for (const [cx, cy] of [[bx, y], [x, by]] as const) {
          const cells = [[cx, cy], [cx + 1, cy], [cx, cy + 1], [cx + 1, cy + 1]] as const;
          if (!cells.every(([px, py]) => carvable(px, py))) continue;
          for (const [px, py] of cells) if (!g.walk(px, py)) { g.set(px, py, FLOOR); changed++; }
          break;
        }
      }
    }
    carved += changed;
    if (!changed) break;
  }
  return carved;
}

/**
 * Join every sizeable region that a 2×2 body can roam (>= `minBlocks` blocks) to the largest one with a 2-wide
 * tunnel (planks where it crosses water). Returns how many tunnels were dug.
 */
export function fatConnect(g: Grid, r: Rand, minBlocks = 3): number {
  let dug = 0;
  const W = g.w;
  for (let it = 0; it < 12; it++) {
    const ok = (x: number, y: number) => x < W - 1 && y < g.h - 1 && g.walk(x, y) && g.walk(x + 1, y) && g.walk(x, y + 1) && g.walk(x + 1, y + 1);
    const { label, sizes } = components(g, ok);
    let main = 1;
    for (let k = 2; k < sizes.length; k++) if (sizes[k]! > sizes[main]!) main = k;
    let other = -1;
    for (let k = 1; k < sizes.length; k++) if (k !== main && sizes[k]! >= minBlocks && (other < 0 || sizes[k]! < sizes[other]!)) other = k;
    if (other < 0) break;
    const a: Pt[] = [], b: Pt[] = [];
    for (let i = 0; i < label.length; i++) {
      if (label[i] === other) a.push({ x: i % W, y: Math.floor(i / W) });
      else if (label[i] === main) b.push({ x: i % W, y: Math.floor(i / W) });
    }
    let best = Infinity, pa = a[0]!, pb = b[0]!;
    const sb = Math.max(1, Math.floor(b.length / 500));
    for (const p of a) for (let j = 0; j < b.length; j += sb) {
      const q = b[j]!;
      const d = Math.abs(p.x - q.x) + Math.abs(p.y - q.y);
      if (d < best) { best = d; pa = p; pb = q; }
    }
    tunnel(g, r, pa, pb, 2, 'L');
    dug++;
  }
  return dug;
}

/** Remove water specks (cells with fewer than 2 water neighbours) and water touching the map border band. */
export function tidyWater(g: Grid): void {
  for (let pass = 0; pass < 3; pass++) {
    for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
      if (g.get(x, y) !== WATER) continue;
      let n = 0;
      if (g.get(x + 1, y) === WATER) n++;
      if (g.get(x - 1, y) === WATER) n++;
      if (g.get(x, y + 1) === WATER) n++;
      if (g.get(x, y - 1) === WATER) n++;
      if (n < 2) g.set(x, y, FLOOR, true);
    }
  }
}

/** Classic cave automaton over the inner area: a cell becomes wall with >= `birth` wall neighbours (of 8). */
export function automaton(g: Grid, iterations: number, birth = 5, keep = 4): void {
  for (let it = 0; it < iterations; it++) {
    const next = new Uint8Array(g.c);
    for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
      if (!g.inner(x, y) || g.has(x, y, T_LOCKED)) continue;
      const n = g.wallsAround8(x, y);
      const isWall = g.get(x, y) === WALL;
      next[y * g.w + x] = (isWall ? n >= keep : n >= birth) ? WALL : FLOOR;
    }
    g.c.set(next);
  }
}
