/**
 * GOLDEN REFERENCE — props: stone lantern and hanging paper lantern. Frame 0 = unlit, frame 1 = lit.
 * Lit pixels use the EMISSIVE `amber` ramp (they ignore night darkness and feed bloom); unlit ones use stone/paper.
 * Pair the lit frame with a renderer light (LightCmd) for the pool of light on the ground.
 */
import { Mask, box3q, hash3, outline, sheet, shadeCylinder, type PixelCanvas } from '@/art/kit';

/** Lattice window in a lantern box. Lit: amber with a hot core and a shadowed top row. */
function lanternWindow(c: PixelCanvas, x: number, y: number, w: number, h: number, lit: boolean): void {
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      if (!lit) { c.set(x + i, y + j, j === 0 || i === w - 1 ? 'ink.0' : 'stone.0'); continue; }
      const edge = i === 0 || i === w - 1 || j === h - 1;
      c.set(x + i, y + j, j === 0 ? 'amber.1' : edge ? 'amber.2' : 'amber.3');
    }
  if (lit) { c.set(x + 1, y + 1, 'amber.4'); c.set(x + 1, y + 2, 'amber.4'); c.set(x + w - 2, y + 1, 'amber.4'); }
  // lattice bar
  c.vline(x + Math.floor(w / 2), y, y + h - 1, 'stone.1');
}

/** Highland stone lantern: plinth, shaft, platform, lattice light-box, upturned stone roof, finial. 18x32. */
function drawStoneLantern(c: PixelCanvas, lit: boolean): void {
  const S = 'stone';
  // plinth
  box3q(c, 1, 26, 16, 2, 4, { ramp: S });
  // shaft (cylinder) with a lighter collar
  shadeCylinder(c, 6, 19, 6, 7, { ramp: S, from: 1, to: 4, ambient: 0.2 });
  // platform
  box3q(c, 2, 16, 14, 1, 3, { ramp: S });
  // light box: front face only (roof shades its top)
  box3q(c, 3, 9, 12, 0, 7, { ramp: S, steps: [4, 3, 3, 2, 1] });
  c.hline(3, 14, 9, 'stone.1'); // shadow under the roof
  lanternWindow(c, 6, 10, 6, 5, lit);
  // roof: wide cap with upturned corners
  const roof = new Mask(c.w, c.h).addPolygon([[6, 3], [12, 3], [17.5, 7], [17.5, 8.5], [0.5, 8.5], [0.5, 7]]);
  roof.each((x, y) => c.set(x, y, y === 8 ? (x < 9 ? 'stone.2' : 'stone.1') : x < 7 ? 'stone.4' : x < 12 ? 'stone.3' : 'stone.2'));
  c.set(0, 6, 'stone.3'); c.set(17, 6, 'stone.2'); // upturned tips
  c.hline(3, 9, 4, 'stone.5'); // ridge highlight
  // finial
  c.set(8, 0, 'stone.4'); c.set(8, 1, 'stone.4'); c.set(9, 1, 'stone.2'); c.set(8, 2, 'stone.3'); c.set(9, 2, 'stone.2');
  c.set(7, 2, 'stone.3'); c.set(10, 2, 'stone.1');
  // moss on top surfaces (roof shoulders, platform, plinth)
  for (const [x, y] of [[2, 6], [3, 6], [4, 5], [3, 16], [4, 16], [13, 16], [2, 26], [3, 26], [4, 26], [14, 26], [15, 26]] as const) {
    c.set(x, y, hash3(x, y, 1) < 0.5 ? 'moss.3' : 'moss.4');
  }
  c.set(5, 5, 'moss.3'); c.set(2, 27, 'moss.2'); c.set(15, 27, 'moss.2');
  if (lit) {
    // warm spill on the sill below the window (emissive low step: reads as glow on stone)
    c.hline(6, 11, 15, 'amber.0');
  }
  outline(c, {});
}

/** Hanging paper lantern: lacquer caps, ribbed paper body with a painted mark, red tassel. 12x22. */
function drawPaperLantern(c: PixelCanvas, lit: boolean): void {
  const cx = 6;
  // cord + hook
  c.vline(cx, 0, 1, 'wood.1');
  // top cap
  c.hline(cx - 2, cx + 1, 2, 'wood.2'); c.hline(cx - 3, cx + 2, 3, 'wood.1'); c.set(cx - 3, 3, 'wood.2');
  // body
  const body = Mask.ellipse(c.w, c.h, cx, 10, 6, 6.2);
  body.each((x, y) => {
    const u = (x + 0.5 - cx) / 6;
    const rib = y === 6 || y === 9 || y === 12 || y === 14;
    if (lit) {
      const core = Math.abs(u + 0.12) < 0.42 && y > 5 && y < 15;
      let s = Math.abs(u) > 0.78 ? 1 : core ? 4 : 3;
      if (rib) s = Math.max(0, s - 2);
      c.set(x, y, `amber.${s}`);
    } else {
      let s = u < -0.45 ? 4 : u < 0.35 ? 3 : 2;
      if (rib) s = 1;
      c.set(x, y, `paper.${s}`);
    }
  });
  // painted mark: a small ring with a dot (an invented crest)
  for (const [x, y] of [[5, 8], [6, 8], [4, 9], [7, 9], [4, 10], [7, 10], [5, 11], [6, 11]] as const) c.set(x, y, lit ? 'vermilion.1' : 'vermilion.2');
  // bottom cap and tassel
  c.hline(cx - 3, cx + 2, 16, 'wood.1'); c.hline(cx - 2, cx + 1, 17, 'wood.0');
  c.vline(cx, 18, 20, 'vermilion.2'); c.set(cx - 1, 19, 'vermilion.3'); c.set(cx - 1, 20, 'vermilion.2'); c.set(cx, 21, 'vermilion.1');
  outline(c, lit ? { color: 'amber.0' } : {});
}

export default [
  sheet({ id: 'ref.lantern.stone', w: 18, h: 32, frames: 2, meta: { shadow: 'cast', light: { radius: 64, color: [1, 0.65, 0.3] } }, draw: (c, f) => drawStoneLantern(c, f === 1) }),
  sheet({ id: 'ref.lantern.paper', w: 12, h: 22, frames: 2, meta: { shadow: 'none', sway: 1, light: { radius: 48, color: [1, 0.62, 0.28] } }, draw: (c, f) => drawPaperLantern(c, f === 1) }),
];
