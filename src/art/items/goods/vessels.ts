/**
 * Shared drawing helpers for the goods icons (tea, artisan, animal products, machines).
 * Common vessels (jar, crock, bottle, tin, pouch, wheel) + small finishing bits (cords, labels, the deluxe seal).
 * Every helper paints palette names only and leaves the silhouette outline to `icon()`.
 * Coordinates are 16x16 icon pixels; keep shapes inside x/y 1..14 so the outline fits.
 */
import { Mask, PixelCanvas, asciiRows, shadeBlob, shadeCylinder, shadeFn, type Ink, type Legend } from '@/art/kit';

/**
 * Item ids whose icon is a NEUTRAL BASE for a `flavored` item (meta.of = source item). The UI may overlay or tint
 * with the source icon; these leave the lower-right quadrant fairly quiet for that.
 */
export const FLAVORED_BASES = ['honey', 'pickles', 'preserves', 'fruit_wine', 'fruit_vinegar', 'dried_mushroom', 'dried_fruit', 'dried_herb', 'incense'] as const;

/** Four inks, dark -> light. */
export type Inks = readonly [Ink, Ink, Ink, Ink];

// ------------------------------------------------------------------------------------------------ material inks
export const INK = {
  paper: ['paper.1', 'paper.2', 'paper.3', 'paper.4'],
  kraft: ['earth.2', 'earth.3', 'earth.4', 'earth.5'],
  clay: ['clay.0', 'clay.1', 'clay.2', 'clay.3'],
  brownGlaze: ['earth.0', 'earth.1', 'earth.2', 'earth.3'],
  porcelain: ['mist.0', 'mist.2', 'mist.3', 'snow.3'],
  cream: ['paper.0', 'paper.2', 'paper.3', 'paper.4'],
  iron: ['iron.0', 'iron.1', 'iron.2', 'iron.3'],
  copper: ['copper.0', 'copper.1', 'copper.2', 'copper.3'],
  wood: ['wood.1', 'wood.2', 'wood.3', 'wood.4'],
  darkWood: ['wood.0', 'wood.1', 'wood.2', 'wood.3'],
  paleWood: ['wood.2', 'wood.3', 'wood.4', 'wood.5'],
  cedar: ['clay.0', 'wood.2', 'clay.1', 'wood.4'],
  bamboo: ['bamboo.0', 'bamboo.1', 'bamboo.2', 'bamboo.3'],
  straw: ['straw.0', 'straw.1', 'straw.2', 'straw.3'],
  stone: ['stone.1', 'stone.2', 'stone.3', 'stone.4'],
  slate: ['slate.0', 'slate.1', 'slate.2', 'slate.3'],
  indigo: ['indigo.1', 'indigo.2', 'indigo.3', 'indigo.4'],
  lacquer: ['vermilion.0', 'vermilion.1', 'vermilion.2', 'vermilion.3'],
  // contents
  honey: ['straw.0', 'straw.1', 'autumn.4', 'autumn.5'],
  darkHoney: ['wood.0', 'wood.1', 'clay.0', 'clay.1'],
  milk: ['mist.1', 'mist.3', 'snow.2', 'snow.3'],
  cream2: ['paper.1', 'paper.2', 'paper.3', 'paper.4'],
  brine: ['moss.3', 'moss.4', 'moss.5', 'mist.3'],
  garnet: ['plum.0', 'vermilion.0', 'vermilion.1', 'vermilion.2'],
  wine: ['plum.0', 'plum.1', 'plum.2', 'plum.3'],
  soy: ['ink.0', 'wood.0', 'wood.1', 'clay.0'],
  greenTea: ['tea.0', 'tea.1', 'tea.2', 'tea.3'],
  jade: ['tea.2', 'tea.3', 'tea.4', 'tea.5'],
} as const satisfies Record<string, Inks>;

// ------------------------------------------------------------------------------------------------ basics

/** Stamp hand-placed ASCII at (x, y). '.' and ' ' are transparent. */
export function stamp(c: PixelCanvas, x: number, y: number, rows: string | readonly string[], legend: Legend): void {
  asciiRows(rows).forEach((line, j) => {
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '.' || ch === ' ') continue;
      const v = legend[ch];
      if (v === undefined) throw new Error(`stamp: unknown char '${ch}'`);
      c.set(x + i, y + j, v);
    }
  });
}

/** Shade a mask as a soft round form with four explicit inks (light from the upper-left). */
export function blob(c: PixelCanvas, m: Mask, inks: Inks, o: { ambient?: number; bias?: number; flat?: number } = {}): Mask {
  shadeBlob(c, m, { ramp: inks, ambient: o.ambient ?? 0.25, bias: o.bias, flat: o.flat });
  return m;
}

/** Vertical cylinder body (x,y,w,h) shaded across x, with explicit inks. */
export function cyl(c: PixelCanvas, x: number, y: number, w: number, h: number, inks: Inks, o: { ambient?: number; bias?: number; mask?: Mask } = {}): Mask {
  const m = o.mask ?? Mask.rect(c.w, c.h, x, y, w, h);
  shadeCylinder(c, x, y, w, h, { ramp: inks, ambient: o.ambient ?? 0.25, bias: o.bias, mask: m });
  return m;
}

/** Rounded-rectangle mask (corners cut by r px diagonally). */
export function rrect(x: number, y: number, w: number, h: number, r = 1): Mask {
  return Mask.fromFn(16, 16, (px, py) => {
    if (px < x || py < y || px >= x + w || py >= y + h) return false;
    const dx = Math.min(px - x, x + w - 1 - px), dy = Math.min(py - y, y + h - 1 - py);
    return dx + dy >= r;
  });
}

/** Horizontal cord/band across the opaque pixels of row y between x0..x1: light on the left half, dark on the right. */
export function band(c: PixelCanvas, x0: number, x1: number, y: number, light: Ink, dark: Ink, mask?: Mask): void {
  const mid = x0 + (x1 - x0) * 0.6;
  for (let x = x0; x <= x1; x++) if (!mask || mask.has(x, y)) c.set(x, y, x <= mid ? light : dark);
}

/** Small deluxe seal (gold rosette with a red dot) in the top-right corner. Quality stars live bottom-left. */
export function goldSeal(c: PixelCanvas, x = 11, y = 1): void {
  stamp(c, x, y, `
    .ab.
    abbc
    bdbc
    .cc.
  `, { a: 'straw.4', b: 'straw.3', c: 'straw.1', d: 'vermilion.2' });
}

// ------------------------------------------------------------------------------------------------ leaves

/**
 * A leaf from base (ax,ay) to tip (bx,by), `width` px at its widest, optionally bent sideways by `bend` px at its
 * middle (droop). Two-tone across the midrib (lit half lighter), darker rim on the shadow side, pale midrib.
 * inks = [rim, shadow half, lit half, rib].
 */
export function leaf(c: PixelCanvas, ax: number, ay: number, bx: number, by: number, width: number, inks: Inks, o: { bend?: number; rib?: boolean; edge?: Ink; serrate?: boolean } = {}): Mask {
  const m = new Mask(c.w, c.h);
  const len = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / len, uy = (by - ay) / len;
  const nx = -uy, ny = ux, litSide = nx * -0.6 + ny * -0.8 > 0 ? 1 : -1;
  const bend = o.bend ?? 0;
  for (let y = 0; y < c.h; y++)
    for (let x = 0; x < c.w; x++) {
      const px = x + 0.5 - ax, py = y + 0.5 - ay;
      const t = (px * ux + py * uy) / len;
      if (t < 0 || t > 1) continue;
      const off = bend * 4 * t * (1 - t);
      const d = px * nx + py * ny - off;
      const half = (width / 2) * Math.sin(Math.PI * Math.pow(t, 0.8));
      if (Math.abs(d) > half) continue;
      if (o.serrate && Math.abs(d) > half - 1 && (x + y) % 3 === 0 && t > 0.2 && t < 0.9) continue;
      m.set(x, y);
      const onRib = o.rib !== false && Math.abs(d) < 0.5 && t > 0.08 && t < 0.85;
      const lit = Math.sign(d || 1) === litSide;
      c.set(x, y, onRib ? inks[3] : lit ? (Math.abs(d) > half - 1 && o.edge ? o.edge : inks[2]) : Math.abs(d) > half - 1 ? inks[0] : inks[1]);
    }
  return m;
}

/**
 * A pile of rolled / twisted tea: a low mound shaded with `inks`, then short diagonal twists (dark stroke with a lit
 * tip) in a staggered pattern so it reads as many small curls. `accent` recolours some curl tips (oxidised edges).
 */
export function curlPile(c: PixelCanvas, cx: number, cy: number, rx: number, ry: number, inks: Inks, o: { accent?: Ink; seed?: number } = {}): Mask {
  const pile = Mask.ellipse(c.w, c.h, cx, cy, rx, ry);
  const s = o.seed ?? 1;
  // knobbly top edge
  pile.edge().each((x, y) => { if (y < cy - 1 && ((x * 7 + y * 3 + s) % 4 === 0)) pile.set(x, y, false); });
  // light level of the mound decides which three inks a curl uses
  const tmp = new PixelCanvas(16, 16);
  shadeBlob(tmp, pile, { ramp: [1, 2, 3], ambient: 0.3 });
  pile.each((x, y) => c.set(x, y, inks[0]));
  // curls: 3x2 strokes  (L M . / . M D), staggered rows
  pile.each((x, y) => {
    const row = Math.floor((y + s) / 2), ox = (row % 2) * 2 + s;
    if ((y + s) % 2 !== 0 || (x + ox) % 4 !== 0) return;
    const lvl = tmp.get(x + 1, y) || 1; // 1 shadow .. 3 lit
    const L = inks[Math.min(3, lvl)], M = inks[Math.max(1, lvl - 1)], D = inks[0];
    const accent = o.accent && ((x * 5 + y * 3 + s) % 3 === 0);
    const put = (px: number, py: number, v: Ink): void => { if (pile.has(px, py)) c.set(px, py, v); };
    put(x, y, accent ? o.accent! : L); put(x + 1, y, M); put(x + 1, y + 1, M); put(x + 2, y + 1, D);
  });
  return pile;
}

/** Shallow woven tray (sieve basket) seen in 3/4. `part` 'back' draws the inside, 'front' the front lip. */
export function tray(c: PixelCanvas, part: 'back' | 'front', o: { cy?: number; rx?: number } = {}): void {
  const cy = o.cy ?? 11.5, rx = o.rx ?? 6.8;
  const outer = Mask.ellipse(16, 16, 8, cy, rx, 2.8);
  if (part === 'back') {
    outer.each((x, y) => c.set(x, y, ((x >> 1) + (y >> 0)) % 2 ? 'straw.1' : 'straw.2'));
    return;
  }
  // front lip: the lower half ring, two rows tall, woven
  outer.each((x, y) => {
    if (y < cy + 0.5) return;
    const inner = Mask.ellipse(16, 16, 8, cy - 1, rx - 1, 2.2).has(x, y);
    if (inner && y < cy + 1.5) return;
    c.set(x, y, y >= cy + 2 ? 'straw.0' : (x + y) % 2 ? 'straw.2' : x < 8 ? 'straw.3' : 'straw.1');
  });
}

// ------------------------------------------------------------------------------------------------ vessels

/**
 * Paper pouch tied at the neck with a cord. Body spans x 3..12 (shift with dx/dy). Returns the body mask.
 * `cord` = [light, dark]; `paper` = 4 inks.
 */
export function pouch(c: PixelCanvas, o: { dx?: number; dy?: number; paper?: Inks; cord: readonly [Ink, Ink]; small?: boolean }): Mask {
  const dx = o.dx ?? 0, dy = o.dy ?? 0, p = o.paper ?? INK.paper;
  const sm = o.small ? 1 : 0;
  const body = new Mask(16, 16)
    .addPolygon([[5.5 + dx + sm, 5.5 + dy], [10.5 + dx - sm, 5.5 + dy], [12.9 + dx - sm, 9 + dy], [12.9 + dx - sm, 14 + dy], [3.1 + dx + sm, 14 + dy], [3.1 + dx + sm, 9 + dy]]);
  // round the bottom corners
  body.set(3 + dx + sm, 13 + dy, false); body.set(12 + dx - sm, 13 + dy, false);
  blob(c, body, p, { ambient: 0.3, flat: 0.5 });
  // creases falling from the neck
  c.set(6 + dx, 8 + dy, p[1]); c.set(6 + dx, 9 + dy, p[1]); c.set(5 + dx + sm, 11 + dy, p[1]);
  c.set(10 + dx - sm, 9 + dy, p[0]); c.set(10 + dx - sm, 10 + dy, p[0]);
  // bottom edge in shadow
  for (let x = 3; x <= 12; x++) if (body.has(x + dx, 13 + dy)) c.set(x + dx, 13 + dy, p[0]);
  // gathered ruffle above the cord
  stamp(c, 4 + dx + sm, 1 + dy, o.small ? `
    .a.b.c.
    .abbbc.
    ..abc..
  ` : `
    .a.ab.c.
    .aabbbcd
    ..abbcd.
  `, { a: p[3], b: p[2], c: p[1], d: p[0] });
  // cord with a hanging tail on the right
  const y = 4 + dy;
  for (let x = 5 + dx + sm; x <= 10 + dx - sm; x++) c.set(x, y, x < 8 + dx ? o.cord[0] : o.cord[1]);
  c.set(10 + dx - sm, y + 1, o.cord[1]); c.set(11 + dx - sm, y + 2, o.cord[1]); c.set(11 + dx - sm, y + 3, o.cord[0]);
  return body;
}

/** Round-bellied lidded caddy/jar. Body centre (cx, cy), radii; lid on top with a knob. Returns body mask. */
export function caddy(c: PixelCanvas, o: { cx: number; top: number; rx: number; h: number; body: Inks; lid?: Inks; knob?: Ink }): Mask {
  const { cx, top, rx, h } = o;
  const bodyTop = top + 3;
  const body = new Mask(16, 16).addEllipse(cx, bodyTop + h / 2 + 0.5, rx, h / 2 + 0.5).addRect(Math.round(cx - rx + 1), bodyTop, Math.round(rx * 2 - 2), 2);
  blob(c, body, o.body, { ambient: 0.28 });
  const lid = o.lid ?? o.body;
  // lid: shallow dome + rim
  const lw = Math.round(rx * 2 - 2), lx = Math.round(cx - lw / 2);
  const lidM = new Mask(16, 16).addEllipse(cx, top + 2, lw / 2, 1.6).addRect(lx, top + 2, lw, 1);
  blob(c, lidM, lid, { ambient: 0.35 });
  for (let x = lx; x < lx + lw; x++) c.set(x, top + 3, x < cx + 1 ? lid[1] : lid[0]);
  c.set(Math.floor(cx) - 1, top, o.knob ?? lid[3]); c.set(Math.floor(cx), top, o.knob ?? lid[2]);
  return body;
}

/** Lidded cylinder tin. (x, y) top-left of the lid; the lid overhangs the body by 1 px. Returns body mask. */
export function tin(c: PixelCanvas, o: { x: number; y: number; w: number; h: number; body: Inks; lid: Inks }): Mask {
  const { x, y, w, h } = o;
  const body = cyl(c, x + 1, y + 3, w - 2, h - 3, o.body, { ambient: 0.3 });
  // top face of the lid (ellipse) and its rim
  const top = new Mask(16, 16).addEllipse(x + w / 2, y + 1.5, w / 2, 1.5);
  shadeFn(c, top, (px) => 0.75 - (px - x) / w * 0.35, { ramp: o.lid });
  cyl(c, x, y + 2, w, 2, o.lid, { ambient: 0.35 });
  return body;
}

/** Glass jar with contents. Body (x, y, w, h); contents fill the lowest `level` (0..1). Returns body mask. */
export function glassJar(c: PixelCanvas, o: { x: number; y: number; w: number; h: number; fill: Inks; level?: number; r?: number; cloudy?: boolean }): Mask {
  const { x, y, w, h } = o;
  const body = rrect(x, y, w, h, o.r ?? 1);
  const lv = y + h - Math.round((o.level ?? 0.8) * h);
  // contents as a cylinder
  cyl(c, x, y, w, h, o.fill, { ambient: 0.35, mask: Mask.fromFn(16, 16, (px, py) => body.has(px, py) && py >= lv) });
  // empty glass above
  body.each((px, py) => { if (py < lv) c.set(px, py, px === x ? 'mist.2' : px >= x + w - 1 ? 'mist.0' : 'mist.3'); });
  // meniscus: lit surface line
  for (let px = x + 1; px < x + w - 1; px++) if (body.has(px, lv)) c.set(px, lv, o.fill[3]);
  // glass highlight streak on the left, reflected rim on the right
  for (let py = y + 1; py < y + h - 2; py++) if (body.has(x + 1, py)) c.set(x + 1, py, py < lv ? 'snow.3' : o.fill[3]);
  c.set(x + 1, y + 1, 'snow.3'); c.set(x + 1, y + 2, 'snow.3');
  if (o.cloudy) body.each((px, py) => { if (py > lv && (px * 3 + py * 5) % 7 === 0 && px > x + 1 && px < x + w - 1) c.set(px, py, o.fill[2]); });
  return body;
}

/** Cloth cover tied over a jar mouth: a puffed cap (x..x+w-1, y..y+2) with a cord and a short skirt below it. */
export function clothCap(c: PixelCanvas, x: number, y: number, w: number, cloth: Inks, cord: readonly [Ink, Ink]): void {
  const cap = new Mask(16, 16).addEllipse(x + w / 2, y + 1.5, w / 2, 1.6).addRect(x, y + 1, w, 2);
  blob(c, cap, cloth, { ambient: 0.35, flat: 0.4 });
  band(c, x, x + w - 1, y + 3, cord[0], cord[1]);
  // skirt points
  c.set(x, y + 4, cloth[1]); c.set(x + w - 1, y + 4, cloth[0]); c.set(x + Math.floor(w / 2), y + 4, cloth[1]);
}

/** Cheese-style wheel seen in 3/4: top ellipse face + side band. Returns full mask. */
export function wheel(c: PixelCanvas, o: { cx: number; cy: number; rx: number; ry: number; side: number; top: Inks; rind: Inks }): Mask {
  const { cx, cy, rx, ry, side } = o;
  const sideM = new Mask(16, 16).addEllipse(cx, cy + side, rx, ry).addRect(Math.ceil(cx - rx), Math.round(cy), Math.round(rx * 2), side);
  cyl(c, Math.ceil(cx - rx), Math.round(cy), Math.round(rx * 2), side + Math.ceil(ry) + 1, o.rind, { mask: sideM, ambient: 0.3 });
  const top = Mask.ellipse(16, 16, cx, cy, rx, ry);
  shadeFn(c, top, (px, py) => 0.85 - ((px - (cx - rx)) / (2 * rx)) * 0.3 - ((py - (cy - ry)) / (2 * ry)) * 0.25, { ramp: o.top });
  return sideM.union(top);
}

/** A rounded bottle: body rect (x, y, w, h) + neck (nw, nh) centred on top. Returns mask. Glass gets a streak. */
export function bottle(c: PixelCanvas, o: { x: number; y: number; w: number; h: number; nw: number; nh: number; inks: Inks; shoulder?: number; glass?: boolean }): Mask {
  const { x, y, w, h, nw, nh } = o;
  const sh = o.shoulder ?? 2;
  const cx = x + w / 2;
  const m = new Mask(16, 16).addEllipse(cx, y + sh, w / 2, sh).addRect(x, y + sh, w, h - sh - 1).addRect(x + 1, y + h - 1, w - 2, 1);
  const nx = Math.round(cx - nw / 2);
  m.addRect(nx, y - nh + 1, nw, nh);
  cyl(c, x, y - nh, w, h + nh, o.inks, { mask: m, ambient: 0.3 });
  cyl(c, nx, y - nh + 1, nw, nh, o.inks, { mask: Mask.rect(16, 16, nx, y - nh + 1, nw, nh), ambient: 0.3 });
  if (o.glass !== false) for (let py = y + sh - 1; py < y + h - 2; py++) c.set(x + 1, py, o.inks[3]);
  return m;
}

/**
 * A thick twisted rope / skein from (ax,ay) to (bx,by), `w` px wide: diagonal twist stripes, lit on the upper-left
 * side, rounded ends. inks dark -> light. Returns its mask.
 */
export function twist(c: PixelCanvas, ax: number, ay: number, bx: number, by: number, w: number, inks: Inks, o: { pitch?: number } = {}): Mask {
  const m = new Mask(16, 16);
  const len = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / len, uy = (by - ay) / len;
  const nx = -uy, ny = ux, litSide = nx * -0.6 + ny * -0.8 > 0 ? 1 : -1, pitch = o.pitch ?? 3;
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) {
      const px = x + 0.5 - ax, py = y + 0.5 - ay;
      const t = px * ux + py * uy, d = px * nx + py * ny;
      const r = w / 2;
      const end = t < r ? r - Math.sqrt(Math.max(0, r * r - (r - t) * (r - t))) : t > len - r ? r - Math.sqrt(Math.max(0, r * r - (t - len + r) * (t - len + r))) : 0;
      if (t < 0 || t > len || Math.abs(d) > r - end * 0.9) continue;
      m.set(x, y);
      const phase = (((t + d * 0.9) / pitch) % 1 + 1) % 1;
      const side = (d * litSide) / r; // +1 lit edge, -1 shadow edge
      let k = side > 0.35 ? 3 : side > -0.3 ? 2 : 1;
      if (phase < 0.34) k = Math.min(k, 1); // groove between strands
      else if (phase < 0.6 && k < 3) k += 1; // crown of each strand catches light
      if (Math.abs(d) > r - 1 && side < 0) k = 0;
      c.set(x, y, inks[Math.max(0, Math.min(3, k))]);
    }
  return m;
}
