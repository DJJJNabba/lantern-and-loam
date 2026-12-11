/**
 * Shared map kit for the wild maps B (owner: map-wilds-b): paddies, high_pasture, steamrest, shrine_ruins,
 * hollow_stair, cloudgate. Deterministic: layout uses a FIXED-seed builder (`layoutBuilder`), trees/nodes/decor `m.rng`.
 *
 *   Kit            one object per map build: kept spots, open mask (where trees/nodes must not go), helpers
 *   band()         a rock/wall band along a row range (cliff/terrace_wall, ≥ 2 rows so it reads as height)
 *   fenceLine()    straight runs of connecting fence/gate objects
 *   greatLanternAt the great lantern + offering stone + stand spot with explicit offsets (lantern footprints differ)
 *   flagGate()     a walk-warp "gate" into a flag-gated pocket of the same map (upper meadow, bathhouse)
 */
import type { Dir, Json, Rect } from '@/core/types';
import type { MapBuilder } from '@/core/world';
import { Mask, layoutBuilder } from './grid';
import { must, sign } from './poi';

export { must, sign };

export class Kit {
  readonly W: number;
  readonly H: number;
  /** Fixed-seed builder for layout decisions. */
  readonly L: MapBuilder;
  /** Tiles kept clear of trees, nodes and scatter (paths, spots, building aprons). */
  readonly open: Mask;
  /** Tree trunks placed so far (spacing across passes). */
  readonly trees: Mask;

  constructor(readonly m: MapBuilder, readonly id: string) {
    this.W = m.width; this.H = m.height;
    this.L = layoutBuilder(m, id);
    this.open = new Mask(this.W, this.H);
    this.trees = new Mask(this.W, this.H);
  }

  /** A named spot; its tile (and `r` round it) stays clear of later tree/node passes. */
  spot(name: string, x: number, y: number, facing?: Dir, r = 1): void {
    this.m.spot(name, x, y, facing);
    this.open.rect(x - r, y - r, r * 2 + 1, r * 2 + 1);
  }

  keep(x: number, y: number, w: number, h: number): void { this.open.rect(x, y, w, h); }

  /** Object that must fit (throws in tests); its footprint is kept open. */
  put(type: string, x: number, y: number, state?: Record<string, Json>, w = 1, h = 1): void {
    must(this.m, type, x, y, state);
    this.open.rect(x, y, w, h);
  }

  /** Object that may fail silently (decorative extras). */
  maybe(type: string, x: number, y: number, state?: Record<string, Json>): boolean {
    const ok = this.m.object(type, x, y, state);
    if (ok) this.open.set(x, y);
    return ok;
  }

  /** A fixed prop lantern (never pickable on wild maps). */
  lamp(type: string, x: number, y: number, extra: Record<string, Json> = {}): void {
    this.put(type, x, y, { fixed: true, ...extra });
  }

  rect(t: string, x: number, y: number, w: number, h: number): void { this.m.rect(t, x, y, w, h); }
  is(x: number, y: number, ...ts: string[]): boolean { return ts.includes(this.m.get(x, y)); }
}

/** Paint `terrain` over rows y..y+h-1 for x in [x0, x1]. */
export function band(m: MapBuilder, terrain: string, x0: number, x1: number, y: number, h = 2): void {
  m.rect(terrain, x0, y, x1 - x0 + 1, h);
}

/** A straight fence run from (x0,y0) to (x1,y1) (horizontal or vertical); `gates` = tiles that get a gate instead
 * (gateType '' = leave an open gap: test worlds and NPC paths treat any gate object as solid). */
export function fenceLine(m: MapBuilder, type: string, x0: number, y0: number, x1: number, y1: number,
  gates: [number, number][] = [], gateType = 'gate.wood', gateState: Record<string, Json> = { open: true }): void {
  const dx = Math.sign(x1 - x0), dy = Math.sign(y1 - y0);
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  for (let i = 0; i <= n; i++) {
    const x = x0 + dx * i, y = y0 + dy * i;
    if (gates.some(([gx, gy]) => gx === x && gy === y)) { if (gateType) m.object(gateType, x, y, gateState); }
    else m.object(type, x, y);
  }
}

/**
 * A great lantern and its offering stone. `stone` = top-left of the 2×1 offering stone; `stand` = the lantern spot
 * (`lantern_<kind>`, the tile the player stands on to offer, facing up).
 */
export function greatLanternAt(k: Kit, kind: string, lantern: [number, number], stone: [number, number],
  stand: [number, number], inscription: string, size: [number, number] = [1, 1]): void {
  k.put(`struct.lantern_${kind}`, lantern[0], lantern[1], undefined, size[0], size[1]);
  sign(k.m, 'struct.offering_stone', stone[0], stone[1], inscription, undefined, { lantern: kind });
  k.keep(stone[0], stone[1], 2, 1);
  k.spot(`lantern_${kind}`, stand[0], stand[1], 'up');
}

/**
 * A flag-gated entrance to a pocket of the same map. `outside` warp tile → spot `inSpot`; `inside` warp tile →
 * spot `outSpot`. Both warps `requires` the flag (so the pocket stays shut until the boon) with `lockedText`.
 */
export function flagGate(k: Kit, o: { outside: Rect; inside: Rect; inSpot: [string, number, number, Dir]; outSpot: [string, number, number, Dir]; flag: string; lockedText: string }): void {
  const { m } = k;
  m.warp({ area: o.outside, to: { map: k.id, spot: o.inSpot[0], facing: o.inSpot[3] }, kind: 'walk', requires: o.flag, lockedText: o.lockedText });
  m.warp({ area: o.inside, to: { map: k.id, spot: o.outSpot[0], facing: o.outSpot[3] }, kind: 'walk', requires: o.flag, lockedText: o.lockedText });
  k.spot(o.inSpot[0], o.inSpot[1], o.inSpot[2], o.inSpot[3]);
  k.spot(o.outSpot[0], o.outSpot[1], o.outSpot[2], o.outSpot[3]);
}

/** Windswept dressing: tall grass, tufts and flower drifts with strong sway (the wind shader bends them). */
export function windGrass(m: MapBuilder, area: Rect, on: string[], density = 1): void {
  m.scatterDecor('decor.tall_grass', area, { density: 0.05 * density, on, sway: 1.8 });
  m.scatterDecor(['decor.tuft.a', 'decor.tuft.b', 'decor.tuft.c'], area, { density: 0.09 * density, on, sway: 1.6 });
}

/** A drift of wildflowers centred on (cx,cy): dense in the middle, thinning out (seeded by `m.rng`). */
export function flowerDrift(m: MapBuilder, cx: number, cy: number, rx: number, ry: number, kinds: string[], density: number, on: string[], sway = 1.4): void {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
    if (x < 0 || y < 0 || x >= m.width || y >= m.height || !on.includes(m.get(x, y))) continue;
    const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
    if (d > 1 || !m.rng.chance(density * (1 - d * 0.7))) continue;
    m.decor(m.rng.pick(kinds), x, y, { dx: m.rng.int(-4, 4), dy: m.rng.int(-3, 1), sway });
  }
}

/** Nodes at the given weights within an area, kept off `avoid`. */
export function sprinkle(m: MapBuilder, area: Rect, avoid: Mask, count: number, on: string[], types: [string, number][]): void {
  let tot = 0; for (const [, w] of types) tot += w;
  for (let n = 0; n < count * 3 && count > 0; n++) {
    const x = area.x + m.rng.int(0, area.w - 1), y = area.y + m.rng.int(0, area.h - 1);
    if (avoid.has(x, y) || !on.includes(m.get(x, y))) continue;
    let r = m.rng.next() * tot, type = types[0]![0];
    for (const [id, w] of types) { r -= w; if (r <= 0) { type = id; break; } }
    if (m.object(type, x, y)) { avoid.set(x, y); count--; }
  }
}

export const R = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h });
