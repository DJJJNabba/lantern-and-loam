/** Grains, pulses and tall field crops: buckwheat, millet, corn, sesame, soybean, broad bean, red bean. */
import type { PixelCanvas } from '@/art/kit';
import { CX, GY, blade, curve, lance, leafAt, pod, stamp, tube, type LeafStyle } from '../lib/draw';
import { bladeSprout, hook, spear, trefoil } from '../lib/seedlings';
import type { CropArt } from '../lib/sheet';

const B = GY - 1;
const deg = (d: number): number => (d * Math.PI) / 180;

export const buckwheat: CropArt = {
  id: 'buckwheat', seed: 'wood.2',
  draw({ plant: c, front }, g) {
    // red-stemmed, heart-leaved, crowned with froth of white-pink flowers that set brown three-cornered grains.
    // (fix-polish: stems now lean and arch, leaves taper towards the top, the froth is loose and uneven)
    if (g.k === 1) return trefoil(c, 'leaf');
    const S: LeafStyle = { ramp: 'leaf', steps: [1, 2, 3, 4] };
    const ripe = g.stage === 'ripe';
    // [dx at the base, height, lean of the tip]
    const stems: [number, number, number][] = g.k === 2 ? [[0, 7, -2], [1, 5, 3]]
      : g.k === 3 ? [[-1, 10, -3], [1, 12, 2], [2, 8, 5]]
        : [[-3, 12, -4], [-1, 15, -1], [1, 13, 3], [3, 10, 5]];
    const tips: [number, number][] = [];
    stems.forEach(([dx, h, lean], si) => {
      const x = CX + dx;
      const top: [number, number] = [x + lean, B - h];
      const pts = curve(c, [x, B], [x - lean * 0.2, B - h * 0.55], top, (t) => (t < 0.2 ? 'vermilion.1' : t < 0.42 ? 'leaf.1' : 'leaf.2'));
      tips.push(top);
      // alternate heart leaves, big low, small high
      const n = Math.max(1, Math.floor(h / 4));
      for (let k = 0; k < n; k++) {
        const t = 0.3 + (k / n) * 0.55;
        const [lx, ly] = pts[Math.min(pts.length - 1, Math.round(t * (pts.length - 1)))];
        const side = (k + si) % 2 ? 1 : -1;
        const len = 4.8 - k * 0.8;
        leafAt(c, [lx + (side > 0 ? 1 : 0), ly], deg(side > 0 ? -25 - k * 10 : -155 + k * 10), len, len * 0.7, S);
      }
    });
    if (g.k >= 3 || ripe) {
      tips.forEach(([tx, ty], i) => {
        const x = Math.round(tx), y = Math.round(ty);
        // a loose raceme: 5-7 florets scattered round the tip, a few dropping lower on the outer side
        const dots: [number, number][] = [[0, -1], [-1, 0], [1, 0], [0, 1], [-1, -2], [1, -1], [i % 2 ? 2 : -2, 1]];
        dots.forEach(([ox, oy], k) => {
          const grain = ripe && (k + i) % 3 === 0;
          const col = grain ? (k % 2 ? 'wood.1' : 'wood.2') : k % 3 === 0 ? 'blossom.4' : k % 3 === 1 ? 'paper.4' : 'blossom.5';
          (k < 4 ? c : front).set(x + ox, y + oy, col);
        });
        if (ripe) front.set(x + (i % 2 ? -1 : 1), y + 1, 'wood.1');
      });
    }
  },
};

export const millet: CropArt = {
  id: 'millet', seed: 'straw.3',
  draw({ plant: c }, g) {
    // foxtail millet: grassy blades; ripe stalks bow under thick bristly golden heads
    if (g.k === 1) return bladeSprout(c, 'grass', 2, 5);
    const ripe = g.stage === 'ripe';
    const blades: [number, number, number][] = g.k === 2 ? [[-1, 7, -3], [1, 6, 3], [0, 8, 1]] : [[-2, 9, -5], [2, 8, 5], [-1, 11, -2], [1, 12, 3]];
    for (const [dx, len, lean] of blades) blade(c, CX + dx, B, len, lean, 'grass.2', 'grass.3', ripe ? 'straw.3' : 'grass.4', 1);
    if (g.k >= 3) {
      const heads: [number, number, number][] = g.k === 3 ? [[0, 13, 1]] : [[-2, 15, -1], [2, 16, 1], [0, 18, 1]];
      for (const [dx, h, dir] of heads) {
        const x = CX + dx;
        // stalk up then arching over
        const pts = curve(c, [x, B], [x, B - h - 2], [x + dir * 4, B - h + (ripe ? 2 : -1)], ripe ? 'straw.1' : 'grass.2');
        const [hx, hy] = pts[pts.length - 1];
        const X = Math.round(hx), Y = Math.round(hy);
        if (ripe) {
          // a fat drooping panicle hanging from the arch
          for (let i = 0; i < 6; i++) {
            const yy = Y + i, xx = X + (i > 3 ? dir : 0);
            c.set(xx, yy, i < 2 ? 'straw.4' : 'straw.3'); c.set(xx + dir, yy, 'straw.2');
            if (i % 2 === 0) c.set(xx - dir, yy, 'straw.4');
          }
          c.set(X + dir, Y + 6, 'straw.1');
        } else { c.set(X, Y, 'grass.4'); c.set(X, Y + 1, 'grass.3'); c.set(X + dir, Y + 1, 'grass.3'); }
      }
    }
  },
};

export const corn: CropArt = {
  id: 'corn', seed: 'straw.4', heap: 2, sway: 0.8,
  draw({ plant: c }, g) {
    // tall jointed stalk, long arching blades; ripe ear with husk peeled back to cream-and-violet kernels; tassel
    if (g.k === 1) return spear(c, 'leaf', 6, 1);
    const h = g.k === 2 ? 8 : g.k === 3 ? 16 : 23;
    for (let y = B; y > B - h; y--) { c.set(CX, y, 'leaf.3'); c.set(CX + 1, y, 'leaf.1'); }
    for (let y = B - 4; y > B - h; y -= 5) { c.set(CX, y, 'leaf.4'); c.set(CX + 1, y, 'leaf.2'); }
    // brace roots
    c.set(CX - 1, B, 'leaf.2'); c.set(CX + 2, B, 'leaf.1');
    const blades: [number, number, number][] = g.k === 2 ? [[2, -6, 3], [6, 6, 3]] : g.k === 3 ? [[3, -7, 3], [7, 6, 3], [11, -6, 4], [14, 6, 2]]
      : [[3, -7, 4], [7, 6, 4], [11, -7, 4], [15, 6, 3], [19, -5, 3], [21, 5, 2]];
    for (const [up, dx, droop] of blades) lance(c, CX + (dx > 0 ? 1 : 0), B - up, dx, 2, droop, 'leaf', 2, 3);
    if (g.k >= 3 || g.stage !== 'grow') {
      // tassel
      const ty = B - h;
      const ripe = g.stage !== 'grow';
      stamp(c, CX - 2, ty - 3, ['..a..', '.a.b.', 'a.ab.b', '..a..'], { a: ripe ? 'straw.3' : 'leaf.4', b: ripe ? 'straw.2' : 'leaf.3' });
    }
    if (g.stage === 'ripe') {
      // ear on the shaded side with the husk peeled open
      stamp(c, CX + 1, B - 15, ['..hh', '.hKk', 'hKkV', 'hkKk', 'hVkK', '.hkk', '.hk.', '..h.'], { h: 'tea.3', K: 'paper.4', k: 'paper.3', V: 'plum.3' });
      c.set(CX + 4, B - 16, 'straw.1'); c.set(CX + 5, B - 17, 'straw.2'); // silk
    } else if (g.stage === 'picked') {
      stamp(c, CX + 2, B - 13, ['.h', 'hh', 'h.'], { h: 'straw.1' }); // empty husk
    } else if (g.k === 3) {
      stamp(c, CX + 2, B - 12, ['.h', 'hh', 'hh'], { h: 'tea.3' }); // young ear
    }
  },
};

export const sesame: CropArt = {
  id: 'sesame', seed: 'paper.4',
  draw({ plant: c }, g) {
    // one straight stem with opposite lance leaves; white bell flowers become upright capsules along the top
    if (g.k === 1) return spear(c, 'leaf', 4, 0);
    const S: LeafStyle = { ramp: 'leaf', steps: [1, 2, 3, 4] };
    const h = g.k === 2 ? 8 : g.k === 3 ? 14 : 18;
    for (let y = B; y > B - h; y--) { c.set(CX, y, 'leaf.3'); }
    for (let i = 2; i < h - 2; i += 3) {
      const len = Math.max(2.5, 5 - i * 0.18);
      leafAt(c, [CX, B - i], deg(-160 + i * 3), len, 2.5, S);
      leafAt(c, [CX + 1, B - i], deg(-20 - i * 3), len, 2.5, S);
    }
    const ripe = g.stage === 'ripe';
    if (g.k >= 3) {
      for (let i = h - 8; i < h; i += 3) {
        for (const side of [-1, 1]) {
          const x = CX + side * 2, y = B - i - 2;
          if (ripe) { c.set(x, y, 'straw.3'); c.set(x, y + 1, 'straw.2'); c.set(x, y + 2, 'wood.2'); c.set(x + side, y + 1, 'straw.1'); }
          else { c.set(x, y, 'paper.4'); c.set(x, y + 1, 'paper.3'); c.set(x + side, y + 1, 'blossom.4'); }
        }
      }
      c.set(CX, B - h - 1, ripe ? 'straw.4' : 'paper.4');
    }
  },
};

/** Trifoliate bean leaf at (x, y) facing `ang`. */
function trifoliate(c: PixelCanvas, x: number, y: number, ang: number, s: number, st: LeafStyle): void {
  for (const d of [-55, 0, 55]) leafAt(c, [x, y], deg(ang + d), d === 0 ? 3.6 * s : 3 * s, 2.6 * s, st);
}

export const soybean: CropArt = {
  id: 'soybean', seed: 'straw.3',
  draw({ plant: c }, g) {
    // bushy trifoliate plant; ripe = leaves turning gold over clusters of fuzzy pods
    if (g.k === 1) return trefoil(c, 'leaf');
    const ripe = g.stage === 'ripe';
    const st: LeafStyle = ripe ? { ramp: 'straw', steps: [1, 2, 3, 4] } : { ramp: 'leaf', steps: [1, 2, 3, 4] };
    const spots: [number, number, number][] = g.k === 2 ? [[0, -6, -90], [-3, -3, -150], [3, -3, -30]]
      : [[-4, -4, -160], [4, -4, -20], [-2, -8, -120], [3, -9, -60], [0, -11, -90]];
    for (const [dx, dy] of spots) curve(c, [CX + 0.5, B], [CX + 0.5 + dx * 0.3, B + dy * 0.6], [CX + 0.5 + dx, B + dy], 'leaf.2');
    for (const [dx, dy, a] of spots) trifoliate(c, CX + 0.5 + dx, B + dy, a, g.k === 2 ? 0.8 : 1, st);
    if (ripe || g.k === 3) {
      for (const [x, y] of [[CX - 3, B - 2], [CX + 2, B - 3], [CX - 1, B - 6], [CX + 4, B - 6]] as const) {
        stamp(c, x, y, ['ab', 'ab', '.c'], ripe ? { a: 'straw.4', b: 'straw.2', c: 'wood.2' } : { a: 'tea.4', b: 'tea.3', c: 'tea.2' });
        c.set(x - 1, y + 1, ripe ? 'paper.3' : 'tea.5'); // fuzz
      }
    }
  },
};

export const broad_bean: CropArt = {
  id: 'broad_bean', seed: 'tea.3',
  draw({ plant: c, front }, g) {
    // square stems that lean a little apart, pairs of grey-green oval leaflets angled up (smaller towards the top),
    // white flowers with a black eye in the axils; ripe = fat glossy pods jutting up and out, clearly greener and
    // brighter than the leaves (fix-polish: was a rigid symmetrical pillar with the pods lost in the foliage)
    if (g.k === 1) return hook(c, 'moss', 0.6);
    const S: LeafStyle = { ramp: 'moss', steps: [2, 3, 4, 5] };
    const ripe = g.stage === 'ripe';
    const stems: [number, number, number][] = g.k === 2 ? [[0, 7, 1]] : g.k === 3 ? [[-1, 11, -2], [1, 13, 2]] : [[-2, 13, -3], [0, 16, 0], [2, 12, 4]];
    const axils: [number, number][] = [];
    stems.forEach(([dx, h, lean], si) => {
      const x = CX + dx;
      const pts = curve(c, [x, B], [x, B - h * 0.5], [x + lean, B - h], (t) => (t < 0.5 ? 'moss.2' : 'moss.3'));
      const n = Math.max(1, Math.floor(h / 3));
      for (let k = 0; k < n; k++) {
        const t = 0.22 + (k / n) * 0.7;
        const [lx, ly] = pts[Math.min(pts.length - 1, Math.round(t * (pts.length - 1)))];
        const side = (k + si) % 2 ? 1 : -1;
        const len = 4.8 - (k / n) * 2;
        leafAt(c, [lx + (side > 0 ? 1 : 0), ly], deg(side > 0 ? -38 + k * 4 : -142 - k * 4), len, len * 0.66, S);
        if (k % 2 === 1) axils.push([Math.round(lx), Math.round(ly)]);
      }
      const [tx, ty] = pts[pts.length - 1];
      leafAt(c, [tx + 0.5, ty + 1], deg(-90 + lean * 6), 2.6, 2, S);
    });
    if ((g.k >= 3 && !ripe) || g.stage === 'picked') axils.slice(0, 4).forEach(([x, y], i) => { front.set(x + (i % 2 ? 1 : -1), y, 'paper.4'); front.set(x + (i % 2 ? 2 : -2), y, 'ink.1'); });
    if (ripe) {
      // pods: thick, a lit edge and a dark belly, tips up and outward
      const pods: [number, number, number][] = [[CX - 4, B - 11, -1], [CX + 4, B - 13, 1], [CX - 3, B - 6, -1], [CX + 4, B - 7, 1]];
      for (const [x, y, dir] of pods) stamp(c, x, y, dir < 0 ? ['.ab', 'abc', 'abc', 'bc.', 'c..'] : ['ba.', 'cba', 'cba', '.cb', '..c'], { a: 'leaf.5', b: 'leaf.4', c: 'leaf.2' });
      front.set(CX - 3, B - 10, 'paper.4'); front.set(CX + 5, B - 12, 'paper.4');
    }
  },
};

export const red_bean: CropArt = {
  id: 'red_bean', seed: 'vermilion.1',
  draw({ plant: c }, g) {
    // a low bush bean; ripe slender pods blush red-brown and hang below the leaves
    if (g.k === 1) return hook(c, 'leaf', 0.8);
    const st: LeafStyle = { ramp: 'leaf', steps: [1, 2, 3, 4] };
    const spots: [number, number, number][] = g.k === 2 ? [[0, -5, -90], [-3, -2, -150]] : g.k === 3 ? [[-3, -4, -150], [3, -4, -30], [0, -8, -90]]
      : [[-4, -4, -160], [4, -5, -20], [-2, -9, -120], [2, -10, -60]];
    for (const [dx, dy] of spots) curve(c, [CX + 0.5, B], [CX + 0.5 + dx * 0.3, B + dy * 0.6], [CX + 0.5 + dx, B + dy], 'leaf.2');
    for (const [dx, dy, a] of spots) trifoliate(c, CX + 0.5 + dx, B + dy, a, 0.95, st);
    if (g.stage === 'ripe') {
      pod(c, CX - 4, B - 5, 6, -1, 2, 'clay', [0, 1, 2], 'vermilion.1');
      pod(c, CX + 1, B - 6, 7, 1, 2, 'clay', [0, 1, 2], 'vermilion.1');
      pod(c, CX + 4, B - 4, 5, 1, 2, 'vermilion', [1, 2, 3]);
      c.set(CX + 2, B - 2, 'paper.4'); // a split pod showing a bean stripe
    } else if (g.k === 3 || g.stage === 'picked') {
      c.set(CX - 2, B - 6, 'blossom.4'); c.set(CX + 3, B - 7, 'blossom.4'); c.set(CX + 3, B - 6, 'blossom.2');
    }
  },
};

void tube;
