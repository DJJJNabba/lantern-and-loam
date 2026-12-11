/** Mushrooms, saffron, berries and orchard fruit. */
import { Mask, contactLine, glint, shade, shadeBlob, type PixelCanvas } from '@/art/kit';
import { blob, dots, drawn, leaf, px, recolor, serrate, taper } from './shared';

// ---------------------------------------------------------------------------------------------- mushrooms

/** Cedar Cap: a big brown cap with cracked cream edges on a thick stem, and a little one beside it. */
function cedarCap(c: PixelCanvas): void {
  const cap = ['earth.1', 'earth.2', 'wood.2', 'wood.3', 'wood.4'] as const;
  // small one behind-right
  taper(c, 12, 10.5, 12, 13.5, 1.1, 1.3, ['paper.1', 'paper.2', 'paper.3']);
  const sc = Mask.ellipse(16, 16, 12, 10, 2.7, 1.9).intersect(Mask.rect(16, 16, 0, 0, 16, 11));
  shadeBlob(c, sc, { ramp: cap, ambient: 0.25 });
  // big one
  taper(c, 6.5, 8.5, 7, 13.6, 1.9, 2.3, ['paper.1', 'paper.2', 'paper.3', 'paper.4'], { ambient: 0.35 });
  const big = Mask.ellipse(16, 16, 7, 7, 6, 4.6).intersect(Mask.rect(16, 16, 0, 0, 16, 8));
  shadeBlob(c, big, { ramp: cap, ambient: 0.25 });
  for (let x = 1; x <= 13; x++) if (big.has(x, 7)) c.set(x, 7, (x & 1) ? 'paper.3' : 'paper.2');
  dots(c, [[4, 5, 'paper.3'], [3, 6, 'paper.2'], [10, 6, 'paper.2'], [11, 5, 'wood.1'], [6, 3, 'wood.4'], [7, 4, 'wood.1'], [8, 4, 'wood.1'], [5, 8, 'earth.2'], [6, 8, 'paper.1'], [7, 8, 'paper.1'], [8, 8, 'earth.2']]);
  glint(c, 5, 3, 'paper.4');
}

/** Lantern Ear: thin ruffled ear-shaped fungus, cupped, translucent amber-brown with a bright lit rim. */
const woodEar = px('wood_ear', { a: 'autumn.0', b: 'autumn.1', c: 'autumn.2', d: 'autumn.3', e: 'autumn.4', f: 'autumn.5' }, `
  ................
  ...........dd...
  .....effe.dccb..
  ...eefddddcbcb..
  ..efdcccccdcbb..
  .efdcbbbbbcdcb..
  .edcbaaaaabcdc..
  .edcbaabbbbcdc..
  .edcbabccccdcb..
  .eddcbcdddddcb..
  ..edccdeeedcb...
  ..eddcdcbcdcb...
  ...dcb.dcbcb....
  ....b...cb......
  ................
  ................
`);

/** Frost Enoki: a bundle of long pale stems with pinhead caps, tied above the root mass. */
const enoki = px('enoki', { w: 'paper.4', v: 'paper.3', u: 'paper.2', t: 'paper.1', c: 'straw.4', d: 'straw.3', r: 'wood.3', s: 'wood.2', b: 'straw.1', a: 'straw.2' }, `
  ................
  .....cd....cd...
  ..cd.wv.cd.wv...
  ..wv.w.v.wvw.cd.
  ..w..w.v.wv.wv..
  ..wv.wv.v.w.w...
  ...w..w.v.w.w...
  ...wv.wvv.wwv...
  ....w.w.v.ww....
  ....wv.wvvwv....
  .....wvwvwv.....
  .....aabbbbb....
  .....tutuuut....
  ....srsrrsrs....
  .....srssrs.....
  ................
`);

// ---------------------------------------------------------------------------------------------- herbs

// ---------------------------------------------------------------------------------------------- herbs

/** Goldthread Saffron: a pinch of red-gold threads heaped on a folded square of paper. */
const saffron = px('saffron', { w: 'paper.4', v: 'paper.3', u: 'paper.2', r: 'vermilion.2', q: 'vermilion.1', o: 'autumn.4' }, `
  ................
  .......w........
  ......wwv.......
  .....wwwvv......
  ....wwrowvv.....
  ...wwrowrovu....
  ..wwrrorrrovu...
  .wwwrqrrorrvuu..
  ..wwvrqrqrvuu...
  ...wvvrqrvvu....
  ....vvvrvvu.....
  .....vvvuu......
  ......vuu.......
  .......u........
  ................
  ................
`);

// ---------------------------------------------------------------------------------------------- berries

/** Thimbleberry: two soft thimble-shaped red berries (one tipped to show its hollow) on a fuzzy maple leaf. */
function thimbleberry(c: PixelCanvas): void {
  const lf = leaf(c, 3, 3, 13, 5, 7.5, 'leaf', [1, 2, 3, 4]);
  serrate(c, lf, 2);
  const red = ['vermilion.0', 'vermilion.1', 'vermilion.2', 'vermilion.3'] as const;
  const a = blob(c, 5.6, 10.4, 3.4, 3.2, red, { ambient: 0.25 });
  const b = blob(c, 11, 10.4, 3, 3.3, red, { ambient: 0.25 });
  contactLine(c, b, a, -1);
  // drupelets
  for (const m of [a, b]) m.each((x, y) => { if ((x + y * 2) % 4 === 0 && c.get(x, y) !== 0) c.set(x, y, 'vermilion.3'); });
  // hollow of the tipped berry
  Mask.ellipse(16, 16, 11.4, 12.4, 1.5, 1).each((x, y) => c.set(x, y, 'vermilion.0'));
  glint(c, 4, 9, 'vermilion.4');
}

/** Lantern Gooseberry: an orange berry inside a papery veined husk shaped like a tiny lantern. */
function lanternGooseberry(c: PixelCanvas): void {
  const husk = new Mask(16, 16).addEllipse(7.6, 8.8, 5.2, 5).addPolygon([[6, 4.5], [8, 1.5], [10, 4.5]]);
  shadeBlob(c, husk, { ramp: ['straw.1', 'straw.2', 'paper.2', 'paper.3', 'paper.4'], ambient: 0.3 });
  // veins converging on the stem
  for (const [x1, y1] of [[3, 9], [6, 13], [10, 13], [12, 9]] as const) c.line(8, 3, x1, y1, 'straw.2');
  dots(c, [[8, 1, 'wood.2'], [8, 0, 'wood.3']]);
  // open front: the berry
  blob(c, 10.3, 11, 3.2, 3, ['autumn.1', 'autumn.2', 'autumn.3', 'autumn.4', 'autumn.5'], { ambient: 0.3 });
  glint(c, 9, 10, 'autumn.5');
}

/** Frost Currant: a hanging string of near-black currants dusted with a white bloom. */
function frostCurrant(c: PixelCanvas): void {
  c.line(2, 1, 5, 3, 'wood.2'); c.line(5, 3, 9, 6, 'wood.2'); c.line(9, 6, 11, 9, 'wood.2');
  leaf(c, 3, 2, 1.5, 6.5, 2.6, 'cedar', [1, 2, 3, 4]);
  const berry = ['indigo.0', 'indigo.1', 'plum.1', 'plum.2', 'plum.3'] as const;
  for (const [x, y] of [[5.5, 5.5], [8.6, 7.6], [5.2, 10], [11.4, 10.6], [8.4, 11.8], [12.2, 6.4]] as const) {
    blob(c, x, y, 2.1, 2.1, berry, { ambient: 0.2 });
    c.set(Math.floor(x) - 1, Math.floor(y) - 1, 'mist.3');
    c.set(Math.floor(x), Math.floor(y) - 1, 'mist.1');
  }
}

// ---------------------------------------------------------------------------------------------- orchard fruit

/** Mist Plum: a small green-gold plum with a dusty bloom, a suture crease and a leaf. */
function plum(c: PixelCanvas): void {
  leaf(c, 8.5, 3.5, 13.5, 1.5, 3, 'leaf', [1, 2, 3, 4]);
  const m = blob(c, 7.6, 9.4, 5, 4.8, ['leaf.1', 'tea.2', 'tea.3', 'tea.4', 'straw.3', 'straw.4'], { ambient: 0.25 });
  for (let y = 6; y <= 13; y++) { const x = 9 + Math.round(Math.sin((y - 5) / 3) * 1); if (m.has(x, y)) c.set(x, y, 'tea.2'); }
  m.each((x, y) => { if ((x * 3 + y * 5) % 7 === 0 && c.get(x, y)) c.set(x, y, 'mist.2'); });
  dots(c, [[8, 4, 'wood.2'], [8, 3, 'wood.3']]);
  glint(c, 5, 7, 'straw.4');
}

/** Mulberry: a long soft purple-black berry of tiny drupelets, green stalk on top. */
function mulberry(c: PixelCanvas): void {
  const m = taper(c, 6.4, 4.6, 9.8, 12.6, 2.9, 2.3, ['plum.0', 'plum.1', 'plum.2', 'plum.3', 'plum.4']);
  m.each((x, y) => { if ((x + y) % 2 === 0 && c.get(x, y)) c.set(x, y, shade(c.get(x, y), -1)); });
  dots(c, [[5, 2, 'leaf.2'], [5, 1, 'leaf.3'], [4, 1, 'leaf.2'], [6, 2, 'leaf.1'], [6, 3, 'leaf.2']]);
  leaf(c, 5, 2, 1.5, 6, 2.6, 'leaf', [1, 2, 3, 4]);
  glint(c, 5, 6, 'blossom.4');
}

/** Hill Pear: a round speckled golden-russet pear with a leaf. */
function hillPear(c: PixelCanvas): void {
  const m = blob(c, 8, 9.4, 5.8, 5.2, ['wood.1', 'wood.2', 'wood.3', 'wood.4', 'straw.3'], { ambient: 0.25 });
  m.each((x, y) => { if ((x * 5 + y * 3) % 6 === 0 && c.get(x, y)) c.set(x, y, 'wood.5'); });
  dots(c, [[8, 4, 'wood.0'], [8, 3, 'wood.1'], [9, 2, 'wood.1'], [7, 5, 'wood.1'], [9, 5, 'wood.1']]);
  leaf(c, 9, 3, 13.5, 1.5, 2.8, 'leaf', [1, 2, 3, 4]);
  glint(c, 5, 7, 'paper.4');
}

/** Persimmon: a glossy, flattened orange fruit under a square four-petalled calyx. */
function persimmon(c: PixelCanvas): void {
  blob(c, 8, 9.6, 6, 4.6, ['autumn.1', 'autumn.2', 'autumn.3', 'autumn.4', 'autumn.5'], { ambient: 0.2, flat: 0.2 });
  // calyx
  dots(c, [[5, 5, 'moss.2'], [6, 5, 'moss.3'], [7, 5, 'moss.2'], [9, 5, 'moss.2'], [10, 5, 'moss.2'], [11, 5, 'moss.1'],
    [7, 4, 'moss.3'], [8, 4, 'moss.2'], [9, 4, 'moss.1'], [6, 6, 'moss.1'], [10, 6, 'moss.1'], [8, 6, 'moss.1'], [8, 3, 'wood.2'], [8, 2, 'wood.3']]);
  glint(c, 4, 8, 'paper.4');
  c.set(5, 8, 'autumn.5');
}

/** Sweet Chestnut: a fat glossy nut with a pale base and pointed tufted tip, its spiny burr behind. */
function sweetChestnut(c: PixelCanvas): void {
  const burr = blob(c, 10.5, 7, 4.4, 4.4, ['bamboo.0', 'bamboo.1', 'bamboo.2', 'bamboo.3']);
  burr.grow(1).subtract(burr).each((x, y) => { if ((x + y) % 2 === 0 && y < 12) c.set(x, y, 'bamboo.3'); });
  const nut = new Mask(16, 16).addEllipse(7, 10.4, 4.8, 3.8).addPolygon([[3.5, 9], [7, 4.2], [10.5, 9]]);
  shadeBlob(c, nut, { ramp: ['wood.0', 'wood.1', 'wood.2', 'wood.3', 'wood.4'], ambient: 0.2 });
  contactLine(c, nut, burr, -1);
  for (let x = 3; x <= 11; x++) for (const y of [13, 14]) if (nut.has(x, y)) c.set(x, y, y === 14 || x > 8 ? 'paper.1' : 'paper.2');
  dots(c, [[7, 4, 'paper.2'], [7, 3, 'paper.3']]);
  glint(c, 5, 8, 'wood.5');
}

/** Sunfruit: a knobbly yellow citrus with a navel dimple and a glossy dark leaf. */
function sunfruit(c: PixelCanvas): void {
  const m = blob(c, 7.6, 9.4, 5.6, 5, ['straw.0', 'straw.1', 'straw.2', 'straw.3', 'straw.4'], { ambient: 0.25 });
  serrate(c, m, 4, 1);
  recolor(c, m, { 'straw.3': 'straw.2', 'straw.2': 'straw.1', 'straw.4': 'straw.3' }, (x, y) => (x * 2 + y * 3) % 5 === 0);
  dots(c, [[7, 5, 'straw.1'], [8, 5, 'straw.0'], [7, 4, 'wood.2']]);
  leaf(c, 8, 4, 13.5, 2, 3.4, 'cedar', [0, 1, 2, 3]);
  glint(c, 5, 7, 'paper.4');
}

export default [
  drawn('cedar_cap', cedarCap),
  woodEar,
  enoki,
  saffron,
  drawn('thimbleberry', thimbleberry),
  drawn('lantern_gooseberry', lanternGooseberry),
  drawn('frost_currant', frostCurrant),
  drawn('plum', plum),
  drawn('mulberry', mulberry),
  drawn('hill_pear', hillPear),
  drawn('persimmon', persimmon),
  drawn('sweet_chestnut', sweetChestnut),
  drawn('sunfruit', sunfruit),
];
