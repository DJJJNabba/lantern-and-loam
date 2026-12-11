/**
 * Fertilizers and animal feed.
 * Fertilizer colour code by effect: QUALITY = burlap sacks of loam with a tier tag (copper / silver / spirit);
 * SPEED = corked tonic bottles (green-brown, then bright green with a red seal); RETAIN = moss cushions beaded with
 * water; MIST = a cloudy white bottle breathing mist. Feeds are bundles, sacks, scoops and dishes.
 */
import { Mask, contactLine, glint, shadeBlob, type Ink, type PixelCanvas } from '@/art/kit';
import { blob, bottle, dots, drawn, leaf, sack, serrate } from './shared';

const BURLAP = ['cloth.1', 'cloth.2', 'cloth.3', 'cloth.4'] as const;

/** Loam sack: an open burlap sack of soil with a tier-coloured label patch. */
function loamSack(c: PixelCanvas, o: { soil: readonly [Ink, Ink, Ink]; tag: readonly [Ink, Ink]; flecks?: Ink; sackInks?: readonly [Ink, Ink, Ink, Ink] }): void {
  sack(c, o.sackInks ?? BURLAP, o.soil, o.tag);
  if (o.flecks) dots(c, [[6, 3, o.flecks], [9, 4, o.flecks], [5, 4, o.flecks]]);
}

/** Moss cushion beaded with water: `thick` piles it higher and lets it drip. */
function mossCushion(c: PixelCanvas, thick: boolean): void {
  const m = thick
    ? new Mask(16, 16).addEllipse(8, 9.6, 6.4, 4.4).addEllipse(5.5, 7, 3, 2.6).addEllipse(10.5, 6.6, 3, 2.6)
    : new Mask(16, 16).addEllipse(8, 10.4, 6.4, 3.4).addEllipse(6, 8.4, 3, 2).addEllipse(10.4, 8.6, 2.8, 2);
  shadeBlob(c, m, { ramp: thick ? ['moss.0', 'moss.1', 'moss.2', 'moss.3', 'moss.4'] : ['moss.1', 'moss.2', 'moss.3', 'moss.4', 'moss.5'], ambient: 0.3 });
  serrate(c, m, 2, 0, (_x, y) => y < 10);
  // tufty texture
  m.each((x, y) => { if ((x * 3 + y * 5) % 7 === 0 && c.get(x, y)) c.set(x, y, thick ? 'moss.3' : 'moss.4'); });
  // droplets
  for (const [x, y] of (thick ? [[5, 6], [10, 5], [8, 9], [12, 9]] : [[6, 8], [10, 8], [8, 11]]) as Array<[number, number]>) { c.set(x, y, 'water.4'); c.set(x, y - 1, 'water.5'); }
  if (thick) dots(c, [[7, 14, 'water.3'], [7, 15, 'water.4'], [11, 14, 'water.3']]);
}

/** Tonic bottle with bubbles rising in the liquid. */
function tonic(c: PixelCanvas, inks: readonly [Ink, Ink, Ink, Ink], bubbles: Ink, seal?: Ink): void {
  bottle(c, inks);
  dots(c, [[6, 9, bubbles], [8, 7, bubbles], [9, 11, bubbles], [7, 12, bubbles], [10, 8, bubbles]]);
  glint(c, 5, 8, 'white');
  if (seal) dots(c, [[6, 4, seal], [7, 4, seal], [8, 4, seal], [9, 4, seal], [7, 5, seal]]);
}

/** Hay: a pressed bale of dried meadow grass bound with twine, stray stalks poking out. */
function hay(c: PixelCanvas): void {
  // top face
  new Mask(16, 16).addPolygon([[1.5, 6], [4, 3], [14.5, 3], [12, 6]]).each((x, y) => c.set(x, y, (x + y) % 3 ? 'straw.4' : 'straw.3'));
  // front face
  c.rect(1, 6, 11, 8, 'straw.2');
  for (let y = 7; y <= 13; y += 2) for (let x = 1; x <= 11; x++) if ((x + y) % 4 === 0) c.set(x, y, 'straw.1');
  c.hline(1, 11, 13, 'straw.1');
  // side face
  new Mask(16, 16).addPolygon([[12, 6], [14.5, 3], [14.5, 11], [12, 14]]).each((x, y) => c.set(x, y, (y & 1) ? 'straw.1' : 'straw.2'));
  // twine
  for (const x of [4, 8]) { c.vline(x, 6, 13, 'wood.2'); c.set(x + 1, 4, 'wood.3'); c.set(x + 2, 3, 'wood.3'); }
  dots(c, [[3, 2, 'straw.3'], [2, 1, 'straw.4'], [11, 1, 'straw.3'], [0, 9, 'straw.3'], [15, 8, 'straw.2']]);
}

/** Grain Mash: a wooden scoop of cracked millet and bran. */
function grainMash(c: PixelCanvas): void {
  // handle
  c.line(10, 11, 14, 14, 'wood.2'); c.line(11, 11, 15, 14, 'wood.3');
  const bowl = new Mask(16, 16).addEllipse(7, 9.4, 5.8, 4).intersect(Mask.rect(16, 16, 0, 8, 16, 8));
  shadeBlob(c, bowl, { ramp: ['wood.1', 'wood.2', 'wood.3', 'wood.4'], ambient: 0.3 });
  // heap of mash
  const heap = Mask.ellipse(16, 16, 7, 7.4, 5.2, 3);
  heap.each((x, y) => {
    const k = (x * 7 + y * 3) % 5;
    c.set(x, y, k === 0 ? 'earth.3' : k === 1 ? 'straw.4' : k === 2 ? 'straw.2' : x < 7 ? 'straw.3' : 'straw.2');
  });
  c.hline(2, 12, 9, 'wood.4');
}

/** Mulberry Leaves: a tied bundle of big, glossy, lobed leaves. */
function mulberryLeaves(c: PixelCanvas): void {
  const a = leaf(c, 7, 12, 1.8, 4, 6, 'leaf', [1, 2, 3, 4]);
  const b = leaf(c, 9, 12, 14.2, 4.5, 5.6, 'leaf', [0, 1, 2, 3]);
  const m = leaf(c, 8, 12, 8, 1.2, 6.4, 'leaf', [1, 2, 3, 4]);
  contactLine(c, m, a.union(b), -2);
  serrate(c, a, 4); serrate(c, b, 4, 1); serrate(c, m, 4, 2);
  dots(c, [[6, 4, 'leaf.5'], [3, 7, 'leaf.4']]);
  c.line(8, 12, 8, 14, 'leaf.1'); c.set(7, 14, 'leaf.1'); c.set(9, 14, 'leaf.1');
  c.hline(7, 9, 12, 'straw.2'); c.set(9, 12, 'straw.1');
}

/** Koi Pellets: a little blue-glazed dish heaped with bobbing red pellets. */
function koiPellets(c: PixelCanvas): void {
  const dish = blob(c, 8, 10.6, 6.6, 3.4, ['indigo.2', 'indigo.3', 'sky.0', 'sky.1', 'sky.2'], { flat: 0.6 });
  void dish;
  for (const [x, y] of [[5, 8], [7, 7], [9, 7], [11, 8], [6, 9], [8, 9], [10, 9], [8, 6], [4, 10], [12, 10]] as const) {
    c.set(x, y, 'vermilion.2'); c.set(x, y - 1, 'vermilion.3');
  }
  dots(c, [[7, 6, 'vermilion.4'], [10, 9, 'vermilion.1'], [12, 9, 'vermilion.1']]);
  c.hline(3, 12, 13, 'indigo.1');
}

/** Bee Syrup: a shallow lidded jar of thin golden syrup, one bee on the rim. */
function beeSyrup(c: PixelCanvas): void {
  const jar = new Mask(16, 16).addEllipse(7.4, 10.4, 6, 3.6).addRect(2, 7, 11, 3);
  shadeBlob(c, jar, { ramp: ['clay.1', 'clay.2', 'clay.3', 'paper.3'], ambient: 0.3 });
  // syrup surface
  Mask.ellipse(16, 16, 7.4, 7, 5, 1.6).each((x, y) => c.set(x, y, x < 6 ? 'straw.4' : 'straw.3'));
  c.hline(4, 9, 6, 'straw.4');
  dots(c, [[4, 7, 'paper.4'], [11, 7, 'straw.1']]);
  // drip down the side
  dots(c, [[11, 9, 'straw.3'], [11, 10, 'straw.2']]);
  // bee
  dots(c, [[12, 4, 'straw.3'], [13, 4, 'ink.1'], [14, 4, 'straw.3'], [13, 3, 'snow.2'], [12, 3, 'snow.1'], [11, 4, 'ink.1']]);
}

export default [
  drawn('loam_fertilizer', (c) => loamSack(c, { soil: ['earth.0', 'earth.1', 'earth.2'], tag: ['copper.1', 'copper.2'] })),
  drawn('rich_loam', (c) => loamSack(c, { soil: ['ink.0', 'earth.0', 'earth.1'], tag: ['silver.1', 'silver.3'], flecks: 'paper.4', sackInks: ['wood.1', 'wood.2', 'wood.3', 'wood.4'] })),
  drawn('spirit_loam', (c) => {
    loamSack(c, { soil: ['indigo.1', 'earth.1', 'earth.2'], tag: ['spirit.1', 'spirit.3'], sackInks: ['indigo.1', 'indigo.2', 'indigo.3', 'indigo.4'] });
    dots(c, [[6, 3, 'spirit.3'], [9, 3, 'spirit.2'], [7, 2, 'spirit.2'], [4, 10, 'spirit.2'], [6, 12, 'spirit.3']]);
  }),
  drawn('quickroot_tonic', (c) => tonic(c, ['earth.1', 'bamboo.0', 'bamboo.1', 'bamboo.2'], 'bamboo.3')),
  drawn('swiftroot_tonic', (c) => tonic(c, ['leaf.1', 'tea.2', 'tea.3', 'tea.4'], 'tea.5', 'vermilion.2')),
  drawn('dew_moss', (c) => mossCushion(c, false)),
  drawn('deep_dew_moss', (c) => mossCushion(c, true)),
  drawn('mist_tonic', (c) => {
    tonic(c, ['mist.0', 'mist.1', 'mist.2', 'mist.3'], 'mist.4');
    dots(c, [[6, 1, 'mist.3'], [5, 0, 'mist.4'], [10, 1, 'mist.2'], [11, 0, 'mist.3'], [12, 1, 'mist.4']]);
  }),

  drawn('hay', hay),
  drawn('grain_mash', grainMash),
  drawn('mulberry_leaves', mulberryLeaves),
  drawn('koi_pellets', koiPellets),
  drawn('bee_syrup', beeSyrup),
];
void leaf;
