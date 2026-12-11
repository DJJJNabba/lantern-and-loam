/** Fruiting field crops: chili, eggplant, cloudmelon, squash, jasmine. */
import { Mask, glint, type PixelCanvas } from '@/art/kit';
import { CX, GY, curve, fruit, fruitMask, leafAt, pod, stamp, type LeafStyle } from '../lib/draw';
import { dicot } from '../lib/seedlings';
import type { CropArt } from '../lib/sheet';

const B = GY - 1;
const deg = (d: number): number => (d * Math.PI) / 180;

/** Branching bushy plant: stalks from base to each spot, a leaf at each spot. spots = [dx, dy, angleDeg, len, w]. */
function bush(c: PixelCanvas, spots: ReadonlyArray<readonly [number, number, number, number, number]>, st: LeafStyle, stemCol = 'leaf.2'): void {
  for (const [dx, dy] of spots) curve(c, [CX + 0.5, B], [CX + 0.5 + dx * 0.25, B + dy * 0.6], [CX + 0.5 + dx, B + dy], stemCol);
  const order = [...spots].sort((a, b) => a[1] - b[1]);
  for (const [dx, dy, a, len, w] of order) leafAt(c, [CX + 0.5 + dx, B + dy], deg(a), len, w, st);
}

export const chili: CropArt = {
  id: 'chili', seed: 'straw.4',
  draw({ plant: c }, g) {
    // compact dark bush of pointed leaves; ripe = slender scarlet peppers hanging on green caps
    if (g.k === 1) return dicot(c, 'leaf');
    const st: LeafStyle = { ramp: 'leaf', steps: [0, 1, 2, 3], vein: true };
    const full: [number, number, number, number, number][] = [[-3, -4, -160, 4, 2.5], [3, -4, -20, 4, 2.5], [-2, -8, -130, 4.5, 2.6], [2, -9, -50, 4.5, 2.6], [0, -11, -95, 4, 2.4], [-4, -7, -175, 3.5, 2.2], [4, -7, -5, 3.5, 2.2]];
    bush(c, g.k === 2 ? full.slice(0, 3) : full, st, 'leaf.1');
    if (g.k === 3 || g.stage === 'picked') {
      for (const [x, y] of [[CX - 2, B - 6], [CX + 4, B - 9], [CX + 1, B - 3]] as const) { c.set(x, y, 'paper.4'); c.set(x, y + 1, 'paper.2'); }
      if (g.stage === 'picked') { pod(c, CX + 3, B - 5, 3, 0, 1, 'tea', [2, 3, 4]); }
    }
    if (g.stage === 'ripe') {
      for (const [x, y, len, bend] of [[CX - 3, B - 6, 5, -1], [CX + 3, B - 7, 6, 1], [CX, B - 3, 4, 1], [CX + 5, B - 3, 4, 0]] as const) {
        c.set(x, y - 1, 'leaf.3');
        pod(c, x, y, len, bend, 2, 'vermilion', [1, 2, 4], 'vermilion.1');
      }
    }
  },
};

export const eggplant: CropArt = {
  id: 'eggplant', seed: 'straw.3',
  draw({ plant: c }, g) {
    // big soft leaves on purple-flushed stems; lilac star flowers; long glossy dusk-purple fruit under green caps
    if (g.k === 1) { dicot(c, 'leaf', true); c.set(CX, B, 'plum.2'); return; }
    const st: LeafStyle = { ramp: 'leaf', steps: [1, 2, 3, 4], vein: true };
    const spots: [number, number, number, number, number][] = [[-3, -5, -165, 5, 4], [3, -5, -15, 5, 4], [-1, -10, -120, 5, 4], [2, -11, -60, 5, 4], [0, -13, -92, 3.5, 3]];
    bush(c, g.k === 2 ? spots.slice(0, 2) : spots, st, 'leaf.1');
    c.set(CX, B, 'plum.2'); c.set(CX + 1, B, 'plum.1');
    if (g.k === 3 || g.stage === 'picked') {
      stamp(c, CX + 2, B - 8, ['.a.', 'aba', '.a.'], { a: 'plum.4', b: 'straw.4' });
      stamp(c, CX - 3, B - 4, ['.a.', 'aba', '.a.'], { a: 'plum.3', b: 'straw.4' });
    }
    if (g.stage === 'ripe') {
      for (const [x, y, len] of [[CX + 2, B - 7, 8], [CX - 3, B - 5, 6]] as const) {
        const m = new Mask(16, 32);
        for (let i = 0; i < len; i++) { const w = i < 2 ? 1 : i < len - 1 ? 1.6 : 1.1; m.addEllipse(x + 0.5 + i * 0.12, y + i + 0.5, w, 0.8); }
        fruitMask(c, m, { ramp: 'plum', from: 0, to: 3, bias: 0 });
        glint(c, x, y + 2, 'plum.4');
        c.set(x, y, 'leaf.3'); c.set(x + 1, y, 'leaf.2'); c.set(x - 1, y, 'leaf.2'); c.set(x, y - 1, 'leaf.2');
      }
    }
  },
};

export const cloudmelon: CropArt = {
  id: 'cloudmelon', seed: 'paper.4', heap: 3,
  draw({ plant: c, front }, g) {
    // sprawling vine of broad lobed leaves; ripe = a big round melon with a netted grey-white rind resting in front
    if (g.k === 1) return dicot(c, 'leaf', true);
    const st: LeafStyle = { ramp: 'leaf', steps: [1, 2, 3, 4], vein: true };
    const n = g.k === 2 ? 3 : 5;
    const spots: [number, number, number, number, number][] = [[-4, -3, -170, 5, 5], [4, -2, -10, 5, 5], [0, -6, -90, 5, 5], [-5, -8, -130, 4.5, 4.5], [5, -8, -50, 4.5, 4.5]];
    bush(c, spots.slice(0, n), st, 'leaf.2');
    if (g.k === 3) { fruit(c, CX + 2, B, 2, 1.8, { ramp: 'mist', from: 0, to: 3 }); return; }
    if (g.stage === 'ripe') {
      const m = fruit(front, CX + 0.5, B - 2.5, 6.2, 5, { ramp: 'mist', from: 0, to: 4, glint: false, bias: -0.05 });
      // netting: a lattice of darker lines on the rind
      m.each((x, y) => { if (((x + y) % 4 === 0 || ((x - y) % 4 + 4) % 4 === 0) && (x + y) % 2 === 0) { const v = front.get(x, y); if (v) front.set(x, y, x < CX + 1 && y < B - 2 ? 'mist.2' : 'mist.1'); } });
      front.set(CX - 2, B - 5, 'snow.3'); front.set(CX - 3, B - 4, 'snow.2');
      front.set(CX + 1, B - 7, 'wood.2'); front.set(CX + 2, B - 8, 'leaf.2'); // stem
      for (let x = CX - 4; x <= CX + 5; x++) if (front.get(x, B + 2) && !front.get(x, B + 3)) front.set(x, B + 3, 'ink.1');
      // outline the melon so it stands out from the leaves behind
      const edge = m.grow(1).subtract(m);
      edge.each((x, y) => front.set(x, y, 'stone.0'));
    }
  },
};

export const squash: CropArt = {
  id: 'squash', seed: 'straw.4', heap: 3,
  draw({ plant: c, front }, g) {
    // great rough lobed leaves on a trailing vine; ripe = a squat ribbed dark-green squash with a woody stem
    if (g.k === 1) return dicot(c, 'leaf', true);
    const st: LeafStyle = { ramp: 'leaf', steps: [0, 1, 2, 3], vein: true };
    const spots: [number, number, number, number, number][] = [[-4, -2, -175, 5.5, 5.5], [4, -3, -5, 5.5, 5.5], [-1, -7, -110, 6, 6], [3, -9, -70, 5, 5]];
    bush(c, spots.slice(0, g.k === 2 ? 2 : 4), st, 'leaf.1');
    if (g.k === 3) stamp(c, CX - 1, B - 4, ['.ab.', 'abbc', '.cc.'], { a: 'straw.4', b: 'straw.3', c: 'straw.2' }); // big yellow flower
    if (g.stage === 'ripe') {
      const m = fruit(front, CX + 0.5, B - 2, 6, 4, { ramp: 'cedar', from: 0, to: 4, glint: false, bias: 0.05 });
      // ribs
      for (const rx of [-3, 0, 3]) for (let y = B - 5; y <= B + 1; y++) if (m.has(CX + rx, y)) front.set(CX + rx + (y > B - 1 ? (rx > 0 ? 1 : rx < 0 ? -1 : 0) : 0), y, 'cedar.1');
      front.set(CX - 3, B - 4, 'cedar.4'); front.set(CX - 2, B - 5, 'autumn.4'); front.set(CX + 2, B, 'autumn.3'); // orange flecks
      stamp(front, CX, B - 8, ['.b', 'ab', 'a.'], { a: 'wood.3', b: 'wood.2' });
      const edge = m.grow(1).subtract(m);
      edge.each((x, y) => { if (!front.get(x, y)) front.set(x, y, 'cedar.0'); });
    }
  },
};

export const jasmine: CropArt = {
  id: 'jasmine', seed: 'leaf.2',
  draw({ plant: c, front }, g) {
    // a twiggy little shrub of small glossy leaves; ripe = sprays of white star-flowers that open after dark
    if (g.k === 1) return dicot(c, 'leaf');
    const st: LeafStyle = { ramp: 'leaf', steps: [0, 1, 2, 3] };
    const twigs: [number, number][] = [[-5, -6], [5, -6], [-3, -11], [3, -12], [0, -14]];
    const n = g.k === 2 ? 2 : g.k === 3 ? 4 : 5;
    for (const [dx, dy] of twigs.slice(0, n)) {
      const pts = curve(c, [CX + 0.5, B], [CX + 0.5 + dx * 0.2, B + dy * 0.7], [CX + 0.5 + dx, B + dy], 'wood.2');
      pts.forEach(([x, y], i) => { if (i > 1 && i % 3 === 0) { leafAt(c, [x, y], deg(dx < 0 ? -150 : -30), 2.6, 1.8, st); leafAt(c, [x + 1, y], deg(dx < 0 ? -40 : -140), 2.2, 1.6, st); } });
    }
    if (g.stage === 'ripe') {
      const R = g.R;
      for (const [dx, dy] of twigs) {
        const x = CX + dx, y = B + dy;
        front.set(x, y - 1, 'paper.4'); front.set(x - 1, y, 'paper.4'); front.set(x + 1, y, 'paper.3'); front.set(x, y + 1, 'paper.2'); front.set(x, y, 'straw.4');
        if (R.chance(0.6)) { front.set(x + 2, y + 2, 'paper.4'); front.set(x + 3, y + 2, 'paper.3'); }
      }
    } else if (g.stage === 'picked' || g.k === 3) {
      for (const [dx, dy] of twigs.slice(0, n)) { c.set(CX + dx, B + dy - 1, 'tea.5'); c.set(CX + dx, B + dy, 'tea.4'); }
    }
  },
};
