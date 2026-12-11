/**
 * Trees, forests, thickets and the understory for the wild maps (copied from _lib/wilds_a for map-wilds-b; owner of this copy: map-wilds-b).
 *
 * Trees are objects of the generic `tree` type owned by the resources system: `{ tree: <TreeDef id>, stage: <mature> }`.
 * EVERY tree on these maps goes through `tree()` below, so the state shape can be adjusted in one place.
 */
import type { MapBuilder } from '@/core/world';
import { Mask, type Area } from './grid';

/** Mature stage (= TreeDef.stages.length) per tree id; fruit trees bear from frame 5 (the system's job). */
export const MATURE: Record<string, number> = {
  cedar: 4, pine: 4, maple: 4, birch: 4, chestnut: 4, mistblossom: 4, goldfan: 4, bamboo: 3,
  plum: 4, mulberry: 4, hill_pear: 4, persimmon: 4, sweet_chestnut: 4, sunfruit: 4,
};

/** THE tree helper: place one mature wild tree (trunk = 1 tile). Returns false when the tile is blocked. */
export function tree(m: MapBuilder, id: string, x: number, y: number, stage = MATURE[id] ?? 4): boolean {
  return m.object('tree', x, y, { tree: id, stage });
}

export type Weighted = [string, number][];
export function pickWeighted(m: MapBuilder, list: Weighted): string {
  let t = 0; for (const [, w] of list) t += w;
  let r = m.rng.next() * t;
  for (const [id, w] of list) { r -= w; if (r <= 0) return id; }
  return list[list.length - 1]![0];
}

const GROUND = ['grass', 'grass_lush', 'dirt', 'mud'];

export interface ForestOpts {
  /** Tiles that must stay clear (paths, clearings, water margins...). */
  open: Mask;
  /** Species at a tile. */
  pick: (x: number, y: number) => string;
  /** Chance per candidate tile (0..1). */
  density: (x: number, y: number) => number;
  /** Chebyshev gap between trunks (1 = never touching). */
  spacing?: number;
  on?: string[];
  /** Trees placed so far on this map (shared across calls so spacing holds between passes). */
  placed?: Mask;
}

/** Scatter free-standing trees (walkable between trunks). Returns the trunk mask. */
export function forest(m: MapBuilder, area: Area, o: ForestOpts): Mask {
  const placed = o.placed ?? new Mask(m.width, m.height);
  const sp = o.spacing ?? 1;
  const on = new Set(o.on ?? GROUND);
  for (let y = area.y; y < area.y + area.h; y++) for (let x = area.x; x < area.x + area.w; x++) {
    if (o.open.has(x, y) || !on.has(m.get(x, y))) continue;
    if (!m.rng.chance(o.density(x, y))) continue;
    let near = false;
    for (let dy = -sp; dy <= sp && !near; dy++) for (let dx = -sp; dx <= sp && !near; dx++) near = placed.has(x + dx, y + dy);
    if (near) continue;
    if (tree(m, o.pick(x, y), x, y)) placed.set(x, y);
  }
  return placed;
}

/**
 * Impassable thicket over `band`: trunks on a checkerboard (diagonal gaps cannot be squeezed through, and
 * pathfinding never cuts corners), plus some extra trunks on the other parity so it does not read as a pattern.
 * Tiles where a tree cannot stand get a bramble. Returns the trunk mask.
 */
export function thicket(m: MapBuilder, band: Mask, pick: (x: number, y: number) => string, o: { open?: Mask; extra?: number; placed?: Mask; stage?: (x: number, y: number) => number | undefined } = {}): Mask {
  const placed = o.placed ?? new Mask(m.width, m.height);
  const extra = o.extra ?? 0.25;
  band.forEach((x, y) => {
    if (o.open?.has(x, y)) return;
    const even = (x + y) % 2 === 0;
    if (!even && !m.rng.chance(extra)) return;
    const t = m.get(x, y);
    if (!GROUND.includes(t) && t !== 'gravel' && t !== 'sand') return;
    const id = pick(x, y);
    if (tree(m, id, x, y, o.stage?.(x, y) ?? MATURE[id] ?? 4)) placed.set(x, y);
    else if (even && m.object('node.bramble', x, y)) placed.set(x, y);
  });
  return placed;
}

/** Forest-floor dressing: ferns, moss, tufts, twigs, mushrooms rings; denser where `lush` is high. */
export function understory(m: MapBuilder, area: Area, o: { on?: string[]; density?: number; flowers?: boolean } = {}): void {
  const on = o.on ?? ['grass', 'grass_lush'];
  const d = o.density ?? 1;
  m.scatterDecor('decor.fern', area, { density: 0.07 * d, on, sway: 0.6 });
  m.scatterDecor('decor.moss_patch', area, { density: 0.045 * d, on, layer: 'detail' });
  m.scatterDecor(['decor.tuft.a', 'decor.tuft.b', 'decor.tuft.c'], area, { density: 0.05 * d, on, sway: 1 });
  m.scatterDecor(['decor.twigs', 'decor.fallen_leaves'], area, { density: 0.025 * d, on: [...on, 'dirt'], layer: 'detail' });
  m.scatterDecor('decor.shrub.round', area, { density: 0.008 * d, on, sway: 0.4 });
  if (o.flowers) m.scatterDecor(['decor.wildflowers.white', 'decor.wildflowers.violet', 'decor.dandelions'], area, { density: 0.02 * d, on, sway: 1 });
}

/** Light resource nodes for a wild area (regrow-able twigs/weeds/rocks, the odd stump). */
export function nodes(m: MapBuilder, area: Area, avoid: Mask, density = 1, on: string[] = ['grass', 'grass_lush', 'dirt'],
  types: [string, number][] = [['node.twig', 5], ['node.weeds', 5], ['node.rock_small', 2], ['node.rock_mossy', 2], ['node.brush', 2], ['node.stump', 1]]): void {
  const tries = Math.round(area.w * area.h * 0.03 * density);
  for (let n = 0; n < tries; n++) {
    const x = area.x + m.rng.int(0, area.w - 1), y = area.y + m.rng.int(0, area.h - 1);
    const type = pickWeighted(m, types);
    if (avoid.has(x, y) || !on.includes(m.get(x, y))) continue;
    m.object(type, x, y);
  }
}
