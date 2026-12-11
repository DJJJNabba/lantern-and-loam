/**
 * The six biome layout styles (docs/design/depths.md §9). Each carves rooms into the grid and returns them; the
 * shared pipeline in plan.ts then connects, thickens walls, adds water and populates.
 *
 *   warren   Root Cellars   tight earthen tunnels between round store-rooms
 *   gallery  Drip Galleries long east-west galleries joined by wide connectors, pools in the low ends
 *   halls    Lantern Vaults carved rectangular halls on a grid, straight 2-wide passages, pillars
 *   caverns  Mistglass Seams big rounded caverns, few corridors, narrow glittering veins
 *   rifts    Ember Roots    long diagonal rifts with branches; chokepoints for vents and cracks
 *   hollow   Sleeping Deep  vast round chambers joined by short throats
 */
import {
  carveBlob, carveEllipse, carveRect, Grid, T_HALL, T_LOCKED, T_ROOM, tunnel, WALL, type Pt,
} from './grid';
import type { Rand } from './rand';

export interface Room {
  x: number; y: number; w: number; h: number;
  cx: number; cy: number;
  shape: 'round' | 'rect' | 'blob';
  /** storeroom (jars), hall, gallery, cavern, chamber, vein, branch ... */
  kind: string;
}

export interface StyleOut {
  rooms: Room[];
  /** Corridor centre cells (route seeds and loose-ceiling / chokepoint candidates). */
  corridors: Pt[];
  /** Narrow points worth a timed hazard (rifts). */
  chokes: Pt[];
  /** Narrow mineral veins (seams): cells along which glittering seams are placed. */
  veins: Pt[];
}

export interface StyleOpts { corridor: number; rooms: number }

type StyleFn = (g: Grid, r: Rand, o: StyleOpts) => StyleOut;

const box = (x: number, y: number, w: number, h: number) => ({ x, y, w, h });
function overlaps(a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }, m: number): boolean {
  return a.x - m < b.x + b.w && b.x - m < a.x + a.w && a.y - m < b.y + b.h && b.y - m < a.y + a.h;
}
function innerBox(g: Grid): { x0: number; y0: number; x1: number; y1: number } {
  return { x0: g.border.left, y0: g.border.top, x1: g.w - g.border.right - 1, y1: g.h - g.border.bottom - 1 };
}
const centre = (rm: Room): Pt => ({ x: rm.cx, y: rm.cy });

/** Minimum spanning tree over room centres plus a few extra short edges (loops make exploring nicer). */
export function roomGraph(r: Rand, rooms: Room[], extra = 0.2): [number, number][] {
  if (rooms.length < 2) return [];
  const d = (a: Room, b: Room) => Math.hypot(a.cx - b.cx, (a.cy - b.cy) * 1.15);
  const inTree = new Set<number>([0]);
  const edges: [number, number][] = [];
  while (inTree.size < rooms.length) {
    let best = Infinity, ba = 0, bb = 0;
    for (const a of inTree) for (let b = 0; b < rooms.length; b++) {
      if (inTree.has(b)) continue;
      const v = d(rooms[a]!, rooms[b]!);
      if (v < best) { best = v; ba = a; bb = b; }
    }
    inTree.add(bb); edges.push([ba, bb]);
  }
  for (let a = 0; a < rooms.length; a++) for (let b = a + 1; b < rooms.length; b++) {
    if (edges.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) continue;
    if (d(rooms[a]!, rooms[b]!) < 13 && r.chance(extra)) edges.push([a, b]);
  }
  return edges;
}

// ------------------------------------------------------------------------------------------------ warren

/** Best-candidate sampling: of `k` random boxes keep the one farthest from the rooms so far (even spread). */
function spread<T extends { x: number; y: number; w: number; h: number }>(r: Rand, rooms: readonly Room[], k: number, make: () => T): T {
  let best: T | null = null, bd = -1;
  for (let i = 0; i < k; i++) {
    const c = make();
    const cx = c.x + c.w / 2, cy = c.y + c.h / 2;
    let d = Infinity;
    for (const q of rooms) d = Math.min(d, Math.hypot(q.cx - cx, (q.cy - cy) * 1.2));
    if (d > bd) { bd = d; best = c; }
  }
  return best!;
}

const warren: StyleFn = (g, r, o) => {
  const ib = innerBox(g);
  const rooms: Room[] = [];
  const area = (ib.x1 - ib.x0 + 1) * (ib.y1 - ib.y0 + 1);
  const target = area * o.rooms * 0.78;
  let carved = 0;
  for (let tries = 0; tries < 600 && carved < target; tries++) {
    const store = r.chance(0.42);
    const w = store ? r.int(5, 8) : r.int(5, 8), h = store ? r.int(4, 5) : r.int(4, 7);
    const { x, y } = spread(r, rooms, 6, () => ({ x: r.int(ib.x0, ib.x1 - w + 1), y: r.int(ib.y0, ib.y1 - h + 1), w, h }));
    const b = box(x, y, w, h);
    if (rooms.some((q) => overlaps(b, q, 3))) continue;
    const rm: Room = { ...b, cx: x + Math.floor(w / 2), cy: y + Math.floor(h / 2), shape: store ? 'rect' : 'round', kind: store ? 'storeroom' : 'burrow' };
    if (store) carveRect(g, x, y, w, h); else carveEllipse(g, x + (w - 1) / 2, y + (h - 1) / 2, w / 2, h / 2);
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) if (g.get(xx, yy) !== WALL) g.mark(xx, yy, T_ROOM);
    carved += w * h * (store ? 1 : 0.78);
    rooms.push(rm);
  }
  const corridors: Pt[] = [];
  for (const [a, b] of roomGraph(r, rooms, 0.25)) {
    corridors.push(...tunnel(g, r, centre(rooms[a]!), centre(rooms[b]!), o.corridor, r.chance(0.55) ? 'wander' : 'L'));
  }
  return { rooms, corridors, chokes: [], veins: [] };
};

// ------------------------------------------------------------------------------------------------ gallery

const gallery: StyleFn = (g, r, o) => {
  const ib = innerBox(g);
  const bands = 3;
  const span = (ib.y1 - ib.y0 + 1) / bands;
  const rooms: Room[] = [];
  const corridors: Pt[] = [];
  const bandPts: Pt[][] = [];
  for (let k = 0; k < bands; k++) {
    const base = Math.round(ib.y0 + span * (k + 0.5));
    const startX = ib.x0 + 2 + (r.chance(0.4) ? r.int(2, 8) : 0);
    const endX = ib.x1 - 2 - (r.chance(0.4) ? r.int(2, 8) : 0);
    const pts: Pt[] = [];
    let x = startX;
    const phase = r.range(0, Math.PI * 2);
    while (x <= endX) {
      const y = Math.max(ib.y0 + 2, Math.min(ib.y1 - 2, Math.round(base + Math.sin(x / 7 + phase) * 1.4)));
      pts.push({ x, y });
      x += r.int(6, 9);
    }
    bandPts.push(pts);
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i]!;
      const rx = r.range(3.2, 5.5), ry = Math.min(span / 2 - 2.2, r.range(1.8, 2.8));
      carveBlob(g, r, p.x, p.y, rx, Math.max(1.6, ry), 0.22);
      rooms.push({ x: Math.round(p.x - rx), y: Math.round(p.y - ry), w: Math.round(rx * 2), h: Math.round(ry * 2), cx: p.x, cy: p.y, shape: 'blob', kind: i === 0 || i === pts.length - 1 ? 'gallery_end' : 'gallery' });
      if (i > 0) corridors.push(...tunnel(g, r, pts[i - 1]!, p, o.corridor, 'line'));
    }
  }
  for (let k = 0; k + 1 < bandPts.length; k++) {
    const a = bandPts[k]!, b = bandPts[k + 1]!;
    const n = r.int(1, 2) + (a.length > 5 ? 1 : 0);
    const used = new Set<number>();
    for (let c = 0; c < n; c++) {
      const i = r.int(0, a.length - 1);
      if (used.has(i)) continue;
      used.add(i);
      const pa = a[i]!;
      let pb = b[0]!;
      for (const q of b) if (Math.abs(q.x - pa.x) < Math.abs(pb.x - pa.x)) pb = q;
      corridors.push(...tunnel(g, r, pa, pb, o.corridor, 'wander'));
    }
  }
  return { rooms, corridors, chokes: [], veins: [] };
};

// ------------------------------------------------------------------------------------------------ halls

const halls: StyleFn = (g, r, o) => {
  const ib = innerBox(g);
  const W = ib.x1 - ib.x0 + 1, H = ib.y1 - ib.y0 + 1;
  const cols = W >= 44 ? 4 : 3, rows = 3;
  const cw = Math.floor(W / cols), ch = Math.floor(H / rows);
  const cells: (Room | null)[][] = [];
  const rooms: Room[] = [];
  for (let gy = 0; gy < rows; gy++) {
    cells.push([]);
    for (let gx = 0; gx < cols; gx++) {
      if (r.chance(0.12) && rooms.length > 2) { cells[gy]!.push(null); continue; }
      const w = r.int(Math.max(5, Math.floor(cw * 0.55)), cw - 2), h = r.int(Math.max(4, Math.floor(ch * 0.5)), ch - 3);
      const x = ib.x0 + gx * cw + r.int(0, cw - w - 1), y = ib.y0 + gy * ch + r.int(0, Math.max(0, ch - h - 3));
      const rm: Room = { x, y, w, h, cx: x + Math.floor(w / 2), cy: y + Math.floor(h / 2), shape: 'rect', kind: w * h > 60 ? 'great_hall' : 'hall' };
      carveRect(g, x, y, w, h);
      for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) { g.mark(xx, yy, T_ROOM); g.mark(xx, yy, T_HALL); }
      cells[gy]!.push(rm);
      rooms.push(rm);
    }
  }
  const corridors: Pt[] = [];
  const link = (a: Room, b: Room, horizontal: boolean): void => {
    let path: Pt[];
    if (horizontal) {
      const lo = Math.max(a.y, b.y), hi = Math.min(a.y + a.h, b.y + b.h) - 2;
      if (hi >= lo) {
        const y = r.int(lo, hi);
        path = tunnel(g, r, { x: a.x + a.w - 1, y }, { x: b.x, y }, o.corridor, 'line');
      } else path = tunnel(g, r, centre(a), centre(b), o.corridor, 'L');
    } else {
      const lo = Math.max(a.x, b.x), hi = Math.min(a.x + a.w, b.x + b.w) - 2;
      if (hi >= lo) {
        const x = r.int(lo, hi);
        path = tunnel(g, r, { x, y: a.y + a.h - 1 }, { x, y: b.y }, o.corridor, 'line');
      } else path = tunnel(g, r, centre(a), centre(b), o.corridor, 'L');
    }
    for (const p of path) for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) g.mark(p.x + dx, p.y + dy, T_HALL);
    corridors.push(...path);
  };
  // spanning connections over the cell grid (random order), then a few loops
  const linked = new Set<string>();
  for (let gy = 0; gy < rows; gy++) for (let gx = 0; gx < cols; gx++) {
    const a = cells[gy]![gx];
    if (!a) continue;
    const right = cells[gy]![gx + 1], down = cells[gy + 1]?.[gx];
    if (right && (r.chance(0.75) || gy === 0)) { link(a, right, true); linked.add(`${gx},${gy}h`); }
    if (down && (r.chance(0.6) || gx === 0)) { link(a, down, false); linked.add(`${gx},${gy}v`); }
  }
  return { rooms, corridors, chokes: [], veins: [] };
};

/** Pillars on a grid inside big halls (after the thickness pass; locked so nothing opens them again). */
export function hallPillars(g: Grid, r: Rand, rooms: Room[]): Pt[] {
  const out: Pt[] = [];
  for (const rm of rooms) {
    if (rm.kind !== 'great_hall' || rm.w < 9 || rm.h < 7) continue;
    if (r.chance(0.25)) continue;
    const sx = rm.w >= 13 ? 4 : 3;
    for (let y = rm.y + 2; y + 1 < rm.y + rm.h - 2; y += 4) {
      for (let x = rm.x + 2; x < rm.x + rm.w - 2; x += sx) {
        if (g.get(x, y) === WALL || g.get(x, y + 1) === WALL) continue;
        g.set(x, y, WALL); g.set(x, y + 1, WALL);
        g.mark(x, y, T_LOCKED); g.mark(x, y + 1, T_LOCKED);
        out.push({ x, y });
      }
    }
  }
  return out;
}

// ------------------------------------------------------------------------------------------------ caverns

const caverns: StyleFn = (g, r, o) => {
  const ib = innerBox(g);
  const rooms: Room[] = [];
  const W = ib.x1 - ib.x0 + 1, H = ib.y1 - ib.y0 + 1;
  const n = 6 + Math.round(o.rooms * 4);
  for (let k = 0; k < n * 4 && rooms.length < n; k++) {
    const rx = r.range(5, 9.5), ry = r.range(4, 6.5);
    const c = spread(r, rooms, 6, () => {
      const cx0 = r.int(Math.ceil(ib.x0 + rx), Math.floor(ib.x1 - rx)), cy0 = r.int(Math.ceil(ib.y0 + ry), Math.floor(ib.y1 - ry));
      return { x: cx0 - rx, y: cy0 - ry, w: rx * 2, h: ry * 2, cx0, cy0 };
    });
    const cx = c.cx0, cy = c.cy0;
    if (rooms.some((q) => Math.hypot(q.cx - cx, (q.cy - cy) * 1.3) < 8)) continue;
    carveBlob(g, r, cx, cy, rx, ry, 0.32);
    rooms.push({ x: Math.round(cx - rx), y: Math.round(cy - ry), w: Math.round(rx * 2), h: Math.round(ry * 2), cx, cy, shape: 'blob', kind: 'cavern' });
  }
  // crystal islands inside the big caverns (landmarks)
  for (const rm of rooms) {
    if (rm.w < 13 || r.chance(0.4)) continue;
    const ox = rm.cx + r.int(-2, 2), oy = rm.cy + r.int(-1, 1);
    carveBlob(g, r, ox, oy, r.range(1.5, 2.4), r.range(1.6, 2.2), 0.2, WALL);
  }
  const corridors: Pt[] = [];
  const veins: Pt[] = [];
  const edges = roomGraph(r, rooms, 0.1);
  edges.forEach(([a, b], i) => {
    const narrow = i % 3 === 2;
    const path = tunnel(g, r, centre(rooms[a]!), centre(rooms[b]!), narrow ? 2 : o.corridor, 'wander');
    corridors.push(...path);
    if (narrow) veins.push(...path);
  });
  void W; void H;
  return { rooms, corridors, chokes: [], veins };
};

// ------------------------------------------------------------------------------------------------ rifts

const rifts: StyleFn = (g, r, o) => {
  const ib = innerBox(g);
  const rooms: Room[] = [];
  const corridors: Pt[] = [];
  const chokes: Pt[] = [];
  const n = r.int(3, 4);
  const lines: Pt[][] = [];
  for (let k = 0; k < n; k++) {
    // alternate the diagonal direction; start on the left/top edge, end on the right/bottom edge
    const down = k % 2 === 0;
    const y0 = down ? r.int(ib.y0 + 1, ib.y0 + Math.floor((ib.y1 - ib.y0) * 0.45)) : r.int(ib.y0 + Math.floor((ib.y1 - ib.y0) * 0.55), ib.y1 - 1);
    const y1 = down ? r.int(ib.y0 + Math.floor((ib.y1 - ib.y0) * 0.55), ib.y1 - 1) : r.int(ib.y0 + 1, ib.y0 + Math.floor((ib.y1 - ib.y0) * 0.45));
    const x0 = ib.x0 + 1 + r.int(0, 6) + k * 2, x1 = ib.x1 - 1 - r.int(0, 6);
    const pts: Pt[] = [];
    const steps = Math.max(3, Math.round((x1 - x0) / 6));
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const jitter = s === 0 || s === steps ? 0 : r.int(-2, 2);
      pts.push({ x: Math.round(x0 + (x1 - x0) * t), y: Math.max(ib.y0 + 1, Math.min(ib.y1 - 1, Math.round(y0 + (y1 - y0) * t + jitter))) });
    }
    lines.push(pts);
    for (let s = 1; s < pts.length; s++) {
      const w = s % 3 === 0 ? 2 : Math.max(2, o.corridor + 1);
      const path = tunnel(g, r, pts[s - 1]!, pts[s]!, w, 'line');
      corridors.push(...path);
      if (w === 2 && path.length) chokes.push(path[Math.floor(path.length / 2)]!);
    }
    // chambers where the rift swells
    for (let s = 1; s < pts.length - 1; s++) {
      if (!r.chance(0.35)) continue;
      const p = pts[s]!;
      const rx = r.range(3, 4.6), ry = r.range(2.2, 3.2);
      carveBlob(g, r, p.x, p.y, rx, ry, 0.3);
      rooms.push({ x: Math.round(p.x - rx), y: Math.round(p.y - ry), w: Math.round(rx * 2), h: Math.round(ry * 2), cx: p.x, cy: p.y, shape: 'blob', kind: 'forge' });
    }
  }
  // branches off the rifts ending in small root pockets
  const nb = r.int(3, 6);
  for (let b = 0; b < nb; b++) {
    const line = r.pick(lines);
    const from = line[r.int(1, line.length - 2)]!;
    const to = { x: Math.max(ib.x0 + 3, Math.min(ib.x1 - 3, from.x + r.int(-10, 10))), y: Math.max(ib.y0 + 3, Math.min(ib.y1 - 3, from.y + (r.chance(0.5) ? 1 : -1) * r.int(5, 9))) };
    const path = tunnel(g, r, from, to, 2, 'wander');
    corridors.push(...path);
    if (path.length > 6) chokes.push(path[Math.floor(path.length / 2)]!);
    const rx = r.range(2.4, 3.5), ry = r.range(2, 2.8);
    carveBlob(g, r, to.x, to.y, rx, ry, 0.25);
    rooms.push({ x: Math.round(to.x - rx), y: Math.round(to.y - ry), w: Math.round(rx * 2), h: Math.round(ry * 2), cx: to.x, cy: to.y, shape: 'blob', kind: 'pocket' });
  }
  // the rift lines themselves count as long rooms for population
  for (const line of lines) {
    const mid = line[Math.floor(line.length / 2)]!;
    rooms.push({ x: mid.x - 3, y: mid.y - 2, w: 6, h: 4, cx: mid.x, cy: mid.y, shape: 'blob', kind: 'rift' });
  }
  return { rooms, corridors, chokes, veins: [] };
};

// ------------------------------------------------------------------------------------------------ hollow

const hollow: StyleFn = (g, r, o) => {
  const ib = innerBox(g);
  const rooms: Room[] = [];
  const target = 6 + Math.round(o.rooms * 3);
  for (let k = 0; k < 400 && rooms.length < target; k++) {
    const rad = r.range(4, rooms.length < 2 ? 8.5 : 7);
    const ry = rad * r.range(0.75, 0.92);
    const c = spread(r, rooms, 5, () => {
      const cx0 = r.int(Math.ceil(ib.x0 + rad), Math.floor(ib.x1 - rad)), cy0 = r.int(Math.ceil(ib.y0 + ry), Math.floor(ib.y1 - ry));
      return { x: cx0 - rad, y: cy0 - ry, w: rad * 2, h: ry * 2, cx0, cy0 };
    });
    const cx = c.cx0, cy = c.cy0;
    const clash = rooms.some((q) => {
      const qr = q.w / 2;
      return Math.hypot(q.cx - cx, (q.cy - cy) * (q.w / Math.max(1, q.h))) < qr + rad + 3;
    });
    if (clash) continue;
    carveBlob(g, r, cx, cy, rad, ry, 0.08);
    rooms.push({ x: Math.round(cx - rad), y: Math.round(cy - ry), w: Math.round(rad * 2), h: Math.round(ry * 2), cx, cy, shape: 'round', kind: 'chamber' });
  }
  const corridors: Pt[] = [];
  for (const [a, b] of roomGraph(r, rooms, 0.15)) corridors.push(...tunnel(g, r, centre(rooms[a]!), centre(rooms[b]!), o.corridor, 'line'));
  return { rooms, corridors, chokes: [], veins: [] };
};

export const STYLES: Record<string, StyleFn> = { warren, gallery, halls, caverns, rifts, hollow };

/** Target open share of the inner area per style [min, max] (all inside the 40–75 % band of the brief). */
export const OPEN_BANDS: Record<string, [number, number]> = {
  warren: [0.4, 0.55], gallery: [0.48, 0.64], halls: [0.44, 0.62], caverns: [0.56, 0.74], rifts: [0.4, 0.58], hollow: [0.52, 0.72],
};
