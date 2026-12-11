/**
 * Seeds that are their own object: dried pods and seed heads, beads on a string, a lacquered box, a leaf parcel,
 * an envelope of moon-scales, and the tree seeds (cones, keys, catkins, the mistblossom stone).
 */
import { Mask, glint, shadeBlob, type PixelCanvas } from '@/art/kit';
import { blob, dots, drawn, leaf, px, R } from './shared';

/** Lantern Poppy Seeds: a dried grey-green poppy pod with its flat crown, dust-fine seeds trickling out. */
function poppySeeds(c: PixelCanvas): void {
  c.line(5, 14, 7, 10, 'bamboo.1');
  const pod = new Mask(16, 16).addEllipse(8.4, 7.4, 4.2, 4.4);
  shadeBlob(c, pod, { ramp: ['moss.1', 'moss.2', 'mist.0', 'mist.1', 'mist.2'], ambient: 0.3 });
  // crown
  c.hline(5, 12, 3, 'moss.2'); c.hline(6, 11, 2, 'mist.1');
  dots(c, [[6, 2, 'mist.2'], [8, 2, 'moss.1'], [10, 2, 'moss.1'], [5, 3, 'mist.2'], [12, 3, 'moss.1']]);
  // ribs + seed holes under the crown
  dots(c, [[7, 6, 'moss.1'], [7, 8, 'moss.1'], [10, 6, 'moss.1'], [10, 8, 'moss.1'], [6, 4, 'ink.1'], [9, 4, 'ink.1'], [11, 4, 'ink.1']]);
  dots(c, [[11, 12, 'stone.2'], [12, 13, 'stone.3'], [13, 12, 'stone.2'], [12, 14, 'stone.2'], [14, 14, 'stone.3'], [13, 14, 'stone.2']]);
  glint(c, 6, 5, 'mist.3');
}

/** Lotus Seeds: a dried lotus seed head (a flat-topped cup pocked with seed holes) and two nut-brown seeds. */
const lotusSeeds = px('lotus_seeds', { ...R('wood', 'abcdef'), s: 'earth.1', t: 'earth.3', u: 'earth.4', g: 'moss.2' }, `
  ................
  ................
  ..deeeeeeed.....
  .dfefefefefd....
  .ddadeadeadc....
  ..cdddddddcb....
  ..ccdacdacbb....
  ...cccccccb.....
  ....bccccb......
  ......gg........
  ......g....tu...
  ......g...sttu..
  .....g....sstt..
  ..tu.g.....ss...
  .stt............
  .ss.............
`);

/** Ruby Bean Seeds: heavy garnet beans threaded like beads on a string. */
function rubyBeads(c: PixelCanvas): void {
  const pts: [number, number][] = [];
  for (let t = 0; t <= 1.0001; t += 0.02) pts.push([2 + 11 * t, 3 + 10 * Math.sin(t * Math.PI) * 0.9]);
  for (const [x, y] of pts) c.set(x, y, 'straw.2');
  for (const t of [0.12, 0.3, 0.5, 0.7, 0.88]) {
    const x = 2 + 11 * t, y = 3 + 10 * Math.sin(t * Math.PI) * 0.9;
    blob(c, x, y, 1.7, 1.5, ['plum.0', 'vermilion.0', 'vermilion.1', 'vermilion.2'], { ambient: 0.2 });
    c.set(Math.floor(x) - 1, Math.floor(y) - 1, 'vermilion.3');
    c.set(Math.floor(x) + 1, Math.floor(y), 'paper.4');
  }
  dots(c, [[1, 2, 'straw.3'], [1, 1, 'straw.2'], [14, 2, 'straw.3'], [14, 1, 'straw.2']]);
}

/** Moonpetal Seeds: an indigo envelope stamped with a crescent, pale scale-like seeds shining as they spill. */
function moonpetalSeeds(c: PixelCanvas): void {
  c.rect(1, 3, 11, 9, 'indigo.2');
  c.hline(1, 11, 3, 'indigo.4'); c.vline(1, 3, 11, 'indigo.3'); c.vline(11, 4, 11, 'indigo.1'); c.hline(2, 11, 11, 'indigo.1');
  // flap
  c.line(1, 4, 6, 8, 'indigo.1'); c.line(11, 4, 6, 8, 'indigo.1'); c.line(2, 4, 6, 7, 'indigo.3');
  // crescent stamp
  dots(c, [[4, 9, 'snow.2'], [5, 10, 'snow.2'], [6, 10, 'snow.3'], [3, 8, 'snow.1'], [7, 9, 'snow.1']]);
  // seeds
  for (const [x, y] of [[12, 9], [13, 11], [11, 13], [14, 13], [12, 14]] as const) { c.set(x, y, 'snow.2'); c.set(x + 1, y, 'sky.2'); }
  dots(c, [[12, 9, 'white'], [11, 13, 'white']]);
}

/** Lantern Gourd Seeds: three faintly warm seeds in a little vermilion lacquer box, its crested lid open behind. */
const gourdSeeds = px('lantern_gourd_seeds', { t: 'vermilion.3', s: 'vermilion.2', q: 'vermilion.1', y: 'straw.3', k: 'ink.1', a: 'amber.2', A: 'amber.3' }, `
  ................
  ....tttttttt....
  ...tssssssssq...
  ...tsssyysssq...
  ...tssssssssq...
  ..ttttttttttt...
  ..tkkkkkkkkkkq..
  ..tkAakkAakkkq..
  ..tkkkkkkAakkq..
  ..tssssssssssq..
  ..tyyyyyyyyyyq..
  ..tssssssssssq..
  ..tssssssssssq..
  ...qqqqqqqqqq...
  ................
  ................
`);

/** Wardenroot Seed: a single red seed wrapped in a folded leaf and tied with a blade of grass, like a gift. */
function wardenrootSeed(c: PixelCanvas): void {
  const parcel = new Mask(16, 16).addPolygon([[2, 9], [8, 3], [14, 9], [8, 14]]);
  shadeBlob(c, parcel, { ramp: ['leaf.1', 'leaf.2', 'leaf.3', 'leaf.4'], ambient: 0.3, flat: 0.6 });
  c.line(2, 9, 8, 14, 'leaf.1'); c.line(8, 3, 8, 14, 'leaf.2');
  // the folded flap
  const flap = new Mask(16, 16).addPolygon([[3, 8.5], [8, 3.5], [13, 8.5], [8, 10]]);
  flap.each((x, y) => c.set(x, y, x < 8 ? 'leaf.4' : 'leaf.3'));
  c.line(8, 4, 8, 9, 'leaf.5');
  // grass tie
  c.line(2, 6, 14, 12, 'tea.4'); c.line(2, 7, 14, 13, 'tea.2');
  dots(c, [[1, 5, 'tea.4'], [0, 4, 'tea.3'], [14, 13, 'tea.3']]);
  // the seed peeking
  dots(c, [[7, 10, 'vermilion.2'], [8, 10, 'vermilion.3'], [7, 11, 'vermilion.1'], [8, 11, 'vermilion.2'], [8, 9, 'vermilion.4']]);
}

// mistblossom_seed and the tree cones/keys/catkins are drawn by src/art/items/wild (duplicates removed by art-direction).
export default [
  drawn('poppy_seeds', poppySeeds),
  lotusSeeds,
  drawn('red_bean_seeds', rubyBeads),
  drawn('moonpetal_seeds', moonpetalSeeds),
  gourdSeeds,
  drawn('wardenroot_seeds', wardenrootSeed),
];
void leaf;
