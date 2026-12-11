/** Leafy greens, alliums and legumes: frilled bunches, heads, toothed leaves, stalks, pods and beans. */
import { Mask, PixelCanvas, contactLine, glint, leafShape } from '@/art/kit';
import { R, blob, dots, drawn, leaf, pod, px, serrate, taper } from './shared';

/** Cut every other pixel along the outside edge of a mask: frilled / toothed leaf margins. */
function teeth(c: PixelCanvas, m: Mask, phase = 0, side?: (x: number, y: number) => boolean, every = 3): void {
  const edge: [number, number][] = [];
  m.each((x, y) => {
    if (side && !side(x, y)) return;
    if (!m.has(x - 1, y) || !m.has(x + 1, y) || !m.has(x, y - 1)) edge.push([x, y]);
  });
  for (const [x, y] of edge) if ((x + y + phase) % every === 0) { c.set(x, y, 0); m.set(x, y, false); }
}

/** Pepperleaf Mustard: a bunch of frilled yellow-green leaves on pale ribs, tied with straw. */
function mustard(c: PixelCanvas): void {
  const a = leaf(c, 7, 12, 2.5, 3, 5, 'tea', [2, 3, 4, 5]);
  const b = leaf(c, 9, 12, 13.5, 3.5, 5, 'tea', [1, 2, 3, 4]);
  const m = leaf(c, 8, 12, 8, 1.5, 5.4, 'tea', [2, 3, 4, 5]);
  contactLine(c, m, a.union(b), -2);
  teeth(c, a); teeth(c, b, 1); teeth(c, m, 2);
  for (let y = 10; y <= 14; y++) { c.set(7, y, 'paper.3'); c.set(8, y, 'paper.4'); c.set(9, y, 'paper.2'); }
  c.hline(7, 9, 12, 'straw.2'); c.set(7, 12, 'straw.3');
}

/** Mistheart Cabbage: a heavy blue-green head of folded leaves in flared outer leaves, beaded with mist. */
const cabbage = px('cabbage', { o: 'moss.0', b: 'moss.2', c: 'moss.3', d: 'moss.4', e: 'moss.5', m: 'mist.4' }, `
  ................
  ................
  ......cddc......
  ....cddeedcb....
  ...cdedddccbb...
  ..cdmddcbccbbb..
  ..dedcbdccbcbb..
  .bdddcbdccbcbbo.
  .cddcbdcccbbcbo.
  .cdcbdccccbbcbo.
  .bccbcccmcbbbbo.
  ..bcbccccbbbbo..
  .ddbbcccbbbbodd.
  .cddbbbbbbbbddb.
  ..bbcc.....cbb..
  ................
`);

/** Frostleaf Kale: tall crinkled dark leaves rimmed with frost. */
function kale(c: PixelCanvas): void {
  const ramp = 'cedar';
  const a = leaf(c, 7, 14, 2, 4, 5, ramp, [1, 2, 3, 4]);
  const b = leaf(c, 9, 14, 14, 5, 5, ramp, [0, 1, 2, 3]);
  const m = leaf(c, 8, 14, 8, 1.2, 6, ramp, [1, 2, 3, 4]);
  contactLine(c, m, a.union(b), -2);
  teeth(c, a); teeth(c, b, 1); teeth(c, m, 2);
  // frost on the upper edges
  for (const mk of [a, b, m]) mk.each((x, y) => { if (!mk.has(x, y - 1) && c.get(x, y)) c.set(x, y, (x + y) % 2 ? 'mist.4' : 'mist.2'); });
  // crinkles
  dots(c, [[6, 6, 'cedar.1'], [9, 8, 'cedar.1'], [4, 8, 'cedar.1'], [11, 10, 'cedar.0']]);
  for (let y = 12; y <= 14; y++) c.set(8, y, 'moss.4');
}

/** Perilla: a broad toothed green leaf whose edge curls to show the purple underside, a small purple leaf behind. */
function perilla(c: PixelCanvas): void {
  const back = leaf(c, 8, 13, 14.5, 7, 4.6, 'plum', [1, 2, 3, 4]);
  serrate(c, back, 2, 1);
  const front = leaf(c, 4, 14, 10.5, 1.5, 8, 'leaf', [1, 2, 3, 4]);
  // curled-under right edge shows the purple underside
  front.each((x, y) => { if (!front.has(x + 1, y) || !front.has(x + 1, y + 1)) c.set(x, y, (x + y) & 1 ? 'plum.2' : 'plum.3'); });
  serrate(c, front, 2);
  contactLine(c, front, back, -2);
  dots(c, [[5, 9, 'leaf.2'], [6, 7, 'leaf.2'], [8, 7, 'leaf.2'], [7, 5, 'leaf.2'], [4, 14, 'leaf.1'], [3, 14, 'leaf.1']]);
  glint(c, 5, 6, 'leaf.5');
}

/** Cloudtip Scallion: three slender stalks fanned apart, short white tips with hair roots, long green tubes. */
function scallion(c: PixelCanvas): void {
  const green = ['leaf.1', 'leaf.2', 'leaf.3', 'leaf.4'] as const;
  const white = ['paper.1', 'paper.2', 'paper.3', 'paper.4'] as const;
  for (const [tx, ty] of [[9, 1.5], [12, 2], [14, 5]] as const) {
    taper(c, 5.5, 10.5, tx, ty, 0.95, 0.75, green);
  }
  for (const [ox, oy] of [[0, 0], [1.2, 0.6], [0.4, 1.2]] as const) taper(c, 3 + ox, 13 + oy, 5.6 + ox * 0.4, 10.2 + oy * 0.4, 1.15, 1, white, { ambient: 0.4 });
  dots(c, [[1, 14, 'paper.2'], [2, 14, 'paper.1'], [1, 13, 'paper.2'], [3, 15, 'paper.1'], [6, 9, 'tea.4'], [7, 9, 'tea.3'], [6, 10, 'tea.4']]);
}

/** Frost Leek: one thick white shaft opening into a blue-green fan of leaves. */
function leek(c: PixelCanvas): void {
  const fan = ['cedar.1', 'cedar.2', 'cedar.3', 'cedar.4'] as const;
  leaf(c, 9, 7, 13.5, 1.5, 3.6, 'cedar', [1, 2, 3, 4]);
  leaf(c, 9, 7, 14.5, 6, 3.4, 'cedar', [0, 1, 2, 3]);
  leaf(c, 9, 7, 9, 1, 3.2, 'cedar', [1, 2, 3, 4]);
  void fan;
  taper(c, 3.4, 12.6, 9, 7, 2.5, 2.6, ['paper.1', 'paper.2', 'paper.3', 'paper.4'], { ambient: 0.4 });
  // pale-green transition
  dots(c, [[8, 6, 'moss.4'], [9, 6, 'moss.4'], [9, 8, 'moss.3'], [10, 7, 'moss.3'], [8, 7, 'moss.5'], [10, 8, 'moss.2']]);
  dots(c, [[1, 14, 'paper.2'], [2, 14, 'paper.1'], [1, 13, 'paper.1'], [3, 15, 'paper.2']]);
}

/** Snow Pea: a flat, pale, see-through pod with the shadow of each pea, curled stem. */
function snowPea(c: PixelCanvas): void {
  const m = pod(c, 2.5, 12.5, 13, 4.5, 5.2, ['tea.3', 'tea.4', 'tea.5', 'mist.4']);
  for (const [x, y] of [[5, 10], [8, 8], [11, 6]] as const) { c.set(x, y, 'tea.3'); c.set(x + 1, y, 'tea.3'); c.set(x, y + 1, 'tea.3'); c.set(x + 1, y - 1, 'tea.4'); }
  void m;
  dots(c, [[13, 4, 'leaf.2'], [14, 3, 'leaf.3'], [12, 3, 'leaf.3'], [14, 2, 'leaf.2'], [13, 1, 'leaf.3']]);
}

/** Broad Bean: a fat dark pod split open along its seam, white fuzz cradling three plump pale beans. */
const broadBean = px('broad_bean', { g: 'leaf.3', h: 'leaf.2', k: 'leaf.1', w: 'paper.4', e: 'tea.5', t: 'tea.4', d: 'tea.3' }, `
  ................
  ................
  .............g..
  ...........ggk..
  .........gghkk..
  .......gghwwhk..
  .....gghwwettk..
  ....ghwwettdtk..
  ...ghwettdtwhk..
  ..ghwettdtwwhk..
  ..hwwtdtwwhhk...
  ..hwwwwwhhkk....
  ..khhhhhkk......
  ...kkkk.........
  ................
  ................
`);

/** Soybean: two fuzzy khaki-green pods with plump bean bumps, crossed on a short stalk. */
function soybean(c: PixelCanvas): void {
  c.line(11, 1, 12, 4, 'wood.2'); c.set(10, 1, 'leaf.3'); c.set(9, 1, 'leaf.2');
  const a = pod(c, 2, 12.5, 12, 3.5, 4.6, ['bamboo.0', 'bamboo.1', 'bamboo.2', 'bamboo.3'], 3);
  const b = pod(c, 5, 14.2, 14, 7.4, 4.2, ['bamboo.1', 'bamboo.2', 'bamboo.3', 'bamboo.4'], 3);
  contactLine(c, b, a, -2);
  // fine fuzz along the outer edges (inside the silhouette)
  for (const m of [a, b]) m.each((x, y) => { if ((!m.has(x, y - 1) || !m.has(x - 1, y)) && (x + y) % 2 === 0 && !(b.has(x, y) && m === a)) c.set(x, y, 'straw.4'); });
}

/** Ruby Bean: a little scatter of glossy garnet beans, each with its white keel stripe. */
const redBean = px('red_bean', { e: 'vermilion.3', d: 'vermilion.2', c: 'vermilion.1', b: 'vermilion.0', w: 'paper.4' }, `
  ................
  ................
  ..eddc...eddc...
  .dcwwcb.dcwwcb..
  ..cbbb...cbbb...
  ................
  .....eddc.......
  ....dcwwcb......
  .....cbbb.eddc..
  .........dcwwcb.
  ..eddc....cbbb..
  .dcwwcb.........
  ..cbbb...eddc...
  ........dcwwcb..
  .........cbbb...
  ................
`);

/** Sesame: two ribbed dry capsules on a stalk, one split at the top and spilling ivory seeds. */
const sesame = px('sesame', { b: 'straw.1', c: 'straw.2', d: 'straw.3', w: 'paper.4', v: 'paper.2', h: 'bamboo.1', g: 'bamboo.0' }, `
  ................
  ...w.w..........
  ...vwv....d.....
  ..cdwdb..cdb....
  ..cdvdb..cdcb...
  ..cdcdb..cdcb...
  ..cdcdb..cdcb...
  ..cdcdb..bcbb...
  ..bcbcb...h.....
  ...bbb...h......
  ....h...h.......
  .....h.h........
  ......h.........
  ......h...w.v...
  .....gh..wvwvw..
  ................
`);

export default [
  drawn('mustard_greens', mustard),
  cabbage,
  drawn('kale', kale),
  drawn('perilla', perilla),
  drawn('scallion', scallion),
  drawn('leek', leek),
  drawn('snow_pea', snowPea),
  broadBean,
  drawn('soybean', soybean),
  redBean,
  sesame,
];
