/**
 * Object placement bookkeeping for the planner: footprints, occupancy, route/reserved rules. Pure.
 */
import type { Json } from '@/core/types';
import { FLOOR, Grid, T_RESERVED, T_ROUTE, WATER } from './grid';

export interface PlacedObj { type: string; x: number; y: number; state?: Record<string, Json> }

/** Footprints that are not 1×1 (must match the ObjectDefs). */
export const SIZES: Record<string, [number, number]> = {
  'depths.lantern_rack': [2, 1], 'depths.boss_chest': [2, 1], 'depths.drip_slick': [2, 2], 'depths.mist_bank': [3, 3],
  'depths.ember_crack': [2, 1], 'depths.dream_pool': [2, 2], 'struct.ruin_wall': [2, 1],
  'depths.gate_dolm': [3, 1], 'depths.deep_door': [3, 1],
};

/** Objects that never block movement (floor-layer fixtures, hazards, the stairs, overhead mist). */
export const NON_SOLID = new Set([
  'depths.stairs_down', 'depths.loose_ceiling', 'depths.drip_slick', 'depths.mist_bank', 'depths.steam_vent',
  'depths.ember_crack', 'depths.dream_pool', 'depths.cave_pool',
]);

/** Breakable by players (behaviour `node`): solid, but never a permanent obstacle. */
export function isBreakable(type: string): boolean {
  return /^depths\.(rock_|vein_|gem_|seam_|glowmoss_clump|storage_jar|supply_crate)/.test(type);
}

export const sizeOf = (type: string): [number, number] => SIZES[type] ?? [1, 1];

export interface FitOpts {
  /** Allow a solid object on a main-route cell. */
  route?: boolean;
  /** Allow cells tagged reserved. */
  reserved?: boolean;
  /** Skip the "does not cut anything off" check (fixtures in dead-end niches, against walls by design). */
  anyFlow?: boolean;
}

export class Placer {
  readonly occ: Uint8Array;
  readonly objects: PlacedObj[] = [];
  constructor(readonly g: Grid) { this.occ = new Uint8Array(g.w * g.h); }

  fits(type: string, x: number, y: number, o: FitOpts = {}): boolean {
    const [w, h] = sizeOf(type);
    const water = type === 'depths.cave_pool';
    const solid = !NON_SOLID.has(type);
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) {
      if (!this.g.inner(xx, yy)) return false;
      const i = yy * this.g.w + xx;
      if (this.occ[i]) return false;
      const c = this.g.c[i];
      if (water ? c !== WATER : c !== FLOOR) return false;
      const t = this.g.tag[i]!;
      if (!o.reserved && t & T_RESERVED) return false;
      if (solid && !o.route && t & T_ROUTE) return false;
    }
    return true;
  }

  put(type: string, x: number, y: number, state?: Record<string, Json>, o: FitOpts = {}): boolean {
    if (!this.fits(type, x, y, o)) return false;
    const [w, h] = sizeOf(type);
    if (!NON_SOLID.has(type) && !isBreakable(type) && !o.anyFlow && !this.keepsFlow(x, y, w, h)) return false;
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) this.occ[yy * this.g.w + xx] = 1;
    this.objects.push(state ? { type, x, y, state } : { type, x, y });
    return true;
  }

  free(x: number, y: number): boolean { return this.g.in(x, y) && !this.occ[y * this.g.w + x]; }

  /**
   * A permanent obstacle at (x,y,w,h) must not cut a pocket off: every passable cell around it must still reach
   * the others within a small window when the footprint is blocked.
   */
  keepsFlow(x: number, y: number, w: number, h: number): boolean {
    const g = this.g;
    const inFoot = (cx: number, cy: number) => cx >= x && cx < x + w && cy >= y && cy < y + h;
    const pass = (cx: number, cy: number) => !inFoot(cx, cy) && !this.blocks(cx, cy);
    const ring: number[] = [];
    for (let cy = y - 1; cy <= y + h; cy++) for (let cx = x - 1; cx <= x + w; cx++) {
      if (inFoot(cx, cy) || !g.in(cx, cy) || !pass(cx, cy)) continue;
      if (cx !== x - 1 && cx !== x + w && cy !== y - 1 && cy !== y + h) continue;
      ring.push(cy * g.w + cx);
    }
    if (ring.length <= 1) return ring.length === 1;
    const R = 6;
    const seen = new Set<number>([ring[0]!]);
    const q = [ring[0]!];
    for (let k = 0; k < q.length; k++) {
      const j = q[k]!;
      const jx = j % g.w, jy = (j - jx) / g.w;
      for (const [nx, ny] of [[jx + 1, jy], [jx - 1, jy], [jx, jy + 1], [jx, jy - 1]] as const) {
        if (!g.in(nx, ny) || nx < x - R || nx > x + w + R || ny < y - R || ny > y + h + R) continue;
        const n = ny * g.w + nx;
        if (!seen.has(n) && pass(nx, ny)) { seen.add(n); q.push(n); }
      }
    }
    return ring.every((c) => seen.has(c));
  }

  /** True when the cell blocks walking permanently (wall/water or a solid unbreakable object). */
  blocks(x: number, y: number, breakableBlocks = false): boolean {
    if (!this.g.walk(x, y)) return true;
    if (!this.occ[y * this.g.w + x]) return false;
    const o = this.objectAt(x, y);
    if (!o || NON_SOLID.has(o.type)) return false;
    return breakableBlocks || !isBreakable(o.type);
  }

  objectAt(x: number, y: number): PlacedObj | undefined {
    for (const o of this.objects) {
      const [w, h] = sizeOf(o.type);
      if (x >= o.x && x < o.x + w && y >= o.y && y < o.y + h) return o;
    }
    return undefined;
  }

  /** Reserve a square around a cell (nothing placed there later). */
  reserve(x: number, y: number, rad: number): void {
    for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) this.g.mark(x + dx, y + dy, T_RESERVED);
  }
}
