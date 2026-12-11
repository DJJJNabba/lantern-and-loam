/**
 * Tea icons (category `tea`): fresh leaf grades -> process intermediates -> finished teas -> blends.
 * The intermediates are drawn as a colour PROCESS: bright green (fresh) -> olive (withered) -> dark green curls
 * (rolled) -> copper-edged (half-oxidised) -> copper-brown (full) -> finished tea in its own vessel.
 * Finished teas: green = cream paper pouch + jade cord, black = kraft pouch + red cord, oolong = clay caddy,
 * white = porcelain caddy, powdered = lacquered tin, dark brick = paper-wrapped cake with a red seal.
 * Blends reuse their base tea's vessel and put the added flower/fruit/grain in front (lower right).
 */
import { Mask, box3q, contactLine, glint, icon, type PixelCanvas } from '@/art/kit';
import type { SpriteSource } from '@/core/art';
import { INK, blob, caddy, curlPile, leaf, pouch, stamp, tin, tray, type Inks } from './vessels';

const TEA: Inks = ['tea.1', 'tea.2', 'tea.3', 'tea.4'];
const TEA_PALE: Inks = ['tea.2', 'tea.3', 'tea.4', 'tea.5'];
const TEA_DARK: Inks = ['tea.0', 'tea.1', 'tea.2', 'tea.3'];
const OLIVE: Inks = ['bamboo.0', 'bamboo.1', 'bamboo.2', 'bamboo.3'];

// ------------------------------------------------------------------------------------------------ fresh leaf

/** Common leaf: an upright sprig, two alternate leaves and a bud. */
function teaLeaf(c: PixelCanvas): void {
  c.line(6, 14, 7, 9, 'wood.2'); c.line(7, 8, 8, 5, 'tea.1');
  const a = leaf(c, 7, 11, 14, 8, 5, TEA, { serrate: true });
  const b = leaf(c, 7, 8, 1, 4, 5, TEA, { serrate: true });
  contactLine(c, b, a, -1);
  const bud = leaf(c, 8, 6, 9, 1, 3, TEA_PALE, { rib: false });
  contactLine(c, bud, b, -1);
  glint(c, 3, 4, 'tea.5');
}

/** First flush: small, pale and furred; two tiny leaves hugging a long bud, with a dew drop. */
function firstFlush(c: PixelCanvas): void {
  c.line(7, 14, 7, 10, 'tea.2');
  const a = leaf(c, 7, 11, 12, 8, 3.6, TEA_PALE);
  const b = leaf(c, 7, 10, 3, 6, 3.6, TEA_PALE);
  contactLine(c, b, a, -1);
  const bud = leaf(c, 7, 10, 8, 2, 3.4, ['tea.3', 'tea.4', 'tea.5', 'mist.4'], { rib: false });
  contactLine(c, bud, b, -1);
  // silver down on the bud
  c.set(7, 4, 'mist.4'); c.set(8, 6, 'mist.3'); c.set(7, 7, 'mist.4');
  // dew drop
  stamp(c, 11, 11, `
    .a.
    abc
    .c.
  `, { a: 'water.5', b: 'snow.3', c: 'water.3' });
}

/** Bold: one thick sun-dark leaf on a reddish stem, a second leaf behind. */
function boldLeaf(c: PixelCanvas): void {
  const back = leaf(c, 6, 10, 2, 3, 5, TEA_DARK);
  c.line(5, 14, 7, 10, 'vermilion.1'); c.set(6, 12, 'vermilion.2');
  const front = leaf(c, 7, 10, 14, 4, 7, ['tea.0', 'tea.1', 'tea.2', 'tea.3']);
  contactLine(c, back, front, -1);
  c.set(8, 9, 'vermilion.2'); c.set(9, 8, 'vermilion.2');
  glint(c, 9, 5, 'tea.4');
}

/** Broad: a single huge leathery leaf filling the slot, side veins visible. */
function broadLeaf(c: PixelCanvas): void {
  const m = leaf(c, 3, 13, 13, 2, 10, ['cedar.1', 'tea.0', 'tea.1', 'tea.2'], { serrate: true });
  // side veins
  for (const [x, y] of [[6, 9], [8, 7], [10, 5], [5, 7], [7, 5], [9, 10], [11, 8]] as const) if (m.has(x, y)) c.set(x, y, 'tea.2');
  for (const [x, y] of [[5, 10], [7, 8], [9, 6]] as const) if (m.has(x, y)) c.set(x, y, 'tea.3');
  c.line(2, 14, 3, 13, 'wood.2');
  glint(c, 6, 5, 'tea.3');
}

/** Silver bud: a plump downy bud in silver over a short green sheath. */
function silverBud(c: PixelCanvas): void {
  c.line(7, 14, 7, 12, 'tea.1');
  const bud = leaf(c, 7, 13, 9, 1, 6, ['mist.0', 'mist.1', 'mist.3', 'snow.2'], { rib: false });
  const sheathL = leaf(c, 7, 14, 3, 8, 3.6, TEA);
  const sheathR = leaf(c, 8, 14, 12, 9, 3.4, TEA);
  contactLine(c, bud, sheathL.union(sheathR), -1);
  // green blush near the base of the bud, silver fuzz specks on the lit edge
  c.set(8, 10, 'tea.4'); c.set(9, 9, 'tea.3'); c.set(8, 9, 'tea.4'); c.set(9, 10, 'tea.3');
  c.set(6, 6, 'snow.3'); c.set(6, 8, 'snow.3'); c.set(7, 4, 'snow.3');
  glint(c, 7, 3, 'snow.3');
}

/** Shade leaf: thin, vivid, silky, three slender blades. */
function shadeLeaf(c: PixelCanvas): void {
  const J: Inks = ['moss.2', 'moss.3', 'moss.4', 'moss.5'];
  c.line(7, 14, 8, 8, 'moss.2');
  const a = leaf(c, 8, 10, 14, 3, 3.4, J);
  const b = leaf(c, 7, 11, 1, 5, 3.4, J);
  const m = leaf(c, 8, 9, 8, 1, 3, ['moss.3', 'moss.4', 'moss.5', 'moss.5'], { rib: false });
  contactLine(c, m, a, -1); contactLine(c, b, m, -1);
  glint(c, 11, 6, 'snow.3'); glint(c, 3, 6, 'moss.5');
}

// ------------------------------------------------------------------------------------------------ intermediates

/** Withered: three limp olive leaves slumped together. */
function withered(c: PixelCanvas): void {
  const a = leaf(c, 7, 4, 2, 13, 4.2, OLIVE, { bend: -2 });
  const b = leaf(c, 8, 4, 14, 12, 4.2, OLIVE, { bend: 2 });
  const m = leaf(c, 7, 3, 8, 14, 4.6, ['bamboo.0', 'bamboo.1', 'bamboo.3', 'bamboo.3'], { bend: 1.5 });
  contactLine(c, a, m, -1); contactLine(c, b, m, -1);
  c.set(7, 2, 'wood.2'); c.set(8, 2, 'wood.1');
  c.set(5, 11, 'earth.3'); c.set(11, 10, 'earth.3'); // browning tips
  glint(c, 6, 6, 'bamboo.4');
}

/** Withered broad: one big leaf gone soft, drooping over itself, hay-coloured. */
function witheredBroad(c: PixelCanvas): void {
  const back = leaf(c, 2, 4, 13, 13, 7.5, ['earth.1', 'bamboo.0', 'bamboo.1', 'bamboo.2'], { bend: 2.5, serrate: true });
  const fold = leaf(c, 12, 3, 6, 11, 4.6, ['earth.2', 'earth.3', 'bamboo.2', 'bamboo.3'], { bend: -1.5 });
  contactLine(c, fold, back, -1);
  c.set(1, 3, 'wood.2'); c.set(2, 3, 'wood.1');
  glint(c, 10, 5, 'bamboo.4');
}

/** Rolled: a heap of tight dark-green twists. */
function rolled(c: PixelCanvas): void {
  tray(c, 'back');
  curlPile(c, 8, 8, 5.6, 4.2, ['tea.0', 'tea.1', 'tea.2', 'tea.3'], { seed: 1 });
  tray(c, 'front');
}

/** Half-oxidised: olive curls blushing copper at the edges. */
function oxLight(c: PixelCanvas): void {
  tray(c, 'back');
  curlPile(c, 8, 8, 5.6, 4.2, ['earth.1', 'bamboo.1', 'bamboo.2', 'copper.2'], { accent: 'copper.3', seed: 2 });
  tray(c, 'front');
}

/** Full-oxidised: deep copper-brown curls. */
function oxFull(c: PixelCanvas): void {
  tray(c, 'back');
  curlPile(c, 8, 8, 5.6, 4.2, ['wood.0', 'copper.0', 'copper.1', 'copper.2'], { accent: 'copper.3', seed: 3 });
  tray(c, 'front');
}

/** Shade flakes: crisp jade flakes, flat and angular, in a little drift. */
function shadeFlakes(c: PixelCanvas): void {
  // a folded paper sheet with a drift of crisp jade flakes on it
  stamp(c, 1, 8, `
    ..yxxxxxxxxxy.
    .yxxxxxxxxxxyz
    yxxxxxxxxxxyzz
    zyyyyyyyyyyzz.
    .zzzzzzzzzzz..
  `, { x: 'paper.4', y: 'paper.3', z: 'paper.2' });
  stamp(c, 2, 3, `
    .....ab......
    ...aabbc..a..
    ..abbcabbcbc.
    .abbcabbbcdd.
    aabcdbbccdd..
    .bccdcdcddd..
    ..dd...dd....
  `, { a: 'tea.5', b: 'tea.4', c: 'tea.3', d: 'tea.2' });
  // a few loose flakes on the paper
  c.set(3, 11, 'tea.3'); c.set(11, 11, 'tea.4'); c.set(12, 11, 'tea.3'); c.set(9, 11, 'tea.2');
  glint(c, 7, 3, 'snow.3');
}

/** Pressed leaf cake: a round cake of pressed leaf in folded mulberry paper with a red seal. */
function leafCake(c: PixelCanvas): void {
  // a pressed cake of tea leaves wrapped in folded mulberry paper, a red maker's seal on top; the paper is torn at the
  // front edge so the dark pressed leaf shows through
  const side = new Mask(16, 16).addEllipse(8, 10, 6.5, 3).addRect(2, 7, 13, 3);
  blob(c, side, ['paper.0', 'paper.1', 'paper.2', 'paper.3'], { ambient: 0.3, flat: 0.4 });
  for (const [x, y, k] of [[9, 10, 'earth.1'], [10, 10, 'tea.1'], [11, 10, 'earth.1'], [10, 11, 'earth.2'], [11, 11, 'tea.0'], [12, 10, 'earth.2'], [11, 9, 'tea.1']] as const) c.set(x, y, k);
  c.set(9, 9, 'paper.4'); c.set(12, 9, 'paper.4');
  const top = Mask.ellipse(16, 16, 8, 7, 6.5, 3);
  top.each((x, y) => {
    const ang = Math.atan2(y + 0.5 - 7, (x + 0.5 - 8) * 0.46);
    const u = ((ang + Math.PI) / (Math.PI / 4)) % 1;
    const lit = x + y < 15;
    c.set(x, y, u < 0.16 ? 'paper.2' : lit ? 'paper.4' : 'paper.3');
  });
  c.set(8, 7, 'paper.1'); c.set(7, 7, 'paper.2');
  // the seal: a small red square with a pale mark
  stamp(c, 4, 6, `
    aab
    acb
    bbb
  `, { a: 'vermilion.3', b: 'vermilion.1', c: 'paper.4' });
  glint(c, 11, 5, 'white');
}

// ------------------------------------------------------------------------------------------------ finished

const leafStamp = (c: PixelCanvas, x: number, y: number, a: string, b: string): void =>
  stamp(c, x, y, `
    .ab
    aab
    ab.
  `, { a, b });

function greenPouch(c: PixelCanvas, dx = 0, dy = 0, small = false): void {
  pouch(c, { dx, dy, cord: ['tea.3', 'tea.1'], small });
  leafStamp(c, 6 + dx, 8 + dy, 'tea.2', 'tea.1');
  c.set(8 + dx, 7 + dy, 'tea.1');
}
function blackPouch(c: PixelCanvas, dx = 0, dy = 0, small = false): void {
  pouch(c, { dx, dy, paper: INK.kraft, cord: ['vermilion.3', 'vermilion.1'], small });
  // red brushed mark
  stamp(c, 6 + dx, 8 + dy, `
    aa.
    .ab
    .bb
  `, { a: 'vermilion.2', b: 'vermilion.1' });
}
function oolongCaddy(c: PixelCanvas, dx = 0, dy = 0, rx = 5.2): void {
  caddy(c, { cx: 8 + dx, top: 1 + dy, rx, h: 10, body: INK.clay, lid: ['clay.0', 'clay.1', 'clay.2', 'clay.3'], knob: 'moss.3' });
  // celadon glaze band
  for (let x = 3 + dx; x <= 13 + dx; x++) if (c.get(x, 6 + dy) && c.get(x, 7 + dy)) { c.set(x, 6 + dy, x < 8 + dx ? 'moss.4' : x < 11 + dx ? 'moss.3' : 'moss.2'); }
  // small paper label with a red mark
  stamp(c, 6 + dx, 9 + dy, `
    xxy
    x!y
    yyz
  `, { x: 'paper.4', y: 'paper.3', z: 'paper.2', '!': 'vermilion.2' });
  glint(c, 5 + dx, 6 + dy, 'clay.3');
}
function whiteCaddy(c: PixelCanvas, dx = 0, dy = 0, rx = 5): void {
  caddy(c, { cx: 8 + dx, top: 1 + dy, rx, h: 10, body: INK.porcelain, lid: INK.porcelain, knob: 'indigo.3' });
  // indigo brushed sprig
  stamp(c, 6 + dx, 7 + dy, `
    a...
    .ab.
    ..ba
    .a..
  `, { a: 'indigo.3', b: 'indigo.4' });
  c.set(4 + dx, 12 + dy, 'indigo.3'); c.set(10 + dx, 12 + dy, 'indigo.2');
  glint(c, 4 + dx, 6 + dy, 'snow.3');
}

function greenTea(c: PixelCanvas): void {
  greenPouch(c);
  glint(c, 4, 8, 'paper.4');
}
function blackTea(c: PixelCanvas): void {
  blackPouch(c, -1, 0);
  // wiry coppery leaves spilled in front
  stamp(c, 10, 11, `
    .ab..
    abcab
    .bcc.
  `, { a: 'copper.2', b: 'copper.1', c: 'wood.1' });
}
function oolongTea(c: PixelCanvas): void {
  oolongCaddy(c, 0, 1);
}
function whiteTea(c: PixelCanvas): void {
  whiteCaddy(c, 0, 1);
}
function powderedTea(c: PixelCanvas): void {
  tin(c, { x: 3, y: 2, w: 9, h: 12, body: ['ink.1', 'indigo.1', 'indigo.2', 'indigo.3'], lid: ['ink.1', 'indigo.2', 'indigo.3', 'indigo.4'] });
  // jade label band
  for (let x = 4; x <= 10; x++) { c.set(x, 8, x < 8 ? 'tea.4' : 'tea.3'); c.set(x, 9, x < 8 ? 'tea.3' : 'tea.2'); c.set(x, 10, x < 8 ? 'tea.4' : 'tea.3'); }
  c.set(6, 9, 'paper.4'); c.set(7, 9, 'paper.3');
  // a small heap of powder spilled at the foot
  stamp(c, 10, 11, `
    .ab.
    abbc
    bbccd
  `, { a: 'tea.5', b: 'tea.4', c: 'tea.3', d: 'tea.2' });
  glint(c, 5, 4, 'indigo.4');
}
function darkBrick(c: PixelCanvas): void {
  // a pressed brick in 3/4, wrapped in paper torn at one corner, twine across, a red stamped seal
  box3q(c, 2, 4, 12, 5, 5, { ramp: ['paper.0', 'paper.1', 'paper.2', 'paper.3', 'paper.4'], steps: [4, 3, 2, 1, 0] });
  // torn corner showing the dark aged tea
  stamp(c, 10, 8, `
    ...ab
    ..abc
    .abcc
    abccc
    bccc.
  `, { a: 'earth.3', b: 'earth.2', c: 'earth.1' });
  // twine
  c.vline(6, 4, 13, 'wood.2'); c.set(6, 4, 'wood.3'); c.set(6, 5, 'wood.3'); c.set(6, 6, 'wood.3');
  // seal on the top face
  stamp(c, 8, 5, `
    ab
    bb
  `, { a: 'vermilion.3', b: 'vermilion.1' });
  c.set(9, 6, 'vermilion.2');
  glint(c, 3, 4, 'snow.3');
}

// ------------------------------------------------------------------------------------------------ blends

function jasmine(c: PixelCanvas): void {
  greenPouch(c, -1, -1, true);
  stamp(c, 9, 9, `
    ...ab..
    .acabc.
    .abdbc.
    ..ccb.e
    ...eef.
    ..eff..
  `, { a: 'snow.3', b: 'mist.3', c: 'mist.1', d: 'straw.3', e: 'leaf.3', f: 'leaf.1' });
}
function toastedRice(c: PixelCanvas): void {
  greenPouch(c, -1, -1, true);
  stamp(c, 8, 10, `
    ...ab.a.
    .abcaccb
    abccbcdc
    .bcddcdd
  `, { a: 'paper.4', b: 'straw.2', c: 'straw.1', d: 'earth.2' });
}
function plumOolong(c: PixelCanvas): void {
  oolongCaddy(c, -1, 0, 5);
  stamp(c, 9, 9, `
    ...ab.
    .ccdc.
    cddddc
    cdeddc
    cdddcc
    .cccc.
  `, { a: 'wood.2', b: 'leaf.3', c: 'moss.2', d: 'moss.4', e: 'moss.5' });
  // the cut face of a slice
  c.set(10, 11, 'bamboo.4'); c.set(11, 11, 'bamboo.4');
}
function gingerBlack(c: PixelCanvas): void {
  blackPouch(c, -1, -1, true);
  // two coins of dried ginger
  stamp(c, 8, 8, `
    ..ddd...
    .dabcd..
    .dbbcdd.
    ..dddabd
    ....dbcd
    .....dd.
  `, { a: 'straw.4', b: 'straw.3', c: 'straw.2', d: 'earth.3' });
}
function chrysanthemumWhite(c: PixelCanvas): void {
  whiteCaddy(c, -1, -1, 4.5);
  stamp(c, 8, 8, `
    ..a.a..
    .abab.a
    abbcbba
    .bcdcb.
    abbcbbe
    .ebeb.e
    ..e.e..
  `, { a: 'straw.4', b: 'straw.3', c: 'autumn.4', d: 'autumn.3', e: 'straw.1' });
}
function sunfruitBlack(c: PixelCanvas): void {
  blackPouch(c, -1, -1, true);
  // a dried citrus wheel: rind ring, alternating segments, pale centre
  stamp(c, 8, 8, `
    ..dddd.
    .dbcbbd
    dcbcbcd
    dbbacbd
    dcbcbcd
    .dbcbd.
    ..ddd..
  `, { a: 'autumn.5', b: 'autumn.4', c: 'autumn.3', d: 'autumn.2' });
}

export default [
  icon({ id: 'item.tea_leaf', draw: teaLeaf }),
  icon({ id: 'item.tea_leaf_first_flush', draw: firstFlush }),
  icon({ id: 'item.tea_leaf_bold', draw: boldLeaf }),
  icon({ id: 'item.tea_leaf_broad', draw: broadLeaf }),
  icon({ id: 'item.tea_bud', draw: silverBud }),
  icon({ id: 'item.tea_leaf_shade', draw: shadeLeaf }),
  icon({ id: 'item.withered_leaf', draw: withered }),
  icon({ id: 'item.withered_broad_leaf', draw: witheredBroad }),
  icon({ id: 'item.rolled_leaf', draw: rolled }),
  icon({ id: 'item.oxidised_leaf_light', draw: oxLight }),
  icon({ id: 'item.oxidised_leaf_full', draw: oxFull }),
  icon({ id: 'item.shade_flakes', draw: shadeFlakes }),
  icon({ id: 'item.leaf_cake', draw: leafCake }),
  icon({ id: 'item.green_tea', draw: greenTea }),
  icon({ id: 'item.oolong_tea', draw: oolongTea }),
  icon({ id: 'item.black_tea', draw: blackTea }),
  icon({ id: 'item.white_tea', draw: whiteTea }),
  icon({ id: 'item.powdered_tea', draw: powderedTea }),
  icon({ id: 'item.dark_brick_tea', draw: darkBrick }),
  icon({ id: 'item.jasmine_green_tea', draw: jasmine }),
  icon({ id: 'item.plum_oolong', draw: plumOolong }),
  icon({ id: 'item.ginger_black_tea', draw: gingerBlack }),
  icon({ id: 'item.chrysanthemum_white_tea', draw: chrysanthemumWhite }),
  icon({ id: 'item.toasted_rice_tea', draw: toastedRice }),
  icon({ id: 'item.sunfruit_black_tea', draw: sunfruitBlack }),
] satisfies SpriteSource[];
