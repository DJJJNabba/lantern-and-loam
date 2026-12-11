/** Root crops, tubers and corms: round roots, long roots, knobbly rhizomes, ringed corms. */
import { glint, type PixelCanvas } from '@/art/kit';
import { blob, dots, drawn, leaf, px, recolor, serrate, taper } from './shared';

const PINK = ['blossom.0', 'blossom.1', 'blossom.2', 'blossom.3', 'blossom.4'] as const;
const IVORY = ['paper.0', 'paper.1', 'paper.2', 'paper.3', 'paper.4'] as const;

/** Hillside Radish: small round pink root, full leafy top, white tail. */
function radish(c: PixelCanvas): void {
  leaf(c, 8, 6, 3.5, 1.5, 3.8);
  leaf(c, 8, 6, 12.5, 1.5, 3.8);
  leaf(c, 8, 6.5, 8.5, 1, 2.8, 'leaf', [2, 3, 4, 5]);
  blob(c, 8, 9.6, 4.1, 3.7, PINK);
  dots(c, [[8, 13, 'paper.3'], [8, 14, 'paper.4'], [9, 14, 'paper.2'], [7, 13, 'blossom.1']]);
  glint(c, 6, 8, 'blossom.5');
}

/** Stillsnow Turnip: big flattened white globe, violet shoulder, cut stems. */
function turnip(c: PixelCanvas): void {
  dots(c, [[6, 2, 'tea.4'], [6, 3, 'tea.3'], [7, 4, 'tea.3'], [8, 1, 'tea.4'], [8, 2, 'tea.3'], [8, 3, 'tea.2'], [8, 4, 'tea.2'],
    [10, 2, 'tea.3'], [10, 3, 'tea.2'], [9, 4, 'tea.1'], [5, 2, 'tea.3'], [11, 1, 'tea.4'], [11, 2, 'tea.3']]);
  const m = blob(c, 8, 9.4, 5.4, 4.6, IVORY, { ambient: 0.3 });
  // violet shoulder: the upper half is remapped to plum by light level
  recolor(c, m, { 'paper.0': 'plum.1', 'paper.1': 'plum.2', 'paper.2': 'plum.3', 'paper.3': 'plum.4', 'paper.4': 'blossom.4' }, (_x, y) => y <= 7);
  recolor(c, m, { 'paper.0': 'plum.2', 'paper.1': 'plum.3', 'paper.2': 'plum.4', 'paper.3': 'blossom.4' }, (x, y) => y === 8 && (x & 1) === 0);
  dots(c, [[8, 14, 'paper.2'], [8, 15, 'paper.1']]);
  glint(c, 5, 7, 'paper.4');
}

/** Snow Daikon: long white root with a pale green neck and a leafy crown. */
function daikon(c: PixelCanvas): void {
  leaf(c, 6, 5, 2, 1.5, 3.4, 'tea', [1, 2, 3, 4]);
  leaf(c, 6.5, 5, 7.5, 1, 3.2, 'tea', [1, 2, 3, 4]);
  leaf(c, 6.5, 5, 11, 2, 3, 'tea', [2, 3, 4, 5]);
  const m = taper(c, 6.5, 5.5, 10.5, 14, 2.7, 1.1, IVORY, { ambient: 0.35 });
  recolor(c, m, { 'paper.1': 'tea.3', 'paper.2': 'tea.4', 'paper.3': 'tea.5', 'paper.4': 'tea.5', 'paper.0': 'tea.2' }, (_x, y) => y <= 6);
  dots(c, [[8, 9, 'paper.1'], [9, 11, 'paper.1'], [6, 8, 'paper.4']]);
}

/** Russet Carrot: short stubby red-orange cone with growth rings and a feathery top. */
function carrot(c: PixelCanvas): void {
  // fronds
  for (const [x, y, i] of [[10, 4, 'tea.2'], [11, 3, 'tea.3'], [12, 2, 'tea.4'], [13, 1, 'tea.4'], [11, 1, 'tea.3'], [12, 4, 'tea.3'], [13, 4, 'tea.4'],
    [14, 3, 'tea.4'], [10, 2, 'tea.3'], [9, 1, 'tea.4'], [13, 2, 'tea.3'], [14, 5, 'tea.3']] as const) c.set(x, y, i);
  taper(c, 9.8, 5.2, 3.6, 13.2, 3.2, 0.7, ['autumn.1', 'autumn.2', 'autumn.3', 'autumn.4', 'autumn.5']);
  dots(c, [[8, 8, 'autumn.2'], [9, 8, 'autumn.2'], [6, 10, 'autumn.2'], [7, 10, 'autumn.2'], [5, 12, 'autumn.2'], [9, 5, 'tea.2'], [10, 5, 'tea.2']]);
  glint(c, 7, 6, 'autumn.5');
}

/** Sweet Potato: lumpy dusty-red tuber with tapered ends and rootlets. */
function sweetPotato(c: PixelCanvas): void {
  const ramp = ['plum.1', 'vermilion.1', 'vermilion.2', 'clay.2', 'clay.3'] as const;
  taper(c, 3.2, 10.8, 12.4, 6.6, 2.6, 2.4, ramp);
  blob(c, 7.5, 8.8, 3.6, 3.6, ramp);
  dots(c, [[2, 12, 'clay.1'], [1, 13, 'clay.1'], [13, 5, 'clay.1'], [14, 4, 'clay.1'], [6, 11, 'vermilion.1'], [10, 9, 'vermilion.1'], [8, 7, 'vermilion.1']]);
  glint(c, 6, 6, 'clay.3');
}

/** Ginger: a pale knuckled hand of root, three fingers ringed with scars, pink-blushed tips. */
// a hand of ginger: knobbly lobes on a ringed rhizome, pink-tipped fresh shoots
const ginger = px('ginger', { a: 'wood.1', b: 'wood.2', c: 'wood.3', d: 'wood.4', e: 'wood.5', p: 'blossom.3', q: 'blossom.2' }, `
  ................
  ................
  ................
  ......pq........
  ..pq..ceb...pq..
  .cedb.cddb.ceb..
  .cddbbcdedbcddb.
  ..bddddaddddddb.
  .cdeddddbddeddb.
  .cdddadddddaddb.
  ..bbddbbbbddbba.
  ....bba...bba...
  ................
  ................
  ................
  ................
`);

/** Taro: hairy, ringed brown corm with a cut slice showing lilac-flecked flesh. */
function taro(c: PixelCanvas): void {
  blob(c, 6.5, 8.5, 4.3, 5.4, ['earth.1', 'earth.2', 'earth.3', 'earth.4', 'earth.5'], { ambient: 0.25 });
  for (const y of [5, 8, 11]) for (let x = 3; x <= 10; x++) if (c.get(x, y) && (x + y) % 3 !== 0) c.set(x, y, 'earth.1');
  dots(c, [[2, 7, 'earth.3'], [2, 10, 'earth.2'], [11, 6, 'earth.2'], [6, 3, 'blossom.2'], [7, 2, 'blossom.3'], [7, 3, 'blossom.1']]);
  // slice
  const s = blob(c, 11.5, 11.4, 3, 2.8, ['paper.1', 'paper.2', 'paper.3', 'paper.4'], { ambient: 0.5 });
  void s;
  dots(c, [[10, 11, 'plum.4'], [12, 10, 'plum.4'], [12, 12, 'plum.3'], [11, 13, 'plum.4'], [13, 11, 'plum.4']]);
}

/** Lotus Root: linked pale segments with a cut slice showing its ring of holes. */
function lotusRoot(c: PixelCanvas): void {
  const pale = ['wood.3', 'wood.4', 'paper.2', 'paper.3', 'paper.4'] as const;
  taper(c, 2.6, 8.6, 6.4, 6.8, 2.5, 2.4, pale);
  taper(c, 7.8, 6.2, 12.6, 4.2, 2.5, 2.3, pale);
  dots(c, [[7, 5, 'wood.2'], [7, 6, 'wood.2'], [7, 7, 'wood.2'], [7, 8, 'wood.3']]);
  // slice
  blob(c, 10.5, 11.2, 3.4, 3.3, ['paper.1', 'paper.2', 'paper.3', 'paper.4'], { ambient: 0.6 });
  dots(c, [[9, 10, 'wood.2'], [11, 9, 'wood.2'], [12, 11, 'wood.2'], [11, 13, 'wood.2'], [9, 12, 'wood.2'], [10, 11, 'wood.3']]);
}

/** Water Chestnut: glossy dark flattened corm with growth rings and a horned shoot. */
function waterChestnut(c: PixelCanvas): void {
  dots(c, [[8, 2, 'tea.4'], [8, 3, 'tea.3'], [8, 4, 'wood.3'], [9, 4, 'wood.2'], [8, 5, 'wood.2'], [7, 1, 'tea.4']]);
  blob(c, 8, 10, 5.6, 4, ['ink.1', 'plum.0', 'earth.1', 'earth.2', 'wood.3'], { ambient: 0.15 });
  for (const [y, x0, x1] of [[8, 4, 11], [11, 3, 12]] as const) for (let x = x0; x <= x1; x++) if ((x & 1) === 0) c.set(x, y, 'wood.2');
  glint(c, 5, 8, 'wood.4');
  // a peeled white one peeking in front
  blob(c, 12, 12.5, 2.4, 2, ['paper.1', 'paper.2', 'paper.3', 'paper.4'], { ambient: 0.5 });
}

/** Streamroot: a knobbly green club of rhizome ringed with leaf scars, heart-leaved stems from its crown. */
function streamroot(c: PixelCanvas): void {
  c.line(10, 6, 12, 3, 'leaf.2'); c.line(9, 6, 7, 3, 'leaf.2'); c.line(11, 7, 14, 6, 'leaf.1');
  blob(c, 6.6, 2.8, 2.4, 2, 'leaf');
  blob(c, 12.4, 2.6, 2.3, 2, 'leaf', { bias: 0.05 });
  c.set(7, 1, 0); c.set(12, 1, 0);
  const m = taper(c, 3, 12.6, 9.6, 7.4, 2, 3.1, ['moss.1', 'moss.2', 'moss.3', 'moss.4', 'moss.5']);
  // leaf-scar rings across the club
  for (const t of [0.25, 0.5, 0.75]) {
    const x0 = 3 + 6.6 * t, y0 = 12.6 - 5.2 * t;
    for (let k = -3; k <= 3; k++) { const x = Math.round(x0 + k * 0.62), y = Math.round(y0 + k * 0.78); if (m.has(x, y) && (k & 1)) c.set(x, y, 'moss.1'); }
  }
  serrate(c, m, 3, 0, (_x, y) => y > 8);
  dots(c, [[6, 8, 'moss.5'], [2, 14, 'paper.2'], [1, 13, 'paper.1']]);
}

/** Wardenroot: a forked ivory root ringed with growth lines, three leaflets and a red berry. */
function wardenroot(c: PixelCanvas): void {
  leaf(c, 8, 4, 4, 1.5, 2.8);
  leaf(c, 8, 4, 12, 1.5, 2.8);
  dots(c, [[8, 1, 'vermilion.3'], [9, 2, 'vermilion.2'], [8, 2, 'vermilion.2'], [8, 3, 'leaf.2']]);
  taper(c, 7.5, 10, 4, 14, 1.7, 0.6, IVORY, { ambient: 0.35 });
  taper(c, 9, 10, 12.5, 13.6, 1.7, 0.6, IVORY, { ambient: 0.35 });
  taper(c, 8, 5, 8.2, 9.5, 2.2, 2.6, IVORY, { ambient: 0.35 });
  dots(c, [[7, 6, 'paper.1'], [8, 6, 'paper.1'], [9, 8, 'paper.1'], [8, 8, 'paper.1'], [7, 9, 'paper.1'], [4, 9, 'paper.2'], [3, 8, 'paper.2'], [12, 8, 'paper.2'],
    [11, 9, 'paper.2'], [7, 5, 'straw.4']]);
}

export default [
  drawn('radish', radish),
  drawn('turnip', turnip),
  drawn('daikon', daikon),
  drawn('carrot', carrot),
  drawn('sweet_potato', sweetPotato),
  ginger,
  drawn('taro', taro),
  drawn('lotus_root', lotusRoot),
  drawn('water_chestnut', waterChestnut),
  drawn('streamroot', streamroot),
  drawn('wardenroot', wardenroot),
];
