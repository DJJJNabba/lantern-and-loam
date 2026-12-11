/**
 * Set-piece rooms that make a floor memorable (one every few floors): a sealed treasure room, a shrine nook with an
 * inscription, an underground stream with cave fishing spots, a collapsed bridge, a glow-moss mushroom garden.
 * Each `carve*` only shapes terrain and returns where plan.ts should put the dressing.
 */
import {
  BRIDGE, carveBlob, carveRect, FLOOR, Grid, stamp, T_LOCKED, T_ROOM, tunnel, WALL, WATER, type Pt,
} from './grid';
import type { Rand } from './rand';
import type { Room } from './styles';

export type SetPieceKind = 'treasure' | 'shrine' | 'stream' | 'bridge' | 'garden';

export interface SetPiece {
  kind: SetPieceKind;
  room?: Room;
  /** Interesting cells: chest / marker / pool banks / garden centre. */
  points: Pt[];
  /** Water cells next to floor, good for cave-pool fishing markers. */
  banks: Pt[];
}

/** Biome → which set pieces suit it (weights). */
export const SET_PIECES: Record<string, [SetPieceKind, number][]> = {
  root_cellars: [['treasure', 3], ['shrine', 2], ['garden', 2], ['stream', 1]],
  drip_galleries: [['stream', 3], ['bridge', 2], ['shrine', 2], ['garden', 2], ['treasure', 1]],
  lantern_vaults: [['treasure', 4], ['shrine', 3]],
  mistglass_seams: [['shrine', 3], ['treasure', 2], ['stream', 1]],
  ember_roots: [['shrine', 3], ['treasure', 2], ['stream', 2]],
  sleeping_deep: [['garden', 3], ['stream', 2], ['treasure', 2], ['bridge', 1]],
};

/** Find a rect of solid wall (with a margin) that sits within `reach` cells of open floor. */
function findSolid(g: Grid, r: Rand, w: number, h: number, margin: number, reach: number): { x: number; y: number; door: Pt } | null {
  for (let tries = 0; tries < 220; tries++) {
    const x = r.int(g.border.left + margin, g.w - g.border.right - w - margin);
    const y = r.int(g.border.top + margin, g.h - g.border.bottom - h - margin);
    let solid = true;
    for (let yy = y - margin; yy < y + h + margin && solid; yy++) for (let xx = x - margin; xx < x + w + margin; xx++) {
      if (g.get(xx, yy) !== WALL || g.has(xx, yy, T_LOCKED)) { solid = false; break; }
    }
    if (!solid) continue;
    // nearest open cell from the rect's middle, along the four directions
    const mx = x + Math.floor(w / 2), my = y + Math.floor(h / 2);
    const dirs: [number, number][] = r.shuffle([[1, 0], [-1, 0], [0, 1], [0, -1]]);
    for (const [dx, dy] of dirs) {
      for (let k = 1; k <= reach + Math.max(w, h); k++) {
        const px = mx + dx * k, py = my + dy * k;
        if (!g.inner(px, py)) break;
        if (g.walk(px, py)) return { x, y, door: { x: px, y: py } };
      }
    }
  }
  return null;
}

function roomOf(x: number, y: number, w: number, h: number, kind: string, shape: Room['shape'] = 'rect'): Room {
  return { x, y, w, h, cx: x + Math.floor(w / 2), cy: y + Math.floor(h / 2), shape, kind };
}

/** A small sealed room in the rock, joined by one short 2-wide tunnel. */
function carveTreasure(g: Grid, r: Rand): SetPiece | null {
  const w = r.int(5, 6), h = 4;
  const f = findSolid(g, r, w, h, 3, 7);
  if (!f) return null;
  carveRect(g, f.x, f.y, w, h);
  for (let y = f.y; y < f.y + h; y++) for (let x = f.x; x < f.x + w; x++) g.mark(x, y, T_ROOM | T_LOCKED);
  const room = roomOf(f.x, f.y, w, h, 'treasure');
  tunnel(g, r, { x: room.cx, y: room.cy }, f.door, 2, 'L');
  return { kind: 'treasure', room, points: [{ x: room.cx, y: f.y }], banks: [] };
}

/** A shrine nook: a 4×3 alcove with a carved marker stone on its back wall. */
function carveShrine(g: Grid, r: Rand): SetPiece | null {
  const w = 4, h = 3;
  const f = findSolid(g, r, w, h, 3, 6);
  if (!f) return null;
  carveRect(g, f.x, f.y, w, h);
  for (let y = f.y; y < f.y + h; y++) for (let x = f.x; x < f.x + w; x++) g.mark(x, y, T_ROOM | T_LOCKED);
  const room = roomOf(f.x, f.y, w, h, 'shrine');
  tunnel(g, r, { x: f.x + 1, y: f.y + 1 }, f.door, 2, 'L');
  return { kind: 'shrine', room, points: [{ x: f.x + 1, y: f.y }], banks: [] };
}

/** A winding stream (2 wide) across the floor; the connect pass later lays plank bridges where routes cross it. */
function carveStream(g: Grid, r: Rand): SetPiece | null {
  const vertical = g.h > g.w * 0.7 ? r.chance(0.6) : r.chance(0.35);
  const a: Pt = vertical ? { x: r.int(g.w * 0.25, g.w * 0.75), y: g.border.top } : { x: g.border.left, y: r.int(g.h * 0.3, g.h * 0.7) };
  const b: Pt = vertical ? { x: r.int(g.w * 0.25, g.w * 0.75), y: g.h - g.border.bottom - 1 } : { x: g.w - g.border.right - 1, y: r.int(g.h * 0.3, g.h * 0.7) };
  const n = 6;
  let prev = a;
  const cells: Pt[] = [];
  for (let k = 1; k <= n; k++) {
    const t = k / n;
    const next = k === n ? b : {
      x: Math.round(a.x + (b.x - a.x) * t + (vertical ? r.int(-4, 4) : 0)),
      y: Math.round(a.y + (b.y - a.y) * t + (vertical ? 0 : r.int(-3, 3))),
    };
    const steps = Math.max(Math.abs(next.x - prev.x), Math.abs(next.y - prev.y), 1);
    for (let s = 0; s <= steps; s++) {
      const x = Math.round(prev.x + ((next.x - prev.x) * s) / steps), y = Math.round(prev.y + ((next.y - prev.y) * s) / steps);
      if (g.has(x, y, T_LOCKED)) continue;
      stamp(g, x, y, 2, WATER);
      cells.push({ x, y });
    }
    prev = next;
  }
  // widen into a pool where the stream passes through open floor
  const open = cells.filter((p) => g.walk(p.x + 2, p.y) || g.walk(p.x - 2, p.y));
  if (open.length) {
    const p = r.pick(open);
    carveBlob(g, r, p.x, p.y, 2.4, 1.8, 0.2, WATER);
  }
  return { kind: 'stream', points: [], banks: [] };
}

/** A room cut by a water channel; the old bridge's stubs remain on both banks. */
function carveBridge(g: Grid, r: Rand, rooms: Room[]): SetPiece | null {
  const big = rooms.filter((rm) => rm.w >= 9 && rm.h >= 6 && rm.kind !== 'treasure' && rm.kind !== 'shrine');
  if (!big.length) return null;
  const rm = r.pick(big);
  const y = rm.cy - 1;
  for (let x = rm.x - 1; x <= rm.x + rm.w; x++) for (let dy = 0; dy < 3; dy++) {
    if (g.get(x, y + dy) === FLOOR && !g.has(x, y + dy, T_LOCKED)) g.set(x, y + dy, WATER);
  }
  // the old bridge: its stubs still reach out from both banks, the middle span is gone
  const bx = rm.cx;
  for (const sy of [y, y + 2]) for (const sx of [bx, bx + 1]) {
    if (g.get(sx, sy) === WATER) { g.set(sx, sy, BRIDGE); g.mark(sx, sy, T_LOCKED); }
  }
  return { kind: 'bridge', room: rm, points: [{ x: bx - 1, y: y - 1 }, { x: bx + 2, y: y + 3 }], banks: [] };
}

/** A round grotto of glow-moss and pale mushrooms (forage zone). */
function carveGarden(g: Grid, r: Rand, rooms: Room[]): SetPiece | null {
  const round = rooms.filter((rm) => (rm.shape === 'round' || rm.shape === 'blob') && rm.w >= 6 && rm.h >= 4 && rm.kind !== 'arena');
  if (round.length && r.chance(0.6)) {
    const rm = r.pick(round);
    return { kind: 'garden', room: { ...rm, kind: 'garden' }, points: [{ x: rm.cx, y: rm.cy }], banks: [] };
  }
  const f = findSolid(g, r, 7, 5, 3, 6);
  if (!f) return null;
  carveBlob(g, r, f.x + 3, f.y + 2, 3.4, 2.4, 0.15);
  const room = roomOf(f.x, f.y, 7, 5, 'garden', 'round');
  for (let y = f.y; y < f.y + 5; y++) for (let x = f.x; x < f.x + 7; x++) if (g.get(x, y) === FLOOR) g.mark(x, y, T_ROOM);
  tunnel(g, r, { x: room.cx, y: room.cy }, f.door, 2, 'wander');
  return { kind: 'garden', room, points: [{ x: room.cx, y: room.cy }], banks: [] };
}

export function carveSetPiece(g: Grid, r: Rand, kind: SetPieceKind, rooms: Room[]): SetPiece | null {
  switch (kind) {
    case 'treasure': return carveTreasure(g, r);
    case 'shrine': return carveShrine(g, r);
    case 'stream': return carveStream(g, r);
    case 'bridge': return carveBridge(g, r, rooms);
    case 'garden': return carveGarden(g, r, rooms);
  }
}

/** Water cells with a walkable neighbour (fishing spots), after the layout is final. */
export function bankCells(g: Grid): Pt[] {
  const out: Pt[] = [];
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
    if (g.get(x, y) !== WATER) continue;
    if (g.walk(x + 1, y) || g.walk(x - 1, y) || g.walk(x, y + 1) || g.walk(x, y - 1)) out.push({ x, y });
  }
  return out;
}
