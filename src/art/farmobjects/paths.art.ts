/**
 * Placeable paths (layer 'floor', connects group 'path'): 16x16, frame = mask (N=1 E=2 S=4 W=8).
 * Connected sides run straight to the tile edge (textures repeat every 16 px, so runs are seamless); free sides
 * get a soft rounded border. Floor art: no silhouette outline (like terrain), only a darker south/east rim.
 * Owner: art-farmobjects.
 */
import { Mask, PixelCanvas, hash3, sheet } from '@/art/kit';

interface Arms { n: boolean; e: boolean; s: boolean; w: boolean }
const armsOf = (m: number): Arms => ({ n: !!(m & 1), e: !!(m & 2), s: !!(m & 4), w: !!(m & 8) });

/** The paved area for a mask: centre square + arms to the connected edges; free corners rounded. */
function shape(a: Arms, inset = 2): Mask {
  const lo = inset, hi = 15 - inset;
  const m = Mask.rect(16, 16, lo, lo, hi - lo + 1, hi - lo + 1);
  if (a.n) m.addRect(lo, 0, hi - lo + 1, lo);
  if (a.s) m.addRect(lo, hi + 1, hi - lo + 1, 15 - hi);
  if (a.w) m.addRect(0, lo, lo, hi - lo + 1);
  if (a.e) m.addRect(hi + 1, lo, 15 - hi, hi - lo + 1);
  if (a.n && a.w) m.addRect(0, 0, lo, lo);
  if (a.n && a.e) m.addRect(hi + 1, 0, 15 - hi, lo);
  if (a.s && a.w) m.addRect(0, hi + 1, lo, 15 - hi);
  if (a.s && a.e) m.addRect(hi + 1, hi + 1, 15 - hi, 15 - hi);
  // round the free outer corners of the centre square
  const round = (x: number, y: number, dx: number, dy: number): void => { m.set(x, y, false); m.set(x + dx, y, false); m.set(x, y + dy, false); };
  if (!a.n && !a.w) round(lo, lo, 1, 1);
  if (!a.n && !a.e) round(hi, lo, -1, 1);
  if (!a.s && !a.w) round(lo, hi, 1, -1);
  if (!a.s && !a.e) round(hi, hi, -1, -1);
  return m;
}

/** Rim: lit on north/west free edges, dark on south/east free edges (no rim where the path continues). */
function rim(c: PixelCanvas, m: Mask, lit: string, dark: string): void {
  m.each((x, y) => {
    const out = (dx: number, dy: number): boolean => {
      const nx = x + dx, ny = y + dy;
      return nx >= 0 && nx < 16 && ny >= 0 && ny < 16 && !m.has(nx, ny);
    };
    // only the south edge gets a soft dark lip; paths are flush with the ground, not raised
    if (out(0, 1)) c.set(x, y, dark);
    void lit;
  });
}

function pathSheet(id: string, draw: (c: PixelCanvas, a: Arms, mask: number) => void): ReturnType<typeof sheet> {
  return sheet({ id, w: 16, h: 16, frames: 16, meta: { connects: true, shadow: 'none' }, draw: (c, f) => draw(c, armsOf(f), f) });
}

// ---------------------------------------------------------------------------------------------- stepping stones

/** One flat stepping stone (ellipse) with a lit top-left and a darker lower-right edge. */
function flatStone(c: PixelCanvas, cx: number, cy: number, rx: number, ry: number, seed: number): void {
  const m = Mask.ellipse(16, 16, cx, cy, rx, ry);
  m.each((x, y) => {
    const u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry;
    const edge = u * u + v * v > 0.55;
    let s = edge ? (u + v > 0 ? 1 : 4) : u + v < -0.4 ? 4 : 3;
    if (!edge && hash3(x, y, seed) > 0.88) s = 2;
    c.set(x, y, `stone.${s}`);
  });
  // a dark lower lip under the stone (it sits slightly proud of the ground)
  m.each((x, y) => { if (!m.has(x, y + 1) && y + 1 < 16) c.set(x, y + 1, 'stone.0'); });
  if (hash3(cx, cy, seed) > 0.5) { c.set(Math.round(cx - rx + 1), Math.round(cy + ry - 1), 'moss.3'); }
}

const steppingStone = pathSheet('obj.path.stepping_stone', (c, a, mask) => {
  // two flat stones per tile, laid along the run's axis (stones never cross the tile edge)
  const horizontal = (a.e || a.w) && !(a.n || a.s);
  const corner = (a.e || a.w) && (a.n || a.s);
  if (horizontal) { flatStone(c, 4.5, 9, 3.6, 2.6, mask); flatStone(c, 11.5, 6.5, 3.4, 2.4, mask + 1); }
  else if (corner) { flatStone(c, 8, 8, 4.4, 3, mask); if (a.n || a.w) flatStone(c, 3.5, 3, 2.6, 1.8, mask + 2); else flatStone(c, 12.5, 13, 2.6, 1.8, mask + 2); }
  else { flatStone(c, 6, 4.5, 3.8, 2.6, mask); flatStone(c, 10, 11.5, 3.8, 2.6, mask + 1); }
});

// ---------------------------------------------------------------------------------------------- gravel

const gravel = pathSheet('obj.path.gravel', (c, a) => {
  const m = shape(a, 1);
  m.each((x, y) => {
    const h = hash3(x, y, 21);
    c.set(x, y, h > 0.86 ? 'stone.4' : h > 0.7 ? 'stone.2' : h > 0.4 ? 'earth.4' : 'earth.3');
    if (h > 0.86 && x < 15 && y < 15 && m.has(x + 1, y + 1)) c.set(x + 1, y + 1, 'stone.1');
  });
  rim(c, m, 'earth.5', 'earth.2');
});

// ---------------------------------------------------------------------------------------------- planks

const plank = pathSheet('obj.path.plank', (c, a) => {
  const m = shape(a, 2);
  const vertical = (a.n || a.s) && !(a.e || a.w); // N-S run: boards lie across (horizontal)
  m.each((x, y) => {
    const along = vertical ? x : y, across = vertical ? y : x;
    const board = Math.floor(across / 4), inb = across % 4;
    const tone = hash3(board, 1, 4);
    let s = tone > 0.66 ? 4 : tone > 0.33 ? 3 : 2;
    if (inb === 3) s = 1; // gap
    else if (inb === 0) s = Math.min(5, s + 1);
    if (inb !== 3 && hash3(along >> 1, board, 8) > 0.9) s = Math.max(1, s - 1); // grain
    c.set(x, y, `wood.${s}`);
    if (inb === 1 && (along === 2 || along === 13)) c.set(x, y, 'iron.1'); // nails
  });
  rim(c, m, 'wood.4', 'wood.0');
});

// ---------------------------------------------------------------------------------------------- flagstone

/** Which slab a pixel belongs to (hand-laid pattern, period 16) and whether it is a joint. */
function slabAt(x: number, y: number): { id: number; joint: boolean; lit: boolean } {
  const jH1 = y === 6 && x <= 9, jV1 = x === 9, jH2 = y === 10 && x >= 9, jV2 = x === 4 && y >= 6, jH0 = y === 15 && x <= 4, jV0 = x === 15 && y <= 10;
  const joint = jH1 || jV1 || jH2 || jV2 || jH0 || jV0;
  const id = x < 9 ? (y < 6 ? 0 : x < 4 ? 1 : 2) : y < 10 ? 3 : 4;
  // the pixel just inside a slab's top-left edge catches the light
  const lit = !joint && (slabAtJoint(x - 1, y) || slabAtJoint(x, y - 1));
  return { id, joint, lit };
}
function slabAtJoint(x: number, y: number): boolean {
  const X = ((x % 16) + 16) % 16, Y = ((y % 16) + 16) % 16;
  return (Y === 6 && X <= 9) || X === 9 || (Y === 10 && X >= 9) || (X === 4 && Y >= 6) || (Y === 15 && X <= 4) || (X === 15 && Y <= 10);
}

const flagstone = pathSheet('obj.path.flagstone', (c, a) => {
  const m = shape(a, 1);
  m.each((x, y) => {
    const { id, joint, lit } = slabAt(x, y);
    const tone = [3, 4, 3, 2, 3][id];
    let col = joint ? 'stone.1' : lit ? `stone.${Math.min(5, tone + 1)}` : `stone.${tone}`;
    if (!joint && hash3(x, y, id + 4) > 0.92) col = `stone.${tone - 1}`;
    if (joint && hash3(x, y, 6) > 0.6) col = 'moss.2';
    c.set(x, y, col);
  });
  rim(c, m, 'stone.4', 'stone.2');
});

// ---------------------------------------------------------------------------------------------- brick

const brick = pathSheet('obj.path.brick', (c, a) => {
  const m = shape(a, 1);
  m.each((x, y) => {
    const row = Math.floor(y / 4), iny = y % 4, off = row % 2 ? 4 : 0;
    const col = Math.floor((x + off) / 8), inx = (x + off) % 8;
    const mortar = iny === 3 || inx === 7;
    const tone = hash3(col, row, 9);
    let s = tone > 0.7 ? 3 : tone > 0.25 ? 2 : 1;
    if (!mortar && iny === 0) s = Math.min(3, s + 1);
    c.set(x, y, mortar ? 'stone.2' : `clay.${s}`);
  });
  rim(c, m, 'clay.3', 'clay.0');
});

export default [steppingStone, gravel, plank, flagstone, brick];
