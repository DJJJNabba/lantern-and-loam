/** Paddy crops standing in shallow water (no soil mound; the sheet adds ripples): rices, streamroot, lotus,
 * water chestnut, taro. Frame 0 is the freshly transplanted seedling. */
import { Mask, type PixelCanvas } from '@/art/kit';
import { CX, GY, curve, fruit, leafAt, stamp, type LeafStyle } from '../lib/draw';
import type { CropArt, Growth } from '../lib/sheet';

const B = GY - 1;
const deg = (d: number): number => (d * Math.PI) / 180;

interface RiceStyle { leaf: string; grain: [string, string, string]; height: number; droop: number }

/**
 * A rice clump: fine 1 px blades fanning out of the water (self-shaded, no outline so the gaps stay open); ripe heads
 * arch over heavy with grain.
 */
function rice(c: PixelCanvas, front: PixelCanvas, g: Growth, s: RiceStyle): void {
  const k = g.stage === 'seed' ? 0 : g.k;
  const n = [3, 6, 9, 12, 12][Math.min(4, k)];
  const len = [5, 8, 12, 15, 15][Math.min(4, k)] * s.height;
  const ripe = g.stage === 'ripe';
  const spread = 0.35 + k * 0.17;
  const leans = [-3, 3, 0, -6, 6, -1, 2, -4, 4, -8, 8, 1];
  const xs = [0, 1, -1, 0, 1, -1, 2, -1, 1, 0, 1, 0];
  for (let i = 0; i < n; i++) {
    const lean = leans[i] * spread;
    const l = Math.round(len - Math.abs(leans[i]) * 0.6);
    const x = CX + xs[i];
    const lr = ripe ? 'bamboo' : s.leaf;
    const L = lean * 1.5;
    const pts = curve(c, [x, B], [x + L * 0.25, B - l * 0.7], [x + L, B - l + Math.abs(L) * 0.45], (t) => (t > 0.85 ? `${lr}.4` : `${lr}.3`));
    // shade pixel beside the lower half of each blade (gives body without an outline)
    pts.forEach(([px, py], j) => { if (j < pts.length * 0.4 && !c.get(Math.round(px) + 1, Math.round(py))) c.set(Math.round(px) + 1, Math.round(py), `${lr}.1`); });
  }
  if (k >= 3) {
    const heads: [number, number][] = [[-1, -1], [1, 1], [0, -1], [2, 1]];
    for (const [dx, dir] of heads.slice(0, ripe ? 4 : 2)) {
      const h = len + (dx === 0 ? 2 : 0);
      const x = CX + dx;
      const tip: [number, number] = [x + dir * (ripe ? 5 : 2), B - h + (ripe ? s.droop : 0)];
      const pts = curve(front, [x, B - h * 0.55], [x, B - h - 2], tip, ripe ? s.grain[2] : `${s.leaf}.3`);
      pts.forEach(([px, py], i) => {
        if (i < pts.length * 0.4) return;
        const X = Math.round(px), Y = Math.round(py);
        front.set(X, Y, ripe ? s.grain[1] : `${s.leaf}.4`);
        if (ripe && i % 2 === 0) front.set(X - dir, Y + 1, s.grain[0]);
        if (ripe && i % 2 === 1) front.set(X + dir, Y + 1, s.grain[2]);
      });
    }
  }
}

export const rice_: CropArt = {
  id: 'rice', sway: 0.9, noOutline: true,
  draw({ plant: c, front }, g) { rice(c, front, g, { leaf: 'grass', grain: ['straw.4', 'straw.3', 'straw.2'], height: 1, droop: 3 }); },
};

export const sticky_rice: CropArt = {
  id: 'sticky_rice', sway: 0.8, noOutline: true,
  // pearl rice: shorter, bluer leaves, chalk-white grains held more upright
  draw({ plant: c, front }, g) { rice(c, front, g, { leaf: 'moss', grain: ['paper.4', 'paper.3', 'straw.3'], height: 0.9, droop: 1 }); },
};

export const black_rice: CropArt = {
  id: 'black_rice', sway: 1, noOutline: true,
  draw({ plant: c, front }, g) {
    // ink rice: tall, dark leaves with plum tips, heavy near-black purple grain
    rice(c, front, g, { leaf: 'leaf', grain: ['plum.2', 'plum.1', 'plum.0'], height: 1.08, droop: 4 });
    if (g.k >= 2) for (const [x, y] of [[CX - 4, B - 9], [CX + 5, B - 8]] as const) if (c.get(x, y)) c.set(x, y, 'plum.3');
  },
};

export const streamroot: CropArt = {
  id: 'streamroot',
  draw({ plant: c, front }, g) {
    // arrowhead leaves on long stalks; ripe = a spike of small white three-petal flowers and pale linked root
    // segments surfacing at the waterline
    const S: LeafStyle = { ramp: 'leaf', steps: [1, 2, 3, 4], vein: true };
    const k = g.stage === 'seed' ? 0 : g.k;
    const arrow = (x: number, y: number, s: number, flip: number): void => {
      // arrowhead (sagittate): a blade up plus two back-lobes
      leafAt(c, [x, y], deg(-90 + flip * 20), 4 * s, 3 * s, S);
      leafAt(c, [x, y], deg(110 + flip * 20), 2.6 * s, 1.8 * s, S);
      leafAt(c, [x, y], deg(70 + flip * 20), 2.6 * s, 1.8 * s, S);
    };
    const leaves: [number, number, number][] = [[0, 4, 0], [-4, 7, -1], [4, 8, 1], [-1, 11, -0.5], [3, 13, 0.5]];
    const n = [1, 2, 3, 4, 5][Math.min(4, k)];
    const sc = [0.7, 0.85, 1, 1.1, 1.15][Math.min(4, k)];
    for (const [dx, h, f] of leaves.slice(0, n)) {
      const top = B - Math.round(h * sc);
      curve(c, [CX + 0.5, B], [CX + 0.5 + dx * 0.3, top + 3], [CX + 0.5 + dx, top], 'leaf.2');
      arrow(CX + 0.5 + dx, top, sc, f);
    }
    if (g.stage === 'ripe') {
      for (let y = B; y > B - 17; y--) c.set(CX + 1, y, 'leaf.3');
      for (const [x, y] of [[CX + 1, B - 18], [CX - 1, B - 15], [CX + 3, B - 13]] as const) stamp(front, x - 1, y - 1, ['.a.', 'aba', '.a.'], { a: 'paper.4', b: 'straw.4' });
      // pale root links at the waterline
      for (const x of [CX - 4, CX - 1, CX + 3]) { front.set(x, B + 1, 'paper.3'); front.set(x + 1, B + 1, 'paper.4'); front.set(x + 2, B + 1, 'paper.2'); front.set(x + 1, B + 2, 'paper.1'); }
    }
  },
};

export const lotus: CropArt = {
  id: 'lotus',
  draw({ plant: c, front, back }, g) {
    // round pads floating flat on the water, then pads raised on stalks; ripe = a tall pink bloom with a gold heart
    const k = g.stage === 'seed' ? 0 : g.k;
    const pad = (cv: PixelCanvas, x: number, y: number, rx: number, ry: number): void => {
      const m = new Mask(16, 32).addEllipse(x, y, rx, ry);
      m.each((px, py) => {
        const u = (px + 0.5 - x) / rx, v = (py + 0.5 - y) / ry;
        cv.set(px, py, v < -0.2 && u < 0.4 ? 'moss.5' : u + v > 0.7 ? 'moss.3' : 'moss.4');
      });
      m.grow(1).subtract(m).each((px, py) => { if (!cv.get(px, py)) cv.set(px, py, py >= y ? 'moss.1' : 'moss.2'); });
      // notch (pad slit) and centre dimple
      cv.set(Math.round(x), Math.round(y + ry - 1), 'water.2'); cv.set(Math.round(x), Math.round(y), 'moss.5');
    };
    if (k === 0) { c.set(CX, B - 1, 'moss.3'); c.set(CX, B - 2, 'moss.4'); c.set(CX + 1, B - 2, 'moss.2'); return; }
    // floating pads (behind the plant layer, on the water)
    pad(back, CX - 2.5, B - 0.5, 3.2, 1.6);
    if (k >= 2) pad(back, CX + 4, B + 0.5, 2.8, 1.4);
    if (k >= 3) {
      curve(c, [CX + 1, B], [CX + 1, B - 7], [CX - 1, B - 9], 'moss.2');
      pad(c, CX - 1, B - 10, 4.2, 2.2);
    }
    if (k >= 3 && g.stage !== 'ripe') { curve(c, [CX + 2, B], [CX + 3, B - 8], [CX + 4, B - 11], 'moss.2'); stamp(front, CX + 3, B - 14, ['.a.', 'aab', 'abb'], { a: 'blossom.3', b: 'blossom.2' }); }
    if (g.stage === 'ripe') {
      curve(c, [CX + 2, B], [CX + 3, B - 9], [CX + 4, B - 13], 'moss.2');
      stamp(front, CX + 1, B - 19, ['..L.L..', '.LLHLM.', 'LLMyMMD', 'MLyyyMD', '.MMMMD.', '..DDD..'], { L: 'blossom.4', H: 'blossom.5', M: 'blossom.3', D: 'blossom.1', y: 'straw.4' });
    }
  },
};

export const water_chestnut: CropArt = {
  id: 'water_chestnut', noOutline: true,
  draw({ plant: c, front }, g) {
    // a rush: a dense tuft of hollow, leafless green tubes; ripe = tips browning and dark corms at the waterline
    const k = g.stage === 'seed' ? 0 : g.k;
    const n = [3, 5, 7, 9, 11][Math.min(4, k)];
    const len = [4, 7, 11, 14, 15][Math.min(4, k)];
    const ripe = g.stage === 'ripe';
    // straight hollow tubes from a tight base, fanning slightly; alternate lit / shaded tubes, pale tip
    const xs = [0, 2, -2, 1, -1, 3, -3, 4, -4, 1, -1];
    for (let i = 0; i < n; i++) {
      const x = CX + (xs[i] > 0 ? 1 : 0), lean = xs[i] * (1.1 + k * 0.2);
      const l = len - ((i * 3) % 4);
      curve(c, [x, B], [x + lean * 0.3, B - l * 0.6], [x + lean, B - l], (t) => (ripe && t > 0.75 ? 'straw.2' : t > 0.88 ? 'grass.5' : xs[i] > 0 ? 'grass.3' : 'grass.4'));
    }
    if (ripe) for (const [x, y] of [[CX - 4, B + 1], [CX + 3, B + 1], [CX, B + 2]] as const) fruit(front, x + 0.5, y + 0.5, 1.6, 1.2, { ramp: 'wood', from: 0, to: 3 });
  },
};

export const taro: CropArt = {
  id: 'taro',
  draw({ plant: c, front }, g) {
    // giant heart-shaped leaves held out on long purple-flushed stalks; ripe = a hairy brown corm at the waterline
    const S: LeafStyle = { ramp: 'moss', steps: [1, 2, 3, 4], vein: true };
    const k = g.stage === 'seed' ? 0 : g.k;
    const heart = (x: number, y: number, s: number, dir: number): void => {
      // drooping elephant-ear: two lobes at the stalk end and a tip hanging down-out
      leafAt(c, [x, y], deg(dir > 0 ? 50 : 130), 5 * s, 5 * s, S);
      leafAt(c, [x, y], deg(dir > 0 ? -30 : -150), 3 * s, 4 * s, S);
    };
    if (k === 0) { c.set(CX, B - 1, 'moss.3'); c.set(CX, B - 2, 'moss.3'); c.set(CX, B - 3, 'moss.4'); c.set(CX + 1, B - 1, 'moss.1'); return; }
    const leaves: [number, number, number][] = [[-3, 6, -1], [3, 8, 1], [-1, 12, -1], [2, 14, 1]];
    const n = Math.min(4, k + (g.stage === 'ripe' ? 1 : 0));
    const s = [0.6, 0.6, 0.75, 0.9, 1][Math.min(4, k)];
    for (const [dx, h, dir] of leaves.slice(0, n)) {
      const top = B - Math.round(h * (0.6 + s * 0.4));
      curve(c, [CX + 0.5, B], [CX + 0.5 + dx * 0.2, top + 2], [CX + 0.5 + dx, top], (t) => (t < 0.3 ? 'plum.2' : 'moss.2'));
      heart(CX + 0.5 + dx, top, s, dir);
    }
    if (g.stage === 'ripe') {
      fruit(front, CX + 0.5, B + 1, 3, 1.8, { ramp: 'wood', from: 1, to: 4, glint: false });
      for (const x of [CX - 1, CX + 1, CX + 2]) front.set(x, B + 1, 'wood.1'); // hairy rings
      front.set(CX - 1, B, 'plum.3');
    }
  },
};
