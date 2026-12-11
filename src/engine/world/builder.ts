/** MapBuilder implementation: deterministic painter handed to MapDef.build. Writes straight into a WorldMap (no journal). */
import { TILE, type Dir, type Json, type Rect } from '@/core/types';
import type { LightSpec } from '@/core/schema/common';
import type { Layer } from '@/core/render';
import type { MapBuilder, Warp } from '@/core/world';
import type { WorldMap } from './map';
import { Rand, fractalNoise, hashString, noise1 } from './rng';
import { cloneJson } from './journal';

export class Builder implements MapBuilder {
  readonly rng: Rand;
  readonly width: number;
  readonly height: number;

  constructor(private readonly m: WorldMap, seed: number) {
    this.rng = new Rand(seed);
    this.width = m.width;
    this.height = m.height;
  }

  private idx(terrain: string): number { return this.m.world.terrain.idx(terrain); }
  private put(x: number, y: number, t: number): void {
    if (x >= 0 && y >= 0 && x < this.width && y < this.height) this.m.grid[y * this.width + x] = t;
  }
  private terrainIdxAt(x: number, y: number): number {
    return x >= 0 && y >= 0 && x < this.width && y < this.height ? this.m.grid[y * this.width + x]! : 0;
  }
  /** Resolve an `on` filter to a set of terrain indices (null = any). */
  private onSet(on?: string[]): Set<number> | null { return on ? new Set(on.map((t) => this.idx(t))) : null; }

  fill(terrain: string): void { this.m.grid.fill(this.idx(terrain)); }
  set(tx: number, ty: number, terrain: string): void { this.put(tx, ty, this.idx(terrain)); }
  get(tx: number, ty: number): string { return this.m.world.terrain.id(this.terrainIdxAt(tx, ty)); }

  rect(terrain: string, x: number, y: number, w: number, h: number): void {
    const t = this.idx(terrain);
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) this.put(xx, yy, t);
  }

  /** Tiles whose centre lies inside the ellipse centred on tile (cx, cy)'s centre with radii rx, ry (tiles). */
  ellipse(terrain: string, cx: number, cy: number, rx: number, ry: number): void {
    const t = this.idx(terrain);
    const ccx = cx + 0.5, ccy = cy + 0.5;
    const erx = Math.max(0.5, rx), ery = Math.max(0.5, ry);
    for (let y = Math.floor(ccy - ery); y <= Math.ceil(ccy + ery); y++) {
      for (let x = Math.floor(ccx - erx); x <= Math.ceil(ccx + erx); x++) {
        const dx = (x + 0.5 - ccx) / erx, dy = (y + 0.5 - ccy) / ery;
        if (dx * dx + dy * dy <= 1) this.put(x, y, t);
      }
    }
  }

  /** Fill a polygon given in tile coordinates (vertices at tile centres); even-odd rule on tile centres, plus its outline. */
  poly(terrain: string, points: [number, number][]): void {
    if (points.length < 3) { this.path(terrain, points, 1); return; }
    const t = this.idx(terrain);
    let minY = Infinity, maxY = -Infinity, minX = Infinity, maxX = -Infinity;
    for (const [x, y] of points) { minY = Math.min(minY, y); maxY = Math.max(maxY, y); minX = Math.min(minX, x); maxX = Math.max(maxX, x); }
    for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
      for (let x = Math.floor(minX); x <= Math.ceil(maxX); x++) {
        let inside = false;
        for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
          const [xi, yi] = points[i]!, [xj, yj] = points[j]!;
          if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
        }
        if (inside) this.put(x, y, t);
      }
    }
    this.path(terrain, [...points, points[0]!], 1);
  }

  /**
   * Stroke a polyline (points are tile coords) with a square brush `width` tiles wide. The stroke is always 4-connected
   * so a width-1 path is walkable. `wobble` (tiles) bends the line sideways and varies its width with smooth noise.
   */
  path(terrain: string, points: [number, number][], width = 1, wobble = 0): void {
    if (points.length === 0) return;
    const t = this.idx(terrain);
    const seed = this.rng.int(0, 0x7fffffff);
    let travelled = 0;
    let lastX = NaN, lastY = NaN;
    const stamp = (cx: number, cy: number, w: number): void => {
      const size = Math.max(1, Math.round(w));
      const x0 = Math.floor(cx - size / 2 + 0.5), y0 = Math.floor(cy - size / 2 + 0.5);
      for (let y = y0; y < y0 + size; y++) for (let x = x0; x < x0 + size; x++) this.put(x, y, t);
    };
    const visit = (px: number, py: number, w: number): void => {
      const cx = Math.floor(px), cy = Math.floor(py);
      if (cx === lastX && cy === lastY) return;
      if (Number.isNaN(lastX)) { stamp(cx, cy, w); lastX = cx; lastY = cy; return; }
      // walk cell by cell (x first) so the stroke stays 4-connected even across jumps
      while (lastX !== cx || lastY !== cy) {
        if (lastX !== cx) lastX += Math.sign(cx - lastX); else lastY += Math.sign(cy - lastY);
        stamp(lastX, lastY, w);
      }
    };
    if (points.length === 1) { visit(points[0]![0] + 0.5, points[0]![1] + 0.5, width); return; }
    for (let i = 0; i < points.length - 1; i++) {
      const [ax, ay] = points[i]!, [bx, by] = points[i + 1]!;
      const dx = bx - ax, dy = by - ay;
      const len = Math.hypot(dx, dy);
      if (len === 0) continue;
      const nx = -dy / len, ny = dx / len;
      const steps = Math.ceil(len / 0.2);
      for (let s = i === 0 ? 0 : 1; s <= steps; s++) {
        const f = s / steps;
        const d = travelled + f * len;
        // taper the sideways bend to zero at the very ends so paths still meet their endpoints
        const edge = i === 0 && f * len < 1 ? f * len : i === points.length - 2 && (1 - f) * len < 1 ? (1 - f) * len : 1;
        const off = wobble ? (noise1(d * 0.18, seed) * 2 - 1) * wobble * edge : 0;
        const wv = wobble ? width + (noise1(d * 0.3 + 97, seed) * 2 - 1) * wobble * 0.5 : width;
        visit(ax + dx * f + nx * off + 0.5, ay + dy * f + ny * off + 0.5, Math.max(1, wv));
      }
      travelled += len;
    }
  }

  /**
   * Organic patches inside `area`: paints tiles where 2-octave value noise exceeds `threshold` (0..1, default 0.55 ->
   * roughly a third of the area). `scale` is the blob size in tiles (default 6). `on` limits which terrains are replaced.
   */
  patches(terrain: string, area: Rect, opts: { scale?: number; threshold?: number; on?: string[] } = {}): void {
    const t = this.idx(terrain);
    const scale = Math.max(0.5, opts.scale ?? 6), thr = opts.threshold ?? 0.55;
    const on = this.onSet(opts.on);
    const seed = this.rng.int(0, 0x7fffffff);
    for (let y = area.y; y < area.y + area.h; y++) for (let x = area.x; x < area.x + area.w; x++) {
      if (on && !on.has(this.terrainIdxAt(x, y))) continue;
      if (fractalNoise(x / scale, y / scale, seed) > thr) this.put(x, y, t);
    }
  }

  ascii(rows: string[], legend: Record<string, string>, ox = 0, oy = 0): void {
    const map = new Map<string, number>();
    for (const ch in legend) map.set(ch, this.idx(legend[ch]!));
    for (let y = 0; y < rows.length; y++) {
      const row = rows[y]!;
      for (let x = 0; x < row.length; x++) {
        const ch = row[x]!;
        if (ch === ' ') continue;
        const t = map.get(ch);
        if (t !== undefined) this.put(ox + x, oy + y, t);
      }
    }
  }

  replace(from: string, to: string, area?: Rect): void {
    const f = this.idx(from), t = this.idx(to);
    const a = area ?? { x: 0, y: 0, w: this.width, h: this.height };
    for (let y = a.y; y < a.y + a.h; y++) for (let x = a.x; x < a.x + a.w; x++) if (this.terrainIdxAt(x, y) === f) this.put(x, y, t);
  }

  object(type: string, tx: number, ty: number, state?: Record<string, Json>): boolean {
    const def = this.m.world.objectDef(type);
    if (!this.m.fits(def, tx, ty, false)) return false;
    this.m.rawInsert(this.m.nextUid, type, tx, ty, cloneJson(state ?? {}), true);
    return true;
  }

  /**
   * Scatter objects: `density` is the expected fraction of tiles in `area` that receive one (before rejections).
   * Candidates are rejected if the footprint is blocked, any footprint tile's terrain is not in `on`, it overlaps an
   * `avoid` rect, or another object lies within `spacing` tiles (Chebyshev) of the footprint.
   */
  scatter(types: string | (string | [string, number])[], area: Rect, opts: { density: number; on?: string[]; avoid?: Rect[]; spacing?: number }): number {
    const list: [string, number][] = (typeof types === 'string' ? [types] : types).map((t) => (typeof t === 'string' ? [t, 1] : t));
    if (!list.length || area.w <= 0 || area.h <= 0) return 0;
    const on = this.onSet(opts.on);
    const tries = Math.round(area.w * area.h * Math.max(0, opts.density));
    const sp = Math.max(0, opts.spacing ?? 0);
    let placed = 0;
    for (let n = 0; n < tries; n++) {
      const x = area.x + Math.floor(this.rng.next() * area.w);
      const y = area.y + Math.floor(this.rng.next() * area.h);
      const type = this.rng.weighted(list, (e) => e[1])![0];
      const [w, h] = this.m.size(type);
      if (on) {
        let ok = true;
        for (let yy = y; yy < y + h && ok; yy++) for (let xx = x; xx < x + w && ok; xx++) ok = on.has(this.terrainIdxAt(xx, yy));
        if (!ok) continue;
      }
      if (opts.avoid?.some((r) => x < r.x + r.w && x + w > r.x && y < r.y + r.h && y + h > r.y)) continue;
      if (sp > 0 && this.m.objectsIn({ x: x - sp, y: y - sp, w: w + sp * 2, h: h + sp * 2 }).length) continue;
      if (this.object(type, x, y)) placed++;
    }
    return placed;
  }

  decor(sprite: string, tx: number, ty: number, opts: { layer?: Layer; frame?: number; dx?: number; dy?: number; sway?: number } = {}): void {
    this.m.decor.push({
      sprite, x: tx * TILE + TILE / 2 + (opts.dx ?? 0), y: (ty + 1) * TILE + (opts.dy ?? 0),
      ...(opts.layer ? { layer: opts.layer } : {}), ...(opts.frame !== undefined ? { frame: opts.frame } : {}),
      ...(opts.sway ? { sway: opts.sway } : {}),
    });
  }

  /** Per-tile chance `density` of a decor sprite with a little positional jitter; skips solid or occupied tiles. */
  scatterDecor(sprites: string | string[], area: Rect, opts: { density: number; on?: string[]; sway?: number; layer?: Layer }): number {
    const list = typeof sprites === 'string' ? [sprites] : sprites;
    if (!list.length) return 0;
    const on = this.onSet(opts.on);
    let n = 0;
    for (let y = area.y; y < area.y + area.h; y++) for (let x = area.x; x < area.x + area.w; x++) {
      if (!this.rng.chance(opts.density)) continue;
      const sprite = this.rng.pick(list);
      const dx = this.rng.int(-4, 4), dy = this.rng.int(-5, 0);
      if (!this.m.inBounds(x, y) || (on && !on.has(this.terrainIdxAt(x, y)))) continue;
      if (this.m.occ[y * this.width + x] || this.m.world.terrain.solid[this.terrainIdxAt(x, y)]) continue;
      this.decor(sprite, x, y, { dx, dy, ...(opts.sway ? { sway: opts.sway } : {}), ...(opts.layer ? { layer: opts.layer } : {}) });
      n++;
    }
    return n;
  }

  warp(w: Warp): void { this.m.warps.push(cloneJson(w)); }
  spot(name: string, tx: number, ty: number, facing?: Dir): void {
    const i = this.m.spots.findIndex((s) => s.name === name);
    const s = facing ? { name, tx, ty, facing } : { name, tx, ty };
    if (i >= 0) this.m.spots[i] = s; else this.m.spots.push(s);
  }
  zone(id: string, area: Rect, props?: Record<string, Json>): void {
    this.m.zones.push(props ? { id, area: { ...area }, props: cloneJson(props) } : { id, area: { ...area } });
  }
  light(tx: number, ty: number, light: LightSpec): void { this.m.lights.push({ tx, ty, light: { ...light } }); }
  isFree(tx: number, ty: number): boolean { return this.m.isFree(tx, ty); }
}

/** Seed of a map instance: hash of the world seed and the full instance id ('depths:12'). */
export function mapSeed(worldSeed: number, instanceId: string): number { return hashString(instanceId, worldSeed) || 1; }
