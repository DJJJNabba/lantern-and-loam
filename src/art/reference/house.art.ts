/**
 * GOLDEN REFERENCE — Kettlewick house facade segment (64x64): slate channel-tile roof with a heavy ridge and
 * upturned eave corners, deep eaves throwing a shadow band on the wall, dark timber frame, cream plaster, a lattice
 * window and a sliding paper door, river-stone footing.
 * Frame 0 = day (window panes use the `glass` ramp, so palette row `windows.lit` lights them at dusk),
 * frame 1 = lit window drawn directly in emissive amber (for previews / always-lit buildings).
 */
import { Mask, PixelCanvas, hash3, outline, roofTiles, sheet, stoneWall } from '@/art/kit';

const W = 64, H = 64;
const EAVE = 26; // first wall row under the eave

function roof(c: PixelCanvas): void {
  const body = new Mask(W, H).addPolygon([[7, 4], [57, 4], [64, 21], [64, 25], [0, 25], [0, 21]]);
  roofTiles(c, { mask: body, style: 'channel', ramp: 'slate', tile: 4, row: 5, steps: [1, 2, 3, 4], wrap: false });
  // hip edges: a lit left hip, a shaded right hip
  for (let y = 4; y <= 21; y++) {
    const t = (y - 4) / 17;
    c.set(Math.round(7 - 7 * t), y, 'slate.4');
    c.set(Math.round(56 + 7 * t), y, 'slate.0');
  }
  // eave: tile end caps (lit discs with a shadow below), then the dark fascia
  for (let x = 0; x < W; x++) {
    const k = x % 4;
    c.set(x, 22, k === 1 ? 'slate.4' : k === 3 ? 'slate.1' : 'slate.3');
    c.set(x, 23, k === 3 ? 'slate.0' : k === 0 ? 'slate.2' : 'slate.3');
    c.set(x, 24, 'wood.1');
    c.set(x, 25, 'ink.0');
  }
  // upturned corners
  for (const [x, y, col] of [[0, 20, 'slate.3'], [0, 19, 'slate.4'], [1, 20, 'slate.3'], [63, 20, 'slate.1'], [63, 19, 'slate.2'], [62, 20, 'slate.1']] as const) c.set(x, y, col);
  // ridge: heavy capped ridge with curled ends
  c.rect(5, 1, 54, 4, (x, y) => (y === 1 ? (x < 32 ? 'slate.4' : 'slate.3') : y === 4 ? 'slate.0' : x < 30 ? 'slate.2' : 'slate.1'));
  for (let x = 6; x < 58; x += 6) c.set(x, 2, 'slate.3');
  for (const [x, y, col] of [[4, 1, 'slate.3'], [3, 0, 'slate.4'], [4, 0, 'slate.3'], [59, 1, 'slate.1'], [60, 0, 'slate.2'], [59, 0, 'slate.1'], [4, 2, 'slate.2'], [59, 2, 'slate.0']] as const) c.set(x, y, col);
}

function plaster(c: PixelCanvas, x: number, y: number, w: number, h: number): void {
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const yy = y + j;
      let s = 3;
      if (yy < EAVE + 2) s = 0; // deep eave shadow
      else if (yy < EAVE + 5) s = 1;
      else if (yy < EAVE + 7) s = 2;
      else if (hash3(x + i, yy, 4) < 0.035) s = 2; // plaster grain
      if (i === w - 1 && s > 1) s -= 1; // shade next to the timber on the right
      c.set(x + i, yy, `paper.${s}`);
    }
}

function timberV(c: PixelCanvas, x: number, y0: number, y1: number): void {
  for (let y = y0; y <= y1; y++) {
    const sh = y < EAVE + 5;
    c.set(x, y, sh ? 'wood.1' : 'wood.3');
    c.set(x + 1, y, sh ? 'wood.0' : 'wood.2');
    c.set(x + 2, y, sh ? 'wood.0' : 'wood.1');
  }
}

function windowLattice(c: PixelCanvas, x: number, y: number, w: number, h: number, lit: boolean): void {
  // frame
  c.strokeRect(x, y, w, h, 'wood.1');
  c.hline(x, x + w - 1, y, 'wood.2');
  c.hline(x - 1, x + w, y + h, 'wood.2'); // sill
  c.hline(x - 1, x + w, y + h + 1, 'wood.0');
  for (let j = 1; j < h - 1; j++)
    for (let i = 1; i < w - 1; i++) {
      const bar = i % 4 === 0 || j % 4 === 0;
      if (bar) { c.set(x + i, y + j, lit ? 'wood.1' : 'wood.2'); continue; }
      if (lit) c.set(x + i, y + j, j < 3 ? 'amber.2' : (i + j) % 7 === 0 ? 'amber.4' : 'amber.3');
      else {
        // dark glass with a diagonal reflection streak (remapped to amber by the windows.lit row)
        const refl = (i + j) % 9 === 0 || (i + j) % 9 === 1;
        c.set(x + i, y + j, j < 3 ? 'glass.0' : refl ? 'glass.2' : 'glass.1');
      }
    }
}

function door(c: PixelCanvas, x: number, y: number, w: number, h: number): void {
  c.strokeRect(x, y, w, h, 'wood.1');
  c.vline(x + Math.floor(w / 2), y, y + h - 1, 'wood.1'); // two sliding leaves
  for (let j = 1; j < h - 1; j++)
    for (let i = 1; i < w - 1; i++) {
      if (i === Math.floor(w / 2)) continue;
      const bar = (i % 4 === 2) || (j % 5 === 0);
      const shade = y + j < EAVE + 4;
      c.set(x + i, y + j, bar ? 'wood.2' : shade ? 'paper.2' : i < w / 2 ? 'paper.4' : 'paper.3');
    }
  c.vline(x + Math.floor(w / 2) - 2, y + Math.floor(h / 2), y + Math.floor(h / 2) + 1, 'wood.0'); // pull
  // step stone
  c.rect(x - 1, y + h, w + 2, 1, 'stone.4');
}

function drawFacade(c: PixelCanvas, lit: boolean): void {
  // wall
  // walls sit 4 px inside the roof line: the eaves overhang
  plaster(c, 6, EAVE, 52, 32);
  timberV(c, 4, EAVE, 57);
  timberV(c, 30, EAVE, 57);
  timberV(c, 57, EAVE, 57);
  // tie beam
  for (let x = 4; x < 60; x++) { c.set(x, 41, 'wood.3'); c.set(x, 42, 'wood.1'); }
  windowLattice(c, 10, 30, 15, 10, lit);
  door(c, 36, 44, 19, 14);
  // small paper vent above the door
  for (let i = 0; i < 12; i++) c.set(38 + i, 33, i % 3 === 0 ? 'wood.1' : 'paper.2');
  c.hline(37, 50, 32, 'wood.1'); c.hline(37, 50, 34, 'wood.1');
  // sill-level wall base: dark sill beam
  for (let x = 4; x < 60; x++) { c.set(x, 57, 'wood.1'); }
  // river-stone footing
  const foot = Mask.rect(W, H, 3, 58, W - 6, 6);
  stoneWall(c, { mask: foot, size: 6, aspect: 0.7, gap: 1.2, seed: 12, steps: [1, 2, 3, 3, 4], mortar: 'stone.0', wrap: false });
  c.hline(3, W - 4, 63, 'stone.0');
  roof(c);
}

export default [
  // 66x66: the 64x64 facade plus a 1 px margin for the coloured silhouette outline.
  sheet({
    id: 'ref.house.facade', w: W + 2, h: H + 2, frames: 2, anchor: [33, 65],
    meta: { shadow: 'cast', windows: [{ x: 11, y: 31, w: 15, h: 10 }] },
    draw: (c, f) => {
      const inner = new PixelCanvas(W, H);
      drawFacade(inner, f === 1);
      c.blit(inner, 1, 1);
      outline(c, {});
    },
  }),
];
