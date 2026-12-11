/**
 * Landmarks of the Hollow Stair (art ahead of content defs; ids proposed in README):
 *   obj.depths.gate_dolm   48x48, 3x1 footprint — Dolm's Gates at floor 31. anims closed | open (once) | opened
 *   obj.depths.deep_door   48x48, 3x1 footprint — the round Deep Door at floor 50. anims closed | awake (nine dots lit) |
 *                          open (rolls aside, once) | opened
 *   obj.depths.firstflame  16x28, 1x1 — the Firstflame bowl on its nine-stepped plinth. anims idle / lit (steady flicker)
 */
import { Mask, PixelCanvas, outline, sheet, type Ink } from '@/art/kit';
import type { SpriteSource } from '@/core/art';
import { anims, stamp } from './lib';

const NINE = (c: PixelCanvas, x: number, y: number, on: Ink, off: Ink, lit: boolean, gap = 2): void => {
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) c.set(x + i * gap, y + j * gap, lit ? on : off);
};

// ---------------------------------------------------------------------------------------------- Dolm's Gates

/** Massive carved stone frame, two dark stone leaves meeting on a badger paw-print; frames 0 closed .. 3 open. */
function gate(c: PixelCanvas, f: number): void {
  const W = 48, H = 48;
  // jambs
  for (const [x0, lit] of [[1, true], [40, false]] as const) for (let y = 8; y < H - 1; y++) for (let i = 0; i < 7; i++)
    c.set(x0 + i, y, i === 0 ? (lit ? 'stone.4' : 'stone.2') : i === 6 ? 'stone.0' : lit ? (i < 3 ? 'stone.3' : 'stone.2') : 'stone.1');
  // jamb spirals (inward, going down)
  for (const x0 of [3, 42]) stamp(c, x0, 22, ['.ddd', 'd...', 'd.dd', 'd..d', '.dd.'], { d: 'stone.0' });
  // lintel with step-mark teeth and the nine-dot
  for (let y = 2; y < 9; y++) for (let x = 0; x < W; x++) c.set(x, y, y === 2 ? 'stone.5' : y === 8 ? 'stone.0' : y < 5 ? 'stone.4' : 'stone.3');
  for (let x = 2; x < W - 2; x += 4) { c.set(x, 7, 'stone.1'); c.set(x + 1, 6, 'stone.1'); }
  NINE(c, 21, 3, 'amber.2', 'stone.1', false);
  // opening
  const ox = 8, ow = 32, oy = 9;
  for (let y = oy; y < H - 1; y++) for (let x = ox; x < ox + ow; x++) c.set(x, y, y > H - 6 ? 'ink.1' : 'ink.0');
  if (f === 3) { // stair going down into the dark, a hint of warm light far below
    for (let k = 0; k < 4; k++) for (let x = ox + 4; x < ox + ow - 4; x++) c.set(x, H - 3 - k * 3, k === 0 ? 'stone.2' : k === 1 ? 'stone.1' : 'stone.0');
    for (let x = ox + 12; x < ox + 20; x++) c.set(x, oy + 6, 'ember.0');
  }
  // leaves: each 16 wide when shut, sliding into the jambs as the gate opens
  const lw = [16, 11, 5, 0][f];
  for (const side of [0, 1]) for (let i = 0; i < lw; i++) {
    const x = side === 0 ? ox + i : ox + ow - 1 - i;
    for (let y = oy; y < H - 1; y++) {
      // dressed stone leaves: west leaf catches the light, east leaf in shade; carved step-mark relief panels
      let col: Ink = side === 0 ? 'stone.2' : 'stone.1';
      const ly = y - oy, panel = ly > 2 && ly < 34 && i > 2 && i < lw - 2;
      if (panel && (ly === 3 || i === 3)) col = side === 0 ? 'stone.1' : 'stone.0';
      else if (panel && (ly === 33 || i === lw - 3)) col = side === 0 ? 'stone.3' : 'stone.2';
      if (panel && ly % 8 === 6 && (i + (ly >> 3)) % 4 < 2) col = side === 0 ? 'stone.1' : 'stone.0';
      if (i === lw - 1) col = 'ink.0';
      if (i === 0) col = 'stone.0';
      c.set(x, y, col);
    }
  }
  if (f === 0) {
    // the badger paw-print across the seam, carved in, and a bronze bar
    stamp(c, 18, 19, ['..k..k..k..k.', '.kk.kk.kk.kk.', '.............', '...kkkkkkk...', '..kkkkkkkkk..', '..kkkkkkkkk..', '...kkkkkkk...', '....kkkkk....'], { k: 'ink.1' });
    stamp(c, 18, 21, ['.l..l..l..l..', '.............', '.............', '..l..........'], { l: 'stone.4' });
    for (let x = 12; x < 36; x++) { c.set(x, 33, 'straw.2'); c.set(x, 34, 'straw.0'); }
  }
  // threshold
  for (let x = 0; x < W; x++) { c.set(x, H - 1, 'stone.1'); }
  outline(c);
}

// ---------------------------------------------------------------------------------------------- Deep Door

/** A great round door of pale heart-stone in a carved surround: inward spiral, ring of nine hollow dots. */
function deepDoor(c: PixelCanvas, f: number): void {
  const W = 48, H = 48;
  // surround: heavy indigo stone block
  for (let y = 4; y < H - 1; y++) for (let x = 1; x < W - 1; x++) c.set(x, y, y < 7 ? 'indigo.4' : x < 4 ? 'indigo.3' : x > W - 5 ? 'indigo.1' : 'indigo.2');
  const cx = 24, cy = 26, R = 15;
  // carved surround: a raised ring around the opening, lit upper-left, and step-marks in the corners
  const ring = new Mask(W, H).addEllipse(cx, cy, R + 3, R + 3).subtract(new Mask(W, H).addEllipse(cx, cy, R + 1, R + 1));
  ring.each((x, y) => c.set(x, y, x + y < cx + cy - 6 ? 'indigo.4' : x + y > cx + cy + 6 ? 'indigo.1' : 'indigo.3'));
  for (const [x, y] of [[4, 9], [40, 9], [4, 40], [40, 40]]) stamp(c, x, y, ['d.d.d', '.....', 'd.d.d'], { d: 'indigo.0' });
  const hole = new Mask(W, H).addEllipse(cx, cy, R, R);
  hole.each((x, y) => c.set(x, y, 'ink.0'));
  // rim of the hole (lit lower edge, shaded upper)
  hole.edge().each((x, y) => c.set(x, y, y > cy ? 'indigo.4' : 'indigo.0'));
  // the disc, rolled aside as it opens
  const dx = [0, 0, 12, 26][f];
  if (f !== 3) {
    const disc = new Mask(W, H).addEllipse(cx + dx, cy, R - 1, R - 1);
    disc.each((x, y) => {
      const u = (x - (cx + dx)) / R, v = (y - cy) / R;
      const l = -u * 0.6 - v * 0.7;
      c.set(x, y, l > 0.35 ? 'mist.3' : l > 0 ? 'mist.2' : l > -0.4 ? 'mist.1' : 'mist.0');
    });
    // inward spiral carved into the disc
    for (let t = 0; t < 26; t += 0.15) {
      const r = 10 - t * 0.36, a = t * 0.9;
      if (r < 1) break;
      c.set(Math.round(cx + dx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r * 0.95), 'indigo.3');
    }
    // nine dots in a ring: hollow (dark) until Dolm is woken, glowing when awake
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * Math.PI * 2 - Math.PI / 2, x = Math.round(cx + dx + Math.cos(a) * 12.5), y = Math.round(cy + Math.sin(a) * 12.5);
      c.set(x, y, f === 1 ? 'spirit.3' : 'indigo.1');
      if (f === 1) { c.set(x + 1, y, 'spirit.1'); }
    }
  } else {
    // open: faint breathing light from the Sleeping Deep
    new Mask(W, H).addEllipse(cx, cy + 4, 7, 5).each((x, y) => c.set(x, y, 'indigo.1'));
    for (const [x, y] of [[22, 28], [26, 27], [24, 30]]) c.set(x, y, 'spirit.0');
  }
  // carved lintel band with dot-in-spiral ("a light in the mist")
  stamp(c, 20, 0, ['..aaaa..', '.a....a.', 'a..aa..a', 'a.a..a.a'], { a: 'indigo.3' });
  for (let y = 1; y < 5; y++) for (let x = 19; x < 29; x++) if (!c.get(x, y)) c.set(x, y, 'indigo.2');
  c.set(24, 3, f === 1 ? 'spirit.2' : 'indigo.1');
  outline(c);
}

// ---------------------------------------------------------------------------------------------- Firstflame

/** The Firstflame: a small, steady flame in a stone bowl, burning on nothing, on a nine-stepped plinth. */
function firstflame(c: PixelCanvas, f: number): void {
  // plinth: stacked steps narrowing upward (we draw 5 visible courses of the nine)
  const courses: Array<[number, number]> = [[1, 14], [2, 12], [3, 10], [4, 8], [5, 6]];
  courses.forEach(([x, w], i) => {
    const y = 26 - i * 2;
    for (let k = 0; k < w; k++) { c.set(x + k, y, k < w / 2 ? 'stone.4' : 'stone.3'); c.set(x + k, y + 1, k === w - 1 ? 'stone.1' : 'stone.2'); }
  });
  // bowl
  stamp(c, 3, 13, ['aaaaaaaaaa', 'bbbbbbbbbc', '.bbbbbbbc.', '..ccccc...'], { a: 'stone.4', b: 'stone.3', c: 'stone.1' });
  stamp(c, 4, 13, ['kkkkkkkk'], { k: 'ink.0' });
  outline(c);
  // flame (after outline: pure light, no outline) — steady, sways a pixel
  const sway = [0, 0, 1, 0][f], tall = [0, 1, 0, 1][f];
  const flame = ['...a...', '..aba..', '..bcb..', '.abccb.', '.bcdcb.', 'abcddcb', '.bcdcb.'];
  const L = { a: 'ember.1', b: 'amber.2', c: 'amber.3', d: 'amber.4' };
  stamp(c, 4 + sway, 6 - tall, flame.slice(0, 6 + tall), L);
  if (tall) stamp(c, 7 + sway, 4, ['a'], { a: 'ember.2' });
  // the faint white heart that marks it as the first flame
  c.set(7 + sway, 10, 'spirit.3');
}

export default [
  sheet({ id: 'obj.depths.gate_dolm', w: 48, h: 48, frames: 4, meta: { shadow: 'none' }, anims: anims({ closed: [[0], 1], open: [[0, 1, 2, 3], 4, false], opened: [[3], 1] }), draw: gate }),
  sheet({ id: 'obj.depths.deep_door', w: 48, h: 48, frames: 4, meta: { shadow: 'none' }, anims: anims({ closed: [[0], 1], awake: [[1], 1], open: [[1, 2, 3], 3, false], opened: [[3], 1] }), draw: deepDoor }),
  sheet({
    id: 'obj.depths.firstflame', w: 16, h: 28, frames: 4, meta: { shadow: 'cast', light: { radius: 56, color: [1, 0.75, 0.45], intensity: 0.9, flicker: 0.1, on: 'always' } },
    anims: anims({ idle: [[0, 1, 2, 3], 4], lit: [[0, 1, 2, 3], 4] }), draw: firstflame,
  }),
] satisfies SpriteSource[];
