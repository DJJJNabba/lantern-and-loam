/** Field crops: grain sheaves, paddy rice, corn, and the fruiting vegetables (peppers, gourds, melons). */
import { Mask, glint, shadeBlob, type Ink, type PixelCanvas } from '@/art/kit';
import { blob, dots, drawn, leaf, px, recolor, serrate, sheaf, taper } from './shared';

/** A drooping head of grains from a tip: `dir` = -1 droops left, +1 right. */
function droop(c: PixelCanvas, x: number, y: number, dir: number, inks: readonly [Ink, Ink, Ink], len = 5): void {
  const path: [number, number][] = [[0, 0], [dir, 0], [dir, 1], [2 * dir, 1], [2 * dir, 2], [2 * dir, 3], [3 * dir, 3], [3 * dir, 4]].slice(0, len + 3) as [number, number][];
  path.forEach(([dx, dy], k) => c.set(x + dx, y + dy, k % 2 ? inks[1] : inks[2]));
  // grain bumps on the outer side
  path.forEach(([dx, dy], k) => { if (k % 2 === 0 && k > 1) c.set(x + dx + dir, y + dy, inks[0]); });
}

/** Terrace Rice: a tied sheaf of golden drooping heads. */
function rice(c: PixelCanvas): void {
  sheaf(c, {
    tips: [[4, 2], [6, 1], [9, 1], [11, 2]], tie: [7, 10], band: ['vermilion.2', 'vermilion.1'], stalk: ['straw.1', 'straw.2'],
    head: (cv, x, y, i) => droop(cv, x, y, i < 2 ? -1 : 1, ['straw.2', 'straw.3', 'straw.4'], 6),
  });
}

/** Ink Rice: shorter, upright panicles of near-black violet grains on straw stalks. */
function blackRice(c: PixelCanvas): void {
  sheaf(c, {
    tips: [[4, 4], [7, 2], [10, 3], [13, 5]], tie: [7, 10], band: ['plum.3', 'plum.2'], stalk: ['straw.1', 'straw.2'],
    head: (cv, x, y, i) => {
      const d = i < 2 ? -1 : 1;
      for (const [dx, dy, k] of [[0, 0, 2], [0, -1, 1], [d, 0, 1], [d, 1, 0], [0, 1, 2], [-d, -1, 2], [d, -1, 2], [0, -2, 2], [2 * d, 1, 1]] as const)
        cv.set(x + dx, y + dy, (['indigo.1', 'plum.1', 'plum.2'] as const)[k]);
      cv.set(x - d, y - 1, 'plum.3');
    },
  });
}

/** Buckwheat: red-stemmed sprigs topped with clusters of dark three-cornered grains. */
function buckwheat(c: PixelCanvas): void {
  sheaf(c, {
    tips: [[3, 4], [6, 2], [10, 2], [13, 4]], tie: [7, 10], band: ['straw.3', 'straw.2'], stalk: ['vermilion.1', 'clay.2'],
    head: (cv, x, y) => {
      for (const [dx, dy, k] of [[-1, 0, 1], [0, -1, 2], [1, 0, 1], [0, 0, 0], [-1, 1, 0], [1, 1, 1], [0, 1, 2], [-1, -1, 2], [1, -1, 1]] as const)
        cv.set(x + dx, y + dy, (['earth.0', 'earth.1', 'earth.3'] as const)[k]);
      cv.set(x, y - 1, 'blossom.4');
    },
  });
}

/** Foxtail Millet: one heavy, bristled seedhead nodding on its stalk, with a leaf. */
function millet(c: PixelCanvas): void {
  c.line(3, 14, 6, 6, 'bamboo.2'); c.line(6, 6, 8, 3, 'bamboo.1');
  leaf(c, 4, 11, 1.5, 4, 2.4, 'bamboo', [0, 1, 2, 3]);
  // the head: overlapping discs along a drooping curve
  const m = new Mask(16, 16);
  for (let t = 0; t <= 1.001; t += 0.1) {
    const x = 8 + 5 * t, y = 3 + 9 * t * t + 1.5 * t, r = 2.6 - 0.9 * t;
    m.addEllipse(x, y, r, r);
  }
  shadeBlob(c, m, { ramp: ['straw.1', 'straw.2', 'straw.3', 'straw.4'], ambient: 0.3 });
  // granular texture: a diagonal lattice of darker seeds
  recolor(c, m, { 'straw.4': 'straw.3', 'straw.3': 'straw.2', 'straw.2': 'straw.1' }, (x, y) => (x + 2 * y) % 4 === 0);
  // bristles only along the outer (upper-right) curve, so the silhouette stays a clean nodding foxtail
  m.grow(1).subtract(m).each((x, y) => { if ((m.has(x - 1, y) || m.has(x, y + 1)) && !m.has(x, y - 1) && (x * 7 + y * 3) % 3 === 0) c.set(x, y, 'straw.4'); });
}

/** Tassel Corn: an upright ear of cream and violet kernels in rows, husk peeled back, silk at the tip. */
const corn = px('corn', { w: 'straw.4', v: 'straw.3', u: 'straw.2', p: 'plum.3', q: 'plum.2', r: 'plum.1', g: 'bamboo.0', h: 'bamboo.1', i: 'bamboo.2', j: 'bamboo.3', s: 'wood.4', t: 'wood.3' }, `
  ................
  .......ts.......
  ......tsst......
  ......wvpv......
  .....wpvwqu.....
  ..j..pwvpvr..i..
  ..ji.wvqwvu.ih..
  ..ij.wpwvqr.ih..
  ...ijqwvpvuhh...
  ...ijjwqwrhhg...
  ....ijjwvhhg....
  ....hijjihhg....
  .....hiihhg.....
  ......hhhg......
  .......gg.......
  ................
`);

/** Ember Pepper: two thin curved red peppers with green caps. */
function chili(c: PixelCanvas): void {
  const red = ['vermilion.0', 'vermilion.1', 'vermilion.2', 'vermilion.3', 'vermilion.4'] as const;
  const dark = ['vermilion.0', 'vermilion.0', 'vermilion.1', 'vermilion.2'] as const;
  // back pepper
  taper(c, 10, 3.5, 12.4, 8, 1.15, 1.1, dark); taper(c, 12.4, 8, 12.6, 11.5, 1.1, 0.8, dark); taper(c, 12.6, 11.5, 11, 13.8, 0.8, 0.3, dark);
  dots(c, [[9, 3, 'leaf.2'], [10, 2, 'leaf.3'], [11, 2, 'leaf.2'], [10, 1, 'leaf.1']]);
  // front pepper
  taper(c, 4.5, 4.2, 5.2, 8.5, 1.45, 1.35, red); taper(c, 5.2, 8.5, 7.2, 11.8, 1.35, 0.95, red); taper(c, 7.2, 11.8, 9.8, 14, 0.95, 0.3, red);
  dots(c, [[3, 3, 'leaf.2'], [4, 3, 'leaf.3'], [5, 3, 'leaf.2'], [6, 3, 'leaf.1'], [4, 2, 'leaf.3'], [3, 1, 'leaf.2']]);
  glint(c, 4, 5, 'vermilion.4');
}

/** Dusk Eggplant: long glossy violet fruit with a starry green calyx. */
function eggplant(c: PixelCanvas): void {
  const ramp = ['indigo.1', 'plum.1', 'plum.2', 'plum.3', 'plum.4'] as const;
  taper(c, 5, 5, 9.6, 10.6, 2.2, 3.6, ramp);
  dots(c, [[3, 3, 'leaf.2'], [4, 3, 'leaf.3'], [5, 3, 'leaf.3'], [6, 4, 'leaf.2'], [3, 4, 'leaf.2'], [4, 5, 'leaf.1'], [6, 3, 'leaf.2'], [7, 4, 'leaf.1'],
    [3, 5, 'leaf.1'], [2, 2, 'wood.3'], [1, 1, 'wood.2']]);
  glint(c, 6, 7, 'plum.4');
  glint(c, 7, 8, 'blossom.4');
}

/** Knotted Cucumber: a long dark-green fruit studded with pale knots, a dried flower at the tip. */
function cucumber(c: PixelCanvas): void {
  const m = taper(c, 3, 12.6, 12, 3.6, 2.5, 2.3, ['leaf.0', 'leaf.1', 'leaf.2', 'leaf.3']);
  serrate(c, m, 3, 1);
  for (const [x, y] of [[5, 10], [7, 9], [9, 6], [6, 12], [10, 8], [11, 5], [8, 11], [4, 12]] as const) if (m.has(x, y)) c.set(x, y, 'leaf.4');
  dots(c, [[13, 2, 'straw.3'], [14, 1, 'straw.4'], [14, 3, 'straw.2'], [2, 14, 'leaf.2'], [1, 14, 'leaf.1']]);
}

/** Bottle Gourd: a pale green gourd pinched at the waist, stem and tendril. */
function bottleGourd(c: PixelCanvas): void {
  const ramp = ['tea.2', 'tea.3', 'tea.4', 'tea.5'] as const;
  const m = new Mask(16, 16).addEllipse(8, 11.2, 4.8, 3.5).addEllipse(8, 4.8, 2.4, 2.5).addRect(7, 6, 2, 3);
  shadeBlob(c, m, { ramp, ambient: 0.25 });
  dots(c, [[8, 2, 'wood.3'], [8, 1, 'wood.2'], [9, 1, 'leaf.2'], [10, 1, 'leaf.3'], [11, 2, 'leaf.2']]);
  glint(c, 5, 9, 'mist.4');
  glint(c, 7, 4, 'mist.4');
}

/** Hearth Squash: a squat, deeply ribbed dark-green squash with pale stripes and a thick stem. */
function squash(c: PixelCanvas): void {
  const m = blob(c, 8, 9.4, 6.4, 4.6, ['cedar.0', 'cedar.1', 'cedar.2', 'cedar.3', 'cedar.4'], { flat: 0.4 });
  // ribs and stripes
  for (const x0 of [5, 8, 11]) for (let y = 5; y <= 14; y++) { const x = x0 + Math.round((x0 - 8) * (y - 9.5) * (y - 9.5) / -60); if (m.has(x, y)) c.set(x, y, 'cedar.0'); if (m.has(x - 1, y) && (y & 1)) c.set(x - 1, y, 'tea.4'); }
  dots(c, [[7, 3, 'wood.3'], [8, 3, 'wood.2'], [7, 4, 'wood.4'], [8, 4, 'wood.2'], [8, 2, 'wood.3'], [9, 2, 'wood.2']]);
  glint(c, 4, 7, 'tea.5');
}

/** Lantern Gourd: a round ribbed gourd whose thin skin glows gold from within; dark stem, curled tendril. */
function lanternGourd(c: PixelCanvas): void {
  const m = blob(c, 8, 9.4, 5.4, 5, ['amber.0', 'amber.1', 'amber.2', 'amber.3', 'amber.4'], { ambient: 0.35 });
  // paper-lantern ribs
  for (const y of [7, 10, 12]) for (let x = 2; x <= 14; x++) if (m.has(x, y) && m.has(x - 1, y) && m.has(x + 1, y)) c.set(x, y, x < 7 ? 'amber.2' : 'amber.1');
  for (let x = 6; x <= 10; x++) { c.set(x, 4, 'wood.2'); c.set(x, 14, 'wood.1'); }
  c.set(6, 4, 'wood.3'); c.set(7, 4, 'wood.3');
  dots(c, [[8, 3, 'wood.1'], [8, 2, 'wood.2'], [9, 2, 'wood.2'], [10, 2, 'leaf.2'], [11, 3, 'leaf.2'], [12, 2, 'leaf.3'], [11, 1, 'leaf.2']]);
  glint(c, 5, 7, 'amber.4');
}

/** Cloudmelon: a big netted grey-white melon with a cut wedge of pale green flesh. */
function cloudmelon(c: PixelCanvas): void {
  const m = blob(c, 7.2, 8, 6, 5.6, ['mist.0', 'mist.1', 'mist.2', 'mist.3', 'mist.4'], { ambient: 0.3 });
  m.each((x, y) => { if ((x + y) % 4 === 0 || (x - y + 16) % 4 === 0) if (c.get(x, y) !== 0) c.set(x, y, (x + y) % 8 === 0 ? 'stone.3' : 'mist.0'); });
  dots(c, [[7, 2, 'leaf.2'], [8, 2, 'leaf.3'], [6, 1, 'wood.2']]);
  // wedge
  const w = new Mask(16, 16).addPolygon([[8.5, 10], [14.5, 9], [13.6, 14.6]]);
  w.each((x, y) => c.set(x, y, 'tea.5'));
  w.edge().each((x, y) => c.set(x, y, y >= 13 || x >= 14 ? 'mist.1' : 'tea.4'));
  dots(c, [[12, 11, 'paper.3'], [11, 12, 'paper.3'], [13, 12, 'tea.4'], [10, 10, 'tea.5']]);
}

/** Pearl Rice: a wooden measuring box heaped with short, chalk-white, pearly grains. */
const stickyRice = px('sticky_rice', { a: 'wood.1', b: 'wood.2', c: 'wood.3', d: 'wood.4', e: 'wood.5', w: 'paper.4', v: 'paper.3', u: 'paper.2', x: 'white', r: 'vermilion.2', s: 'vermilion.3' }, `
  ................
  ................
  .......wv.......
  .....wxvwvu.....
  ....wvwwvwvu....
  ...wwvwxvwvuu...
  ..cwvwwvwvwvuub.
  ..eeeeeeeeeeedb.
  ..dcccccccccccb.
  ..dccccrrcccccb.
  ..dcccrsrcccccb.
  ..dccccrrcccccb.
  ..dcccccccccccb.
  ..bbbbbbbbbbbba.
  ................
  ................
`);

export default [
  stickyRice,
  drawn('rice', rice),
  drawn('black_rice', blackRice),
  drawn('buckwheat', buckwheat),
  drawn('millet', millet),
  corn,
  drawn('chili', chili),
  drawn('eggplant', eggplant),
  drawn('cucumber', cucumber),
  drawn('bottle_gourd', bottleGourd),
  drawn('squash', squash),
  drawn('lantern_gourd', lanternGourd),
  drawn('cloudmelon', cloudmelon),
];
