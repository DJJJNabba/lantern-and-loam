/**
 * Interior-room kit for the twelve village interiors owned by map-interiors-a (int.pantry … int.lodge).
 * Ignored by the content loader (the `_lib` segment starts with '_').
 *
 * A room is painted from an ASCII plan (`plan`) and then dressed through a `Room` wrapper whose helpers name the
 * intent: `put` (furniture), `wall` (pieces hung on the lower wall-face row), `counter` (connected runs), `exit`
 * (entry mat + walk warp + `entry` spot), `shop` (zone `shop.<id>`), `seat`/`spot` (named NPC spots).
 *
 * Wall pieces (windows, scrolls, shelves, wall lanterns, blackboards) are DECOR on the wall row: the MapBuilder cannot
 * place objects on wall terrain (MapBuilder.object requires buildable, non-solid terrain), so they are view-only.
 * Everything here is deterministic: no randomness at all, not even `m.rng`.
 */
import type { MapBuilder } from '@/core/world';
import type { Json } from '@/core/types';
import type { Dir } from '@/core/types';
import type { LightSpec } from '@/core/schema/common';

/** Terrain ids used by the interiors. */
export const TER = {
  void: 'void', wood: 'floor_wood', mat: 'floor_mat', stone: 'floor_stone', earth: 'floor_earth',
  plaster: 'wall_plaster', timber: 'wall_wood', rock: 'wall_stone',
} as const;

/**
 * Paint an ASCII plan from (0,0). The map is filled with `void` first, so ' ' is void.
 * Default legend: '#' wall (given), '.' main floor (given); extra chars via `more`.
 */
export function plan(m: MapBuilder, rows: string[], wall: string, floor: string, more: Record<string, string> = {}): void {
  m.fill(TER.void);
  m.ascii(rows, { '#': wall, '.': floor, w: TER.wood, m: TER.mat, s: TER.stone, e: TER.earth, ...more }, 0, 0);
}

/** Warm interior light colours. */
export const GLOW = {
  lamp: [1, 0.68, 0.36] as const,
  fire: [1, 0.52, 0.24] as const,
  candle: [1, 0.72, 0.4] as const,
  window: [1, 0.94, 0.8] as const,
};

/** Resolve a short furniture id: 'bed' -> 'furn.bed'; dotted ids pass through. */
export const fid = (id: string): string => (id.includes('.') ? id : `furn.${id}`);

export interface ExitTarget { map: string; spot: string }

export class Room {
  constructor(readonly m: MapBuilder) {}

  /** Place one object (short or full id). Returns false when blocked (the interiors test fails on that). */
  put(id: string, x: number, y: number, state?: Record<string, Json>): boolean {
    return this.m.object(fid(id), x, y, state);
  }

  /** Place the same object `n` times along x (step = footprint width unless given). */
  row(id: string, x: number, y: number, n: number, step = 1, state?: Record<string, Json>): void {
    for (let i = 0; i < n; i++) this.put(id, x + i * step, y, state);
  }

  /** A connected counter run along x (`shop_counter` by default, or `tasting_counter`). */
  counter(x: number, y: number, len: number, kind: 'shop_counter' | 'tasting_counter' = 'shop_counter'): void {
    this.row(kind, x, y, len);
  }

  /**
   * A wall piece hung on the lower face row (y = the wall tile directly above the floor). `w` = footprint width in
   * tiles (the sprite is centred on the footprint). `frame` picks a lit frame for lanterns.
   */
  wall(id: string, x: number, y: number, w = 1, frame?: number): void {
    this.m.decor(`obj.${fid(id)}`, x, y, { dx: (w - 1) * 8, ...(frame !== undefined ? { frame } : {}) });
  }

  /** A lit wall lantern (decor frame 1) plus its glow. */
  wallLantern(x: number, y: number, radius = 60): void {
    this.wall('lantern_wall', x, y, 1, 1);
    this.light(x, y, { radius, color: GLOW.lamp, intensity: 0.8, flicker: 0.12, dy: 2 });
  }

  /** A window piece on the lower wall row (no light: static map lights burn all night indoors). */
  window(x: number, y: number, kind: 'window' | 'window_wide' | 'window_round' = 'window'): void {
    this.wall(kind, x, y, kind === 'window_wide' ? 2 : 1);
  }

  light(x: number, y: number, l: LightSpec): void { this.m.light(x, y, l); }

  /** Named spot (NPC schedules). */
  spot(name: string, x: number, y: number, facing?: Dir): void { this.m.spot(name, x, y, facing); }

  /** A seat object with a named spot on it (the villager sits there). */
  seat(name: string, id: string, x: number, y: number, facing: Dir, state?: Record<string, Json>): void {
    this.put(id, x, y, state);
    this.spot(name, x, y, facing);
  }

  /**
   * The way out: a 2-wide entry mat on the bottom floor row at (x, y) with a `walk` warp back outside, and the
   * `entry` spot just inside (one tile north of the mat's left tile, facing into the room).
   */
  exit(x: number, y: number, to: ExitTarget): void {
    this.put('entry_mat', x, y);
    this.m.warp({ area: { x, y, w: 2, h: 1 }, to: { map: to.map, spot: to.spot, facing: 'down' }, kind: 'walk' });
    this.spot('entry', x, y - 1, 'up');
    this.spot('exit', x, y, 'down');
  }

  /** Shop zone `shop.<id>` over the customer tiles in front of the counter. */
  shop(id: string, x: number, y: number, w: number, h: number, keeperSpot = 'counter'): void {
    this.m.zone(`shop.${id}`, { x, y, w, h }, { shop: id, counter: keeperSpot });
  }
}

export function room(m: MapBuilder): Room { return new Room(m); }
