/** Root crops: radish, turnip, daikon, carrot, sweet potato, ginger, wardenroot. */
import { Mask, type PixelCanvas } from '@/art/kit';
import { CX, GY, curve, fruit, fruitMask, lance, leaf, leafAt, stamp, tones, type LeafStyle } from '../lib/draw';
import { dicot, feather, spear } from '../lib/seedlings';
import type { CropArt } from '../lib/sheet';

const B = GY - 1;
const deg = (d: number): number => (d * Math.PI) / 180;

/** Leaves radiating from (x, y): list of [angleDeg (-90 = up), len, width]. Back (outer) leaves first. */
export function fan(c: PixelCanvas, x: number, y: number, leaves: ReadonlyArray<readonly [number, number, number]>, s: LeafStyle): void {
  const order = [...leaves].sort((a, b) => Math.abs(b[0] + 90) - Math.abs(a[0] + 90));
  for (const [a, len, w] of order) leafAt(c, [x, y], deg(a), len, w, s);
}

const RADISH: LeafStyle = { ramp: 'leaf', steps: [2, 3, 4, 5] };

export const radish: CropArt = {
  id: 'radish', seed: 'blossom.2',
  draw({ plant: c }, g) {
    if (g.k === 1) return dicot(c, 'leaf');
    if (g.k === 2) {
      dicot(c, 'leaf');
      fan(c, CX + 0.5, B - 3, [[-110, 4, 2.5], [-70, 4, 2.5]], RADISH);
      return;
    }
    const big = g.stage === 'ripe';
    const L = big ? 7 : 6;
    const by = big ? B - 1 : B;
    fan(c, CX + 0.5, by, [[-160, L - 1.5, 3], [-20, L - 1.5, 3], [-125, L, 3.5], [-55, L, 3.5], [-95, L + 0.5, 3]], RADISH);
    if (big) {
      // stubby pink root, shoulders well out of the soil, with a white tail tip
      fruit(c, CX + 0.5, B - 0.5, 3, 2.5, { ramp: 'blossom', from: 1, to: 4 });
      c.set(CX, B + 2, 'blossom.4'); c.set(CX + 1, B + 2, 'paper.3');
      // leaf stalks emerging from the crown
      c.set(CX, B - 3, 'leaf.3'); c.set(CX + 1, B - 3, 'leaf.2');
    }
  },
};

export const turnip: CropArt = {
  id: 'turnip', seed: 'plum.3',
  draw({ plant: c }, g) {
    const S: LeafStyle = { ramp: 'moss', steps: [2, 3, 4, 5] };
    if (g.k === 1) return dicot(c, 'moss', true);
    const big = g.stage === 'ripe';
    const L = big ? 6.5 : 5;
    fan(c, CX + 0.5, big ? B - 3 : B, [[-170, L - 1, 4], [-10, L - 1, 4], [-120, L, 4.5], [-60, L, 4.5]], S);
    if (big) {
      // round white bulb with a purple shoulder
      const m = new Mask(16, 32).addEllipse(CX + 0.5, B - 0.5, 3.5, 3);
      m.each((x, y) => {
        const top = y < B - 1;
        const lit = x < CX + 0.5;
        c.set(x, y, top ? (lit ? 'plum.4' : 'plum.3') : y === B + 2 || x > CX + 2.5 ? 'snow.0' : lit ? 'snow.3' : 'snow.2');
      });
      c.set(CX - 1, B - 2, 'blossom.5'); // glint on the purple shoulder
      c.set(CX, B - 4, 'moss.3'); c.set(CX + 1, B - 4, 'moss.2');
      c.set(CX + 1, B + 3, 'snow.1');
    }
  },
};

export const daikon: CropArt = {
  id: 'daikon', seed: 'paper.3',
  draw({ plant: c }, g) {
    const S: LeafStyle = { ramp: 'leaf', steps: [1, 2, 3, 4], vein: true };
    if (g.k === 1) return dicot(c, 'leaf', true);
    if (g.k === 2) { fan(c, CX + 0.5, B, [[-140, 5, 3], [-40, 5, 3], [-95, 6, 3]], S); return; }
    if (g.k === 3) { fan(c, CX + 0.5, B, [[-150, 6, 3], [-30, 6, 3], [-115, 8, 3.5], [-70, 8, 3.5]], S); return; }
    // ripe: a long white root standing half out of the soil, green-washed shoulder, upright leaf fountain
    const root = new Mask(16, 32);
    for (let y = B - 6; y <= B + 1; y++) for (let x = CX - 1; x <= CX + 2; x++) root.set(x, y);
    root.set(CX - 1, B - 6, false); root.set(CX + 2, B - 6, false);
    fan(c, CX + 0.5, B - 6, [[-155, 6, 3], [-25, 6, 3], [-120, 9, 3.5], [-62, 9, 3.5], [-92, 8, 3]], S);
    root.each((x, y) => c.set(x, y, y < B - 4 ? (x === CX + 2 ? 'tea.3' : 'tea.4') : x === CX - 1 ? 'snow.3' : x === CX + 2 ? 'snow.0' : 'snow.2'));
    c.set(CX, B - 3, 'snow.3'); c.set(CX, B - 2, 'snow.3');
    c.set(CX + 1, B - 1, 'mist.2'); // growth ring
  },
};

export const carrot: CropArt = {
  id: 'carrot', seed: 'earth.5', noOutline: true,
  draw({ plant: c }, g) {
    // airy, finely cut fronds: thin stalks with alternating leaflet pixels, self-shaded (no outline, it would fill
    // the gaps). Ripe = taller fan + the orange shoulder breaking the soil.
    const big = g.stage === 'ripe';
    const tips: [number, number][] = g.k === 1 ? [[-2, -4], [2, -4]] : g.k === 2 ? [[-3, -6], [0, -7], [3, -5]]
      : g.k === 3 ? [[-5, -7], [-2, -9], [2, -9], [5, -6]] : [[-6, -8], [-3, -11], [0, -12], [3, -11], [6, -8]];
    const by = big ? B - 1 : B;
    tips.forEach(([dx, dy], j) => {
      const pts = curve(c, [CX + 0.5, by], [CX + 0.5 + dx * 0.15, by + dy * 0.75], [CX + 0.5 + dx, by + dy], 'leaf.1');
      pts.forEach(([x, y], i) => {
        if (i < 2) return;
        const X = Math.round(x), Y = Math.round(y), side = (i + j) % 2 ? 1 : -1;
        c.set(X + side, Y, side < 0 ? 'leaf.4' : 'leaf.3');
        if (i % 3 === 0) c.set(X + side * 2, Y - 1, side < 0 ? 'leaf.4' : 'leaf.2');
        c.set(X, Y, i < pts.length * 0.5 ? 'leaf.2' : 'leaf.3');
      });
      c.set(Math.round(CX + 0.5 + dx), by + dy - 1, 'leaf.5');
    });
    if (big) {
      // orange shoulder showing at the soil line
      const m = new Mask(16, 32).addEllipse(CX + 0.5, B + 0.5, 3, 2.2);
      fruitMask(c, m, { ramp: 'autumn', from: 1, to: 5 });
      c.set(CX - 1, B - 1, 'autumn.5'); c.set(CX - 2, B, 'autumn.4');
      c.set(CX, B - 2, 'leaf.2'); c.set(CX + 1, B - 2, 'leaf.1');
    }
  },
};

const HEART = ['.LL.M.', 'LHLMMD', 'LLMMDD', '.MMDD.', '..DD..'];

export const sweet_potato: CropArt = {
  id: 'sweet_potato', seed: 'clay.2', heap: 3,
  draw({ plant: c }, g) {
    // a low, trailing vine of heart leaves on wiry purple stems, spreading over the soil
    if (g.k === 1) { dicot(c, 'leaf'); c.set(CX, B - 1, 'plum.3'); return; }
    const T = tones('leaf', 1, 2, 3, 4);
    const spots: [number, number][] = [[-1, -9], [-6, -5], [4, -6], [-4, -12], [3, -11], [-7, -1], [5, -1]];
    const n = g.stage === 'ripe' ? 7 : g.k === 2 ? 3 : 5;
    for (const [dx, dy] of spots.slice(0, n)) curve(c, [CX + 0.5, B], [CX + 0.5 + dx * 0.8, B + 1], [CX + 0.5 + dx, B + dy + 3], 'leaf.1');
    c.set(CX, B, 'plum.3'); c.set(CX + 1, B, 'plum.2');
    spots.slice(0, n).reverse().forEach(([dx, dy]) => stamp(c, Math.round(CX + dx - 2), B + dy, HEART, T, dx > 2));
    if (g.stage === 'ripe') {
      // dusty red tubers breaking the soil in front
      fruit(c, CX - 2.5, B + 1.5, 2.6, 1.6, { ramp: 'vermilion', from: 0, to: 3, glint: 'clay.3' });
      fruit(c, CX + 3, B + 2, 2.3, 1.5, { ramp: 'vermilion', from: 0, to: 3, glint: 'clay.3' });
    }
  },
};

export const ginger: CropArt = {
  id: 'ginger', seed: 'straw.4',
  draw({ plant: c }, g) {
    // reed-like pseudostems carrying two ranks of long, drooping lance leaves
    if (g.k === 1) return spear(c, 'leaf', 5, 1);
    const stems: [number, number][] = g.stage === 'ripe' ? [[-3, 11], [3, 12], [0, 16]] : g.k === 2 ? [[0, 8]] : [[-3, 9], [1, 13]];
    for (const [dx, h] of stems) {
      const x = CX + dx;
      for (let y = B; y > B - h; y--) { c.set(x, y, 'leaf.2'); }
      c.set(x, B, 'blossom.2');
      for (let i = 4; i <= h; i += 4) {
        const side = (i / 4) % 2 ? 1 : -1;
        leafAt(c, [x + (side > 0 ? 1 : 0), B - i], deg(side > 0 ? -40 : -140), 6, 2.4, { ramp: 'leaf', steps: [1, 2, 3, 4] });
      }
      leafAt(c, [x + 0.5, B - h + 1], deg(-80), 4, 2, { ramp: 'leaf', steps: [2, 3, 4, 4] });
    }
    if (g.stage === 'ripe') {
      // knobbly pale "hand" of rhizome with pink-blushed knuckles at the soil line
      stamp(c, CX - 5, B, ['..PL..LP..', '.LLLMLLLM.', 'PLMMMMMMMD', '.DMD.DDMD.'], { P: 'blossom.3', L: 'straw.4', M: 'straw.3', D: 'straw.1' });
    }
  },
};

export const wardenroot: CropArt = {
  id: 'wardenroot', seed: 'spirit.2',
  draw({ plant: c, front }, g) {
    // two or three slender stalks spreading from the crown, each carrying a whorl of five-fingered leaflets that dip
    // at the tips; ripe = a red berry cluster on a central stalk above the whorls, the forked ivory root showing at
    // the soil and a few drifting spirit motes (fix-polish: was a single stiff stalk with one flat whorl, "a palm")
    if (g.k === 1) return dicot(c, 'moss', true);
    const S: LeafStyle = { ramp: 'moss', steps: [2, 3, 4, 5] };
    const ripe = g.stage === 'ripe';
    const whorl = (x: number, y: number, n: number, len: number, tilt: number): void => {
      const angs = Array.from({ length: n }, (_, i) => -90 + (360 / n) * i + 18 + tilt);
      angs.sort((a, b) => Math.sin(deg(a)) - Math.sin(deg(b))); // back leaflets first
      for (const a of angs) {
        const r = deg(a);
        // leaflets droop: the far end sits a pixel lower than a flat star would put it
        leaf(c, [x, y], [x + Math.cos(r) * len, y + Math.sin(r) * len * 0.45 + len * 0.18], 2.4, S);
      }
    };
    // [base dx, height, lean, leaflets, leaflet length]
    const stalks: [number, number, number, number, number][] = g.k === 2 ? [[0, 5, 1, 4, 3.2]]
      : g.k === 3 ? [[0, 8, -3, 5, 4], [1, 6, 3, 4, 3.4]]
        : [[0, 10, -4, 5, 4.6], [1, 8, 4, 5, 4.2], [0, 12, 0, 4, 3.4]];
    let crown: [number, number] = [CX, B - 8];
    stalks.forEach(([dx, h, lean, n, len], i) => {
      const x = CX + dx, tx = x + lean, ty = B - h;
      curve(c, [x, B], [x, B - h * 0.6], [tx, ty], (t) => (t > 0.6 ? 'moss.3' : 'moss.2'));
      whorl(tx + 0.5, ty, n, len, i * 23);
      if (i === stalks.length - 1) crown = [tx, ty];
    });
    if (ripe) {
      const [x, y] = crown;
      for (let yy = y - 1; yy > y - 4; yy--) c.set(Math.round(x), yy, 'moss.3');
      stamp(c, Math.round(x) - 1, y - 7, ['.L.', 'LMD', 'MLD', '.D.'], { L: 'vermilion.4', M: 'vermilion.3', D: 'vermilion.2' });
      stamp(c, CX - 3, B, ['.HLL.', 'HLLMD', 'LD.MD'], { H: 'paper.4', L: 'paper.3', M: 'paper.2', D: 'paper.1' });
      for (const [mx, my] of [[CX - 5, y - 3], [CX + 6, y - 1], [CX + 3, y - 10]] as const) front.set(mx, my, 'spirit.3');
    }
  },
};
