/** Flowers: poppy, chrysanthemum, goldthread crocus, paper orchid, moonpetal. */
import type { PixelCanvas } from '@/art/kit';
import { CX, GY, curve, leafAt, stamp, type LeafStyle } from '../lib/draw';
import { rosette } from '../lib/seedlings';
import type { CropArt } from '../lib/sheet';
import { fan } from './roots';

const B = GY - 1;
const deg = (d: number): number => (d * Math.PI) / 180;

/** Thin flower stalk from base to (x, y) with a gentle bow. */
function stalk(c: PixelCanvas, x: number, y: number, col = 'leaf.2'): void {
  curve(c, [CX + 0.5, B], [CX + 0.5 + (x - CX) * 0.2, (B + y) / 2], [x, y], col);
}

export const poppy: CropArt = {
  id: 'poppy', seed: 'ink.1',
  draw({ plant: c, front }, g) {
    // hairy grey-green lobed rosette; nodding buds straighten into papery orange cups with dark hearts
    const S: LeafStyle = { ramp: 'moss', steps: [2, 3, 4, 5] };
    if (g.k === 1) return rosette(c, 'moss', 3);
    fan(c, CX + 0.5, B, [[-175, 5.5, 3.4], [-5, 5.5, 3.4], [-150, 5, 3.2], [-30, 5, 3.2], [-100, 3.5, 3]], S);
    if (g.k === 2) return;
    const heads: [number, number][] = g.k === 3 ? [[CX - 2, B - 11], [CX + 3, B - 9]] : [[CX - 3, B - 12], [CX + 3, B - 14], [CX + 1, B - 8]];
    for (const [x, y] of heads) stalk(c, x, y + 1, 'moss.3');
    for (const [x, y] of heads) {
      if (g.k === 3) { stamp(c, x - 1, y - 2, ['.a', 'ab', 'bb'], { a: 'moss.4', b: 'moss.2' }); continue; } // nodding bud
      stamp(front, x - 2, y - 3, ['.LL.L', 'LLMLM', 'MMkMD', '.MDD.'], { L: 'autumn.5', M: 'autumn.4', D: 'autumn.2', k: 'ink.1' });
      front.set(x - 1, y - 4, 'autumn.4');
    }
  },
};

export const chrysanthemum: CropArt = {
  id: 'chrysanthemum', seed: 'straw.2',
  draw({ plant: c, front }, g) {
    // a bushy clump of deeply lobed dark leaves; tight green buds; ripe = dense golden pompoms
    const S: LeafStyle = { ramp: 'leaf', steps: [0, 1, 2, 3], vein: true };
    if (g.k === 1) return rosette(c, 'leaf', 3);
    const spots: [number, number, number][] = [[-4, -4, -160], [4, -4, -20], [-2, -8, -120], [2, -9, -60], [0, -11, -90]];
    const n = g.k === 2 ? 3 : 5;
    for (const [dx, dy] of spots.slice(0, n)) stalk(c, CX + 0.5 + dx, B + dy, 'leaf.1');
    for (const [dx, dy, a] of spots.slice(0, n)) { leafAt(c, [CX + 0.5 + dx, B + dy], deg(a - 25), 3.5, 2.6, S); leafAt(c, [CX + 0.5 + dx, B + dy], deg(a + 25), 3.5, 2.6, S); }
    if (g.k < 3) return;
    const heads: [number, number][] = [[CX - 3, B - 11], [CX + 3, B - 12], [CX, B - 14], [CX + 5, B - 7]];
    for (const [x, y] of heads) {
      if (g.k === 3) { front.set(x, y, 'leaf.3'); front.set(x + 1, y, 'leaf.2'); continue; }
      stamp(front, x - 1, y - 1, ['.LL.', 'LHMM', 'MMMD', '.DD.'], { H: 'straw.4', L: 'straw.4', M: 'straw.3', D: 'straw.1' });
      front.set(x, y, 'autumn.5');
    }
  },
};

export const goldthread_crocus: CropArt = {
  id: 'goldthread_crocus', seed: 'plum.3',
  draw({ plant: c, front }, g) {
    // fine grassy leaves with a pale midstripe; ripe = lilac goblets spilling red-gold threads
    if (g.k === 1) return rosette(c, 'leaf', 2);
    const leaves: [number, number][] = g.k === 2 ? [[-2, 6], [1, 7], [3, 5]] : [[-4, 7], [-2, 9], [1, 10], [3, 8], [5, 6]];
    for (const [dx, len] of leaves) {
      curve(c, [CX + 0.5, B], [CX + 0.5 + dx * 0.3, B - len * 0.7], [CX + 0.5 + dx, B - len], 'leaf.2');
      c.set(Math.round(CX + 0.5 + dx * 0.5), Math.round(B - len * 0.55), 'leaf.4');
    }
    if (g.stage === 'ripe') {
      for (const [x, y] of [[CX - 2, B - 5], [CX + 3, B - 6]] as const) {
        stamp(front, x - 1, y - 3, ['L.M', 'LMM', 'MMD', '.D.'], { L: 'plum.4', M: 'plum.3', D: 'plum.2' });
        front.set(x, y - 4, 'vermilion.3'); front.set(x - 1, y - 4, 'autumn.4'); front.set(x + 1, y - 5, 'vermilion.3');
      }
    } else if (g.stage === 'picked') {
      // spent goblets after the threads are taken
      front.set(CX - 2, B - 5, 'plum.2'); front.set(CX - 2, B - 6, 'plum.3');
    }
  },
};

export const orchid: CropArt = {
  id: 'orchid', seed: 'paper.3',
  draw({ plant: c, front }, g) {
    // broad glossy strap leaves at the base; an arching spike of white moth-shaped blooms with rosy lips
    const S: LeafStyle = { ramp: 'cedar', steps: [1, 2, 3, 4] };
    if (g.k === 1) { leafAt(c, [CX + 0.5, B], deg(-150), 4, 3, S); leafAt(c, [CX + 0.5, B], deg(-30), 4, 3, S); return; }
    const L = g.k === 2 ? 5 : 6.5;
    fan(c, CX + 0.5, B, [[-170, L, 4], [-15, L, 4], [-140, L - 1, 3.5]], S);
    if (g.k < 3 && g.stage === 'grow') return;
    // spike
    const pts = curve(c, [CX + 1, B - 2], [CX, B - 17], [CX + 6, B - 16], 'leaf.2');
    if (g.k === 3) { for (const i of [6, 9]) { const [x, y] = pts[Math.min(pts.length - 1, i)]; front.set(Math.round(x), Math.round(y) + 1, 'tea.4'); } return; }
    if (g.stage === 'picked') { const [x, y] = pts[pts.length - 1]; front.set(Math.round(x), Math.round(y) + 1, 'tea.4'); return; }
    for (const i of [5, 9, 13]) {
      const [px, py] = pts[Math.min(pts.length - 1, i)];
      const x = Math.round(px), y = Math.round(py) + 1;
      stamp(front, x - 2, y - 2, ['.W.W.', 'WWwWW', 'WWpWw', '.Wrw.', '..r..'], { W: 'paper.4', w: 'paper.2', p: 'blossom.4', r: 'blossom.2' });
    }
  },
};

export const moonpetal: CropArt = {
  id: 'moonpetal', seed: 'sky.2',
  draw({ plant: c, front }, g) {
    // frosted silver-blue rosette; ripe = a wide silver-blue flower with a faintly glowing moon-pale heart
    const S: LeafStyle = { ramp: 'slate', steps: [2, 3, 4, 4] };
    if (g.k === 1) return rosette(c, 'slate', 3);
    const L = g.k === 2 ? 4 : 5.5;
    fan(c, CX + 0.5, B, [[-170, L, 3], [-10, L, 3], [-130, L, 3], [-50, L, 3]], S);
    if (g.k === 2) return;
    const y = g.stage === 'ripe' ? B - 11 : B - 8;
    stalk(c, CX + 0.5, y + 2, 'slate.3');
    if (g.k === 3) { stamp(front, CX - 1, y - 2, ['.a.', 'aab', 'abb', '.b.'], { a: 'sky.2', b: 'sky.1' }); return; }
    // an eight-pointed star of silver-blue petals around a moon-pale glowing heart
    stamp(front, CX - 3, y - 4, ['...L...', '.L.H.M.', '..LHM..', 'LHHcMMD', '..McM..', '.M.D.D.', '...D...'],
      { L: 'sky.2', H: 'snow.2', M: 'sky.1', D: 'sky.0', c: 'moonsteel.3' });
    front.set(CX, y - 1, 'moonsteel.3');
  },
};
