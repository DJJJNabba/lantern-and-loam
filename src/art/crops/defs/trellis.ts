/** Trellis vines: snow pea, bottle gourd, cucumber, lantern gourd (drawn climbing the shared bamboo trellis). */
import { Mask, glint, type PixelCanvas, type Rng } from '@/art/kit';
import { CX, GY, curve, fruitMask, leafAt, pad, pod, stamp, type LeafStyle, type Pt } from '../lib/draw';
import { dicot, hook } from '../lib/seedlings';
import type { CropArt, Growth } from '../lib/sheet';

const B = GY - 1;
const deg = (d: number): number => (d * Math.PI) / 180;

/**
 * A vine climbing the trellis: a wandering stem from the base up to `top`, crossing between the poles, with a leaf
 * every `every` px alternating sides, curling tendrils that hook onto the rails. Returns the stem points.
 */
export function climb(c: PixelCanvas, R: Rng, top: number, leafFn: (x: number, y: number, side: number) => void, every = 4, x0 = CX, phase = 0): Pt[] {
  const pts: Pt[] = [];
  for (let y = B; y >= top; y--) {
    const x = x0 + Math.round(Math.sin((B - y) * 0.35 + phase) * 2.2);
    pts.push([x, y]);
    c.set(x, y, 'leaf.2');
  }
  // tendril curls near the rails
  for (const ry of [8, 18]) if (ry > top) { c.set(x0 + 3, ry + 1, 'leaf.3'); c.set(x0 + 4, ry, 'leaf.3'); c.set(x0 + 4, ry - 1, 'leaf.4'); }
  const leaves = pts.filter((_, i) => i > 1 && i % every === 0);
  leaves.reverse().forEach(([x, y], i) => leafFn(x, y, (i + (R.chance(0.5) ? 1 : 0)) % 2 ? 1 : -1));
  return pts;
}

const vineTop = (g: Growth): number => (g.k === 1 ? B - 4 : g.k === 2 ? 16 : g.k === 3 ? 7 : 5);

export const snow_pea: CropArt = {
  id: 'snow_pea', seed: 'tea.4',
  draw({ plant: c, front }, g) {
    // fine vine of paired oval leaflets and curling tendrils; violet-and-white flowers; flat translucent pods hanging
    if (g.k === 1) return hook(c, 'tea', 0.6);
    const leafFn = (x: number, y: number, s: number): void => { pad(c, x + s * 2, y, 1.6, 1.1, 'tea', s < 0 ? 2 : 1); pad(c, x + s * 2.2, y - 2, 1.3, 1, 'tea', 2); };
    climb(c, g.R, vineTop(g), leafFn, 3, CX - 1, 0);
    if (g.k >= 3) climb(c, g.R, vineTop(g) + 3, leafFn, 3, CX + 2, 2);
    const flowers: Pt[] = [[CX - 2, 12], [CX + 4, 15], [CX, 21], [CX + 3, 9]];
    if (g.k === 3 || g.stage === 'picked') for (const [x, y] of flowers) stamp(front, x, y, ['ab', 'cb'], { a: 'paper.4', b: 'plum.4', c: 'plum.3' });
    if (g.stage === 'ripe') {
      for (const [x, y] of [[CX - 3, 11], [CX + 3, 14], [CX - 1, 20], [CX + 4, 21], [CX + 1, 8]] as const) {
        front.set(x, y - 1, 'leaf.3');
        stamp(front, x, y, ['ab', 'AB', 'ab', 'AB', '.b'], { a: 'tea.5', b: 'tea.4', A: 'tea.4', B: 'tea.3' });
      }
      for (const [x, y] of flowers.slice(0, 2)) stamp(front, x + 2, y - 3, ['ab'], { a: 'paper.4', b: 'plum.4' });
    }
  },
};

/** Big rough five-lobed gourd leaf centred near (x, y). */
function gourdLeaf(c: PixelCanvas, x: number, y: number, s: number, st: LeafStyle): void {
  for (const a of [-150, -110, -70, -30]) leafAt(c, [x, y + 1], deg(a + s * 10), 3.4, 3, st);
  leafAt(c, [x, y + 1], deg(-90 + s * 10), 4, 3.4, st);
}

export const bottle_gourd: CropArt = {
  id: 'bottle_gourd', seed: 'paper.3',
  draw({ plant: c, front }, g) {
    // broad soft leaves and white evening flowers; ripe = pale green gourds pinched at the waist
    if (g.k === 1) return dicot(c, 'leaf', true);
    const st: LeafStyle = { ramp: 'leaf', steps: [1, 2, 3, 4], vein: true };
    climb(c, g.R, vineTop(g), (x, y, s) => gourdLeaf(c, x + s * 3, y, s, st), 5, CX, 1);
    if (g.k === 3 || g.stage === 'picked') for (const [x, y] of [[CX - 3, 13], [CX + 4, 19]] as const) stamp(front, x, y, ['.a.', 'aba', '.a.'], { a: 'paper.4', b: 'straw.3' });
    if (g.stage === 'ripe') {
      for (const [x, y, s] of [[CX - 2, 10, 1], [CX + 4, 16, 0.85]] as const) {
        const m = new Mask(16, 32).addEllipse(x + 0.5, y + 2, 1.6 * s, 1.8 * s).addEllipse(x + 0.5, y + 6 * s, 2.6 * s, 2.8 * s);
        fruitMask(front, m, { ramp: 'tea', from: 2, to: 5, bias: 0.15 });
        front.set(x, y, 'leaf.2'); front.set(x, y - 1, 'leaf.1');
        glint(front, x - 1, Math.round(y + 5 * s), 'tea.5');
        m.grow(1).subtract(m).each((px, py) => { if (!front.get(px, py)) front.set(px, py, 'tea.0'); });
      }
    }
  },
};

export const cucumber: CropArt = {
  id: 'cucumber', seed: 'paper.4',
  draw({ plant: c, front }, g) {
    // bristly vine with rough leaves and yellow star flowers; ripe = dark knobbled cucumbers hanging straight down
    if (g.k === 1) return dicot(c, 'leaf');
    const st: LeafStyle = { ramp: 'leaf', steps: [1, 2, 3, 4], vein: true };
    climb(c, g.R, vineTop(g), (x, y, s) => { leafAt(c, [x, y], deg(s > 0 ? -25 : -155), 4.5, 4, st); }, 4, CX, 2);
    if (g.k >= 3 || g.stage !== 'grow') climb(c, g.R, vineTop(g) + 4, (x, y, s) => { leafAt(c, [x, y], deg(s > 0 ? -35 : -145), 4, 3.6, st); }, 4, CX + 2, 0);
    const flowers: Pt[] = [[CX - 3, 12], [CX + 4, 18], [CX + 1, 8]];
    if (g.k >= 3 || g.stage === 'picked') for (const [x, y] of flowers) stamp(front, x, y, ['.a.', 'aba', '.a.'], { a: 'straw.4', b: 'straw.2' });
    if (g.stage === 'ripe') {
      for (const [x, y, len] of [[CX - 3, 11, 9], [CX + 3, 15, 8], [CX, 19, 6]] as const) {
        pod(front, x, y, len, 0, 2, 'leaf', [1, 2, 3], 'leaf.1');
        for (let i = 0; i < len; i++) front.set(x + 2, y + i, 'leaf.0');
        for (let i = 1; i < len - 1; i += 2) front.set(x + ((i >> 1) % 2), y + i, 'tea.4'); // pale bumps
        front.set(x, y - 1, 'straw.4'); // withered flower on the tip
      }
    }
  },
};

export const lantern_gourd: CropArt = {
  id: 'lantern_gourd', seed: 'amber.2',
  draw({ plant: c, front }, g) {
    // heart-leaved vine; ripe = round ribbed gourds that glow soft gold like paper lanterns (emissive amber)
    if (g.k === 1) return dicot(c, 'leaf', true);
    const st: LeafStyle = { ramp: 'leaf', steps: [0, 1, 2, 3], vein: true };
    climb(c, g.R, vineTop(g), (x, y, s) => gourdLeaf(c, x + s * 3, y, s, st), 5, CX, 3);
    if (g.k === 3) for (const [x, y] of [[CX - 2, 12], [CX + 4, 18]] as const) { front.set(x, y, 'straw.2'); front.set(x, y + 1, 'straw.3'); }
    if (g.stage === 'ripe') {
      for (const [x, y, r] of [[CX - 2, 13, 2.8], [CX + 4, 19, 2.4]] as const) {
        front.set(Math.round(x), Math.round(y - r - 1), 'leaf.1');
        const m = new Mask(16, 32).addEllipse(x + 0.5, y + 0.5, r, r * 0.95);
        fruitMask(front, m, { ramp: 'amber', from: 1, to: 4, bias: 0.15 });
        for (let yy = Math.round(y - r + 1); yy < y + r; yy++) if (m.has(Math.round(x + r * 0.5), yy)) front.set(Math.round(x + r * 0.5), yy, 'amber.1');
        front.set(Math.round(x - 1), Math.round(y - 1), 'amber.4');
        m.grow(1).subtract(m).each((px, py) => { if (!front.get(px, py)) front.set(px, py, 'wood.1'); });
      }
    }
  },
};
