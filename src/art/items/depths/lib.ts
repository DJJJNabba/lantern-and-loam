/**
 * Shared helpers for the Depths/tools item icons (src/art/items/depths). Not an art module itself.
 *
 *  - `ai()`        hand-placed ASCII icon (16x16, top-left anchor, auto coloured outline, optional post pass)
 *  - `GRIP`        the hand pixel every held tool/weapon icon puts its handle through (see README)
 *  - `toolIcon()`  bakes one tier of a diagonal tool: draw with the `tool` ramp, then remap to the tier metal
 *  - `handle()`    the shared diagonal 2-px handle staircase ending near the bottom-left corner
 *  - `rockChunk()` / `ingot()` / `gemCut()` / `eggShape()` family builders for minerals
 */
import {
  ascii, icon, outline, ramp, remap, type Legend, type OutlineOpts, type PixelCanvas,
} from '@/art/kit';
import type { SpriteMeta, SpriteSource } from '@/core/art';

/** Where the player's hand holds every diagonal tool/weapon icon (x, y in the 16x16 icon). */
export const GRIP: readonly [number, number] = [3, 12];

export type Tier = 'worn' | 'copper' | 'iron' | 'silver' | 'moonsteel';
export const TIERS: readonly Tier[] = ['worn', 'copper', 'iron', 'silver', 'moonsteel'];

/** Per-tier accent colours: binding cord (dark, light), rivet, glint. Head metal comes from remapping `tool`. */
export const TIER_ACCENT: Record<Tier, { k: string; K: string; r: string; g: string; metal: string | null }> = {
  worn: { k: 'straw.0', K: 'straw.2', r: 'tool.1', g: 'tool.3', metal: null },
  copper: { k: 'cloth.2', K: 'cloth.4', r: 'copper.1', g: 'copper.3', metal: 'copper' },
  iron: { k: 'indigo.1', K: 'indigo.3', r: 'tool.3', g: 'snow.2', metal: 'iron' },
  silver: { k: 'vermilion.1', K: 'vermilion.3', r: 'straw.3', g: 'white', metal: 'silver' },
  moonsteel: { k: 'plum.1', K: 'plum.3', r: 'spirit.2', g: 'spirit.3', metal: 'moonsteel' },
};

export interface AiOpts {
  post?: (c: PixelCanvas) => void;
  outline?: boolean | OutlineOpts;
  meta?: SpriteMeta;
  /** Shift the ASCII art by (dx, dy) when blitting. */
  at?: [number, number];
  /** Rows (same legend) drawn AFTER the outline: thin cords, twigs, wisps that must stay 1 px. */
  late?: string;
  /** Callback after the outline (and `late`). */
  after?: (c: PixelCanvas) => void;
}

/** Hand-placed ASCII icon. Rows may be ragged (padded with transparency). '.' = transparent. */
export function ai(id: string, legend: Legend, rows: string, o: AiOpts = {}): SpriteSource {
  const ol = o.outline ?? true;
  return icon({
    id,
    outline: false,
    meta: o.meta,
    draw(c) {
      const dx = o.at?.[0] ?? 0, dy = o.at?.[1] ?? 0;
      c.blit(ascii(rows, legend, { pad: true }), dx, dy);
      o.post?.(c);
      if (ol) outline(c, ol === true ? {} : ol);
      if (o.late) c.blit(ascii(o.late, legend, { pad: true }), dx, dy);
      o.after?.(c);
    },
  });
}

/** Parse ASCII rows onto an existing canvas (overlay). */
export function overlay(c: PixelCanvas, legend: Legend, rows: string, dx = 0, dy = 0): PixelCanvas {
  c.blit(ascii(rows, legend, { pad: true }), dx, dy);
  return c;
}

/**
 * The shared diagonal handle: a 2-px staircase from (x0, y0) at the butt up to row `top`, lit pixel on the upper-left
 * side. `lit`/`dark` are colour names; `grip` optionally darkens the hand-polished end (rows y0..y0-2).
 */
export function handle(c: PixelCanvas, o: { x0?: number; y0?: number; top: number; lit: string; dark: string; grip?: [string, string] }): void {
  const x0 = o.x0 ?? 1, y0 = o.y0 ?? 14;
  for (let y = y0, x = x0; y >= o.top; y--, x++) {
    const polished = o.grip && y >= y0 - 2;
    c.set(x, y, polished ? o.grip![0] : o.lit);
    c.set(x + 1, y, polished ? o.grip![1] : o.dark);
  }
}

/**
 * Bake one tier of a tool icon. `draw` paints the head with `tool.0..3` and may read `acc` for tier accents; the
 * `tool` ramp is then remapped to the tier metal (worn keeps `tool`, so the `tier.*` palette rows still recolour it).
 */
export function toolIcon(
  id: string, tier: Tier, draw: (c: PixelCanvas, tier: Tier, acc: (typeof TIER_ACCENT)[Tier]) => void, meta: SpriteMeta = {},
  late?: (c: PixelCanvas, tier: Tier) => void,
): SpriteSource {
  const acc = TIER_ACCENT[tier];
  return icon({
    id,
    outline: false,
    meta: { grip: [...GRIP], tier, ...meta },
    draw(c) {
      draw(c, tier, acc);
      outline(c);
      late?.(c, tier);
      if (acc.metal) remap(c, { tool: acc.metal });
    },
  });
}

/** A legend for tool heads: digits are `tool` steps, k/K binding, r rivet, g glint (tier-dependent). */
export function toolLegend(acc: (typeof TIER_ACCENT)[Tier], extra: Legend = {}): Legend {
  return { 0: 'tool.0', 1: 'tool.1', 2: 'tool.2', 3: 'tool.3', k: acc.k, K: acc.K, r: acc.r, g: acc.g, ...extra };
}

// ------------------------------------------------------------------------------------------------- minerals

/**
 * Rock chunk for ores: a faceted ¾ lump (lit top face, darker south face) in `stone` (or another ramp), with
 * hand-placed vein nuggets of the ore colour. `veins` = list of [x, y] top-left of 2x2 nuggets; colours (lit, mid, dark).
 */
export function rockChunk(c: PixelCanvas, o: { ramp?: string; veins: Array<[number, number]>; ore: [string, string, string]; seed?: number; flecks?: Array<[number, number]> }): void {
  const r = o.ramp ?? 'stone';
  const top = ramp(r).length - 1; // stone has 6 steps, slate 5
  const st = (k: number): string => `${r}.${Math.min(top, k)}`;
  const rows = `
    ................
    ................
    ................
    ......aab.......
    ....aaaabbb.....
    ...aaaaabbbcc...
    ..aaaaaabbbccd..
    ..baaaabbbcccdd.
    ..eeeeefffgggdd.
    .eeeeeefffggdd..
    ..eeeefffgggdd..
    ..eeeefffggdd...
    ...eeffggdd.....
    ................
    ................
    ................`;
  overlay(c, { a: st(4), b: st(3), c: st(3), d: st(1), e: st(2), f: st(2), g: st(1) }, rows);
  // facet ridge highlight and a darker cleft
  c.set(3, 6, st(5)); c.set(4, 5, st(5)); c.set(5, 4, st(5));
  c.set(9, 9, st(1)); c.set(10, 10, st(1));
  const [lit, mid, dark] = o.ore;
  for (const [x, y] of o.veins) {
    c.set(x, y, lit); c.set(x + 1, y, mid); c.set(x, y + 1, mid); c.set(x + 1, y + 1, dark);
  }
  for (const [x, y] of o.flecks ?? []) c.set(x, y, lit);
}

/** Stamped ingot: a ¾ trapezoid bar (bright top face, front face, end face) with a mint mark pressed into the top. */
export function ingot(c: PixelCanvas, m: { ramp: [string, string, string, string]; mark: 'dot' | 'ring' | 'spiral' | 'nine' | 'crescent'; glint?: string }): void {
  const [d, s, l, h] = m.ramp;
  const rows = `
    ................
    ................
    ................
    ................
    .....hhhhhhhh...
    ....hlllllllls..
    ...hlllllllllss.
    ..hlllllllllss..
    ..ssssssssssss..
    ..sssssssssssd..
    ..dddddddddddd..
    ................`;
  overlay(c, { h, l, s, d }, rows, 0, 1);
  // mint mark, pressed into the top face (shadow upper-left, lit lower-right of the dent)
  const mk = (x: number, y: number, v: string): void => { c.set(x, y, v); };
  switch (m.mark) {
    case 'dot': mk(8, 7, s); mk(9, 7, s); mk(8, 8, s); mk(9, 8, h); break;
    case 'ring': mk(7, 7, s); mk(8, 7, s); mk(9, 7, s); mk(7, 8, s); mk(9, 8, h); mk(8, 9, h); mk(7, 9, s); mk(9, 9, h); break;
    case 'spiral': mk(6, 7, s); mk(7, 7, s); mk(8, 7, s); mk(8, 8, s); mk(7, 8, h); mk(9, 8, s); mk(9, 9, h); mk(6, 9, s); mk(7, 9, s); mk(8, 9, s); mk(6, 8, s); break;
    case 'nine': for (const [x, y] of [[6, 7], [8, 7], [10, 7], [5, 8], [7, 8], [9, 8], [5, 9], [7, 9], [9, 9]] as const) mk(x, y, s); break;
    case 'crescent': mk(7, 7, s); mk(6, 8, s); mk(7, 9, s); mk(8, 9, s); mk(9, 9, h); break;
  }
  // bevel glints
  c.set(5, 5, m.glint ?? h);
  c.set(4, 6, h);
}

/** Egg outline mask + shading: a ¾ lit ovoid. Returns nothing; paint with a 4-step ramp (dark → light). */
export function eggShape(c: PixelCanvas, ramp4: [string, string, string, string]): void {
  const [d, s, m, l] = ramp4;
  const rows = `
    ................
    ................
    ......mmmm......
    .....mllmms.....
    ....mllmmmss....
    ....mlmmmmss....
    ...mmlmmmmmss...
    ...mmmmmmmsss...
    ...mmmmmmmsss...
    ...mmmmmmssss...
    ...smmmmsssssd..
    ....sssssssdd...
    ....ssssssddd...
    .....dsssddd....
    ......ddddd.....
    ................`;
  overlay(c, { l, m, s, d }, rows);
}

/** Final glint helper that tolerates being called on a transparent pixel. */
export function spark(c: PixelCanvas, x: number, y: number, col: string): void {
  c.set(x, y, col);
}

export { outline };
