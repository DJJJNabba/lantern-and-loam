/**
 * Fishing sprites (owner: fishing). Original designs: a Kesh-carved float (vermilion cap, cream band, ink quill),
 * pixel line/rod frames, ripples, fish shadows, the bite "!" bubble, the cast target ring, the tension-arc fish glyph
 * and the bamboo fish trap (`obj.craft.fish_trap`: 0 empty · 1 baited · 2 something inside).
 */
import { asciiSprite, sheet, sprite, type PixelCanvas } from '@/art/kit';

/** Frames of `fx.fishing.px` (1×1, top-left): see PX in src/systems/fishing/view.ts. */
const PX_COLORS = ['paper.3', 'snow.3', 'bamboo.3', 'wood.2', 'iron.3', 'vermilion.3', 'water.5', 'water.4', 'paper.1'];

const BOBBER_LEGEND = {
  k: 'ink.1', V: 'vermilion.4', v: 'vermilion.2', P: 'paper.4', p: 'paper.2', w: 'water.4', f: 'water.5',
} as const;

function ring(c: PixelCanvas, cx: number, cy: number, rx: number, ry: number, front: string, back: string): void {
  for (let a = 0; a < Math.PI * 2; a += 0.04) {
    const x = Math.round(cx + Math.cos(a) * rx - 0.5), y = Math.round(cy + Math.sin(a) * ry - 0.5);
    if (x < 0 || y < 0 || x >= c.w || y >= c.h) continue;
    c.set(x, y, Math.sin(a) > 0 ? front : back);
  }
}

/** Fish silhouettes facing right (tail left), by size: small, medium, large/rare, legendary. */
const FISH_SIL: string[][] = [
  ['#..####..', '.#######.', '#..####..'],
  ['#.....###....', '##..#######..', '.###########.', '##..#######..', '#.....###....'],
  ['#.......#####....', '##...#########...', '.###############.', '##...#########...', '#.......#####....'],
  ['#.........######......', '##.....############...', '.##..################.', '..####################', '.##..################.', '##.....############...', '#.........######......'],
];

function stamp(c: PixelCanvas, rows: string[], ox: number, oy: number, legend: Record<string, string>): void {
  rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) { const k = legend[row[x]]; if (k) c.set(ox + x, oy + y, k); } });
}

const GLYPH = ['.#......####...', '.##...#######..', '..##########e#.', '..####bbbbbbb##', '.##...bbbbbb#..', '.#......####...'];

export default [
  sheet({ id: 'fx.fishing.px', w: 1, h: 1, frames: PX_COLORS.length, anchor: 'tl', draw: (c, f) => { c.set(0, 0, PX_COLORS[f]); } }),

  // the float: 0 riding high · 1 dipped (nibble / fight) · 2 pulled under (bite / surge)
  asciiSprite({
    id: 'fx.fishing.bobber', legend: BOBBER_LEGEND, anchor: [3, 8],
    frames: [
      ['...k...', '...k...', '..vVv..', '.vVVVv.', '.vVvvv.', '.pPPpp.', '.pPppp.', 'ffwwwff', '.f...f.', '.......'],
      ['.......', '.......', '.......', '...k...', '...k...', '..vVv..', '.vVVVv.', 'fwvvvwf', '.f...f.', '.......'],
      ['.......', '.......', '.......', '.......', '.......', '...k...', '...k...', '.fwwwf.', 'f.....f', '.......'],
    ],
  }),

  sheet({
    id: 'fx.fishing.ripple', w: 18, h: 9, frames: 5, anchor: 'c',
    draw(c, f) { const rx = 2.5 + f * 1.6; ring(c, 9, 4.5, rx, rx * 0.42, 'water.5', 'water.4'); },
  }),

  // fish shadows by size: small · medium · large/rare · legendary (drawn on the water layer with alpha)
  sheet({
    id: 'fx.fishing.shadow', w: 24, h: 9, frames: 4, anchor: 'c',
    draw(c, f) {
      const rows = FISH_SIL[f];
      stamp(c, rows, Math.floor((24 - rows[0].length) / 2), Math.floor((9 - rows.length) / 2), { '#': f === 3 ? 'indigo.0' : 'deep.0' });
    },
  }),

  // the bite: "!" in a paper bubble (two frames flicker ink/amber)
  asciiSprite({
    id: 'fx.fishing.alert', anchor: 'bc', legend: { i: 'ink.1', P: 'paper.4', p: 'paper.2', v: 'vermilion.3', a: 'amber.3' },
    frames: [
      ['.iiiiiii.', 'iPPPPPPPi', 'iPPPvPPPi', 'iPPPvPPPi', 'iPPPvPPPi', 'iPPPvPPPi', 'iPPPPPPPi', 'iPPPvPPPi', 'ipPPPPPpi', '.iiiiiii.', '....ii...', '....i....'],
      ['.iiiiiii.', 'iPPPPPPPi', 'iPPPaPPPi', 'iPPPaPPPi', 'iPPPaPPPi', 'iPPPaPPPi', 'iPPPPPPPi', 'iPPPaPPPi', 'ipPPPPPpi', '.iiiiiii.', '....ii...', '....i....'],
    ],
  }),

  // cast target ring: 0 open water · 1 no water there
  sheet({
    id: 'fx.fishing.target', w: 16, h: 8, frames: 2, anchor: 'c',
    draw(c, f) {
      for (let a = 0; a < Math.PI * 2; a += 0.05) {
        if (Math.floor((a / (Math.PI * 2)) * 12) % 2) continue;
        const x = Math.round(8 + Math.cos(a) * 6.5 - 0.5), y = Math.round(4 + Math.sin(a) * 3 - 0.5);
        c.set(x, y, f === 0 ? 'amber.3' : 'slate.3');
      }
      c.set(7, 3, f === 0 ? 'amber.4' : 'slate.4'); c.set(8, 4, f === 0 ? 'amber.4' : 'slate.4');
    },
  }),

  // tension-arc glyph: 0 resting · 1 telegraph · 2 surging
  sheet({
    id: 'ui.fishing.fish', w: 17, h: 8, frames: 3, anchor: 'tl', outline: true,
    draw(c, f) {
      const body = ['water.3', 'amber.2', 'vermilion.2'][f];
      const belly = ['water.5', 'amber.4', 'vermilion.4'][f];
      stamp(c, GLYPH, 1, 1, { '#': body, b: belly, e: 'ink.0' });
    },
  }),

  // the bamboo fish trap, sitting in the water at the bank
  sheet({
    id: 'obj.craft.fish_trap', w: 18, h: 18, frames: 3, anchor: 'bc',
    draw(c, f) {
      // stake + rope
      for (let y = 2; y < 12; y++) { c.set(15, y, y < 4 ? 'wood.4' : 'wood.2'); c.set(16, y, 'wood.1'); }
      c.set(14, 5, 'vermilion.2'); c.set(13, 6, 'vermilion.2'); c.set(12, 7, 'vermilion.1');
      // woven cone body (lying, mouth to the left)
      for (let y = 5; y < 16; y++) for (let x = 2; x < 15; x++) {
        const ry = 4.8 - (x - 2) * 0.22 - (x >= 13 ? (x - 12) * 0.8 : 0);
        if (Math.abs(y + 0.5 - 10.5) > ry) continue;
        const weave = ((x + y) % 3 === 0) || ((x - y + 30) % 3 === 0);
        const lit = y < 9 ? 3 : y < 12 ? 2 : 1;
        c.set(x, y, weave ? `straw.${Math.max(0, lit - 1)}` : `straw.${lit}`);
      }
      // hoops
      for (const hx of [5, 9, 12]) for (let y = 7; y < 14; y++) if (c.get(hx, y)) c.set(hx, y, y < 9 ? 'wood.3' : 'wood.2');
      // funnel mouth
      for (let y = 9; y < 13; y++) { c.set(2, y, 'wood.1'); c.set(3, y, 'straw.0'); }
      c.set(2, 10, 'deep.0'); c.set(2, 11, 'deep.0');
      if (f === 1) { c.set(7, 11, 'clay.3'); c.set(8, 11, 'clay.2'); c.set(7, 12, 'clay.2'); }
      if (f === 2) {
        // a tail flicking out of the weave + bubbles
        c.set(10, 5, 'water.4'); c.set(11, 4, 'water.5'); c.set(9, 4, 'water.4'); c.set(10, 6, 'water.3');
        c.set(5, 3, 'water.5'); c.set(6, 1, 'water.5'); c.set(4, 4, 'water.4');
      }
      // waterline: the lower third is in the water
      for (let x = 1; x < 17; x++) {
        if (c.get(x, 14) || x % 4 === 1) c.set(x, 14, x % 3 ? 'water.5' : 'water.4');
        if (c.get(x, 15)) c.set(x, 15, 'water.3');
        if (c.get(x, 16)) c.set(x, 16, 'water.3');
      }
      c.set(0, 15, 'water.4'); c.set(17, 15, 'water.4');
    },
  }),

  // tiny sparkle used on the catch card / perfect catches
  sprite({ id: 'fx.fishing.glint', w: 5, h: 5, anchor: 'c', draw(c) { c.set(2, 0, 'snow.3'); c.set(2, 4, 'snow.3'); c.set(0, 2, 'snow.3'); c.set(4, 2, 'snow.3'); c.set(2, 2, 'amber.4'); c.set(1, 1, 'snow.2'); c.set(3, 3, 'snow.2'); c.set(1, 3, 'snow.2'); c.set(3, 1, 'snow.2'); } }),
];
