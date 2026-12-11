/** Mushroom-log crops (the sheet draws the log): cedar cap, lantern ear (wood ear), frost enoki. */
import type { PixelCanvas } from '@/art/kit';
import { stamp } from '../lib/draw';
import type { CropArt } from '../lib/sheet';

/** Pale primordia pins on the log. */
function pins(c: PixelCanvas, spots: ReadonlyArray<readonly [number, number]>, col = 'paper.3'): void {
  for (const [x, y] of spots) { c.set(x, y, col); c.set(x, y + 1, 'paper.2'); }
}

const TOP: ReadonlyArray<readonly [number, number]> = [[5, 18], [9, 17], [12, 19], [7, 22]];

export const cedar_cap: CropArt = {
  id: 'cedar_cap', sway: 0,
  draw({ plant: c }, g) {
    // brown caps with cracked cream rims on short pale stems
    if (g.stage === 'seed') return;
    if (g.k === 1) return pins(c, TOP);
    const cap = (x: number, y: number, big: boolean): void => {
      if (big) stamp(c, x - 3, y - 4, ['..LLM..', '.LHLMMD', 'cLMMMDc', '.cccc..', '...s...', '...s...'], { L: 'earth.4', H: 'earth.5', M: 'earth.3', D: 'earth.2', c: 'paper.3', s: 'paper.2' });
      else stamp(c, x - 2, y - 2, ['.LM.', 'LMMD', '.cc.', '.s..'], { L: 'earth.4', M: 'earth.3', D: 'earth.2', c: 'paper.3', s: 'paper.2' });
    };
    if (g.stage === 'picked') return pins(c, [[6, 18], [11, 18]]);
    const big = g.stage === 'ripe';
    cap(5, 18, big); cap(11, 18, big); if (big) cap(8, 15, true); else cap(8, 17, false);
  },
};

export const wood_ear: CropArt = {
  id: 'wood_ear', sway: 0,
  draw({ plant: c }, g) {
    // thin, ear-shaped amber-brown lobes growing out of the bark face, with a lit translucent rim
    if (g.stage === 'seed') return;
    if (g.k === 1) return pins(c, [[6, 23], [10, 24], [12, 21]], 'clay.3');
    const ear = (x: number, y: number, big: boolean, flip: boolean): void => {
      if (big) stamp(c, x - 2, y - 3, ['.HL..', 'HLMM.', 'LMDMD', '.MDD.', '..D..'], { H: 'clay.3', L: 'clay.2', M: 'clay.1', D: 'clay.0' }, flip);
      else stamp(c, x - 1, y - 1, ['LM', 'MD'], { L: 'clay.2', M: 'clay.1', D: 'clay.0' }, flip);
    };
    if (g.stage === 'picked') return pins(c, [[6, 23], [11, 22]], 'clay.2');
    const big = g.stage === 'ripe';
    ear(5, 23, big, false); ear(11, 22, big, true); ear(8, 25, big, false);
    if (big) ear(13, 25, false, true);
  },
};

export const enoki: CropArt = {
  id: 'enoki', sway: 0,
  draw({ plant: c }, g) {
    // a tight sheaf of long pale stems with pinhead caps springing from the top of the log
    if (g.stage === 'seed') return;
    if (g.k === 1) return pins(c, [[7, 18], [9, 18], [11, 18]], 'paper.4');
    const ripe = g.stage === 'ripe', picked = g.stage === 'picked';
    const tall = ripe ? 9 : picked ? 2 : 5;
    // stems on every other column so the outline leaves dark slits between them (reads as a sheaf, not a block)
    for (const [i, x] of [[0, 5], [1, 7], [2, 9], [3, 11], [4, 13], [5, 8], [6, 10]] as const) {
      const back = i >= 5;
      const h = tall - Math.abs(x - 9) * 0.35 + (back ? 1.5 : 0);
      const lean = Math.round((x - 9) * 0.3);
      for (let j = 0; j < h; j++) c.set(x + Math.round(lean * (j / h)), 18 - j - (back ? 1 : 0), j < 2 ? 'paper.2' : back ? 'paper.3' : 'paper.4');
      const tx = x + lean, ty = 18 - Math.round(h) - (back ? 1 : 0);
      if (!picked) { c.set(tx, ty, 'straw.4'); c.set(tx + (x < 9 ? -1 : 1) * 0, ty - 1, ripe ? 'straw.3' : 'straw.4'); }
    }
  },
};
