/** Leafy crops and alliums: mustard greens, cabbage, kale, perilla, scallion, leek. */
import { Mask, type PixelCanvas } from '@/art/kit';
import { CX, GY, fruit, leafAt, tube, type LeafStyle } from '../lib/draw';
import { bladeSprout, dicot } from '../lib/seedlings';
import type { CropArt } from '../lib/sheet';
import { fan } from './roots';

const B = GY - 1;
const deg = (d: number): number => (d * Math.PI) / 180;

/** Crinkle a leaf's rim: every other edge pixel of the mask goes one ramp step lighter (or to `col`). */
function frill(c: PixelCanvas, m: Mask, col: string, every = 2): void {
  const e = m.edge();
  let i = 0;
  e.each((x, y) => { if (i++ % every === 0 && y < GY) c.set(x, y, col); });
}

export const mustard_greens: CropArt = {
  id: 'mustard_greens', seed: 'straw.2',
  draw({ plant: c }, g) {
    // a loose vase of broad, frilly, bright yellow-green leaves
    const S: LeafStyle = { ramp: 'leaf', steps: [2, 3, 4, 5], vein: true };
    if (g.k === 1) return dicot(c, 'leaf');
    if (g.stage === 'picked') {
      // cut back to the heart: two small inner leaves and the stubs of the cut stalks
      for (const x of [CX - 2, CX + 3]) { c.set(x, B, 'leaf.2'); c.set(x, B - 1, 'leaf.3'); }
      fan(c, CX + 0.5, B, [[-110, 4, 3], [-70, 4, 3]], S);
      return;
    }
    const L = g.k === 2 ? 5 : g.k === 3 ? 7 : 9;
    const W = g.k === 2 ? 3.5 : 4.5;
    const leaves: [number, number, number][] = g.k === 2 ? [[-140, L, W], [-40, L, W], [-95, L, W]]
      : [[-160, L - 2, W], [-20, L - 2, W], [-130, L, W + 0.5], [-50, L, W + 0.5], [-92, L + 1, W]];
    const order = [...leaves].sort((a, b) => Math.abs(b[0] + 90) - Math.abs(a[0] + 90));
    for (const [a, len, w] of order) {
      const m = leafAt(c, [CX + 0.5, B], deg(a), len, w, S);
      frill(c, m, 'leaf.5', 3);
    }
  },
};

export const cabbage: CropArt = {
  id: 'cabbage', seed: 'moss.3', heap: 3,
  draw({ plant: c }, g) {
    // blue-green: open rosette of round wrapper leaves that cups a dense, pale, misted head
    const O: LeafStyle = { ramp: 'moss', steps: [1, 2, 3, 4], vein: true };
    if (g.k === 1) return dicot(c, 'moss', true);
    if (g.k === 2) { fan(c, CX + 0.5, B, [[-165, 4.5, 4], [-15, 4.5, 4], [-115, 5, 4.5], [-65, 5, 4.5]], O); return; }
    const big = g.stage === 'ripe';
    const L = big ? 7 : 6.5;
    fan(c, CX + 0.5, B, [[-175, L, 5.5], [-5, L, 5.5], [-140, L, 6], [-40, L, 6], [-100, L - 1, 5.5], [-75, L - 1, 5.5]], O);
    if (g.k === 3) { fruit(c, CX + 0.5, B - 3, 2.5, 2.2, { ramp: 'moss', from: 2, to: 5, glint: false }); return; }
    // the head: a tight pale sphere with wrapped-leaf seams and a bead of mist
    const m = fruit(c, CX + 0.5, B - 4, 4.6, 4, { ramp: 'moss', from: 2, to: 5, glint: false, bias: 0.12 });
    for (const [x, y] of [[CX + 2, B - 7], [CX + 3, B - 6], [CX + 3, B - 5], [CX + 4, B - 4], [CX - 2, B - 2], [CX - 1, B - 1], [CX, B - 1]] as const) if (m.has(x, y)) c.set(x, y, 'moss.3');
    c.set(CX - 1, B - 6, 'mist.4'); c.set(CX - 2, B - 5, 'moss.5');
    // front wrapper leaf curling up over the head's foot
    leafAt(c, [CX + 0.5, B + 1], deg(-60), 5, 4.5, O);
  },
};

export const kale: CropArt = {
  id: 'kale', seed: 'moss.2',
  draw({ plant: c }, g) {
    // an upright stalk of deep blue-green crinkled leaves; ripe leaves are rimmed with frost
    const S: LeafStyle = { ramp: 'moss', steps: [0, 1, 2, 3], vein: true };
    if (g.k === 1) return dicot(c, 'moss');
    if (g.stage === 'picked') {
      for (let y = B; y > B - 5; y--) c.set(CX, y, 'moss.2');
      fan(c, CX + 0.5, B - 5, [[-125, 4, 3], [-60, 4, 3]], S);
      for (const y of [B - 1, B - 3]) c.set(CX + 1, y, 'moss.4'); // leaf scars
      return;
    }
    const big = g.stage === 'ripe';
    const sy = big ? B - 3 : B;
    if (big) for (let y = B; y > sy; y--) { c.set(CX, y, 'moss.3'); c.set(CX + 1, y, 'moss.1'); }
    const L = big ? 9.5 : 6.5;
    const leaves: [number, number, number][] = [[-150, L - 2, 4], [-30, L - 2, 4], [-118, L, 4.5], [-65, L, 4.5], [-90, L - 1, 4]];
    const order = [...leaves].sort((a, b) => Math.abs(b[0] + 90) - Math.abs(a[0] + 90));
    for (const [a, len, w] of order) {
      const m = leafAt(c, [CX + 0.5, sy], deg(a), len, w, S);
      frill(c, m, 'moss.4', 3);
      if (big) { const e = m.edge(); let i = 0; e.each((x, y) => { if (i++ % 5 === 0 && y < B - 4) c.set(x, y, 'mist.2'); }); }
    }
  },
};

export const perilla: CropArt = {
  id: 'perilla', seed: 'plum.2',
  draw({ plant: c }, g) {
    // square stem with opposite pairs of broad toothed leaves: green above, purple beneath (some leaves flip up)
    const G: LeafStyle = { ramp: 'leaf', steps: [1, 2, 3, 4], vein: true };
    const P: LeafStyle = { ramp: 'plum', steps: [1, 2, 3, 4] };
    if (g.k === 1) return dicot(c, 'leaf', true);
    const pairs = g.stage === 'picked' ? 1 : g.k === 2 ? 2 : 4;
    const h = pairs * 3 + 1;
    for (let y = B; y > B - h; y--) { c.set(CX, y, 'plum.2'); c.set(CX + 1, y, 'leaf.1'); }
    for (let i = 0; i < pairs; i++) {
      const y = B - 2 - i * 3, s = pairs - i; // lower pairs larger
      const len = 3 + s * 0.9, w = 3 + s * 0.5;
      const flipL = i === pairs - 1 && pairs > 1, flipR = i === 0 && pairs > 2;
      const mL = leafAt(c, [CX, y], deg(-160 + i * 8), len, w, flipL ? P : G);
      const mR = leafAt(c, [CX + 1, y], deg(-20 - i * 8), len, w, flipR ? P : G);
      frill(c, mL, flipL ? 'plum.2' : 'leaf.1', 3);
      frill(c, mR, flipR ? 'plum.2' : 'leaf.1', 3);
    }
    leafAt(c, [CX + 0.5, B - h], deg(-90), 3, 2.5, G);
  },
};

export const scallion: CropArt = {
  id: 'scallion', seed: 'paper.3',
  draw({ plant: c }, g) {
    // a tight clump of hollow blue-green tubes on white shanks
    if (g.k === 1) return bladeSprout(c, 'moss', 1, 4);
    if (g.stage === 'picked') {
      // cut stubs with pale cut faces
      for (const [dx, h] of [[-2, 3], [0, 4], [2, 3], [4, 2]] as const) {
        tube(c, CX + dx, B, h, 0, 'moss', [2, 3, 4]);
        c.set(CX + dx, B - h, 'tea.5'); c.set(CX + dx + 1, B - h, 'tea.4');
      }
      return;
    }
    const tubes: [number, number, number][] = g.k === 2 ? [[-1, 7, -1], [1, 6, 2]] : g.k === 3 ? [[-2, 9, -2], [0, 10, 0], [2, 8, 3]]
      : [[-3, 11, -3], [-1, 13, -1], [1, 14, 1], [3, 11, 4]];
    for (const [dx, len, lean] of tubes) tube(c, CX + dx, B, len, lean, 'moss', [2, 3, 4]);
    if (g.stage === 'ripe') for (const [dx] of tubes) for (let y = B; y > B - 3; y--) { c.set(CX + dx, y, 'snow.3'); c.set(CX + dx + 1, y, 'snow.1'); }
  },
};

export const leek: CropArt = {
  id: 'leek', seed: 'paper.2',
  draw({ plant: c }, g) {
    // a flat fan of broad blue-green blades folding over at the tips, on a thick white shank
    if (g.k === 1) return bladeSprout(c, 'moss', 2, 5);
    const big = g.stage === 'ripe';
    const shank = big ? 6 : g.k === 3 ? 3 : 1;
    const top = B - shank;
    const blades: [number, number, number][] = g.k === 2 ? [[-1, 7, -3], [1, 7, 3]] : [[-1, 9, -5], [1, 10, 5], [0, 11, -2], [1, 10, 2]];
    for (const [dx, len, lean] of blades) {
      const m = tube(c, CX + dx, top, len + (big ? 2 : 0), lean, 'moss', [2, 3, 4]);
      void m;
    }
    for (let y = B; y > top; y--) {
      c.set(CX - 1, y, big ? 'snow.3' : 'moss.4'); c.set(CX, y, big ? 'snow.2' : 'moss.3'); c.set(CX + 1, y, 'snow.2'); c.set(CX + 2, y, 'snow.0');
    }
    if (big) { c.set(CX - 1, top, 'tea.4'); c.set(CX, top, 'tea.3'); c.set(CX + 1, top, 'tea.3'); c.set(CX + 2, top, 'moss.2'); }
  },
};
