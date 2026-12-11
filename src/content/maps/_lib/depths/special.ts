/**
 * Special floors: the calm lantern hall (waypoint floors 5, 15 …), the gate halls behind Dolm's Gates (31) and the
 * Deep Door (51), and the six boss floors with their arenas (10 … 60, the Firstflame chamber on 60). Pure carving;
 * plan.ts places the objects these return.
 */
import {
  carveBlob, carveEllipse, FLOOR, Grid, T_HALL, T_ISLAND, T_LOCKED, T_ROOM, WALL, WATER, type Pt,
} from './grid';
import type { Rand } from './rand';
import type { Room } from './styles';

export interface Rect { x: number; y: number; w: number; h: number }

/** Lock + tag every cell of a rect (optionally forcing a terrain value first). */
function lockRect(g: Grid, rc: Rect, bits: number, v?: number): void {
  for (let y = rc.y; y < rc.y + rc.h; y++) for (let x = rc.x; x < rc.x + rc.w; x++) {
    if (!g.in(x, y)) continue;
    if (v !== undefined) g.set(x, y, v, true);
    g.mark(x, y, bits | T_LOCKED);
  }
}

/**
 * A ladder cell: floor with solid wall directly north (the ladder leans on it) and an open 3-wide landing south.
 * Scans the rect (defaults to the whole grid) and returns the candidate closest to `near`.
 */
export function findLadderCell(g: Grid, near: Pt, rect?: Rect, avoid?: (p: Pt) => boolean): Pt | null {
  const x0 = rect ? rect.x : 0, y0 = rect ? rect.y : 0, x1 = rect ? rect.x + rect.w : g.w, y1 = rect ? rect.y + rect.h : g.h;
  let best: Pt | null = null, bd = Infinity;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    if (g.get(x, y) !== FLOOR || g.get(x, y - 1) !== WALL || g.get(x, y - 2) !== WALL) continue;
    if (!g.walk(x, y + 1) || !g.walk(x, y + 2) || !g.walk(x - 1, y + 1) || !g.walk(x + 1, y + 1)) continue;
    if (avoid?.({ x, y })) continue;
    const d = Math.abs(x - near.x) + Math.abs(y - near.y);
    if (d < bd) { bd = d; best = { x, y }; }
  }
  return best;
}

// ------------------------------------------------------------------------------------------------ halls

export interface HallOut { room: Room; ladder: Pt; waypoint: Pt; braziers: Pt[]; pillars: Pt[] }

/** The calm lantern hall of a waypoint floor: a built hall with the ladder and the waypoint on its north wall. */
export function stampLanternHall(g: Grid, r: Rand): HallOut {
  const w = 14, h = 8;
  const x = r.chance(0.5) ? g.border.left + 2 + r.int(0, 4) : g.w - g.border.right - w - 2 - r.int(0, 4);
  const y = g.border.top + 3;
  lockRect(g, { x: x - 1, y: y - 3, w: w + 2, h: 3 }, T_HALL, WALL);
  lockRect(g, { x, y, w, h }, T_HALL | T_ROOM, FLOOR);
  const pillars: Pt[] = [];
  for (const px of [x + 3, x + w - 4]) for (const py of [y + 3]) {
    g.set(px, py, WALL, true); g.set(px, py + 1, WALL, true);
    pillars.push({ x: px, y: py });
  }
  const ladder = { x: x + 5, y };
  const waypoint = { x: x + 8, y };
  const braziers = [{ x: x + 1, y: y + 1 }, { x: x + w - 2, y: y + 1 }, { x: x + 1, y: y + h - 2 }, { x: x + w - 2, y: y + h - 2 }];
  return { room: { x, y, w, h, cx: x + 7, cy: y + 4, shape: 'rect', kind: 'lantern_hall' }, ladder, waypoint, braziers, pillars };
}

export interface GateHallOut { room: Room; ladder: Pt; marker: Pt; lights: Pt[] }

/** Arrival hall just past Dolm's Gates (31) or the Deep Door (51): carved, symmetric, the sealed gate behind you. */
export function stampGateHall(g: Grid, r: Rand): GateHallOut {
  const w = 12, h = 6;
  const x = Math.floor(g.w / 2) - 6 + r.int(-4, 4);
  const y = g.border.top + 3;
  lockRect(g, { x: x - 1, y: y - 3, w: w + 2, h: 3 }, T_HALL, WALL);
  lockRect(g, { x, y, w, h }, T_HALL | T_ROOM, FLOOR);
  return {
    room: { x, y, w, h, cx: x + 6, cy: y + 3, shape: 'rect', kind: 'gate_hall' },
    ladder: { x: x + 3, y }, marker: { x: x + 10, y }, lights: [{ x: x + 1, y: y + 1 }, { x: x + w - 2, y: y + 1 }],
  };
}

// ------------------------------------------------------------------------------------------------ bosses

export interface BossOut {
  rooms: Room[];
  ladder: Pt;
  waypoint: Pt | null;
  boss: Pt;
  stairs: Pt | null;
  chest: Pt;
  arena: Rect;
  /** Passage between the antechamber and the arena: sealed (wall) while the boss fight runs. */
  gate: Rect;
  jars: Pt[];
  niches: Pt[];
  vents: Pt[];
  votives: Pt[];
  lights: Pt[];
  /** Gate hall with the way down (30: Dolm's Gates, 50: the Deep Door). */
  exitHall: { kind: 'gates' | 'door'; room: Room; marker: Pt } | null;
  /** Floor 60: the Wardens' Bed beyond the arena. */
  firstflame: { room: Room; plinth: Pt; hollows: Pt[]; gate: Rect } | null;
}

/** Vertical 2-wide passage through a wall band; returns its rect (all of it is the seal). */
function passage(g: Grid, x: number, y0: number, y1: number): Rect {
  const rc = { x, y: y0, w: 2, h: y1 - y0 + 1 };
  lockRect(g, rc, 0, FLOOR);
  return rc;
}

/** Lowest open row of the cells carved by an antechamber blob. */
function bottomOf(cells: Pt[]): number { return cells.reduce((m, p) => Math.max(m, p.y), 0); }

export function buildBoss(g: Grid, r: Rand, floor: number): BossOut {
  const cx = Math.floor(g.w / 2);
  const out: BossOut = {
    rooms: [], ladder: { x: cx - 3, y: 4 }, waypoint: null, boss: { x: cx, y: 0 }, stairs: null, chest: { x: cx, y: 0 },
    arena: { x: 0, y: 0, w: 0, h: 0 }, gate: { x: 0, y: 0, w: 0, h: 0 }, jars: [], niches: [], vents: [], votives: [], lights: [],
    exitHall: null, firstflame: null,
  };
  // antechamber with the ladder (and the waypoint) under the north wall
  const ante = carveBlob(g, r, cx, g.border.top + 3.5, 7, 2.6, 0.12);
  for (const p of ante) g.mark(p.x, p.y, T_ROOM | T_LOCKED);
  const ab = bottomOf(ante);
  out.rooms.push({ x: cx - 7, y: g.border.top + 1, w: 14, h: ab - g.border.top, cx, cy: g.border.top + 3, shape: 'blob', kind: 'antechamber' });
  const top = ab + 4; // arena top row: a 3-row wall band holds the sealable passage
  out.gate = passage(g, cx - 1, ab + 1, top - 1);

  const arenaTag = (cells: Pt[]): void => { for (const p of cells) g.mark(p.x, p.y, T_ROOM | T_LOCKED); };
  const ring = (n: number, rad: number, c: Pt, start: number): Pt[] => Array.from({ length: n }, (_, k) => {
    const a = start + (k * Math.PI * 2) / n;
    return { x: Math.round(c.x + Math.cos(a) * rad), y: Math.round(c.y + Math.sin(a) * rad * 0.95) };
  });

  switch (floor) {
    case 10: { // round store-room ringed by eight sealed jars
      const c = { x: cx, y: top + 7 };
      arenaTag(carveEllipse(g, c.x, c.y, 7.4, 7.2));
      out.arena = { x: c.x - 7, y: top, w: 15, h: 15 };
      out.jars = ring(8, 5.6, c, Math.PI / 8);
      out.boss = c; out.stairs = { x: c.x, y: c.y + 4 }; out.chest = { x: c.x - 1, y: c.y + 2 };
      break;
    }
    case 20: { // black pool, four flat islands, a dry rim
      const c = { x: cx, y: top + 9 };
      const rim = carveEllipse(g, c.x, c.y, 13, 8.6);
      const pool = carveEllipse(g, c.x, c.y + 0.5, 9.5, 5.6, WATER);
      for (const [dx, dy] of [[-5, -2], [5, -2], [-5, 3], [5, 3]] as const) {
        for (const p of carveEllipse(g, c.x + dx, c.y + dy, 1.6, 1.2, FLOOR)) g.mark(p.x, p.y, T_ISLAND);
      }
      for (const p of pool) g.mark(p.x, p.y, T_LOCKED);
      arenaTag(rim);
      out.arena = { x: c.x - 13, y: top, w: 27, h: 19 };
      out.boss = { x: c.x, y: c.y }; out.stairs = { x: c.x, y: c.y + 7 }; out.chest = { x: c.x + 3, y: c.y + 7 };
      break;
    }
    case 30: { // pillared hall with six dead lantern niches, then Dolm's Gates
      const w = 26, h = 9, x = cx - 13, y = top;
      lockRect(g, { x, y, w, h }, T_HALL | T_ROOM, FLOOR);
      for (const px of [x + 4, x + 9, x + 16, x + 21]) for (const py of [y + 2, y + 5]) { g.set(px, py, WALL, true); g.set(px, py + 1, WALL, true); }
      out.niches = [{ x: x + 5, y: y - 1 }, { x: x + 20, y: y - 1 }, { x: x + 5, y: y + h }, { x: x + 20, y: y + h }, { x: x - 1, y: y + 4 }, { x: x + w, y: y + 4 }];
      out.arena = { x, y, w, h };
      out.boss = { x: cx, y: y + 4 }; out.chest = { x: cx - 1, y: y + 7 };
      const gy = y + h + 5;
      passage(g, cx - 1, y + h, gy - 1);
      lockRect(g, { x: cx - 7, y: gy, w: 14, h: 5 }, T_HALL | T_ROOM, FLOOR);
      out.exitHall = { kind: 'gates', room: { x: cx - 7, y: gy, w: 14, h: 5, cx, cy: gy + 2, shape: 'rect', kind: 'gates' }, marker: { x: cx - 5, y: gy } };
      out.stairs = { x: cx + 4, y: gy };
      out.lights.push({ x: cx - 6, y: gy + 1 }, { x: cx + 5, y: gy + 1 });
      break;
    }
    case 40: { // crystal dome around a central pillar
      const c = { x: cx, y: top + 10 };
      arenaTag(carveEllipse(g, c.x, c.y, 10.4, 10));
      lockRect(g, { x: c.x - 1, y: c.y - 1, w: 3, h: 3 }, 0, WALL);
      out.arena = { x: c.x - 10, y: top, w: 21, h: 21 };
      out.boss = { x: c.x, y: c.y + 4 }; out.stairs = { x: c.x, y: c.y + 7 }; out.chest = { x: c.x + 2, y: c.y + 7 };
      break;
    }
    case 50: { // basalt chamber, a steam vent in each corner, then the Deep Door
      const w = 18, h = 12, x = cx - 9, y = top;
      lockRect(g, { x, y, w, h }, T_ROOM, FLOOR);
      out.vents = [{ x: x + 1, y: y + 1 }, { x: x + w - 2, y: y + 1 }, { x: x + 1, y: y + h - 2 }, { x: x + w - 2, y: y + h - 2 }];
      out.arena = { x, y, w, h };
      out.boss = { x: cx, y: y + 6 }; out.chest = { x: cx - 1, y: y + h - 3 };
      const gy = y + h + 4;
      passage(g, cx - 1, y + h, gy - 1);
      lockRect(g, { x: cx - 6, y: gy, w: 12, h: 5 }, T_HALL | T_ROOM, FLOOR);
      out.exitHall = { kind: 'door', room: { x: cx - 6, y: gy, w: 12, h: 5, cx, cy: gy + 2, shape: 'rect', kind: 'door' }, marker: { x: cx - 5, y: gy } };
      out.stairs = { x: cx + 3, y: gy };
      out.lights.push({ x: cx - 5, y: gy + 1 }, { x: cx + 4, y: gy + 1 });
      break;
    }
    default: { // 60: a perfectly round white hollow, nine votive lights; the Wardens' Bed to the east
      const c = { x: cx - 6, y: top + 9 };
      arenaTag(carveEllipse(g, c.x, c.y, 8.6, 8.6));
      out.arena = { x: c.x - 8, y: top, w: 17, h: 18 };
      out.votives = ring(9, 7, c, -Math.PI / 2 + 0.35);
      out.boss = c; out.chest = { x: c.x - 1, y: c.y + 5 }; out.stairs = null;
      const gx0 = c.x + 9, gx1 = gx0 + 2;
      const gateRc = { x: gx0, y: c.y, w: gx1 - gx0 + 1, h: 2 };
      lockRect(g, gateRc, 0, FLOOR);
      const fc = { x: gx1 + 6, y: c.y };
      arenaTag(carveEllipse(g, fc.x, fc.y, 5.4, 5.2));
      out.firstflame = {
        room: { x: fc.x - 5, y: fc.y - 5, w: 11, h: 11, cx: fc.x, cy: fc.y, shape: 'round', kind: 'wardens_bed' },
        plinth: fc, hollows: ring(9, 3.6, fc, -Math.PI / 2), gate: gateRc,
      };
    }
  }
  // ladder + waypoint in the antechamber
  const ladder = findLadderCell(g, { x: cx - 4, y: g.border.top }, { x: cx - 8, y: g.border.top, w: 16, h: 4 }) ?? { x: cx - 4, y: g.border.top + 1 };
  out.ladder = ladder;
  if (floor !== 60) out.waypoint = findLadderCell(g, { x: ladder.x + 3, y: ladder.y }, { x: cx - 8, y: g.border.top, w: 16, h: 4 }, (p) => Math.abs(p.x - ladder.x) < 2) ?? { x: ladder.x + 3, y: ladder.y };
  out.rooms.push({ ...out.arena, cx: out.boss.x, cy: out.boss.y, shape: 'round', kind: 'arena' });
  return out;
}
