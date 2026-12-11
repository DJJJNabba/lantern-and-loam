/**
 * Shared shapes for the farm item icons (seeds, crops, flowers, saplings, fertilizers, feeds).
 * Every icon is 16x16, top-left anchor, drawn inside ~14x14 and finished with the kit's coloured outline.
 * The helpers give the common bones (packet, sheaf, pod, leaf bunch, sack, bottle, root ball); the pixels that make
 * each item special are hand-placed in the *.art.ts files.
 */
import type { SpriteSource } from '@/core/art';
import { Mask, PixelCanvas, ascii, asciiSprite, icon, leafShape, lightValue, pal, quantize, rampInks, shade, shadeBlob, type Ink, type Legend } from '@/art/kit';

export type { Legend, Ink, PixelCanvas };

// ---------------------------------------------------------------------------------------------- definitions

/** Legend for consecutive steps of a ramp: `R('autumn', 'abcdef')` -> a=autumn.0, b=autumn.1 ... */
export function R(ramp: string, letters: string, from = 0): Legend {
  const l: Legend = {};
  [...letters].forEach((ch, i) => { if (ch !== '-') l[ch] = `${ramp}.${from + i}`; });
  return l;
}

/** Hand-placed icon from 16 ASCII rows of 16 chars ('.' = transparent). Optional `post` runs before the outline. */
export function px(itemId: string, legend: Legend, rows: string, post?: (c: PixelCanvas) => void): SpriteSource {
  const src = asciiSprite({ id: `item.${itemId}`, anchor: 'tl', outline: true, legend, rows, post: post ? (c) => post(c) : undefined });
  return {
    id: src.id,
    bake: () => {
      const b = src.bake();
      if (b.w !== 16 || b.h !== 16) throw new Error(`item.${itemId}: ascii icon is ${b.w}x${b.h}, expected 16x16`);
      return b;
    },
  };
}

/** Procedural icon (16x16, top-left, coloured outline). */
export function drawn(itemId: string, draw: (c: PixelCanvas) => void): SpriteSource {
  return icon({ id: `item.${itemId}`, draw });
}

/** Paint ASCII art onto a canvas at (x, y). Transparent cells are skipped. */
export function stamp(c: PixelCanvas, x: number, y: number, rows: string, legend: Legend): void {
  const g = ascii(rows, legend, { pad: true });
  c.blit(g, x, y);
}

/** Recolour named colours inside a mask (optionally only where `where(x, y)`): e.g. a violet shoulder on a white root. */
export function recolor(c: PixelCanvas, m: Mask, map: Readonly<Record<string, string>>, where?: (x: number, y: number) => boolean): void {
  const lut = new Map<number, number>();
  for (const [a, b] of Object.entries(map)) lut.set(pal(a), pal(b));
  m.each((x, y) => {
    if (where && !where(x, y)) return;
    const to = lut.get(c.get(x, y));
    if (to !== undefined) c.set(x, y, to);
  });
}

/** Set a list of pixels: [[x, y, ink], ...]. */
export function dots(c: PixelCanvas, list: ReadonlyArray<readonly [number, number, Ink]>): void {
  for (const [x, y, i] of list) c.set(x, y, i);
}

// ---------------------------------------------------------------------------------------------- organic shapes

/** Shaded round body (fruit, root, corm) on an ellipse; returns its mask. `ramp` is a ramp name or inks dark->light. */
export function blob(c: PixelCanvas, cx: number, cy: number, rx: number, ry: number, ramp: string | readonly Ink[], o: { ambient?: number; bias?: number; flat?: number } = {}): Mask {
  const m = Mask.ellipse(c.w, c.h, cx, cy, rx, ry);
  shadeBlob(c, m, { ramp, ambient: o.ambient ?? 0.2, bias: o.bias, flat: o.flat });
  return m;
}

/**
 * Tapered rounded cylinder from (ax,ay) radius r0 to (bx,by) radius r1 (roots, pods, stalks, fruit bodies), shaded
 * with true cylinder normals under the upper-left key light. Returns its mask.
 */
export function taper(c: PixelCanvas, ax: number, ay: number, bx: number, by: number, r0: number, r1: number, ramp: string | readonly Ink[], o: { ambient?: number; bias?: number } = {}): Mask {
  const inks = rampInks(ramp), m = new Mask(c.w, c.h);
  const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1;
  for (let y = 0; y < c.h; y++)
    for (let x = 0; x < c.w; x++) {
      const px = x + 0.5, py = y + 0.5;
      const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L2));
      const qx = ax + dx * t, qy = ay + dy * t, r = r0 + (r1 - r0) * t;
      const ox = px - qx, oy = py - qy, d = Math.hypot(ox, oy);
      if (d > r || r <= 0) continue;
      m.set(x, y);
      const nx = ox / r, ny = oy / r, nz = Math.sqrt(Math.max(0.02, 1 - nx * nx - ny * ny));
      const v = lightValue([nx, ny, nz], { ambient: o.ambient ?? 0.2, bias: o.bias });
      c.set(x, y, inks[quantize(v, inks.length, x, y)]);
    }
  return m;
}

/** A leaf from base to tip using the kit's two-tone lens (`steps` = dark, mid, light, vein of the ramp). */
export function leaf(c: PixelCanvas, ax: number, ay: number, bx: number, by: number, w: number, ramp = 'leaf', steps: [number, number, number, number] = [1, 2, 3, 4], vein = true): Mask {
  return leafShape(c, ax, ay, bx, by, w, { ramp, steps, vein });
}

/** A fan of leaves springing from one base point (greens, crowns, cutting tops). `tips` are leaf tip points. */
export function leafBunch(c: PixelCanvas, bx: number, by: number, tips: ReadonlyArray<readonly [number, number, number]>, ramp = 'leaf', steps: [number, number, number, number] = [1, 2, 3, 4]): Mask {
  const m = new Mask(c.w, c.h);
  for (const [tx, ty, w] of tips) m.data.set(leaf(c, bx, by, tx, ty, w, ramp, steps).union(m).data);
  return m;
}

/**
 * A pod (bean, pea, sesame capsule): a lens from (ax,ay) to (bx,by) `w` px wide, shaded along its length with
 * lit upper edge; `bumps` adds seed swellings (lighter dots) along the midline.
 */
export function pod(c: PixelCanvas, ax: number, ay: number, bx: number, by: number, w: number, inks: readonly [Ink, Ink, Ink, Ink], bumps = 0): Mask {
  const m = leafShape(new PixelCanvas(c.w, c.h), ax, ay, bx, by, w, { vein: false });
  const len = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / len, uy = (by - ay) / len, nx = -uy, ny = ux;
  const lit = nx * -0.6 + ny * -0.8 > 0 ? 1 : -1;
  m.each((x, y) => {
    const px = x + 0.5 - ax, py = y + 0.5 - ay, d = (px * nx + py * ny) * lit;
    c.set(x, y, d > w * 0.22 ? inks[3] : d > -w * 0.12 ? inks[2] : d > -w * 0.38 ? inks[1] : inks[0]);
  });
  for (let k = 0; k < bumps; k++) {
    const t = (k + 0.8) / (bumps + 0.6), x = ax + (bx - ax) * t + nx * lit * 0.3, y = ay + (by - ay) * t + ny * lit * 0.3;
    if (m.has(Math.floor(x), Math.floor(y))) c.set(x, y, inks[3]);
  }
  return m;
}

/**
 * Toothed / frilled margin: every `every`-th edge pixel pushes one pixel outward (same colour), so the outline wraps
 * a serrated silhouette. `side` limits which edge pixels qualify.
 */
export function serrate(c: PixelCanvas, m: Mask, every = 3, phase = 0, side?: (x: number, y: number) => boolean): void {
  const add: [number, number, number][] = [];
  m.each((x, y) => {
    if (side && !side(x, y) || (x + y + phase) % every !== 0) return;
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const)
      if (!m.has(x + dx, y + dy) && !c.get(x + dx, y + dy)) { add.push([x + dx, y + dy, c.get(x, y)]); break; }
  });
  for (const [x, y, i] of add) { c.set(x, y, i); m.set(x, y); }
}

/**
 * Sheaf of stalks: lines from a spread base through a tie point to each tip, tied with a band; `head` paints each
 * grain head at its tip (drawn after all stalks so heads overlap them).
 */
export function sheaf(c: PixelCanvas, o: { tips: ReadonlyArray<readonly [number, number]>; tie?: readonly [number, number]; base?: number; stalk?: readonly [Ink, Ink]; band?: readonly [Ink, Ink]; head: (c: PixelCanvas, x: number, y: number, i: number) => void }): void {
  const [tx, ty] = o.tie ?? [7, 10], [sd, sl] = o.stalk ?? ['straw.1', 'straw.3'], base = o.base ?? 14;
  o.tips.forEach(([x, y], i) => {
    const bx = tx + (i - (o.tips.length - 1) / 2) * 1.2;
    c.line(Math.round(bx), base, tx + (i % 2), ty, i % 2 ? sd : sl);
    c.line(tx + (i % 2), ty, Math.round(x), Math.round(y), i % 2 ? sd : sl);
  });
  o.tips.forEach(([x, y], i) => o.head(c, Math.round(x), Math.round(y), i));
  const [b1, b2] = o.band ?? ['vermilion.2', 'vermilion.1'];
  c.hline(tx - 1, tx + 2, ty, b1); c.set(tx + 2, ty, b2); c.hline(tx - 1, tx + 2, ty + 1, b2);
}

// ---------------------------------------------------------------------------------------------- seed packets

export type Season = 'spring' | 'summer' | 'autumn' | 'winter' | 'any';
/** Packet label band colour = first planting season (spring rose, summer leaf, autumn amber, winter sky). */
export const SEASON_BAND: Record<Season, readonly [Ink, Ink, Ink]> = {
  spring: ['blossom.4', 'blossom.3', 'blossom.1'],
  summer: ['tea.4', 'tea.3', 'tea.1'],
  autumn: ['autumn.5', 'autumn.4', 'autumn.2'],
  winter: ['sky.3', 'sky.2', 'sky.0'],
  any: ['paper.3', 'paper.2', 'paper.0'],
};

export interface PacketOpts {
  season: Season;
  /** Crop glyph painted on the front: ASCII rows (≤ 8 wide, ≤ 7 tall), drawn at (2, 6) by default. */
  glyph: string;
  legend: Legend;
  /** Kraft (brown) paper for grains and beans; cream mulberry paper otherwise. */
  kraft?: boolean;
  /** A few spilled seeds to the right of the packet (absolute pixels, keep x 12..14, y 9..14). */
  seeds?: ReadonlyArray<readonly [number, number, Ink]>;
  gx?: number;
  gy?: number;
}

/**
 * Folded paper seed packet tied with twine. Body x 1..10, y 2..13: lit fold on top, seasonal label band, a painted
 * crop glyph on the front, lit left edge, shaded right/bottom edges; spilled seeds to the lower right.
 */
export function packet(c: PixelCanvas, o: PacketOpts): void {
  const P = o.kraft ? ['wood.2', 'wood.3', 'wood.4', 'wood.5'] : ['paper.1', 'paper.2', 'paper.3', 'paper.4'];
  const [hi, mid, dk] = SEASON_BAND[o.season];
  const L = 1, Rr = 10;
  c.rect(L, 3, Rr - L + 1, 11, P[2]);
  c.vline(L, 3, 13, P[3]);
  c.vline(Rr, 3, 13, P[1]);
  c.hline(L + 1, Rr, 13, P[1]);
  // folded top: lit top face, shadowed lip under it
  c.hline(L, Rr, 2, P[3]);
  c.set(Rr, 2, P[2]);
  c.hline(L, Rr, 3, P[0]);
  // label band (first planting season)
  c.hline(L, Rr, 4, hi);
  c.hline(L, Rr, 5, mid);
  c.set(Rr, 4, mid); c.set(Rr, 5, dk);
  // twine bow on the fold, ends hanging over the band
  c.set(4, 1, 'straw.3'); c.set(6, 1, 'straw.3');
  c.set(5, 2, 'straw.1'); c.set(4, 2, 'straw.2'); c.set(6, 2, 'straw.2');
  c.set(5, 3, 'straw.2'); c.set(5, 4, 'straw.1'); c.set(4, 5, 'straw.1'); c.set(6, 5, 'straw.1');
  stamp(c, o.gx ?? 2, o.gy ?? 6, o.glyph, o.legend);
  for (const [x, y, i] of o.seeds ?? []) c.set(x, y, i);
}

/** A paper twist (pouch twisted shut at the neck) with a stamped mark; seeds spill to the right. */
export function twist(c: PixelCanvas, o: { paper?: readonly [Ink, Ink, Ink, Ink]; mark: ReadonlyArray<readonly [number, number, Ink]>; seeds: ReadonlyArray<readonly [number, number, Ink]> }): void {
  const [d, m, l, w] = o.paper ?? ['paper.1', 'paper.2', 'paper.3', 'paper.4'];
  const body = new Mask(c.w, c.h).addEllipse(6.5, 10, 4.8, 4).addPolygon([[4.5, 7], [6, 4.5], [7.5, 4.5], [9.5, 7]]);
  shadeBlob(c, body, { ramp: [d, m, l, w], ambient: 0.35 });
  // twisted neck and flared tuft
  dots(c, [[6, 4, m], [7, 3, l], [6, 3, d], [5, 2, l], [6, 2, w], [7, 2, m], [8, 1, l], [4, 1, m], [5, 1, w]]);
  dots(c, [[5, 6, d], [8, 6, d], [4, 8, d], [9, 7, d]]);
  dots(c, [[6, 5, 'straw.2'], [7, 5, 'straw.1']]);
  dots(c, o.mark);
  dots(c, o.seeds);
}

// ---------------------------------------------------------------------------------------------- containers

const SACK = `
  ................
  ................
  .....zyzyy......
  ...dyzyyzyyc....
  ..ddcxyxxxxcb...
  ..dcdcdcdcdcb...
  ...ssssssssb....
  ...dccccccccb...
  ..dccbcccttucb..
  .ddcccccctuucb..
  .dccbccccttucbb.
  .dcccccbcccccbb.
  .bdccbccccbccbb.
  ..bbbbbbbbbbbba.
  ................
  ................
`;
/**
 * Open burlap sack with a folded cuff, a cord, its contents heaped in the mouth and a coloured label patch on the
 * front. `cloth` = 4 inks dark->light, `fill` = contents dark/mid/light, `tag` = label dark/light.
 */
export function sack(c: PixelCanvas, cloth: readonly [Ink, Ink, Ink, Ink], fill: readonly [Ink, Ink, Ink], tag: readonly [Ink, Ink]): void {
  stamp(c, 0, 0, SACK, { a: cloth[0], b: cloth[1], c: cloth[2], d: cloth[3], x: fill[0], y: fill[1], z: fill[2], t: tag[1], u: tag[0], s: 'straw.2' });
}

/** Glass/ceramic bottle with cork. `inks` = body dark->light (4). Body x 4..11, y 6..13; neck y 3..5. */
export function bottle(c: PixelCanvas, inks: readonly [Ink, Ink, Ink, Ink], cork: Ink = 'wood.3'): Mask {
  const body = new Mask(c.w, c.h).addEllipse(8, 10, 4.6, 4).addRect(6, 4, 4, 4);
  shadeBlob(c, body, { ramp: inks, ambient: 0.3 });
  c.rect(6, 2, 4, 2, cork); c.hline(6, 9, 2, 'wood.4'); c.set(9, 3, 'wood.2');
  return body;
}

/** Burlap root ball for saplings: a round wrapped clod tied with twine at the bottom of the icon. */
export function rootBall(c: PixelCanvas, cx = 8): Mask {
  const m = new Mask(c.w, c.h).addEllipse(cx, 11.6, 4.4, 3.2);
  shadeBlob(c, m, { ramp: ['cloth.0', 'cloth.1', 'cloth.2', 'cloth.3'], ambient: 0.25 });
  // burlap weave and twine cross-tie
  m.each((x, y) => { if ((x + y) % 4 === 0 && c.get(x, y)) c.set(x, y, shade(c.get(x, y), -1)); });
  for (let x = cx - 4; x <= cx + 4; x++) if (m.has(x, 12)) c.set(x, 12, x < cx ? 'straw.2' : 'straw.1');
  c.line(cx - 2, 9, cx + 1, 14, 'straw.1'); c.set(cx - 2, 9, 'straw.3'); c.set(cx - 1, 10, 'straw.2');
  // gathered neck around the trunk
  c.set(cx - 1, 8, 'cloth.3'); c.set(cx + 1, 8, 'cloth.2'); c.set(cx, 8, 'earth.1');
  return m;
}
