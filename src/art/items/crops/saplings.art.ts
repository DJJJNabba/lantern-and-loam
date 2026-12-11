/** Saplings: young trees with burlap root balls, each showing a hint of its species (leaf shape, bark, graft). */
import { Mask, contactLine, type PixelCanvas } from '@/art/kit';
import { blob, dots, drawn, leaf, rootBall, serrate, taper } from './shared';

/** Trunk from the root ball (8, 9) up to (x, y). */
function trunk(c: PixelCanvas, x = 8, y = 3, thick = false): void {
  c.line(8, 9, x, y, 'wood.2');
  if (thick) c.line(9, 9, x + 1, y + 2, 'wood.1');
}

/** Mist Plum Sapling: a whip-thin stem, small oval leaves, and the label tag on its string. */
function plumSapling(c: PixelCanvas): void {
  trunk(c, 8, 2);
  leaf(c, 8, 4, 4, 2, 2.4); leaf(c, 8, 3, 11.5, 1.5, 2.4); leaf(c, 8, 6, 12, 6, 2.2, 'leaf', [0, 1, 2, 3]); leaf(c, 8, 6, 4.5, 6.5, 2.2);
  // tag
  dots(c, [[9, 7, 'straw.2'], [10, 8, 'straw.2'], [11, 8, 'paper.4'], [12, 8, 'paper.3'], [11, 9, 'paper.3'], [12, 9, 'paper.2'], [13, 9, 'paper.2']]);
  rootBall(c);
}

/** White Mulberry Sapling: big glossy lobed leaves. */
function mulberrySapling(c: PixelCanvas): void {
  trunk(c, 8, 4);
  for (const [x, y, r] of [[4.6, 4, 3.2], [11.4, 4.6, 3]] as const) {
    const m = blob(c, x, y, r, r * 0.9, ['leaf.1', 'leaf.2', 'leaf.3', 'leaf.4', 'leaf.5']);
    // lobes: a notch on the outer side
    c.set(Math.round(x + (x < 8 ? -r : r) * 0.7), Math.round(y + 1), 0); void m;
  }
  blob(c, 8, 2.4, 2.2, 1.8, 'leaf');
  rootBall(c);
}

/** Hill Pear Sapling: a straight-backed stem with upright oval leaves and a wrapped graft knot near the base. */
function pearSapling(c: PixelCanvas): void {
  c.line(8, 9, 8, 1, 'wood.2'); c.line(7, 8, 7, 3, 'wood.3');
  leaf(c, 8, 4, 4, 1.5, 2.6); leaf(c, 8, 3, 12, 1.5, 2.6); leaf(c, 8, 6, 12, 5, 2.4, 'leaf', [0, 1, 2, 3]);
  // graft wrap
  dots(c, [[6, 7, 'straw.3'], [7, 7, 'straw.3'], [8, 7, 'straw.2'], [9, 7, 'straw.1'], [7, 6, 'straw.2'], [8, 6, 'straw.1']]);
  rootBall(c);
}

/** Persimmon Sapling: leathery leaves already flushing lantern-orange at the edges. */
function persimmonSapling(c: PixelCanvas): void {
  trunk(c, 8, 3, true);
  for (const [ax, ay, bx, by, w] of [[8, 5, 3, 3, 3.6], [8, 4, 13, 2.5, 3.6], [9, 6, 13.5, 7.5, 3]] as const) {
    const m = leaf(c, ax, ay, bx, by, w, 'leaf', [0, 1, 2, 3]);
    m.each((x, y) => { if (!m.has(x, y - 1) || !m.has(x + 1, y)) c.set(x, y, (x + y) % 2 ? 'autumn.3' : 'autumn.4'); });
  }
  rootBall(c);
}

/** Sweet Chestnut Sapling: a sturdy stem with long saw-toothed leaves. */
function chestnutSapling(c: PixelCanvas): void {
  trunk(c, 8, 3, true);
  const a = leaf(c, 8, 5, 1.5, 2.5, 2.8);
  const b = leaf(c, 8, 4, 14.5, 2, 2.8);
  const m = leaf(c, 8, 4, 8.5, 0.8, 2.4, 'leaf', [2, 3, 4, 5]);
  serrate(c, a, 2); serrate(c, b, 2, 1);
  contactLine(c, m, a.union(b), -1);
  rootBall(c);
}

/** Sunfruit Sapling: a thorny little citrus with glossy dark evergreen leaves. */
function sunfruitSapling(c: PixelCanvas): void {
  trunk(c, 8, 3);
  for (const [ax, ay, bx, by] of [[8, 5, 4, 3], [8, 4, 12, 2], [8, 7, 12.5, 6.5], [8, 7, 3.5, 7]] as const) leaf(c, ax, ay, bx, by, 2.8, 'cedar', [1, 2, 3, 4]);
  // thorns + a glossy highlight
  dots(c, [[7, 6, 'paper.3'], [9, 5, 'paper.3'], [9, 8, 'paper.3'], [5, 3, 'cedar.4'], [11, 2, 'cedar.4'], [8, 2, 'straw.4']]);
  rootBall(c);
}

// bamboo_rhizome is drawn by src/art/items/wild/trees.art.ts (duplicate removed by art-direction).
export default [
  drawn('plum_sapling', plumSapling),
  drawn('mulberry_sapling', mulberrySapling),
  drawn('hill_pear_sapling', pearSapling),
  drawn('persimmon_sapling', persimmonSapling),
  drawn('sweet_chestnut_sapling', chestnutSapling),
  drawn('sunfruit_sapling', sunfruitSapling),
];
