/**
 * Village map kit: small, readable helpers on top of `MapBuilder` used by `kettlewick.ts` (owner: map-village).
 * Everything is deterministic (only `m.rng`). Coordinates are tiles; `(tx, ty)` of a building = footprint top-left.
 *
 *   const v = new Village(m, ctx);
 *   v.building('build.pantry', 37, 33);                      // + door warp + spot door.pantry on the tile in front
 *   v.lanternsAlong([[10, 4], [30, 4]], 7);                  // lantern posts beside a street
 *   v.tree('goldfan', 60, 46);                               // object if a tree ObjectDef exists, else decor
 */
import type { MapBuildCtx, MapBuilder } from '@/core/world';
import type { Dir, Json } from '@/core/types';
import type { ObjectDef } from '@/core/schema/world';

export type Pt = [number, number];
export interface Rect { x: number; y: number; w: number; h: number }

/** Footprints/doors of the village buildings (src/art/buildings/README.md); the ObjectDef wins when it exists. */
const FALLBACK: Record<string, { size: [number, number]; door: [number, number]; interior?: string }> = {
  'build.pantry': { size: [6, 4], door: [2, 3], interior: 'int.pantry' },
  'build.teahouse': { size: [8, 5], door: [3, 4], interior: 'int.teahouse' },
  'build.forge': { size: [6, 4], door: [2, 3], interior: 'int.smithy' },
  'build.carpentry': { size: [6, 4], door: [1, 3], interior: 'int.carpenter' },
  'build.apothecary': { size: [5, 4], door: [2, 3], interior: 'int.apothecary' },
  'build.archive': { size: [7, 5], door: [3, 4], interior: 'int.archive' },
  'build.school': { size: [6, 4], door: [3, 3], interior: 'int.school' },
  'build.fishmonger': { size: [5, 4], door: [4, 3], interior: 'int.fishmonger' },
  'build.elder_hall': { size: [8, 5], door: [3, 4], interior: 'int.elder_hall' },
  'build.ferry_hut': { size: [4, 3], door: [1, 2], interior: 'int.ferry_hut' },
  'build.courier_loft': { size: [4, 3], door: [1, 2], interior: 'int.courier_loft' },
  'build.house_a': { size: [5, 4], door: [2, 3], interior: 'int.hask_house' },
  'build.house_b': { size: [6, 4], door: [2, 3], interior: 'int.quince_house' },
  'build.house_c': { size: [5, 4], door: [1, 3], interior: 'int.brandt_house' },
  'build.house_d': { size: [6, 4], door: [2, 3], interior: 'int.thane_house' },
  'build.house_e': { size: [4, 3], door: [1, 2], interior: 'int.wick_cottage' },
  'build.house_f': { size: [4, 4], door: [1, 3], interior: 'int.lamp_loft' },
  'build.house_g': { size: [5, 4], door: [3, 3], interior: 'int.maren_house' },
};

/** State given to every fixture the village owns (lanterns, fences, benches…): see README_kettlewick REQUESTS. */
export const FIXED: Record<string, Json> = { fixed: true };

/** Terrains that count as laid ways (lanterns and scatter keep off them). */
export const WAYS = new Set(['path_cobble', 'path_stone', 'path_plank', 'dirt', 'gravel', 'bridge_wood', 'bridge_wood_ns', 'stairs_stone']);
const WET = new Set(['water', 'deep_water', 'water_pond']);
/** Ripe frame of crop sprites (= stages.length, src/art/crops/README.md); 4 unless listed. */
const RIPE: Record<string, number> = { perilla: 3, kale: 3, turnip: 3 };

export interface PlacedBuilding { id: string; tx: number; ty: number; w: number; h: number; door: Pt; front: Pt; interior: string }

export class Village {
  readonly buildings: PlacedBuilding[] = [];
  /** Tiles that must stay walkable (door fronts, exits): scatter and fixtures avoid them. */
  readonly clear: Rect[] = [];
  readonly lanterns: Pt[] = [];
  readonly failed: string[] = [];

  constructor(readonly m: MapBuilder, readonly ctx: MapBuildCtx) {}

  // ------------------------------------------------------------------ lookups
  def(id: string): ObjectDef | undefined {
    try { return this.ctx.game?.content?.objects?.find(id); } catch { return undefined; }
  }
  hasDef(id: string): boolean { return !!this.def(id); }
  hasSprite(id: string): boolean {
    try { return !!this.ctx.game?.sprites?.has(id); } catch { return false; }
  }
  t(x: number, y: number): string { return this.m.get(x, y); }
  isWay(x: number, y: number): boolean { return WAYS.has(this.t(x, y)); }
  isWet(x: number, y: number): boolean { return WET.has(this.t(x, y)); }
  inClear(x: number, y: number): boolean { return this.clear.some((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h); }
  keepClear(x: number, y: number, w = 1, h = 1): void { this.clear.push({ x, y, w, h }); }

  // ------------------------------------------------------------------ objects
  /** Place an object; remembers failures (checked by the scratch verifier through `village.failed`). */
  obj(type: string, tx: number, ty: number, state?: Record<string, Json>): boolean {
    const ok = this.m.object(type, tx, ty, state);
    if (!ok) this.failed.push(`${type}@${tx},${ty}`);
    return ok;
  }
  /** Place unless the tile is reserved; quiet on failure (for optional dressing). */
  soft(type: string, tx: number, ty: number, state?: Record<string, Json>): boolean {
    if (this.inClear(tx, ty)) return false;
    return this.m.object(type, tx, ty, state);
  }

  /**
   * A building exterior with its door warp and `door.<interior without int.>` spot on the tile in front of the door.
   * `interior` overrides `props.interior` (e.g. the courier loft re-uses the ferry-hut exterior).
   */
  building(id: string, tx: number, ty: number, interior?: string): PlacedBuilding {
    const d = this.def(id);
    const fb = FALLBACK[id];
    const size = (d?.size ?? fb?.size ?? [4, 3]) as [number, number];
    const door = ((d?.props?.door as [number, number] | undefined) ?? fb?.door ?? [1, size[1] - 1]) as [number, number];
    const into = interior ?? (d?.props?.interior as string | undefined) ?? fb?.interior ?? `int.${id.replace(/^build\./, '')}`;
    this.obj(id, tx, ty);
    const fx = tx + door[0], fy = ty + door[1] + 1;
    this.m.warp({ area: { x: fx, y: fy, w: 1, h: 1 }, to: { map: into, spot: 'entry', facing: 'up' }, kind: 'door' });
    this.m.spot(`door.${into.replace(/^int\./, '')}`, fx, fy, 'down');
    this.keepClear(fx, fy, 1, 2);
    const b: PlacedBuilding = { id, tx, ty, w: size[0], h: size[1], door: [tx + door[0], ty + door[1]], front: [fx, fy], interior: into };
    this.buildings.push(b);
    return b;
  }

  /** A lantern-type fixture plus bookkeeping (the light comes from the ObjectDef). */
  lantern(type: string, tx: number, ty: number): boolean {
    if (this.inClear(tx, ty)) { this.failed.push(`${type}@${tx},${ty} (reserved)`); return false; }
    const ok = this.m.object(type, tx, ty, FIXED);
    if (ok) this.lanterns.push([tx, ty]); else this.failed.push(`${type}@${tx},${ty}`);
    return ok;
  }

  /**
   * Lantern posts beside a street polyline: every `every` tiles, alternating sides, `off` tiles from the centre line.
   * Skips spots that are on a way, wet, reserved or blocked (tries the other side, then one tile further).
   */
  lanternsAlong(pts: Pt[], every = 7, off = 2, type = 'lantern.post', phase = 0): number {
    let n = 0, side = 1, acc = every - phase;
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i]!, [bx, by] = pts[i + 1]!;
      const len = Math.hypot(bx - ax, by - ay);
      if (!len) continue;
      const nx = -(by - ay) / len, ny = (bx - ax) / len;
      for (let s = 0; s < len; s += 1) {
        acc += 1;
        if (acc < every) continue;
        const px = ax + ((bx - ax) * s) / len, py = ay + ((by - ay) * s) / len;
        let placed = false;
        for (const sd of [side, -side]) {
          for (const o of [off, off + 1]) {
            const x = Math.round(px + nx * o * sd), y = Math.round(py + ny * o * sd);
            if (this.isWay(x, y) || this.isWet(x, y) || !this.m.isFree(x, y) || this.inClear(x, y)) continue;
            if (this.lanterns.some(([lx, ly]) => Math.abs(lx - x) + Math.abs(ly - y) < 4)) { placed = true; break; }
            if (this.lantern(type, x, y)) { placed = true; n++; break; }
          }
          if (placed) break;
        }
        if (placed) { acc = 0; side = -side; }
      }
    }
    return n;
  }

  /** A tree: the `tree.<id>` ObjectDef when one exists (protected), else seasonal decor at its mature frame. */
  tree(id: string, tx: number, ty: number, dx = 0): void {
    if (this.hasDef(`tree.${id}`) && this.m.object(`tree.${id}`, tx, ty, { ...FIXED, protected: true, mature: true })) return;
    this.m.decor(`tree.${id}`, tx, ty, { dx });
  }

  /** A 2×1 bench (stone or wood) with an optional `sit` spot on its left (and right) tile. */
  bench(kind: 'stone' | 'wood', tx: number, ty: number, spot?: string, spot2?: string, facing: Dir = 'down'): void {
    this.obj(kind === 'stone' ? 'struct.bench_stone' : 'struct.bench_wood', tx, ty, FIXED);
    if (spot) this.m.spot(spot, tx, ty, facing);
    if (spot2) this.m.spot(spot2, tx + 1, ty, facing);
  }

  /** A fence run (connects automatically); `gaps` are tile indices along the run left open. */
  fence(kind: 'bamboo' | 'wood' | 'stone' | 'rope', pts: Pt[], gaps: Pt[] = []): void {
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i]!, [bx, by] = pts[i + 1]!;
      const n = Math.max(Math.abs(bx - ax), Math.abs(by - ay));
      for (let s = i === 0 ? 0 : 1; s <= n; s++) {
        const x = ax + Math.sign(bx - ax) * s, y = ay + Math.sign(by - ay) * s;
        if (gaps.some(([gx, gy]) => gx === x && gy === y) || this.inClear(x, y)) continue;
        if (this.isWay(x, y) || this.isWet(x, y)) continue;
        this.m.object(`fence.${kind}`, x, y, FIXED);
      }
    }
  }

  /** A signpost with text (behaviour `sign`). */
  sign(tx: number, ty: number, text: string, type = 'struct.signpost'): void {
    if (this.inClear(tx, ty) || !this.m.object(type, tx, ty, { ...FIXED, text })) this.failed.push(`${type}@${tx},${ty}`);
  }

  /** Crop sprites as decor (gardens, tea plots): one per tile in `area`, every `step` tiles, mostly ripe. */
  plot(crops: string[], area: Rect, step = 1): void {
    for (let y = area.y; y < area.y + area.h; y += step) for (let x = area.x; x < area.x + area.w; x += step) {
      if (!this.m.isFree(x, y)) continue;
      const c = crops.length === 1 ? crops[0]! : crops[(x + y * 3) % crops.length]!;
      this.crop(c, x, y);
    }
  }

  /** One crop sprite as decor at its ripe frame (sometimes one stage younger, so rows look tended, not stamped). */
  crop(id: string, tx: number, ty: number, young = 0.2): void {
    const ripe = RIPE[id] ?? 4;
    this.m.decor(`crop.${id}`, tx, ty, { frame: this.m.rng.chance(young) ? ripe - 1 : ripe });
  }

  /**
   * The nearest free land tile (not a laid way) that touches water, searching outwards from (x, y); falls back to
   * (x, y). Used for river-bank spots so they survive river tweaks.
   */
  shore(x: number, y: number, r = 5): [number, number] {
    for (let d = 0; d <= r; d++) for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== d) continue;
      const tx = x + dx, ty = y + dy;
      if (tx < 0 || ty < 0 || tx >= this.m.width || ty >= this.m.height) continue;
      if (this.isWet(tx, ty) || this.isWay(tx, ty) || !this.m.isFree(tx, ty)) continue;
      if (this.isWet(tx + 1, ty) || this.isWet(tx - 1, ty) || this.isWet(tx, ty + 1) || this.isWet(tx, ty - 1)) return [tx, ty];
    }
    return [x, y];
  }

  /** Decor at a tile only if the sprite is known (or always, when no sprite store is available). */
  deco(sprite: string, tx: number, ty: number, opts: { dx?: number; dy?: number; frame?: number; layer?: 'detail' | 'sorted' } = {}): void {
    this.m.decor(sprite, tx, ty, opts);
  }
}

/** Points along a polyline every `step` tiles (inclusive of the ends). */
export function sample(pts: Pt[], step = 1): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i]!, [bx, by] = pts[i + 1]!;
    const len = Math.hypot(bx - ax, by - ay);
    for (let s = 0; s < len; s += step) out.push([Math.round(ax + ((bx - ax) * s) / len), Math.round(ay + ((by - ay) * s) / len)]);
  }
  const last = pts[pts.length - 1];
  if (last) out.push([last[0], last[1]]);
  return out;
}
