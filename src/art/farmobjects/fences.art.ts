/**
 * Fences (connects sets) and gates. Owner: art-farmobjects.
 *
 * FENCES `obj.fence.<material>`: 16x24, bottom-centre anchor, frame = mask (N=1 E=2 S=4 W=8) of neighbouring
 * objects in the `fence` connect group (fences AND gates). A piece draws its own E/W half-rails and its N rail;
 * the southern neighbour draws the rail that reaches up to this post, so vertical runs never double-draw.
 * GATES `obj.gate.<material>`: 16x24, 32 frames: frame = mask (closed) and 16 + mask (open). Orientation comes from
 * the mask: E or W neighbour (or none) → gate across an E-W run; otherwise across a N-S run.
 */
import { Mask, PixelCanvas, hash3, outline, sheet, type Ink } from '@/art/kit';

const W = 16, H = 24;
/** Post column (x) and the post's vertical extent. Tile occupies rows 8..23. */
const PX = 7, TOP = 9, BASE = 20;

interface Arms { n: boolean; e: boolean; s: boolean; w: boolean }
const armsOf = (m: number): Arms => ({ n: !!(m & 1), e: !!(m & 2), s: !!(m & 4), w: !!(m & 8) });

// ---------------------------------------------------------------------------------------------- materials

interface Material {
  post(c: PixelCanvas, x: number, top: number, base: number): void;
  /** Horizontal rail run from x0..x1 (inclusive). */
  railH(c: PixelCanvas, x0: number, x1: number): void;
  /** Vertical rail run (a N-S fence seen from the side) from y0..y1. */
  railV(c: PixelCanvas, y0: number, y1: number): void;
}

const bamboo: Material = {
  post(c, x, top, base) {
    for (let y = top; y <= base; y++) {
      const node = (y - top) % 5 === 4;
      c.set(x, y, node ? 'bamboo.1' : 'bamboo.3'); c.set(x + 1, y, node ? 'bamboo.0' : 'bamboo.1');
    }
    c.set(x, top, 'bamboo.4'); c.set(x + 1, top, 'bamboo.2');
    // rope lashing at the rails
    for (const y of [12, 16]) { c.set(x, y, 'straw.3'); c.set(x + 1, y, 'straw.1'); }
  },
  railH(c, x0, x1) {
    for (const y of [12, 16]) for (let x = x0; x <= x1; x++) {
      const node = (x & 7) === 3;
      c.set(x, y, node ? 'bamboo.1' : 'bamboo.3'); c.set(x, y + 1, node ? 'bamboo.0' : 'bamboo.1');
    }
  },
  railV(c, y0, y1) {
    for (let y = y0; y <= y1; y++) { c.set(PX, y, 'bamboo.3'); c.set(PX + 1, y, 'bamboo.1'); }
  },
};

const wood: Material = {
  post(c, x, top, base) {
    c.vline(x, top, base, 'wood.3'); c.vline(x + 1, top, base, 'wood.1');
    c.set(x, top, 'wood.5'); c.set(x + 1, top, 'wood.3');
    c.set(x, base, 'wood.2');
  },
  railH(c, x0, x1) {
    for (const y of [11, 16]) for (let x = x0; x <= x1; x++) {
      c.set(x, y, 'wood.4'); c.set(x, y + 1, hash3(x >> 2, y, 3) > 0.8 ? 'wood.1' : 'wood.2');
    }
  },
  railV(c, y0, y1) {
    for (let y = y0; y <= y1; y++) { c.set(PX, y, 'wood.4'); c.set(PX + 1, y, 'wood.2'); }
  },
};

const rope: Material = {
  post(c, x, top, base) {
    const t = top + 3;
    c.vline(x, t, base, 'wood.3'); c.vline(x + 1, t, base, 'wood.1');
    c.set(x, t, 'wood.4'); c.set(x + 1, t, 'wood.2');
    c.set(x, t + 2, 'straw.3'); c.set(x + 1, t + 2, 'straw.1');
  },
  railH(c, x0, x1) {
    // sagging rope: lowest mid-way between posts (posts every 16 px at x = 7.5 + 16k)
    for (let x = x0; x <= x1; x++) {
      const d = Math.abs(((x - 7.5) % 16 + 16) % 16 - 8);
      const y = 14 + Math.round((8 - d) / 4);
      c.set(x, y, (x & 1) ? 'straw.2' : 'straw.3');
    }
    // a small paper tag hanging mid-span
    for (let x = x0; x <= x1; x++) if ((((x - 7.5) % 16) + 16) % 16 === 8.5) { c.set(x, 17, 'paper.4'); c.set(x, 18, 'paper.2'); }
  },
  railV(c, y0, y1) {
    for (let y = y0; y <= y1; y++) c.set(PX + 1, y, (y & 1) ? 'straw.2' : 'straw.3');
  },
};

/** Low dry-stone wall: not post-and-rail but a continuous body; drawn by its own function. */
function stoneWall(c: PixelCanvas, a: Arms): void {
  const top = new Mask(W, H), face = new Mask(W, H);
  // core block (tile centre)
  top.addRect(3, 11, 10, 4); face.addRect(3, 15, 10, 6);
  if (a.e) { top.addRect(8, 11, 8, 4); face.addRect(8, 15, 8, 6); }
  if (a.w) { top.addRect(0, 11, 8, 4); face.addRect(0, 15, 8, 6); }
  if (a.n) { top.addRect(3, 0, 10, 15); }
  // stones on the face: courses 3 px tall, staggered, period 16
  face.each((x, y) => {
    const row = Math.floor((y - 15) / 3), off = row % 2 ? 3 : 0;
    const joint = (y - 15) % 3 === 2 || ((x + off) % 6 === 0);
    const lit = hash3(Math.floor((x + off) / 6), row, 5);
    c.set(x, y, joint ? 'stone.1' : lit > 0.6 ? 'stone.3' : 'stone.2');
  });
  // top: capstones with moss
  top.each((x, y) => {
    const edgeS = !top.has(x, y + 1);
    const cap = ((x + (y >> 2)) % 5 === 0) ? 'stone.3' : 'stone.4';
    c.set(x, y, edgeS ? 'stone.3' : y % 4 === 0 && (x & 3) === 1 ? 'stone.2' : cap);
    if (hash3(x >> 1, y >> 1, 9) > 0.78) c.set(x, y, hash3(x, y, 1) > 0.5 ? 'moss.3' : 'moss.4');
  });
  // east-facing side of a north run: a darker strip
  if (a.n) for (let y = 0; y < 11; y++) { c.set(12, y, 'stone.2'); }
  // rounded free ends
  if (!a.w) { c.set(3, 11, 0); c.set(3, 20, 0); }
  if (!a.e) { c.set(12, 11, 0); c.set(12, 20, 0); }
  if (!a.n) { c.set(3, 11, 0); c.set(12, 11, 0); }
}

function fenceFrame(c: PixelCanvas, mat: Material, a: Arms): void {
  if (a.w) mat.railH(c, 0, PX);
  if (a.e) mat.railH(c, PX + 1, W - 1);
  if (a.n) mat.railV(c, 0, TOP);
  mat.post(c, PX, TOP, BASE);
}

function fence(id: string, mat: Material | 'stone'): ReturnType<typeof sheet> {
  return sheet({
    id, w: W, h: H, frames: 16, meta: { connects: true, shadow: 'none' },
    draw: (c, f) => {
      const a = armsOf(f);
      if (mat === 'stone') stoneWall(c, a); else fenceFrame(c, mat, a);
      outline(c, {});
    },
  });
}

// ---------------------------------------------------------------------------------------------- gates

interface GateLook { frame: Ink[]; slat: Ink[]; brace: Ink }
const GATE: Record<'bamboo' | 'wood', GateLook> = {
  bamboo: { frame: ['bamboo.1', 'bamboo.3'], slat: ['bamboo.1', 'bamboo.2', 'bamboo.3'], brace: 'straw.2' },
  wood: { frame: ['wood.1', 'wood.3'], slat: ['wood.2', 'wood.3', 'wood.4'], brace: 'wood.1' },
};

function gate(id: string, kind: 'bamboo' | 'wood'): ReturnType<typeof sheet> {
  const mat = kind === 'bamboo' ? bamboo : wood, look = GATE[kind];
  return sheet({
    id, w: W, h: H, frames: 32, meta: { connects: true, shadow: 'none', gate: { closed: 0, open: 16 } },
    draw: (c, f) => {
      const mask = f & 15, open = f >= 16, a = armsOf(mask);
      const horizontal = a.e || a.w || !(a.n || a.s);
      if (horizontal) {
        // posts at both edges, panel between them (closed) or swung toward the viewer (open)
        mat.post(c, 0, TOP - 1, BASE);
        mat.post(c, 14, TOP - 1, BASE);
        if (!open) {
          for (let x = 2; x <= 13; x++) {
            const s = (x & 1) ? look.slat[1] : look.slat[2];
            c.vline(x, 11, 19, s);
            c.set(x, 11, look.slat[2]);
          }
          c.hline(2, 13, 12, look.frame[1]); c.hline(2, 13, 17, look.frame[0]);
          c.line(3, 17, 12, 13, look.brace);
        } else {
          // panel swung open: foreshortened, hanging down from the left hinge post
          for (let y = 12; y <= 23; y++) { c.set(2, y, look.slat[2]); c.set(3, y, look.slat[1]); c.set(4, y, look.slat[0]); }
          c.hline(2, 4, 12, look.frame[1]);
        }
      } else {
        // across a N-S run: posts north and south, panel seen edge-on (closed) or swung east (open)
        mat.railV(c, 0, 4);
        mat.post(c, PX, 1, 9);
        mat.post(c, PX, 14, BASE);
        if (!open) {
          for (let y = 8; y <= 16; y++) { c.set(PX, y, look.slat[2]); c.set(PX + 1, y, look.slat[0]); }
          c.set(PX, 12, look.brace);
        } else {
          for (let x = PX + 2; x <= 15; x++) {
            c.vline(x, 8, 13, (x & 1) ? look.slat[1] : look.slat[2]);
            c.set(x, 8, look.slat[2]);
          }
          c.hline(PX + 2, 15, 9, look.frame[1]); c.hline(PX + 2, 15, 12, look.frame[0]);
        }
      }
      outline(c, {});
    },
  });
}

export default [
  fence('obj.fence.bamboo', bamboo),
  fence('obj.fence.wood', wood),
  fence('obj.fence.rope', rope),
  fence('obj.fence.stone', 'stone'),
  gate('obj.gate.bamboo', 'bamboo'),
  gate('obj.gate.wood', 'wood'),
];
