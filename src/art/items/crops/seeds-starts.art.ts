/**
 * Living starts sold as "seeds": paddy seedling bundles, tea cuttings in clay plugs, berry canes, mushroom spawn,
 * slips, sets, corms and crowns. Each family shares bones; colours and the special detail come from the crop.
 */
import { Mask, contactLine, glint, shadeBlob, type Ink, type PixelCanvas } from '@/art/kit';
import { blob, dots, drawn, leaf, px, serrate, taper } from './shared';

// ---------------------------------------------------------------------------------------------- paddy seedlings

const SEEDLINGS = `
  ................
  ....h...k..h....
  ....hk..k.kh....
  .....hk.kkh.....
  ..h..hkkkh..k...
  ...hkdhkkhdkk...
  ....ddhkkhdd....
  .....dhkkhd.....
  ......bkkb......
  ......tttt......
  ......sbbs......
  .....mnmmnm.....
  ....mnmmnmmn....
  .....rmnnmr.....
  ......r..r......
  ................
`;
/** A tied bundle of paddy seedlings, mud still clinging to the roots. `b`/`s` are the stem base colours. */
function seedlings(id: string, o: { h: Ink; k: Ink; d: Ink; b: Ink; s: Ink }) {
  return px(id, { ...o, t: 'straw.3', m: 'earth.2', n: 'earth.1', r: 'paper.2' }, SEEDLINGS);
}

// ---------------------------------------------------------------------------------------------- tea cuttings

/** Clay plug (a little root-bound pot of clay soil) at the bottom of a cutting. */
function plug(c: PixelCanvas): void {
  const m = new Mask(16, 16).addEllipse(8, 12.2, 3.8, 2.6).addRect(4, 10, 8, 2);
  shadeBlob(c, m, { ramp: ['clay.0', 'clay.1', 'clay.2', 'clay.3'], ambient: 0.3 });
  c.hline(5, 10, 10, 'earth.1'); c.set(5, 10, 'earth.2'); c.set(6, 10, 'earth.2');
  dots(c, [[3, 13, 'paper.2'], [12, 14, 'paper.2']]);
}

/** A tea cutting: woody stem from a clay plug, leaves from `ramp`, `tip` paints the cultivar's special growth. */
function teaCutting(leaves: ReadonlyArray<readonly [number, number, number, number, number]>, o: { ramp?: string; steps?: [number, number, number, number]; stem?: Ink; thick?: boolean; tip?: (c: PixelCanvas) => void } = {}) {
  return (c: PixelCanvas): void => {
    c.line(8, 10, 8, 3, o.stem ?? 'wood.2');
    if (o.thick) { c.line(9, 10, 9, 5, 'wood.1'); dots(c, [[7, 8, 'wood.3'], [10, 6, 'wood.2']]); }
    let prev: Mask | undefined;
    for (const [ax, ay, bx, by, w] of leaves) {
      const m = leaf(c, ax, ay, bx, by, w, o.ramp ?? 'tea', o.steps ?? [1, 2, 3, 4]);
      if (prev) contactLine(c, m, prev, -1);
      prev = prev ? prev.union(m) : m;
    }
    o.tip?.(c);
    plug(c);
  };
}

// ---------------------------------------------------------------------------------------------- berry canes

function roots(c: PixelCanvas, x: number, y: number): void {
  dots(c, [[x - 1, y + 1, 'paper.2'], [x, y + 1, 'wood.3'], [x + 1, y + 1, 'paper.1'], [x - 2, y + 2, 'paper.1'], [x, y + 2, 'paper.2'], [x + 2, y + 2, 'paper.2'], [x - 1, y + 3, 'paper.1'], [x + 1, y + 3, 'paper.1']]);
  dots(c, [[x - 1, y, 'earth.2'], [x, y, 'earth.1'], [x + 1, y, 'earth.2']]);
}

/** Thimbleberry Cane: a smooth rooted cane with two fuzzy maple-shaped leaves. */
function thimbleberryCane(c: PixelCanvas): void {
  c.line(7, 11, 8, 2, 'wood.3'); c.line(8, 11, 9, 3, 'wood.2');
  for (const [x, y, r] of [[4.4, 5, 3], [11.6, 7, 2.8]] as const) {
    const m = blob(c, x, y, r, r * 0.9, 'leaf');
    serrate(c, m, 2);
    c.line(Math.round(x), Math.round(y), 8, Math.round(y) + 1, 'leaf.1');
  }
  dots(c, [[8, 1, 'tea.4'], [9, 2, 'tea.3']]);
  roots(c, 8, 11);
}

/** Lantern Gooseberry Start: a leggy seedling, a few leaves and one empty papery husk hanging. */
function gooseberryStart(c: PixelCanvas): void {
  c.line(6, 11, 6, 6, 'leaf.1'); c.line(6, 6, 8, 2, 'leaf.1'); c.line(7, 5, 11, 5, 'leaf.1');
  leaf(c, 8, 2, 4, 1.5, 2.6, 'leaf', [1, 2, 3, 4]);
  leaf(c, 6, 7, 2, 7.5, 2.6, 'leaf', [1, 2, 3, 4]);
  // the papery husk
  const h = new Mask(16, 16).addEllipse(11.5, 9, 2.6, 2.8).addPolygon([[10.5, 6.5], [11.5, 5], [12.5, 6.5]]);
  shadeBlob(c, h, { ramp: ['straw.1', 'straw.2', 'paper.2', 'paper.3'], ambient: 0.35 });
  dots(c, [[11, 8, 'straw.1'], [11, 10, 'straw.1'], [12, 11, 'straw.1'], [11, 6, 'straw.2']]);
  roots(c, 6, 11);
}

/** Frost Currant Cutting: a bare, dark, resinous twig with fat plum buds and a root tuft. */
const currantCutting = px('frost_currant_seeds', { c: 'wood.2', b: 'wood.1', p: 'plum.3', q: 'plum.1', r: 'earth.2', w: 'paper.2', s: 'straw.3' }, `
  ................
  ...........pq...
  ..........cbq...
  .........cb.....
  ...pq...cb......
  ...qcb.cbs......
  .....cbcb.......
  ......cb........
  .....cb.........
  ....cbpq........
  ....cb.q........
  ...cb...........
  ..rcbr..........
  ..wrrw..........
  ...ww...........
  ................
`);

// ---------------------------------------------------------------------------------------------- mushroom spawn

/** Cedar Cap Spawn: three wooden dowel plugs, end grain showing, furred with white threads. */
const cedarSpawn = px('cedar_cap_seeds', { e: 'wood.5', d: 'wood.4', f: 'wood.3', c: 'wood.3', b: 'wood.2', w: 'paper.4', v: 'white' }, `
  ................
  ................
  .edewvcb........
  .dfdwccb........
  .edewwbb........
  ................
  ......edewvcb...
  ......dfdwccb...
  ......edewwbb...
  ................
  ..edewvcb.......
  ..dfdwccb.......
  ..edewwbb.......
  ................
  ................
  ................
`);

/** Lantern Ear Spawn: a paper cup of sawdust pellets threaded with a faint amber web. */
function earSpawn(c: PixelCanvas): void {
  const cup = new Mask(16, 16).addPolygon([[2.5, 8], [13.5, 8], [12, 14.5], [4, 14.5]]);
  shadeBlob(c, cup, { ramp: ['paper.1', 'paper.2', 'paper.3', 'paper.4'], ambient: 0.4, flat: 0.5 });
  c.hline(3, 12, 8, 'paper.4');
  for (const [x, y] of [[4, 6], [6, 5], [8, 6], [10, 5], [12, 6], [5, 7], [7, 7], [9, 7], [11, 7], [7, 4], [9, 4]] as const) {
    c.set(x, y, 'wood.4'); c.set(x + 1, y, 'wood.3');
  }
  dots(c, [[5, 6, 'autumn.4'], [6, 6, 'autumn.4'], [8, 5, 'autumn.5'], [9, 6, 'autumn.4'], [10, 6, 'autumn.4'], [11, 5, 'autumn.4'], [8, 3, 'autumn.4']]);
  dots(c, [[6, 11, 'autumn.3'], [7, 11, 'autumn.3'], [8, 10, 'autumn.3'], [9, 11, 'autumn.3'], [10, 11, 'autumn.3']]);
}

/** Frost Enoki Spawn: a cold, fogged glass jar packed with white spawn, cloth-tied lid. */
function enokiSpawn(c: PixelCanvas): void {
  const jar = new Mask(16, 16).addEllipse(8, 10, 4.8, 4.2).addRect(4, 5, 8, 5);
  shadeBlob(c, jar, { ramp: ['sky.0', 'sky.1', 'sky.2', 'snow.1', 'snow.2'], ambient: 0.4 });
  // spawn inside
  new Mask(16, 16).addEllipse(8, 11, 3.6, 2.8).each((x, y) => c.set(x, y, (x + y) % 3 ? 'paper.4' : 'paper.3'));
  for (let y = 7; y <= 13; y++) c.set(5, y, 'snow.3');
  // fog
  dots(c, [[6, 6, 'snow.3'], [7, 6, 'snow.3'], [10, 7, 'snow.2'], [9, 6, 'snow.2']]);
  // cloth lid + string
  c.rect(4, 3, 8, 2, 'indigo.3'); c.hline(4, 11, 3, 'indigo.4'); c.hline(3, 12, 5, 'straw.2'); c.set(12, 5, 'straw.1');
  dots(c, [[3, 6, 'indigo.3'], [12, 6, 'indigo.2'], [13, 7, 'straw.2'], [13, 8, 'straw.1']]);
}

// ---------------------------------------------------------------------------------------------- slips, sets, corms, crowns

/** Sweet Potato Slips: two rooted vine cuttings with heart-shaped leaves. */
function sweetPotatoSlips(c: PixelCanvas): void {
  c.line(5, 12, 7, 3, 'plum.2'); c.line(9, 12, 10, 5, 'plum.2');
  for (const [x, y, r] of [[5, 3.5, 2.4], [10, 3, 2.3], [11.6, 7.4, 2.2], [3.8, 7.6, 2.2]] as const) {
    const m = blob(c, x, y, r, r * 0.92, 'leaf');
    c.set(Math.round(x), Math.round(y - r) , 0);
    void m;
  }
  dots(c, [[5, 13, 'paper.2'], [4, 14, 'paper.1'], [6, 14, 'paper.2'], [9, 13, 'paper.2'], [10, 14, 'paper.1'], [8, 14, 'paper.2']]);
}

/** Ginger Sets: fat nubs of root with green eyes swelling at the joints. */
function gingerSets(c: PixelCanvas): void {
  const tan = ['wood.2', 'wood.3', 'wood.4', 'wood.5'] as const;
  taper(c, 3, 7, 7, 5, 2.4, 2, tan);
  taper(c, 7, 11, 12.5, 9.5, 2.6, 2.4, tan);
  taper(c, 3, 12, 5, 13, 1.8, 1.6, tan);
  dots(c, [[7, 4, 'leaf.3'], [8, 3, 'leaf.4'], [8, 4, 'leaf.2'], [12, 8, 'leaf.3'], [13, 7, 'leaf.4'], [13, 8, 'leaf.2'], [6, 9, 'leaf.3'], [6, 8, 'leaf.4'],
    [5, 6, 'wood.2'], [9, 10, 'wood.2'], [10, 11, 'wood.2']]);
}

/** Taro Corms: hairy little ringed corms, each with a pink bud pushing up at the crown. */
function taroCorms(c: PixelCanvas): void {
  for (const [x, y, r] of [[5, 9.5, 3.2], [11, 10.6, 2.9]] as const) {
    blob(c, x, y, r, r * 1.05, ['earth.1', 'earth.2', 'earth.3', 'earth.4']);
    for (const dy of [-1, 1]) for (let dx = -2; dx <= 2; dx++) if ((dx & 1) === 0) c.set(Math.round(x) + dx, Math.round(y) + dy, 'earth.1');
    dots(c, [[Math.round(x), Math.round(y - r) - 1, 'blossom.3'], [Math.round(x), Math.round(y - r) - 2, 'blossom.4'], [Math.round(x) + 1, Math.round(y - r) - 1, 'blossom.2']]);
    dots(c, [[Math.round(x - r), Math.round(y), 'earth.3'], [Math.round(x + r), Math.round(y) - 1, 'earth.2']]);
  }
}

/** Water Chestnut Corms: small dark ringed corms, each with a pointed shoot like a tiny horn. */
function chestnutCorms(c: PixelCanvas): void {
  for (const [x, y] of [[5, 10], [10.5, 11.5], [9, 6]] as const) {
    blob(c, x, y, 2.8, 2.1, ['ink.1', 'plum.0', 'earth.1', 'earth.2', 'wood.3']);
    c.hline(Math.round(x) - 1, Math.round(x) + 1, Math.round(y), 'wood.2');
    dots(c, [[Math.round(x), Math.round(y) - 3, 'tea.3'], [Math.round(x) + 1, Math.round(y) - 4, 'tea.4']]);
  }
}

/** Streamroot Crown: a trimmed green stub crowned with heart-shaped leaves on short stems. */
function streamrootCrown(c: PixelCanvas): void {
  dots(c, [[6, 7, 'leaf.2'], [10, 7, 'leaf.2'], [8, 6, 'leaf.2'], [5, 6, 'leaf.1'], [11, 6, 'leaf.1'], [8, 5, 'leaf.1']]);
  for (const [x, y] of [[3.8, 4.2], [12.2, 4.2], [8, 2.6]] as const) {
    blob(c, x, y, 2.7, 2.3, 'leaf');
    c.set(Math.round(x), Math.round(y - 2.3), 0);
  }
  taper(c, 8, 9, 8, 13, 2.6, 2.2, ['moss.1', 'moss.2', 'moss.3', 'moss.4']);
  dots(c, [[7, 10, 'moss.4'], [9, 11, 'moss.2'], [7, 12, 'moss.2'], [6, 14, 'paper.2'], [10, 14, 'paper.1']]);
}

/** Goldthread Crocus Corms: two thumbnail corms in papery, fibrous husks, a lilac tip peeking. */
function crocusCorms(c: PixelCanvas): void {
  for (const [x, y, r] of [[5.5, 9.5, 3.2], [11, 10.8, 2.8]] as const) {
    const m = new Mask(16, 16).addEllipse(x, y, r, r * 0.9).addPolygon([[x - 1.2, y - r * 0.6], [x, y - r - 2], [x + 1.2, y - r * 0.6]]);
    shadeBlob(c, m, { ramp: ['straw.1', 'straw.2', 'paper.2', 'paper.3'], ambient: 0.35 });
    for (let k = -1; k <= 1; k++) c.line(Math.round(x + k * 1.5), Math.round(y + r * 0.7), Math.round(x), Math.round(y - r), 'straw.1');
  }
  dots(c, [[5, 5, 'plum.3'], [5, 4, 'plum.4'], [11, 7, 'plum.3']]);
}

/** Night Jasmine Cuttings: rooted twigs bundled in damp indigo cloth, a furled white bud at each tip. */
function jasmineCuttings(c: PixelCanvas): void {
  c.line(5, 9, 3, 3, 'cedar.1'); c.line(8, 9, 8, 2, 'cedar.1'); c.line(10, 9, 13, 3, 'cedar.1');
  dots(c, [[3, 2, 'paper.4'], [2, 2, 'paper.3'], [8, 1, 'paper.4'], [7, 1, 'paper.3'], [13, 2, 'paper.4'], [12, 2, 'blossom.4'],
    [4, 5, 'cedar.3'], [5, 5, 'cedar.2'], [9, 4, 'cedar.3'], [12, 5, 'cedar.3'], [11, 5, 'cedar.2']]);
  const cloth = new Mask(16, 16).addEllipse(8, 11.6, 5, 2.8).addRect(4, 9, 8, 2);
  shadeBlob(c, cloth, { ramp: ['indigo.1', 'indigo.2', 'indigo.3', 'indigo.4'], ambient: 0.3 });
  c.hline(4, 11, 10, 'straw.2'); c.set(11, 10, 'straw.1');
  dots(c, [[6, 12, 'indigo.4'], [9, 13, 'indigo.4']]);
}

/** Paper Orchid Plantlet: a tiny orchid clinging to a scrap of bark by thirsty silver-grey roots. */
function orchidPlantlet(c: PixelCanvas): void {
  const bark = new Mask(16, 16).addPolygon([[1.5, 10], [14.5, 8], [14.5, 12], [1.5, 14]]);
  bark.each((x, y) => c.set(x, y, y <= 9 + (x < 8 ? 1 : 0) ? 'wood.3' : (x + y * 2) % 5 === 0 ? 'wood.0' : y > 12 ? 'wood.1' : 'wood.2'));
  leaf(c, 8, 8, 3, 4, 3, 'moss', [1, 2, 3, 4]);
  leaf(c, 8, 8, 13, 3.5, 3, 'moss', [2, 3, 4, 5]);
  dots(c, [[7, 9, 'mist.1'], [6, 10, 'mist.2'], [5, 11, 'mist.1'], [9, 9, 'mist.2'], [10, 10, 'mist.1'], [11, 11, 'mist.2'], [8, 10, 'mist.1'], [8, 11, 'mist.2'], [4, 12, 'mist.2']]);
  dots(c, [[8, 3, 'paper.4'], [8, 2, 'white'], [7, 3, 'paper.3'], [8, 4, 'moss.2'], [8, 5, 'moss.2'], [8, 6, 'moss.2'], [8, 7, 'moss.2']]);
}

export default [
  seedlings('rice_seeds', { h: 'leaf.3', k: 'tea.4', d: 'leaf.2', b: 'leaf.2', s: 'leaf.1' }),
  seedlings('sticky_rice_seeds', { h: 'tea.4', k: 'tea.5', d: 'tea.3', b: 'mist.4', s: 'paper.4' }),
  seedlings('black_rice_seeds', { h: 'leaf.2', k: 'leaf.3', d: 'plum.2', b: 'plum.3', s: 'plum.2' }),

  drawn('tea_kettlewick_seeds', teaCutting([[8, 5, 3, 3, 3.6], [8, 4, 13, 2.5, 3.6], [8, 3, 9, 0.8, 2.6]])),
  drawn('tea_cloud_needle_seeds', teaCutting([[8, 6, 4, 2, 2], [8, 5, 12.5, 2, 2], [8, 4, 6.5, 1, 1.8], [8, 4, 10, 0.8, 1.8]], { ramp: 'moss', steps: [2, 3, 4, 5] })),
  drawn('tea_red_terrace_seeds', teaCutting([[8, 6, 3, 4, 3.4], [8, 5, 13, 4, 3.4]], {
    tip: (c) => { leaf(c, 8, 4, 6, 0.8, 2.6, 'autumn', [1, 2, 3, 4]); leaf(c, 8, 4, 10.5, 1, 2.4, 'autumn', [1, 2, 3, 4]); },
  })),
  drawn('tea_broadleaf_seeds', teaCutting([[8, 6, 2, 3, 5], [9, 5, 14, 4, 4.6]], { ramp: 'leaf', steps: [0, 1, 2, 3], thick: true, stem: 'wood.2' })),
  drawn('tea_silvertip_seeds', teaCutting([[8, 6, 3.5, 4, 3], [8, 5, 12.5, 4, 3]], {
    tip: (c) => { c.line(8, 4, 8, 2, 'tea.2'); dots(c, [[8, 1, 'white'], [7, 1, 'mist.4'], [8, 0, 'mist.3'], [7, 2, 'mist.2'], [9, 1, 'mist.2'], [9, 2, 'mist.3']]); },
  })),
  drawn('tea_shade_jade_seeds', teaCutting([[8, 4, 3, 7, 3.2], [8, 4, 13, 7, 3.2], [8, 3, 6, 1, 2.4]], { ramp: 'tea', steps: [2, 3, 4, 5] })),

  drawn('thimbleberry_seeds', thimbleberryCane),
  drawn('lantern_gooseberry_seeds', gooseberryStart),
  currantCutting,

  cedarSpawn,
  drawn('wood_ear_seeds', earSpawn),
  drawn('enoki_seeds', enokiSpawn),

  drawn('sweet_potato_seeds', sweetPotatoSlips),
  drawn('ginger_seeds', gingerSets),
  drawn('taro_seeds', taroCorms),
  drawn('water_chestnut_seeds', chestnutCorms),
  drawn('streamroot_seeds', streamrootCrown),
  drawn('goldthread_crocus_seeds', crocusCorms),
  drawn('jasmine_seeds', jasmineCuttings),
  drawn('orchid_seeds', orchidPlantlet),
];
void glint;
