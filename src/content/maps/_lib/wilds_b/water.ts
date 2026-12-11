/**
 * Water for the wild maps (copied from _lib/wilds_a for map-wilds-b; owner of this copy: map-wilds-b): lakes with depth from the shoreline, streams, shore dressing.
 */
import type { MapBuilder } from '@/core/world';
import { Mask, noiseField, trailMask, type Pt } from './grid';

const WATERS = new Set(['water', 'water_lake', 'water_pond', 'tarn_deep', 'deep_water', 'water_spring']);
export const isWaterId = (t: string): boolean => WATERS.has(t);

/**
 * Paint a lake from a mask: `shallow` everywhere, `deep` where the (chamfer, near-Euclidean) distance to land is
 * ≥ `deepAt` give or take `ragged` tiles of seeded noise, so the drop-off follows the shore without stair-steps.
 * Returns the distance field (tiles from land; 0 on land).
 */
export function lake(m: MapBuilder, water: Mask, o: { shallow: string; deep?: string; deepAt?: number; ragged?: number }): Float32Array {
  const d = chamfer(m.width, m.height, (x, y) => !water.has(x, y));
  const n = noiseField(m, 5);
  const rag = o.ragged ?? 1.5;
  water.forEach((x, y) => {
    const k = d[y * m.width + x]! + (n(x, y) - 0.5) * 2 * rag;
    m.set(x, y, o.deep && k >= (o.deepAt ?? 6) ? o.deep : o.shallow);
  });
  return d;
}

/** Two-pass chamfer distance (1 / √2 steps) to the nearest tile where `src` is true. */
export function chamfer(w: number, h: number, src: (x: number, y: number) => boolean): Float32Array {
  const d = new Float32Array(w * h).fill(1e9);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (src(x, y)) d[y * w + x] = 0;
  const at = (x: number, y: number): number => (x < 0 || y < 0 || x >= w || y >= h ? 1e9 : d[y * w + x]!);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    d[i] = Math.min(d[i]!, at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + Math.SQRT2, at(x + 1, y - 1) + Math.SQRT2);
  }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) {
    const i = y * w + x;
    d[i] = Math.min(d[i]!, at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + Math.SQRT2, at(x - 1, y + 1) + Math.SQRT2);
  }
  return d;
}

/** Carve a stream (returns its tiles). */
export function stream(m: MapBuilder, pts: Pt[], width = 2, wobble = 1, terrain = 'water'): Mask {
  const k = trailMask(m, pts, width, wobble);
  k.paint(m, terrain);
  return k;
}

/** Land tiles within `r` (Chebyshev) of water. */
export function shoreBand(m: MapBuilder, r: number, area = { x: 0, y: 0, w: m.width, h: m.height }): Mask {
  const out = new Mask(m.width, m.height);
  for (let y = area.y; y < area.y + area.h; y++) for (let x = area.x; x < area.x + area.w; x++) {
    if (isWaterId(m.get(x, y))) continue;
    let near = false;
    for (let dy = -r; dy <= r && !near; dy++) for (let dx = -r; dx <= r && !near; dx++) {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < m.width && ny < m.height) near = isWaterId(m.get(nx, ny));
    }
    if (near) out.set(x, y);
  }
  return out;
}

/** Water tiles touching land (orthogonally or diagonally). */
export function waterEdge(m: MapBuilder, kinds: string[]): [number, number][] {
  const out: [number, number][] = [];
  const ks = new Set(kinds);
  for (let y = 0; y < m.height; y++) for (let x = 0; x < m.width; x++) {
    if (!ks.has(m.get(x, y))) continue;
    let land = false;
    for (let dy = -1; dy <= 1 && !land; dy++) for (let dx = -1; dx <= 1 && !land; dx++) {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < m.width && ny < m.height && !isWaterId(m.get(nx, ny))) land = true;
    }
    if (land) out.push([x, y]);
  }
  return out;
}

/** Shore decor: reeds and cattails on the bank, lily pads on still margins, pebbles on sand/gravel. */
export function dressShore(m: MapBuilder, o: { lilies?: string[]; reeds?: number; lilyChance?: number; area?: { x: number; y: number; w: number; h: number } } = {}): void {
  const a = o.area ?? { x: 0, y: 0, w: m.width, h: m.height };
  const bank = shoreBand(m, 1, a);
  const reeds = o.reeds ?? 0.18;
  bank.forEach((x, y) => {
    const t = m.get(x, y);
    if ((t === 'grass' || t === 'grass_lush' || t === 'mud') && m.isFree(x, y) && m.rng.chance(reeds)) {
      m.decor(m.rng.chance(0.6) ? 'decor.reeds' : 'decor.cattails', x, y, { dx: m.rng.int(-3, 3), dy: m.rng.int(-3, 0), sway: 1.4 });
    } else if ((t === 'sand' || t === 'gravel') && m.rng.chance(0.14)) {
      m.decor(m.rng.pick(['decor.pebbles.a', 'decor.pebbles.b', 'decor.pebbles.c']), x, y, { dx: m.rng.int(-4, 4), dy: m.rng.int(-4, 0), layer: 'detail' });
    }
  });
  if (o.lilies?.length) {
    const chance = o.lilyChance ?? 0.1;
    for (const [x, y] of waterEdge(m, o.lilies)) {
      if (!m.rng.chance(chance)) continue;
      m.decor(m.rng.chance(0.25) ? 'decor.lily_pads.flower' : 'decor.lily_pads', x, y, { dx: m.rng.int(-4, 4), dy: m.rng.int(-6, -1), layer: 'detail' });
    }
  }
}
