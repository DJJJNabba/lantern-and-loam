/**
 * Shared helpers for the kitchen icons (cooked dishes, ingredients, brews). Not an art module (no `.art.ts`).
 *
 * Every vessel is drawn back-to-front with an `inside` callback, so contents sit inside the vessel and the front lip
 * overlaps them:  bowl(c, { glaze: GLAZE.celadon, liquid: BROTH.miso }, (c, b) => { ...toppings clipped to b.liquid... })
 * Toppings are hand-placed with `stamp` (ASCII at an offset). The silhouette outline is added by `dish()` after the
 * drawing; `after` paints 1 px details that must stay crisp on top of it (steam wisps).
 * Coordinates are 16x16 icon pixels; keep shapes inside 1..14 so the outline fits.
 */
import { Mask, PixelCanvas, outline, shadeFn, sprite, type Ink, type Legend } from '@/art/kit';
import type { SpriteSource } from '@/core/art';
import { INK, blob, cyl, leaf, stamp, type Inks } from '../goods/vessels';

export { INK, blob, cyl, leaf, stamp, type Inks };

/** Glazes and vessel materials, dark -> light. */
export const GLAZE = {
  celadon: ['moss.2', 'moss.3', 'moss.4', 'moss.5'],
  jade: ['cedar.2', 'cedar.3', 'cedar.4', 'moss.5'],
  porcelain: ['mist.0', 'mist.2', 'mist.3', 'snow.3'],
  cream: ['paper.1', 'paper.2', 'paper.3', 'paper.4'],
  brown: ['earth.1', 'earth.2', 'earth.3', 'earth.4'],
  tenmoku: ['ink.1', 'earth.0', 'earth.1', 'earth.3'],
  clay: ['clay.0', 'clay.1', 'clay.2', 'clay.3'],
  indigo: ['indigo.1', 'indigo.2', 'indigo.3', 'indigo.4'],
  slate: ['slate.0', 'slate.1', 'slate.2', 'slate.3'],
  stone: ['stone.1', 'stone.2', 'stone.3', 'stone.4'],
  redLacquer: ['vermilion.0', 'vermilion.1', 'vermilion.2', 'vermilion.3'],
  blackLacquer: ['ink.0', 'ink.1', 'ink.2', 'slate.1'],
  iron: ['iron.0', 'iron.1', 'iron.2', 'iron.3'],
  copper: ['copper.0', 'copper.1', 'copper.2', 'copper.3'],
  wood: ['wood.1', 'wood.2', 'wood.3', 'wood.4'],
  paleWood: ['wood.2', 'wood.3', 'wood.4', 'wood.5'],
  bamboo: ['bamboo.0', 'bamboo.1', 'bamboo.2', 'bamboo.3'],
  glass: ['slate.3', 'mist.1', 'mist.3', 'snow.3'],
} as const satisfies Record<string, Inks>;

/** Liquids and soft fills, dark -> light. */
export const BROTH = {
  dark: ['wood.0', 'wood.1', 'earth.2', 'earth.3'],
  mushroom: ['earth.0', 'earth.1', 'earth.2', 'earth.3'],
  miso: ['clay.1', 'earth.3', 'earth.4', 'earth.5'],
  pale: ['paper.1', 'paper.2', 'paper.3', 'paper.4'],
  clear: ['straw.1', 'straw.2', 'straw.3', 'straw.4'],
  red: ['vermilion.0', 'vermilion.1', 'vermilion.2', 'vermilion.3'],
  squash: ['autumn.3', 'autumn.4', 'autumn.5', 'straw.4'],
  rosy: ['blossom.0', 'blossom.1', 'blossom.2', 'blossom.3'],
  bean: ['clay.0', 'vermilion.0', 'clay.1', 'clay.2'],
  chestnut: ['earth.2', 'earth.3', 'earth.4', 'earth.5'],
  ginger: ['straw.0', 'straw.1', 'straw.2', 'straw.3'],
  cave: ['deep.1', 'deep.2', 'water.1', 'water.2'],
  greens: ['moss.2', 'moss.3', 'moss.4', 'tea.4'],
  ink: ['plum.0', 'plum.1', 'plum.2', 'plum.3'],
  porridge: ['paper.1', 'paper.2', 'paper.3', 'paper.4'],
  rice: ['mist.1', 'mist.3', 'snow.2', 'snow.3'],
  tofu: ['paper.2', 'paper.3', 'paper.4', 'snow.3'],
} as const satisfies Record<string, Inks>;

/** Tea liquors (cup contents), dark -> light. */
export const LIQUOR = {
  green: ['tea.2', 'tea.3', 'tea.4', 'tea.5'],
  jade: ['moss.3', 'tea.3', 'tea.4', 'tea.5'],
  oolong: ['autumn.2', 'autumn.3', 'autumn.4', 'autumn.5'],
  black: ['vermilion.0', 'clay.0', 'clay.1', 'clay.2'],
  white: ['straw.2', 'paper.2', 'paper.3', 'paper.4'],
  powdered: ['tea.2', 'tea.3', 'tea.4', 'tea.5'],
  brick: ['ink.0', 'wood.0', 'wood.1', 'earth.2'],
  butter: ['earth.3', 'earth.4', 'earth.5', 'paper.4'],
  silver: ['mist.0', 'mist.1', 'mist.2', 'mist.4'],
  buckwheat: ['earth.1', 'earth.2', 'earth.3', 'earth.4'],
  mint: ['water.3', 'water.4', 'water.5', 'snow.3'],
  thyme: ['moss.2', 'moss.3', 'moss.4', 'moss.5'],
  yellow: ['straw.1', 'straw.2', 'straw.3', 'straw.4'],
  ruby: ['vermilion.0', 'vermilion.1', 'vermilion.2', 'blossom.2'],
  lemon: ['bamboo.2', 'bamboo.3', 'bamboo.4', 'snow.3'],
  purple: ['plum.0', 'plum.1', 'plum.2', 'plum.3'],
  glow: ['tea.3', 'firefly.0', 'firefly.1', 'firefly.2'],
  orchid: ['blossom.2', 'blossom.3', 'blossom.4', 'blossom.5'],
} as const satisfies Record<string, Inks>;

export type Fn = (c: PixelCanvas) => void;

/** A 16x16 icon: draw, then the coloured outline, then `after` (crisp 1 px details such as steam). */
export function dish(id: string, draw: Fn, after?: Fn, meta?: Record<string, unknown>): SpriteSource {
  return sprite({
    id: `item.${id}`, w: 16, h: 16, anchor: 'tl', outline: false, meta,
    draw: (c) => { draw(c); outline(c); after?.(c); },
  });
}

/** Legend from a ramp: R('autumn', 'abcdef') -> { a: 'autumn.0', b: 'autumn.1', ... }. */
export function R(ramp: string, letters: string, from = 0): Legend {
  const out: Record<string, string> = {};
  [...letters].forEach((ch, i) => { if (ch !== '.') out[ch] = `${ramp}.${from + i}`; });
  return out;
}

/** Legend from explicit inks: L('abcd', GLAZE.clay). */
export function L(letters: string, inks: readonly Ink[]): Legend {
  const out: Record<string, Ink> = {};
  [...letters].forEach((ch, i) => { if (ch !== '.' && inks[i] !== undefined) out[ch] = inks[i]; });
  return out as Legend;
}

/** Stamp only where `clip` is set. */
export function stampIn(c: PixelCanvas, clip: Mask, x: number, y: number, rows: string, legend: Legend): void {
  const tmp = new PixelCanvas(16, 16);
  stamp(tmp, x, y, rows, legend);
  clip.each((px, py) => { const v = tmp.get(px, py); if (v) c.set(px, py, v); });
}

/** Paint `mask` minus `exclude` with a shaded dome (light upper-left). */
export function dome(c: PixelCanvas, cx: number, cy: number, rx: number, ry: number, inks: Inks, exclude?: Mask, o: { ambient?: number; flat?: number } = {}): Mask {
  let m = Mask.ellipse(16, 16, cx, cy, rx, ry);
  if (exclude) m = m.subtract(exclude);
  blob(c, m, inks, { ambient: o.ambient ?? 0.3, flat: o.flat });
  return m;
}

/** Flat liquid surface: base tone, darker right/bottom edge, a lit streak top-left. */
export function surface(c: PixelCanvas, m: Mask, inks: Inks, o: { streak?: boolean } = {}): void {
  const b = m.bounds();
  if (!b) return;
  m.each((x, y) => {
    const u = (x - b.x) / Math.max(1, b.w - 1), v = (y - b.y) / Math.max(1, b.h - 1);
    const edgeR = !m.has(x + 1, y) || !m.has(x, y + 1);
    c.set(x, y, edgeR && u > 0.55 ? inks[1] : u + v * 0.5 > 1.25 ? inks[1] : inks[2]);
  });
  if (o.streak !== false) {
    const y = b.y + 1;
    for (let x = b.x + 2; x < b.x + 2 + Math.max(2, Math.floor(b.w / 4)); x++) if (m.has(x, y)) c.set(x, y, inks[3]);
  }
}

// ------------------------------------------------------------------------------------------------ bowls and cups

export interface Bowl {
  /** Whole opening inside the rim. */
  inside: Mask;
  /** Liquid / food surface (inside minus the visible back wall). */
  liquid: Mask;
  /** Front lip + body: clip toppings that rise above the rim with `.subtract(b.front)`. */
  front: Mask;
  cx: number; cy: number; rx: number; ry: number;
}

export interface BowlOpts {
  glaze: Inks;
  /** Inside / interior glaze (default = glaze). */
  inner?: Inks;
  /** Rim centre row (default 6). */
  cy?: number;
  rx?: number;
  ry?: number;
  /** Body depth below the rim centre (default 6). */
  depth?: number;
  /** Foot ring half-width (0 = none). */
  foot?: number;
  /** Straight-sided body (cups) instead of a round belly. */
  straight?: boolean;
  /** Decorative band on the body: [row offset below rim centre, light, dark]. */
  band?: readonly [number, Ink, Ink];
  /** Liquid / food inks; omit for an empty interior. */
  liquid?: Inks;
  /** Rows of back wall visible above the liquid (default 1). */
  wall?: number;
  cx?: number;
}

/** A bowl in 3/4 view: rim ellipse, round body, foot ring. `fill` draws contents before the front lip goes on. */
export function bowl(c: PixelCanvas, o: BowlOpts, fill?: (c: PixelCanvas, b: Bowl) => void): Bowl {
  const cx = o.cx ?? 8, cy = o.cy ?? 6, rx = o.rx ?? 7, ry = o.ry ?? 3.4, depth = o.depth ?? 6.5;
  const g = o.glaze, gi = o.inner ?? g;
  const E = Mask.ellipse(16, 16, cx, cy, rx, ry);
  const footHalf = o.foot ?? 2.5;
  // belly: full width at the rim, rounding in towards the foot (straight = cup-like, tapering little)
  const body = Mask.fromFn(16, 16, (x, y) => {
    const t = (y + 0.5 - cy) / depth;
    if (t < 0 || t > 1) return false;
    const half = o.straight ? rx - 0.2 - Math.pow(t, 3) * rx * 0.45 : rx * Math.sqrt(Math.max(0, 1 - Math.pow(t, 2.2)));
    return Math.abs(x + 0.5 - cx) <= Math.max(half, footHalf + 0.5);
  });
  const foot = footHalf <= 0 ? new Mask(16, 16) : Mask.rect(16, 16, Math.round(cx - footHalf), Math.floor(cy + depth), Math.round(footHalf * 2), 1);
  const outer = body.subtract(E).union(foot);
  shadeFn(c, outer, (x, y) => {
    const u = (x + 0.5 - (cx - rx)) / (2 * rx), v = (y + 0.5 - cy) / depth;
    return 0.95 - u * 0.75 - v * 0.35;
  }, { ramp: [g[0], g[1], g[2], g[2]] });
  foot.each((x, y) => c.set(x, y, x < cx - 1 ? g[1] : g[0]));
  if (o.band) {
    const [dy, l, d] = o.band;
    outer.each((x, y) => { if (y === Math.round(cy + dy)) c.set(x, y, x < cx + 1 ? l : d); });
  }
  // rim ring (lit, brightest step) and interior
  const inside = Mask.ellipse(16, 16, cx, cy, rx - 1, Math.max(1, ry - 1));
  const rim = E.subtract(inside);
  const rimInk = (x: number, y: number): Ink => (x + 0.5 > cx + rx * 0.45 && y + 0.5 > cy - 0.5 ? g[2] : g[3]);
  rim.each((x, y) => c.set(x, y, rimInk(x, y)));
  const wall = o.wall ?? 1;
  const liquid = inside.intersect(inside.shift(0, wall));
  inside.subtract(liquid).each((x, y) => c.set(x, y, x + 0.5 < cx + rx * 0.3 ? gi[1] : gi[2]));
  if (o.liquid) surface(c, liquid, o.liquid);
  else liquid.each((x, y) => c.set(x, y, x + y < cx + cy ? gi[2] : gi[1]));
  const front = rim.subtract(Mask.fromFn(16, 16, (_x, y) => y + 0.5 < cy)).union(outer);
  const b: Bowl = { inside, liquid, front, cx, cy, rx, ry };
  if (fill) {
    fill(c, b);
    // restore the front lip over anything that spilled across it
    rim.each((x, y) => { if (y + 0.5 >= cy + ry - 1) c.set(x, y, rimInk(x, y)); });
  }
  return b;
}

/** Strands piled in a nest (noodles seen from above): a woven pattern of 3 inks, lit upper-left. */
export function nest(c: PixelCanvas, clip: Mask, cx: number, cy: number, rx: number, ry: number, inks: readonly [Ink, Ink, Ink], o: { seed?: number } = {}): Mask {
  const m = Mask.ellipse(16, 16, cx, cy, rx, ry).intersect(clip);
  const s = o.seed ?? 0;
  m.each((x, y) => {
    const lit = (x - cx) + (y - cy) * 1.4 < 0;
    const k = ((x + s) + ((y >> 0) % 2) * 2) % 4;
    c.set(x, y, k === 0 ? inks[0] : k === 1 || k === 3 ? (lit ? inks[2] : inks[1]) : inks[1]);
  });
  return m;
}

/** Shallow plate / dish seen in 3/4: lit top face, a darker 1 px front edge. Returns the top face (food area). */
export function plate(c: PixelCanvas, o: { glaze: Inks; cx?: number; cy?: number; rx?: number; ry?: number; thick?: number; well?: boolean }): Mask {
  const cx = o.cx ?? 8, cy = o.cy ?? 10, rx = o.rx ?? 7, ry = o.ry ?? 3.5, th = o.thick ?? 1, g = o.glaze;
  const top = Mask.ellipse(16, 16, cx, cy, rx, ry);
  const edge = Mask.ellipse(16, 16, cx, cy + th, rx, ry).subtract(top);
  edge.each((x, y) => c.set(x, y, x < cx - 2 ? g[1] : g[0]));
  top.each((x, y) => c.set(x, y, g[2]));
  const wellM = Mask.ellipse(16, 16, cx + 0.3, cy + 0.3, rx - 1.6, ry - 1);
  if (o.well !== false) wellM.each((x, y) => c.set(x, y, g[3]));
  // lit rim on the upper-left, shaded rim lower-right
  top.subtract(Mask.ellipse(16, 16, cx, cy, rx - 1, ry - 1)).each((x, y) => c.set(x, y, x + (y - cy) * 2 < cx ? g[3] : g[1]));
  return top;
}

/** Rectangular tray/board/box top in 3/4: top face (x, y, w, h) with a `front` px darker front face. Returns top. */
export function slab(c: PixelCanvas, x: number, y: number, w: number, h: number, front: number, inks: Inks): Mask {
  const top = Mask.rect(16, 16, x, y, w, h);
  top.each((px, py) => c.set(px, py, py === y || px === x ? inks[3] : inks[2]));
  for (let py = y + h; py < y + h + front; py++) for (let px = x; px < x + w; px++) c.set(px, py, px === x ? inks[1] : inks[0 + (py === y + h ? 1 : 0)]);
  return top;
}

/** Round bamboo steamer: `fill` draws the contents inside the open top before the woven front band goes on. */
export function steamer(c: PixelCanvas, o: { cy?: number; rx?: number; h?: number; lid?: boolean } = {}, fill?: (c: PixelCanvas, inside: Mask, front: Mask) => void): void {
  const cx = 8, cy = o.cy ?? 7, rx = o.rx ?? 7, h = o.h ?? 6;
  const E = Mask.ellipse(16, 16, cx, cy, rx, 2.6);
  const inside = Mask.ellipse(16, 16, cx, cy, rx - 1, 1.7);
  const side = Mask.ellipse(16, 16, cx, cy + h, rx, 2.6).union(Mask.rect(16, 16, cx - rx, cy, rx * 2, h)).subtract(E);
  // woven side: vertical slats with two horizontal binding bands
  side.each((x, y) => {
    const band = y === cy + 2 || y === cy + h - 1;
    const light = x < cx - 2, dark = x > cx + 3;
    c.set(x, y, band ? (light ? 'bamboo.3' : dark ? 'bamboo.1' : 'bamboo.2') : (x % 2 ? (light ? 'straw.3' : dark ? 'straw.1' : 'straw.2') : (light ? 'straw.2' : 'straw.1')));
  });
  E.subtract(inside).each((x, y) => c.set(x, y, y < cy ? (x < cx ? 'straw.4' : 'straw.3') : x < cx ? 'straw.3' : 'straw.2'));
  inside.each((x, y) => c.set(x, y, (x + y) % 2 ? 'wood.2' : 'wood.1'));
  const front = side.union(E.subtract(inside).subtract(Mask.fromFn(16, 16, (_x, y) => y < cy)));
  if (fill) {
    fill(c, inside, front);
    E.subtract(inside).each((x, y) => { if (y >= cy + 1) c.set(x, y, x < cx ? 'straw.3' : 'straw.2'); });
  }
}

/**
 * Clay pot with two ear handles (donabe / hotpot), open with contents, seen in 3/4.
 * `fill` draws the contents inside the rim.
 */
export function pot(c: PixelCanvas, o: { glaze: Inks; cy?: number; rx?: number; depth?: number; ears?: boolean; liquid?: Inks }, fill?: (c: PixelCanvas, b: Bowl) => void): Bowl {
  const cy = o.cy ?? 6, rx = o.rx ?? 6, g = o.glaze;
  if (o.ears !== false) {
    // ears: small lugs at the widest part of the body
    stamp(c, 8 - rx - 1, cy + 2, `
      ab
      bc
    `, { a: g[3], b: g[2], c: g[1] });
    stamp(c, 8 + rx - 1, cy + 2, `
      bb
      cd
    `, { b: g[1], c: g[1], d: g[0] });
  }
  return bowl(c, { glaze: g, cy, rx, ry: 2.4, depth: o.depth ?? 6.5, foot: 0, liquid: o.liquid, wall: 1 }, fill);
}

/** Straight skewer from (ax, ay) to (bx, by): pale bamboo with a lit upper edge. */
export function skewer(c: PixelCanvas, ax: number, ay: number, bx: number, by: number, inks: readonly [Ink, Ink] = ['bamboo.3', 'bamboo.1']): void {
  c.line(ax, ay, bx, by, inks[1]);
  c.line(ax, ay - 1, bx, by - 1, inks[0]);
}

/** A pair of chopsticks resting diagonally, tips at (x, y) going up-right. */
export function chopsticks(c: PixelCanvas, x: number, y: number, len = 8, inks: readonly [Ink, Ink] = ['wood.4', 'wood.2']): void {
  c.line(x, y, x + len, y - Math.round(len * 0.55), inks[0]);
  c.line(x + 1, y + 1, x + len + 1, y + 1 - Math.round(len * 0.55), inks[1]);
}

/** Two-pixel steam curl rising from (x, y) (draw in `after`, so it stays crisp over the outline). */
export function steam(c: PixelCanvas, x: number, y: number, tall = 3): void {
  const pts: Array<[number, number, Ink]> = [[x, y, 'mist.2'], [x + 1, y - 1, 'mist.3'], [x + 1, y - 2, 'mist.4'], [x, y - 3, 'mist.4'], [x, y - 4, 'snow.3']];
  for (const [px, py, v] of pts.slice(0, tall + 1)) if (py >= 0 && !c.get(px, py)) c.set(px, py, v);
}

/** Small green garnish leaf / scallion ring cluster helpers. */
export function greens(c: PixelCanvas, clip: Mask, pts: ReadonlyArray<readonly [number, number]>, inks: readonly [Ink, Ink] = ['tea.4', 'tea.2']): void {
  for (const [x, y] of pts) {
    if (clip.has(x, y)) c.set(x, y, inks[0]);
    if (clip.has(x + 1, y)) c.set(x + 1, y, inks[1]);
  }
}

/** Noodle strands across a surface: wavy horizontal 1 px lines, light/dark alternating. */
export function noodles(c: PixelCanvas, clip: Mask, inks: readonly [Ink, Ink, Ink], o: { phase?: number; rows?: number[] } = {}): void {
  const ph = o.phase ?? 0;
  const b = clip.bounds();
  if (!b) return;
  const rows = o.rows ?? [b.y + 1, b.y + 2, b.y + 3];
  rows.forEach((ry, k) => {
    for (let x = b.x; x < b.x + b.w; x++) {
      const y = ry + (((x + ph + k * 2) >> 1) % 2 === 0 ? 0 : 1) - 0;
      if (clip.has(x, y)) c.set(x, y, x < b.x + b.w * 0.45 ? inks[2] : x < b.x + b.w * 0.8 ? inks[1] : inks[0]);
    }
  });
}

/** Egg-shaped mask. */
export function egg(cx: number, cy: number, rx: number, ry: number): Mask {
  return Mask.fromFn(16, 16, (x, y) => {
    const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
    const k = dy < 0 ? 1 + dy * 0.18 : 1;
    return (dx / k) * (dx / k) + dy * dy <= 1;
  });
}

/** Shade a mask on explicit inks with a custom light function (0..1). */
export function shadeBy(c: PixelCanvas, m: Mask, inks: Inks, fn: (x: number, y: number) => number): void {
  shadeFn(c, m, fn, { ramp: inks });
}

/** Rows of a point list helper for stamps of single pixels. */
export function dots(c: PixelCanvas, ink: Ink, pts: ReadonlyArray<readonly [number, number]>, clip?: Mask): void {
  for (const [x, y] of pts) if (!clip || clip.has(x, y)) c.set(x, y, ink);
}

// ------------------------------------------------------------------------------------------------ hand-drawn vessels

/**
 * Hand-drawn vessel templates (16 rows of 16). `1`..`4` = glaze dark -> light, `w` = inner wall (in shade), `~` =
 * contents (liquid / food surface), `f` = foot (glaze dark), `.` = empty. `front` = first row of the front lip: after
 * `fill`, every glaze pixel from that row down is painted again so the lip overlaps the contents.
 */
export const VESSEL = {
  /** Deep noodle / soup bowl, wide open top (5 rows of surface). */
  deep: { front: 9, rows: `
    ................
    ................
    ...4444444433...
    ..4wwwwwwwwww3..
    .4w~~~~~~~~~~w3.
    .4~~~~~~~~~~~~3.
    .4~~~~~~~~~~~~2.
    .3~~~~~~~~~~~~2.
    ..3~~~~~~~~~~2..
    ..444444333322..
    .33333332222211.
    .23333322221111.
    ..222222211110..
    ...1111111100...
    .....ff1100.....
    ................
  ` },
  /** Smaller rice bowl: contents mound above the rim. */
  rice: { front: 10, rows: `
    ................
    ................
    ................
    ................
    ................
    ................
    ...4444444433...
    ..4wwwwwwwwww3..
    ..4~~~~~~~~~~3..
    ..3~~~~~~~~~~2..
    ..444444333322..
    ..333333222211..
    ...2222221111...
    ....11111100....
    .....ff1100.....
    ................
  ` },
  /** Shallow wide soup plate / porridge bowl. */
  shallow: { front: 11, rows: `
    ................
    ................
    ................
    ................
    ................
    ...4444444433...
    ..4wwwwwwwwww3..
    .4w~~~~~~~~~~w3.
    .4~~~~~~~~~~~~3.
    .3~~~~~~~~~~~~2.
    ..3~~~~~~~~~~2..
    .34444443333221.
    ..233333222211..
    ....f111110f....
    ................
    ................
  ` },
  /** Handleless teacup on a saucer: cup rim rows 3-7, saucer rows 11-13. */
  cup: { front: 7, rows: `
    ................
    ................
    ................
    ....44444433....
    ...4wwwwwwww3...
    ...4~~~~~~~~3...
    ...4~~~~~~~~2...
    ...3444443332...
    ...3333332221...
    ....33332221....
    .....332211.....
    .44433222113322.
    .33333332222211.
    ..111111111111..
    ................
    ................
  ` },
  /** Clay pot with ear lugs (hotpot / donabe): narrower mouth, squat straight body. */
  pot: { front: 9, rows: `
    ................
    ................
    ................
    ...4444444433...
    ..4wwwwwwwwww3..
    ..4~~~~~~~~~~3..
    ..4~~~~~~~~~~2..
    ..3~~~~~~~~~~2..
    ..3~~~~~~~~~~2..
    ..444444333322..
    .43333333222221.
    .22333332222110.
    ..222222211111..
    ................
    ................
    ................
  ` },
  /** Round plate in 3/4; food is drawn on the well and may rise above it. */
  plate: { front: 13, rows: `
    ................
    ................
    ................
    ................
    ................
    ................
    ................
    ................
    ....44444443....
    ..44~~~~~~~~33..
    .4~~~~~~~~~~~~3.
    .4~~~~~~~~~~~~2.
    ..33~~~~~~~~22..
    ...3322222211...
    .....111111.....
    ................
  ` },
  /** Long oval fish plate. */
  platter: { front: 13, rows: `
    ................
    ................
    ................
    ................
    ................
    ................
    ................
    ................
    ................
    ..44444444444...
    .4~~~~~~~~~~~43.
    4~~~~~~~~~~~~~~3
    .33~~~~~~~~~~22.
    ..332222222211..
    ....11111111....
    ................
  ` },
  /** Small square dish (tofu, pickles). */
  square: { front: 12, rows: `
    ................
    ................
    ................
    ................
    ................
    ................
    ................
    ...44444444443..
    ..4~~~~~~~~~~3..
    ..4~~~~~~~~~~3..
    ..4~~~~~~~~~~2..
    ..3~~~~~~~~~~2..
    ..444443333332..
    ..222222211111..
    ................
    ................
  ` },
  /** Lacquer box, open, seen in 3/4 (rice boxes, travel boxes). */
  box: { front: 10, rows: `
    ................
    ................
    ................
    ................
    .44444444444443.
    .4wwwwwwwwwwww3.
    .4~~~~~~~~~~~~3.
    .4~~~~~~~~~~~~3.
    .4~~~~~~~~~~~~2.
    .4~~~~~~~~~~~~2.
    .44444443333332.
    .33333332222221.
    .33333332222221.
    .22222221111110.
    ................
    ................
  ` },
} as const;

export type VesselKind = keyof typeof VESSEL;

/** Draw a hand-drawn vessel template. Returns the contents mask. */
export function vessel(c: PixelCanvas, kind: VesselKind, o: { glaze: Inks; wall?: Ink; liquid?: Inks; dy?: number; band?: readonly [number, Ink, Ink] }, fill?: (c: PixelCanvas, inside: Mask) => void): Mask {
  const t = VESSEL[kind], g = o.glaze, dy = o.dy ?? 0;
  const rows = t.rows.split('\n').map((r) => r.trim()).filter((r) => r.length);
  const inside = new Mask(16, 16);
  const ink = (ch: string): Ink | undefined => (ch >= '1' && ch <= '4' ? g[+ch - 1] : ch === 'w' ? (o.wall ?? g[1]) : ch === 'f' ? g[1] : undefined);
  const paint = (fromRow: number): void => rows.forEach((r, y) => {
    if (y < fromRow) return;
    [...r].forEach((ch, x) => {
      let v = ink(ch);
      if (v === undefined || ch === 'w') return;
      if (o.band && y === o.band[0]) v = ch === '4' || ch === '3' ? o.band[1] : o.band[2];
      c.set(x, y + dy, v);
    });
  });
  rows.forEach((r, y) => [...r].forEach((ch, x) => {
    if (ch === '~') inside.set(x, y + dy);
    else if (ch === 'w') c.set(x, y + dy, o.wall ?? g[1]);
  }));
  paint(0);
  surface(c, inside, o.liquid ?? [g[1], g[2], g[3], g[3]], { streak: !!o.liquid });
  if (fill) { fill(c, inside); paint(t.front); }
  return inside;
}

/**
 * A heap of noodles: a domed mass inside (and up to 1 row above) the bowl opening, shaded from the upper-left, with
 * curved grooves between strands (parabolic arcs, like strands draped over the heap). inks = [groove, shade, mid, lit].
 */
export function heap(c: PixelCanvas, clip: Mask, cx: number, cy: number, rx: number, ry: number, inks: Inks, o: { lift?: number; pitch?: number } = {}): Mask {
  const lift = o.lift ?? 1, pitch = o.pitch ?? 2;
  const area = clip.union(clip.shift(0, -lift));
  const m = Mask.ellipse(16, 16, cx, cy, rx, ry).intersect(area);
  m.each((x, y) => {
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
    const light = 0.6 - dx / rx * 0.35 - dy / ry * 0.35;
    const arc = Math.floor(y + 0.5 + (dx * dx) / (rx * rx) * 1.6);
    const groove = arc % pitch === 0 && Math.abs(dx) < rx - 0.6;
    c.set(x, y, groove ? (light > 0.75 ? inks[1] : inks[0]) : light > 0.62 ? inks[3] : light > 0.35 ? inks[2] : inks[1]);
  });
  return m;
}

/** Chopsticks standing out of a bowl towards the upper-right (draw after the vessel). */
export function sticksOut(c: PixelCanvas, x = 9, y = 0, inks: readonly [Ink, Ink] = ['wood.5', 'wood.3']): void {
  stamp(c, x, y, `
    ....ab
    ...ab.
    ..ab..
    .ab...
  `, { a: inks[0], b: inks[1] });
}

/** Porcelain spoon resting in a bowl, bowl of the spoon at (x, y), handle up-right. */
export function spoon(c: PixelCanvas, x: number, y: number, inks: Inks = GLAZE.porcelain): void {
  stamp(c, x, y, `
    .....ab
    ....ab.
    .abbc..
    abbbc..
    .ccc...
  `, { a: inks[3], b: inks[2], c: inks[1] });
}

/** Under a `pot`: a little charcoal brazier with glowing coals (rows 13-14). */
export function brazier(c: PixelCanvas): void {
  stamp(c, 0, 13, `
    ..aEeEeEeEeEeb..
    ..aab......bbc..
  `, { a: 'iron.2', b: 'iron.1', c: 'iron.0', E: 'ember.3', e: 'ember.1' });
}

/** Under a `pot`: a plain foot ring in the pot's glaze (row 13). */
export function potFoot(c: PixelCanvas, g: Inks): void {
  stamp(c, 0, 13, `
    ...a111111110...
  `, { a: g[1], 1: g[1], 0: g[0] });
}

/** A mound of cooked rice: a lit dome with a sprinkle of grain marks. inks default = white rice. */
export function riceMound(c: PixelCanvas, cx: number, cy: number, rx: number, ry: number, inks: Inks = ['mist.1', 'mist.3', 'snow.2', 'snow.3'], grain: Ink = 'mist.2'): Mask {
  const m = dome(c, cx, cy, rx, ry, inks, undefined, { ambient: 0.35 });
  m.each((x, y) => { if ((x * 3 + y * 5) % 7 === 0 && m.has(x + 1, y) && m.has(x, y + 1)) c.set(x, y, grain); });
  return m;
}

/**
 * Stamp a shape IN FRONT of what is already drawn: where its 1 px surround overlaps existing pixels, paint `edge`
 * (a contact line), so stacked buns / dumplings / slices stay separate.
 */
export function front(c: PixelCanvas, x: number, y: number, rows: string, legend: Legend, edge: Ink): Mask {
  const tmp = new PixelCanvas(16, 16);
  stamp(tmp, x, y, rows, legend);
  const m = tmp.mask();
  m.grow(1).subtract(m).each((px, py) => { if (c.get(px, py)) c.set(px, py, edge); });
  m.each((px, py) => c.set(px, py, tmp.get(px, py)));
  return m;
}
