/**
 * Lanternfall — the river of light (pure simulation, cosmetic). A flow field is built once from the map's water tiles
 * (BFS distance to the downstream mouth + distance to the bank), then hundreds of small lanterns drift along it with
 * soft bobbing, gentle bank repulsion and the odd eddy. Every client runs it locally from the same seed; nothing here
 * is gameplay state. No allocation per frame after `createFlotilla`.
 */
import { prng } from '../kit';

export interface WaterGrid { w: number; h: number; water(x: number, y: number): boolean }

export interface FlowField {
  w: number; h: number;
  /** BFS steps to the mouth per tile (-1 = not water / unreachable). */
  dist: Int32Array;
  /** Steps to the nearest non-water tile. */
  shore: Int32Array;
  /** Unit flow vector per tile. */
  fx: Float32Array; fy: Float32Array;
  mouth: [number, number];
}

const N8: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

/**
 * Build a flow field. The mouth is the water tile on the map border reachable from `from` that best matches
 * `downstream` (a direction, default south-west), i.e. maximises dot(pos, downstream).
 */
export function buildFlowField(g: WaterGrid, from: [number, number], downstream: [number, number] = [-1, 1]): FlowField | null {
  const { w, h } = g;
  const idx = (x: number, y: number) => y * w + x;
  const wet = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) wet[idx(x, y)] = g.water(x, y) ? 1 : 0;
  // nearest water to `from`
  let sx = from[0], sy = from[1];
  if (!wet[idx(sx, sy)]) {
    let best = Infinity;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (wet[idx(x, y)]) {
      const d = (x - from[0]) ** 2 + (y - from[1]) ** 2; if (d < best) { best = d; sx = x; sy = y; }
    }
    if (best === Infinity) return null;
  }
  // reachable set from the launch tile, and the best mouth on the border
  const seen = new Uint8Array(w * h); const q: number[] = [idx(sx, sy)]; seen[q[0]!] = 1;
  let mouth = -1, mouthScore = -Infinity;
  for (let qi = 0; qi < q.length; qi++) {
    const i = q[qi]!; const x = i % w, y = (i / w) | 0;
    if (x === 0 || y === 0 || x === w - 1 || y === h - 1) {
      const s = x * downstream[0] + y * downstream[1];
      if (s > mouthScore) { mouthScore = s; mouth = i; }
    }
    for (const [dx, dy] of N8.slice(0, 4)) {
      const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const j = idx(nx, ny); if (wet[j] && !seen[j]) { seen[j] = 1; q.push(j); }
    }
  }
  if (mouth < 0) return null;
  const dist = new Int32Array(w * h).fill(-1);
  const q2: number[] = [mouth]; dist[mouth] = 0;
  for (let qi = 0; qi < q2.length; qi++) {
    const i = q2[qi]!; const x = i % w, y = (i / w) | 0;
    for (const [dx, dy] of N8.slice(0, 4)) {
      const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const j = idx(nx, ny); if (wet[j] && dist[j] < 0) { dist[j] = dist[i]! + 1; q2.push(j); }
    }
  }
  // distance to shore (multi-source BFS from dry tiles)
  const shore = new Int32Array(w * h).fill(-1); const q3: number[] = [];
  for (let i = 0; i < w * h; i++) if (!wet[i]) { shore[i] = 0; q3.push(i); }
  for (let qi = 0; qi < q3.length; qi++) {
    const i = q3[qi]!; const x = i % w, y = (i / w) | 0;
    for (const [dx, dy] of N8.slice(0, 4)) {
      const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const j = idx(nx, ny); if (shore[j] < 0) { shore[j] = shore[i]! + 1; q3.push(j); }
    }
  }
  const fx = new Float32Array(w * h), fy = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = idx(x, y); if (dist[i]! < 0) continue;
    let vx = 0, vy = 0;
    for (const [dx, dy] of N8) {
      const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const d = dist[idx(nx, ny)]!; if (d < 0) continue;
      const drop = dist[i]! - d; const len = Math.hypot(dx, dy);
      vx += (dx / len) * drop; vy += (dy / len) * drop;
    }
    if (x === mouth % w && y === ((mouth / w) | 0)) { vx = Math.sign(downstream[0]); vy = Math.sign(downstream[1]); }
    const l = Math.hypot(vx, vy) || 1; fx[i] = vx / l; fy[i] = vy / l;
  }
  return { w, h, dist, shore, fx, fy, mouth: [mouth % w, (mouth / w) | 0] };
}

/** Bilinear flow sample at a world position (px, 16 px tiles). Writes into `out`. */
export function sampleFlow(f: FlowField, px: number, py: number, out: { x: number; y: number; shore: number }): void {
  const tx = px / 16 - 0.5, ty = py / 16 - 0.5;
  const x0 = Math.floor(tx), y0 = Math.floor(ty); const ax = tx - x0, ay = ty - y0;
  let vx = 0, vy = 0, sh = 0, wsum = 0;
  for (let k = 0; k < 4; k++) {
    const x = x0 + (k & 1), y = y0 + (k >> 1);
    if (x < 0 || y < 0 || x >= f.w || y >= f.h) continue;
    const i = y * f.w + x; if (f.dist[i]! < 0) continue;
    const wgt = ((k & 1) ? ax : 1 - ax) * ((k >> 1) ? ay : 1 - ay);
    vx += f.fx[i]! * wgt; vy += f.fy[i]! * wgt; sh += f.shore[i]! * wgt; wsum += wgt;
  }
  if (wsum > 0) { out.x = vx / wsum; out.y = vy / wsum; out.shore = sh / wsum; } else { out.x = 0; out.y = 0; out.shore = 0; }
}

/** Gradient of shore distance (points towards mid-river), per tile, central difference. */
function midPush(f: FlowField, px: number, py: number): [number, number] {
  const x = Math.floor(px / 16), y = Math.floor(py / 16);
  const s = (xx: number, yy: number) => (xx < 0 || yy < 0 || xx >= f.w || yy >= f.h ? 0 : f.shore[yy * f.w + xx]!);
  return [(s(x + 1, y) - s(x - 1, y)) / 2, (s(x, y + 1) - s(x, y - 1)) / 2];
}

export interface Flotilla {
  field: FlowField;
  /** Struct-of-arrays: positions px, velocity, phase, size (0 small, 1 player, 2 great), paper index, life, alive. */
  x: Float32Array; y: Float32Array; vx: Float32Array; vy: Float32Array;
  phase: Float32Array; kind: Uint8Array; paper: Uint8Array; age: Float32Array; alive: Uint8Array;
  /** Owner tag per slot (e.g. a player id for the player's lantern), sparse. */
  owner: (string | null)[];
  count: number;
  rnd: () => number;
  t: number;
}

export function createFlotilla(field: FlowField, capacity: number, seed: number): Flotilla {
  return {
    field, x: new Float32Array(capacity), y: new Float32Array(capacity), vx: new Float32Array(capacity), vy: new Float32Array(capacity),
    phase: new Float32Array(capacity), kind: new Uint8Array(capacity), paper: new Uint8Array(capacity), age: new Float32Array(capacity),
    alive: new Uint8Array(capacity), owner: new Array<string | null>(capacity).fill(null), count: 0, rnd: prng(seed), t: 0,
  };
}

/** Launch a lantern at (px, py). Returns its slot, or -1 when full. */
export function launch(fl: Flotilla, px: number, py: number, kind: number, paper: number, owner: string | null = null): number {
  const cap = fl.x.length;
  for (let k = 0; k < cap; k++) {
    const i = (fl.count + k) % cap;
    if (fl.alive[i]) continue;
    fl.alive[i] = 1; fl.x[i] = px; fl.y[i] = py; fl.vx[i] = 0; fl.vy[i] = 0;
    fl.phase[i] = fl.rnd() * Math.PI * 2; fl.kind[i] = kind; fl.paper[i] = paper; fl.age[i] = 0; fl.owner[i] = owner;
    fl.count = i + 1;
    return i;
  }
  return -1;
}

const tmp = { x: 0, y: 0, shore: 0 };
/** River speed in px/s along the flow (great lanterns are a touch slower: they sit deeper). */
export const RIVER_SPEED = 13;

export function stepFlotilla(fl: Flotilla, dt: number): void {
  const f = fl.field; fl.t += dt;
  for (let i = 0; i < fl.x.length; i++) {
    if (!fl.alive[i]) continue;
    fl.age[i]! += dt;
    sampleFlow(f, fl.x[i]!, fl.y[i]!, tmp);
    const speed = RIVER_SPEED * (fl.kind[i] === 2 ? 0.8 : 1) * (0.85 + 0.3 * Math.sin(fl.phase[i]! * 3.1));
    // mid-river current is faster; near the bank the lantern dawdles and is nudged back out
    const bankSlow = Math.min(1, 0.45 + tmp.shore * 0.25);
    const [mx, my] = midPush(f, fl.x[i]!, fl.y[i]!);
    const eddy = Math.sin(fl.t * 0.7 + fl.phase[i]!) * 0.35;
    const tx = (tmp.x - tmp.y * eddy) * speed * bankSlow + mx * 4;
    const ty = (tmp.y + tmp.x * eddy) * speed * bankSlow + my * 4;
    const k = Math.min(1, dt * 1.6);
    fl.vx[i]! += (tx - fl.vx[i]!) * k; fl.vy[i]! += (ty - fl.vy[i]!) * k;
    // never drift onto the bank: slide along it instead
    const nx = Math.fround(fl.x[i]! + fl.vx[i]! * dt), ny = Math.fround(fl.y[i]! + fl.vy[i]! * dt); // as stored (Float32)
    if (wetAt(f, nx, ny)) { fl.x[i] = nx; fl.y[i] = ny; }
    else if (wetAt(f, nx, fl.y[i]!)) { fl.x[i] = nx; fl.vy[i] = 0; }
    else if (wetAt(f, fl.x[i]!, ny)) { fl.y[i] = ny; fl.vx[i] = 0; }
    else { fl.vx[i] = 0; fl.vy[i] = 0; }
    const tx0 = Math.floor(fl.x[i]! / 16), ty0 = Math.floor(fl.y[i]! / 16);
    if (tx0 < 0 || ty0 < 0 || tx0 >= f.w || ty0 >= f.h) { fl.alive[i] = 0; fl.owner[i] = null; }
  }
}

/** Is the point over water (inside 3 px of the tile edge counts as the neighbouring tile)? */
function wetAt(f: FlowField, px: number, py: number): boolean {
  const x = Math.floor(px / 16), y = Math.floor(py / 16);
  if (x < 0 || y < 0 || x >= f.w || y >= f.h) return true; // leaving the map
  return f.dist[y * f.w + x]! >= 0;
}

/** Bob offset (px) and slow tilt for drawing lantern i. */
export function bob(fl: Flotilla, i: number): { dy: number; rot: number } {
  const p = fl.phase[i]!; const t = fl.t;
  return { dy: Math.sin(t * 1.7 + p) * 0.9, rot: Math.sin(t * 1.1 + p * 1.3) * 0.06 };
}

export function aliveCount(fl: Flotilla): number {
  let n = 0; for (let i = 0; i < fl.alive.length; i++) n += fl.alive[i]!; return n;
}
