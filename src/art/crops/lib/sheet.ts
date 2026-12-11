/**
 * `cropSheet()` turns a per-crop drawing function into a `crop.<id>` sheet whose frame layout follows the CropDef:
 *   0 .. n          growth (0 = just planted, n = stages.length = ripe)
 *   n + 1           picked (only if regrowDays is set)
 *   last            dormant (only for kind 'bush')
 * Frame indices are also published in `meta.crop = { ripe, picked?, dormant?, kind }`.
 * The base for the crop kind (seed mound, paddy ripples, bamboo trellis, mushroom log) is drawn by the sheet so every
 * crop of a kind sits on the ground the same way.
 */
import { PixelCanvas, outline, rng, sheet, type Ink, type Rng } from '@/art/kit';
import type { SpriteSource } from '@/core/art';
import { CX, GY, moundBase, ripple } from './draw';
import { drawLog, drawSeedMound, drawTrellis } from './props';

export type CropKind = 'field' | 'paddy' | 'trellis' | 'bush' | 'log';

export interface Growth {
  /** Frame index. */
  f: number;
  /** Index of the ripe frame (= stages.length). */
  n: number;
  /** Growth progress 0 (planted) .. 1 (ripe). Picked frames report 1, dormant 1. */
  t: number;
  stage: 'seed' | 'grow' | 'ripe' | 'picked' | 'dormant';
  /** Growth step 1..n-1 while growing (0 for seed, n for ripe/picked/dormant). */
  k: number;
  /** Seeded rng for this crop+frame (stable between bakes). */
  R: Rng;
}

export interface Layers {
  /** Behind the plant (trellis, log, mound). Not outlined by the sheet. */
  back: PixelCanvas;
  /** The plant. Gets a coloured outline. */
  plant: PixelCanvas;
  /** In front of the plant, drawn after the outline (water ripples, fruit on the ground, glows). */
  front: PixelCanvas;
}

export interface CropArt {
  id: string;
  draw(L: Layers, g: Growth): void;
  /** Wind sway amplitude (px at the top). Default 0.6 for leafy crops; 0 for logs. */
  sway?: number;
  /** Seed colour peeking out of the planting mound in frame 0. */
  seed?: Ink;
  /** Half-width of the earth heaped round the stem base on growth frames (0 = none). Default 2. */
  heap?: number;
  /** Skip the coloured outline on the plant layer. */
  noOutline?: boolean;
  /** Call draw() for frame 0 too (default only for paddy and log crops; field/trellis/bush show the seed mound). */
  drawSeed?: boolean;
}

export interface CropRowLike { id: string; stages: readonly number[]; regrow?: number; regrowDays?: number; kind: CropKind }

export function frameLayout(row: CropRowLike): { n: number; picked?: number; dormant?: number; frames: number } {
  const n = row.stages.length;
  let frames = n + 1;
  const regrow = row.regrow ?? row.regrowDays;
  const picked = regrow ? frames++ : undefined;
  const dormant = row.kind === 'bush' ? frames++ : undefined;
  return { n, picked, dormant, frames };
}

export function growthOf(row: CropRowLike, f: number): Growth {
  const L = frameLayout(row);
  const R = rng(`${row.id}-${f}`);
  if (f === 0) return { f, n: L.n, t: 0, stage: 'seed', k: 0, R };
  if (f < L.n) return { f, n: L.n, t: f / L.n, stage: 'grow', k: f, R };
  if (f === L.n) return { f, n: L.n, t: 1, stage: 'ripe', k: L.n, R };
  if (f === L.picked) return { f, n: L.n, t: 1, stage: 'picked', k: L.n, R };
  return { f, n: L.n, t: 1, stage: 'dormant', k: L.n, R };
}

export function cropSheet(art: CropArt, row: CropRowLike): SpriteSource {
  const L = frameLayout(row);
  const kind = row.kind;
  const meta: Record<string, unknown> = {
    sway: art.sway ?? (kind === 'log' ? 0 : kind === 'bush' ? 0.4 : kind === 'trellis' ? 0.3 : 0.6),
    crop: { ripe: L.n, ...(L.picked !== undefined ? { picked: L.picked } : {}), ...(L.dormant !== undefined ? { dormant: L.dormant } : {}), kind },
  };
  if (kind === 'bush' || kind === 'trellis' || kind === 'log') meta.shadow = 'blob';
  return sheet({
    id: `crop.${art.id}`, w: 16, h: 32, frames: L.frames, meta,
    draw: (c, f) => {
      const g = growthOf(row, f);
      const back = new PixelCanvas(16, 32), plant = new PixelCanvas(16, 32), front = new PixelCanvas(16, 32);
      if (kind === 'trellis') drawTrellis(back);
      if (kind === 'log') drawLog(back, g.stage === 'seed');
      if (g.stage === 'seed' && (kind === 'field' || kind === 'trellis' || kind === 'bush')) drawSeedMound(back, 8, GY + 1, art.seed ?? 'straw.3');
      else if ((kind === 'field' || kind === 'trellis' || kind === 'bush') && (art.heap ?? 2) > 0) moundBase(back, CX + 0.5, GY, art.heap ?? 2);
      if (g.stage !== 'seed' || art.drawSeed || kind === 'paddy' || kind === 'log') art.draw({ back, plant, front }, g);
      if (!art.noOutline) outline(plant, {});
      if (kind === 'paddy' && g.stage !== 'dormant') ripple(front, CX + 0.5, GY - 1, 4);
      c.blit(back, 0, 0);
      c.blit(plant, 0, 0);
      c.blit(front, 0, 0);
    },
  });
}
