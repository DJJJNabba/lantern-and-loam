/**
 * Artisan goods (category `artisan`): jars, crocks, bottles, wheels, bolts, skeins, sacks and dried things.
 * FLAVOURED BASES (ItemDef.flavored; the stack's meta.of names the source): honey, pickles, preserves, fruit_wine,
 * fruit_vinegar, dried_mushroom, dried_fruit, dried_herb, incense. Their contents use neutral colours and leave the
 * lower-right corner fairly quiet so the UI may overlay a small source icon there.
 */
import { Mask, box3q, contactLine, glint, icon, type PixelCanvas } from '@/art/kit';
import type { SpriteSource } from '@/core/art';
import { INK, band, blob, bottle, clothCap, cyl, glassJar, leaf, stamp, twist, type Inks } from './vessels';

/** Glass lip one px wider than the body. */
function lip(c: PixelCanvas, x: number, y: number, w: number): void {
  for (let i = 0; i < w; i++) c.set(x + i, y, i === 0 ? 'mist.3' : i < w / 2 ? 'snow.2' : i === w - 1 ? 'mist.0' : 'mist.2');
}
/** Small cork / stopper on a neck. */
function cork(c: PixelCanvas, x: number, y: number, w: number, h = 2): void {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) c.set(x + i, y + j, i === 0 ? 'wood.4' : i === w - 1 ? 'wood.2' : 'wood.3');
}
/** Paper label rectangle with an optional mark. */
function label(c: PixelCanvas, x: number, y: number, w: number, h: number, mark?: Ink2): void {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) c.set(x + i, y + j, i < w - 1 ? 'paper.4' : 'paper.2');
  for (let i = 0; i < w; i++) c.set(x + i, y + h - 1, i < w - 1 ? 'paper.3' : 'paper.2');
  if (mark) { c.set(x + Math.floor(w / 2) - 1, y + 1, mark[0]); c.set(x + Math.floor(w / 2), y + 1, mark[1]); if (h > 3) c.set(x + Math.floor(w / 2) - 1, y + 2, mark[1]); }
}
type Ink2 = readonly [string, string];

// ------------------------------------------------------------------------------------------------ jars & crocks

function honey(c: PixelCanvas): void {
  glassJar(c, { x: 3, y: 5, w: 9, h: 9, fill: INK.honey, level: 0.85, r: 2 });
  lip(c, 3, 4, 9);
  // wooden dipper leaning out of the jar
  c.line(8, 5, 12, 1, 'wood.3'); c.line(9, 5, 13, 1, 'wood.2');
  c.set(12, 1, 'wood.4');
  // honey drip on the lip
  c.set(9, 4, 'autumn.4'); c.set(9, 5, 'autumn.4');
  glint(c, 5, 8, 'autumn.5');
}

function pickles(c: PixelCanvas): void {
  const body = glassJar(c, { x: 3, y: 5, w: 10, h: 9, fill: ['moss.2', 'moss.3', 'moss.4', 'mist.3'], level: 0.9, r: 2, cloudy: true });
  // neutral chunks in the brine
  for (const [x, y, k] of [[5, 7, 0], [8, 9, 1], [6, 11, 1], [10, 7, 0], [9, 12, 0]] as const) {
    c.set(x, y, k ? 'bamboo.3' : 'paper.3'); c.set(x + 1, y, k ? 'bamboo.2' : 'paper.2'); c.set(x, y + 1, k ? 'bamboo.2' : 'paper.2');
  }
  void body;
  clothCap(c, 2, 1, 12, ['indigo.1', 'indigo.2', 'indigo.3', 'indigo.4'], ['straw.3', 'straw.1']);
  glint(c, 4, 7, 'snow.3');
}

/** Squat open crock. Returns the mouth row y. */
function crock(c: PixelCanvas, o: { x: number; y: number; w: number; h: number; inks: Inks; mouth: Inks }): number {
  const { x, y, w, h } = o;
  const body = new Mask(16, 16).addEllipse(x + w / 2, y + h / 2 + 1, w / 2, h / 2).addRect(x + 1, y + 1, w - 2, h - 2);
  blob(c, body, o.inks, { ambient: 0.28, flat: 0.3 });
  // rim ring + contents surface
  const rim = Mask.ellipse(16, 16, x + w / 2, y + 1.5, w / 2 - 0.5, 1.7);
  rim.each((px, py) => c.set(px, py, o.inks[2]));
  const mouth = Mask.ellipse(16, 16, x + w / 2, y + 1.6, w / 2 - 1.6, 1.1);
  mouth.each((px, py) => c.set(px, py, px < x + w / 2 ? o.mouth[2] : o.mouth[1]));
  return y + 1;
}

function emberKraut(c: PixelCanvas): void {
  crock(c, { x: 2, y: 5, w: 12, h: 9, inks: INK.brownGlaze, mouth: INK.lacquer });
  // heaped red kraut spilling over the rim
  stamp(c, 4, 2, `
    ..abba...
    .abccbab.
    abccdcbca
    .bcdddcc.
  `, { a: 'vermilion.4', b: 'vermilion.3', c: 'vermilion.2', d: 'vermilion.1' });
  // pale glaze drip band
  for (let x = 3; x <= 12; x++) if (c.get(x, 9)) c.set(x, 9, x < 8 ? 'earth.4' : 'earth.3');
  // an ember pepper at the foot
  stamp(c, 10, 11, `
    ...a
    .bcb
    bcd.
    dd..
  `, { a: 'leaf.3', b: 'vermilion.3', c: 'vermilion.2', d: 'vermilion.1' });
  glint(c, 4, 8, 'earth.4');
}

function saltedDuckEgg(c: PixelCanvas): void {
  // a halved duck egg, cut face up: pale blue-green shell, firm white, sunset-orange yolk; salt crystals beside
  Mask.ellipse(16, 16, 8, 9.6, 6, 4.2).each((x, y) => c.set(x, y, x < 8 ? 'water.3' : 'water.2'));
  Mask.ellipse(16, 16, 8, 8.4, 6, 3.6).each((x, y) => c.set(x, y, x < 7 ? 'water.5' : 'water.4'));
  Mask.ellipse(16, 16, 8, 8.4, 5, 2.8).each((x, y) => c.set(x, y, x < 8 && y < 9 ? 'snow.3' : 'snow.2'));
  blob(c, Mask.ellipse(16, 16, 8.5, 8.4, 2.6, 2), ['autumn.2', 'autumn.3', 'autumn.4', 'autumn.5'], { ambient: 0.45 });
  for (let x = 3; x <= 13; x++) if (c.get(x, 13)) c.set(x, 13, 'water.1');
  glint(c, 7, 7, 'autumn.5');
}

function preserves(c: PixelCanvas): void {
  crock(c, { x: 2, y: 5, w: 12, h: 9, inks: INK.cream, mouth: ['vermilion.0', 'vermilion.1', 'vermilion.2', 'vermilion.3'] });
  // wooden spoon standing upright in the set preserve
  c.vline(9, 1, 6, 'wood.3'); c.vline(10, 1, 6, 'wood.2'); c.set(9, 1, 'wood.4');
  // indigo glaze band
  for (let x = 2; x <= 13; x++) if (c.get(x, 9)) c.set(x, 9, x < 8 ? 'indigo.3' : 'indigo.2');
  // a drip of preserve down the rim
  c.set(5, 7, 'vermilion.2'); c.set(5, 8, 'vermilion.1');
  glint(c, 4, 10, 'paper.4');
}

function sweetBeanPaste(c: PixelCanvas): void {
  // red lacquer bowl heaped with dark glossy paste, a little wooden spatula
  const bowl = new Mask(16, 16).addEllipse(8, 9, 6.5, 4.6);
  bowl.each((x, y) => { if (y < 9) bowl.set(x, y, false); });
  blob(c, bowl, INK.lacquer, { ambient: 0.35 });
  const rim = Mask.ellipse(16, 16, 8, 9, 6.5, 2);
  rim.each((x, y) => c.set(x, y, 'ink.1'));
  const paste = new Mask(16, 16).addEllipse(8, 8.2, 5.4, 3.6);
  paste.each((x, y) => { if (y > 10) paste.set(x, y, false); });
  blob(c, paste, ['plum.0', 'plum.1', 'plum.2', 'plum.3'], { ambient: 0.3 });
  c.set(6, 6, 'plum.4'); c.set(7, 6, 'plum.3');
  c.hline(6, 10, 14, 'vermilion.0');
  c.line(10, 6, 14, 2, 'wood.3'); c.set(14, 2, 'wood.4'); c.set(11, 6, 'wood.2');
  glint(c, 5, 7, 'plum.4');
}

function miso(c: PixelCanvas): void {
  crock(c, { x: 1, y: 6, w: 14, h: 8, inks: INK.slate, mouth: INK.kraft });
  // paste mound
  stamp(c, 4, 3, `
    ..aab...
    .abbbbc.
    abbbcccd
  `, { a: 'earth.4', b: 'earth.3', c: 'earth.2', d: 'earth.1' });
  // wooden paddle
  c.line(3, 1, 6, 5, 'wood.3'); c.line(4, 1, 7, 5, 'wood.2'); c.set(3, 1, 'wood.4');
  // rope band
  for (let x = 1; x <= 14; x++) if (c.get(x, 10)) c.set(x, 10, x % 2 ? 'straw.2' : 'straw.1');
  glint(c, 3, 9, 'slate.4');
}

// ------------------------------------------------------------------------------------------------ bottles

function riceWine(c: PixelCanvas): void {
  bottle(c, { x: 3, y: 5, w: 9, h: 9, nw: 3, nh: 4, inks: INK.cream, shoulder: 3, glass: false });
  cork(c, 6, 1, 3, 1);
  c.set(6, 1, 'straw.3'); c.set(7, 1, 'straw.3'); c.set(8, 1, 'straw.1');
  // straw rope round the neck
  band(c, 5, 9, 4, 'straw.3', 'straw.1'); c.set(10, 5, 'straw.1'); c.set(10, 6, 'straw.2');
  // brushed label
  stamp(c, 6, 8, `
    ab
    .a
    ab
  `, { a: 'indigo.2', b: 'indigo.3' });
  glint(c, 4, 7, 'snow.3');
}

function clearRiceWine(c: PixelCanvas): void {
  bottle(c, { x: 4, y: 5, w: 7, h: 9, nw: 3, nh: 4, inks: ['sky.0', 'sky.1', 'sky.2', 'snow.2'], shoulder: 2 });
  cork(c, 6, 1, 3);
  label(c, 5, 8, 5, 4, ['indigo.3', 'indigo.2']);
  glint(c, 5, 6, 'snow.3');
}

function sweetRiceWine(c: PixelCanvas): void {
  glassJar(c, { x: 3, y: 5, w: 10, h: 9, fill: ['paper.1', 'paper.2', 'paper.3', 'snow.2'], level: 0.85, r: 2 });
  // floating grains
  for (const [x, y] of [[5, 7], [8, 8], [10, 7], [6, 10], [9, 11], [11, 10]] as const) c.set(x, y, 'snow.3');
  clothCap(c, 2, 1, 12, ['blossom.1', 'blossom.2', 'blossom.3', 'blossom.4'], ['paper.4', 'paper.2']);
  glint(c, 4, 7, 'snow.3');
}

function inkRiceWine(c: PixelCanvas): void {
  bottle(c, { x: 4, y: 5, w: 8, h: 9, nw: 2, nh: 4, inks: INK.wine, shoulder: 3 });
  cork(c, 7, 1, 2);
  // red lacquer neck wrap and label
  band(c, 7, 8, 3, 'vermilion.3', 'vermilion.1');
  label(c, 6, 8, 4, 4, ['vermilion.2', 'vermilion.1']);
  glint(c, 5, 7, 'plum.4');
}

function hillMead(c: PixelCanvas): void {
  // gourd bottle: small upper bulb, big lower bulb
  const lower = Mask.ellipse(16, 16, 8, 10.5, 5, 3.8);
  const upper = Mask.ellipse(16, 16, 8, 5.5, 3, 2.4);
  blob(c, lower, INK.honey, { ambient: 0.32 });
  blob(c, upper, INK.honey, { ambient: 0.32 });
  // cord at the waist
  band(c, 6, 10, 7, 'vermilion.3', 'vermilion.1'); c.set(10, 8, 'vermilion.1'); c.set(11, 9, 'vermilion.2');
  // wax-dipped stopper
  stamp(c, 7, 1, `
    ab
    ab
  `, { a: 'straw.4', b: 'straw.2' });
  c.set(6, 3, 'straw.3'); c.set(9, 3, 'straw.1');
  glint(c, 5, 9, 'snow.3'); glint(c, 7, 4, 'autumn.5');
}

function fruitWine(c: PixelCanvas): void {
  bottle(c, { x: 4, y: 6, w: 8, h: 8, nw: 2, nh: 5, inks: ['ink.0', 'plum.0', 'vermilion.0', 'vermilion.1'], shoulder: 2 });
  cork(c, 7, 1, 2);
  // blank paper label (neutral for any fruit)
  label(c, 5, 9, 6, 3);
  glint(c, 5, 7, 'vermilion.2');
}

function riceVinegar(c: PixelCanvas): void {
  bottle(c, { x: 5, y: 6, w: 6, h: 8, nw: 2, nh: 4, inks: ['straw.1', 'straw.2', 'straw.3', 'straw.4'], shoulder: 2 });
  // cloth stopper tied with cord
  stamp(c, 6, 1, `
    abb.
    .ab.
  `, { a: 'paper.4', b: 'paper.2' });
  c.set(7, 3, 'indigo.2'); c.set(8, 3, 'indigo.1');
  label(c, 6, 9, 4, 3, ['vermilion.2', 'vermilion.1']);
  glint(c, 6, 8, 'straw.4');
}

function fruitVinegar(c: PixelCanvas): void {
  // round flask
  const body = Mask.ellipse(16, 16, 8, 10, 5, 4);
  blob(c, body, ['blossom.0', 'blossom.1', 'blossom.2', 'blossom.3'], { ambient: 0.32 });
  c.rect(7, 3, 2, 4, 'mist.2'); c.set(7, 3, 'mist.3'); c.set(8, 5, 'mist.0'); c.set(8, 6, 'blossom.1');
  // cloth stopper + cord
  stamp(c, 6, 1, `
    abbc
    .ab.
  `, { a: 'paper.4', b: 'paper.3', c: 'paper.2' });
  c.set(7, 3, 'straw.3'); c.set(8, 3, 'straw.1');
  // glass streak
  c.set(5, 8, 'blossom.4'); c.set(4, 9, 'blossom.4'); c.set(4, 10, 'blossom.3');
  glint(c, 5, 8, 'snow.3');
}

function soySauce(c: PixelCanvas): void {
  // tall glazed pouring bottle with a spout
  bottle(c, { x: 3, y: 5, w: 7, h: 8, nw: 3, nh: 3, inks: ['ink.1', 'indigo.1', 'indigo.2', 'indigo.3'], shoulder: 2, glass: false });
  c.set(4, 3, 'indigo.2'); c.set(3, 3, 'indigo.3'); // spout
  c.hline(5, 7, 2, 'vermilion.2'); c.set(7, 2, 'vermilion.1');
  // small dish of sauce in front
  stamp(c, 8, 11, `
    .aaaaa.
    abbbccd
    .dddde.
  `, { a: 'paper.4', b: 'wood.1', c: 'wood.0', d: 'paper.2', e: 'paper.1' });
  c.set(9, 12, 'clay.0');
  glint(c, 4, 6, 'indigo.4');
}

function sesameOil(c: PixelCanvas): void {
  bottle(c, { x: 4, y: 6, w: 8, h: 8, nw: 2, nh: 4, inks: ['earth.0', 'clay.0', 'clay.1', 'clay.2'], shoulder: 3 });
  cork(c, 7, 2, 2);
  band(c, 6, 9, 5, 'paper.4', 'paper.2');
  // sesame seeds on the label
  label(c, 6, 9, 4, 3);
  c.set(7, 10, 'earth.2'); c.set(8, 10, 'earth.1');
  glint(c, 5, 8, 'clay.3');
}

function perillaOil(c: PixelCanvas): void {
  bottle(c, { x: 4, y: 6, w: 7, h: 8, nw: 2, nh: 4, inks: ['bamboo.0', 'bamboo.1', 'straw.2', 'bamboo.3'], shoulder: 2 });
  cork(c, 6, 2, 2);
  // perilla leaf tied to the neck
  leaf(c, 8, 6, 14, 9, 3.6, ['plum.1', 'leaf.2', 'leaf.3', 'leaf.4']);
  glint(c, 5, 8, 'bamboo.4');
}

// ------------------------------------------------------------------------------------------------ dairy

function cheese(c: PixelCanvas): void {
  // washed-rind wheel with a wedge cut out of the front-right
  stamp(c, 0, 0, `
    ................
    ................
    ................
    .....abbbbb.....
    ...aabbbbbbbb...
    ..abbbbbbbbbxy..
    ..abbbbbbbbxyyz.
    ..cbbbbbbbxyhyz.
    ..ccbbbbbbxyyyz.
    ..cccccccbxyyzz.
    ..cccdccccxyhz..
    ..ccdddddcxyz...
    ...ddddddexz....
    .....eeeeee.....
  `, { a: 'autumn.5', b: 'autumn.4', c: 'autumn.3', d: 'autumn.2', e: 'autumn.1', x: 'paper.4', y: 'paper.3', z: 'paper.2', h: 'straw.2' });
  c.set(4, 9, 'autumn.4'); c.set(6, 11, 'autumn.4'); c.set(5, 5, 'autumn.5');
}

function goatCheese(c: PixelCanvas): void {
  // an ash-rolled log with a white cut face, on a green leaf, one slice in front
  leaf(c, 1, 13, 14, 11, 5, ['leaf.1', 'leaf.2', 'leaf.3', 'leaf.4'], { rib: false });
  const log = new Mask(16, 16).addRect(3, 4, 8, 7).addEllipse(3, 7.5, 1.6, 3.5);
  log.each((x, y) => c.set(x, y, y <= 5 ? 'stone.4' : y <= 8 ? 'stone.3' : 'stone.2'));
  for (const [x, y] of [[4, 5], [6, 7], [8, 5], [5, 9], [9, 8], [7, 10]] as const) c.set(x, y, 'stone.1');
  blob(c, Mask.ellipse(16, 16, 11.5, 7.5, 2, 3.5), ['mist.1', 'mist.3', 'snow.2', 'snow.3'], { ambient: 0.5 });
  c.set(11, 4, 'stone.2'); c.set(13, 7, 'stone.2'); c.set(12, 10, 'stone.2');
  glint(c, 4, 4, 'stone.5');
}

function butter(c: PixelCanvas): void {
  // a pressed block of butter on a little wooden board: cream-yellow, a clean cut corner, the mould's leaf pressed on top
  box3q(c, 1, 10, 14, 2, 2, { ramp: 'wood', steps: [4, 3, 2, 1, 0] });
  c.set(14, 11, 'wood.1');
  box3q(c, 3, 4, 10, 3, 4, { ramp: ['straw.1', 'straw.2', 'straw.3', 'straw.4', 'paper.4'], steps: [4, 3, 3, 2, 1] });
  // cut corner (front right): a paler fresh face
  for (const [x, y] of [[12, 4], [12, 5], [11, 4]] as const) c.set(x, y, 0);
  c.set(11, 5, 'paper.4'); c.set(12, 6, 'straw.3');
  // pressed leaf motif on the top face
  for (const [x, y] of [[5, 5], [6, 5], [7, 5], [8, 6], [6, 6]] as const) c.set(x, y, 'straw.2');
  // a curl shaved off the side
  c.set(13, 9, 'straw.4'); c.set(14, 8, 'straw.3'); c.set(13, 8, 'paper.4');
  glint(c, 4, 4, 'white');
}

// ------------------------------------------------------------------------------------------------ oils, cloth, yarn

function bolt(c: PixelCanvas, inks: Inks, sheen?: string): void {
  // the roll lying across the top, a length of cloth pouring down in front of it in soft vertical folds
  const drape = new Mask(16, 16).addPolygon([[3.5, 7], [12.5, 7], [14.5, 14.5], [1.5, 14.5]]);
  drape.each((x, y) => {
    const f = Math.sin((x + 0.5) * 1.15 + (y - 7) * 0.12);
    c.set(x, y, f > 0.5 ? inks[3] : f > -0.1 ? inks[2] : f > -0.7 ? inks[1] : inks[0]);
  });
  for (let x = 1; x <= 14; x++) if (drape.has(x, 14)) c.set(x, 14, (x % 3 === 0) ? inks[0] : inks[1]); // hem
  // roll
  const roll = new Mask(16, 16).addRect(3, 2, 11, 6).addEllipse(13.5, 5, 1.4, 3);
  roll.each((x, y) => c.set(x, y, y <= 2 ? inks[3] : y <= 4 ? inks[3] : y <= 5 ? inks[2] : y <= 6 ? inks[1] : inks[0]));
  c.hline(4, 12, 3, inks[2]);
  // spiral end on the left
  stamp(c, 1, 2, `
    .bb.
    bcdb
    cdac
    cddc
    bccb
    .cc.
  `, { a: inks[3], b: inks[2], c: inks[1], d: inks[0] });
  if (sheen) { c.hline(5, 11, 2, sheen); c.set(6, 9, sheen); c.set(6, 10, sheen); c.set(11, 11, sheen); }
  glint(c, 5, 2, 'snow.3');
}

function skein(c: PixelCanvas, inks: Inks, tie: readonly [string, string], sparkle?: string): void {
  // a wound ball of yarn: wrapped strand bands crossing the sphere, a loose end trailing, a tie-tag of coloured thread
  const ball = Mask.ellipse(16, 16, 8, 7.5, 5.6, 5.6);
  blob(c, ball, inks, { ambient: 0.35 });
  // strand bands: two families of curved lines
  ball.each((x, y) => {
    const X = x + 0.5 - 8, Y = y + 0.5 - 7.5;
    const a = (X * 0.8 + Y * 0.6 + X * X * 0.05) % 2.4, b = (-X * 0.55 + Y * 0.85 - Y * Y * 0.04) % 2.6;
    const lit = X + Y < -1;
    if (Math.abs(a) < 0.5 && X < 1) c.set(x, y, lit ? inks[1] : inks[0]);
    else if (Math.abs(b) < 0.5 && X >= 1) c.set(x, y, lit ? inks[1] : inks[0]);
  });
  // loose end
  c.set(12, 12, inks[2]); c.set(13, 13, inks[2]); c.set(14, 13, inks[1]);
  // coloured thread tie on top
  c.set(7, 2, tie[0]); c.set(8, 2, tie[1]); c.set(8, 1, tie[0]);
  if (sparkle) { c.set(3, 4, sparkle); c.set(13, 9, sparkle); }
  glint(c, 5, 4, 'snow.3');
}

// ------------------------------------------------------------------------------------------------ dried things

function amberPersimmon(c: PixelCanvas): void {
  // twine with two dried persimmons
  c.vline(7, 1, 3, 'wood.2'); c.set(8, 1, 'wood.3');
  const a = Mask.ellipse(16, 16, 5.5, 7, 3.6, 3);
  const b = Mask.ellipse(16, 16, 10, 11.5, 3.6, 3);
  blob(c, a, ['autumn.1', 'autumn.2', 'autumn.3', 'autumn.4'], { ambient: 0.35 });
  blob(c, b, ['autumn.1', 'autumn.2', 'autumn.3', 'autumn.4'], { ambient: 0.35 });
  contactLine(c, a, b, -1);
  // calyx tops + twine between them
  stamp(c, 4, 3, `
    abab
    .bb.
  `, { a: 'leaf.1', b: 'wood.1' });
  stamp(c, 8, 7, `
    abab
    .bb.
  `, { a: 'leaf.1', b: 'wood.1' });
  c.set(8, 5, 'wood.2'); c.set(8, 6, 'wood.2');
  // sugar bloom
  for (const [x, y] of [[4, 6], [6, 8], [3, 8], [9, 11], [11, 12], [12, 10]] as const) c.set(x, y, 'paper.4');
  glint(c, 4, 5, 'autumn.5');
}

function driedMushroom(c: PixelCanvas): void {
  // paper twist (cone) with three shrivelled caps heaped in its mouth
  const cone = new Mask(16, 16).addPolygon([[2.5, 7.5], [13.5, 7.5], [8.5, 14.5], [7.5, 14.5]]);
  blob(c, cone, INK.paper, { ambient: 0.35, flat: 0.4 });
  c.line(5, 8, 8, 13, 'paper.2'); c.set(8, 14, 'paper.1');
  stamp(c, 2, 2, `
    ....aab.....
    .abbbcc.abb.
    abbccddabbcc
    .cddd.ccddd.
    ..ee.aab.ee.
    ..ee.bccd...
  `, { a: 'earth.5', b: 'earth.4', c: 'earth.3', d: 'earth.2', e: 'paper.2' });
  c.hline(3, 12, 7, 'paper.4'); c.set(13, 7, 'paper.2');
  glint(c, 6, 2, 'paper.4');
}

function driedFruit(c: PixelCanvas): void {
  // three chewy slices lying in an overlapping row (neutral flesh tone, darker skin, a seed-pit centre)
  for (const [cx, cy] of [[4.5, 9], [8, 7.5], [11.5, 9.5]] as const) {
    Mask.ellipse(16, 16, cx, cy, 3.4, 3).each((x, y) => c.set(x, y, 'earth.3'));
    Mask.ellipse(16, 16, cx, cy - 0.3, 2.6, 2.2).each((x, y) => c.set(x, y, x < cx && y < cy ? 'paper.3' : 'paper.2'));
    const X = Math.floor(cx), Y = Math.floor(cy);
    c.set(X, Y, 'earth.4'); c.set(X - 1, Y - 1, 'paper.4'); c.set(X + 1, Y + 1, 'paper.1'); c.set(X - 2, Y + 1, 'paper.1');
  }
  glint(c, 6, 5, 'paper.4');
}

function driedHerb(c: PixelCanvas): void {
  // bundle of stems fanning up from a cord
  for (const [x0, x1, col] of [[6, 2, 'bamboo.1'], [7, 5, 'bamboo.2'], [8, 9, 'bamboo.1'], [9, 13, 'bamboo.2'], [8, 11, 'bamboo.0'], [7, 7, 'bamboo.3']] as const) c.line(x0, 9, x1, 2, col);
  for (const [x, y] of [[2, 2], [3, 3], [5, 2], [6, 3], [9, 2], [10, 3], [12, 2], [13, 3], [11, 4], [4, 5], [8, 4]] as const) {
    c.set(x, y, 'bamboo.3'); c.set(x + 1, y, 'bamboo.1');
  }
  // stems below the cord
  for (let x = 6; x <= 9; x++) c.vline(x, 11, 14, x < 8 ? 'wood.3' : 'wood.2');
  c.hline(5, 10, 10, 'vermilion.2'); c.set(10, 10, 'vermilion.1'); c.set(11, 11, 'vermilion.2');
  glint(c, 5, 2, 'bamboo.4');
}

function sack(c: PixelCanvas, cloth: Inks, flour: Inks, fleck?: string): void {
  const body = new Mask(16, 16).addPolygon([[3, 6], [13, 6], [14, 14], [2, 14]]).addEllipse(8, 12, 6, 2.5);
  blob(c, body, cloth, { ambient: 0.3, flat: 0.4 });
  // rolled-down lip
  band(c, 2, 13, 6, cloth[3], cloth[1]); band(c, 2, 13, 7, cloth[2], cloth[0]);
  // flour heap
  stamp(c, 3, 2, `
    ...ab....
    .aabbbc..
    abbbbbccd
    bbbbbcccd
  `, { a: flour[3], b: flour[2], c: flour[1], d: flour[0] });
  if (fleck) for (const [x, y] of [[6, 3], [9, 4], [5, 5], [10, 2], [8, 5]] as const) c.set(x, y, fleck);
  c.line(5, 9, 4, 13, cloth[1]); c.line(11, 9, 12, 13, cloth[0]);
}

function buckwheatFlour(c: PixelCanvas): void {
  sack(c, ['cloth.1', 'cloth.2', 'cloth.3', 'cloth.4'], ['stone.3', 'stone.4', 'stone.5', 'mist.3'], 'stone.1');
}
function riceFlour(c: PixelCanvas): void {
  sack(c, INK.paper, ['mist.2', 'mist.3', 'snow.2', 'snow.3']);
  // red stamp
  c.set(7, 10, 'vermilion.2'); c.set(8, 10, 'vermilion.1'); c.set(7, 11, 'vermilion.1');
}

function polishedRice(c: PixelCanvas): void {
  // square wooden measure, heaped with pearly grains
  const box = new Mask(16, 16).addPolygon([[2, 7], [8, 5], [14, 7], [14, 12], [8, 14.5], [2, 12]]);
  box.each((x, y) => c.set(x, y, x < 8 ? 'wood.3' : 'wood.2'));
  c.line(2, 12, 8, 14, 'wood.1'); c.line(8, 14, 14, 12, 'wood.0');
  for (let y = 7; y <= 13; y++) { c.set(8, y, 'wood.4'); }
  stamp(c, 2, 2, `
    ....abb.....
    ..abbbbbc...
    .abbbbbbbcc.
    abbbbbbbbccd
    .bbccbbcccd.
  `, { a: 'snow.3', b: 'snow.2', c: 'mist.3', d: 'mist.1' });
  for (const [x, y] of [[5, 4], [9, 5], [7, 3], [11, 5]] as const) c.set(x, y, 'mist.2');
  glint(c, 6, 3, 'snow.3');
}

function dish(c: PixelCanvas, inks: Inks): Mask {
  const m = Mask.ellipse(16, 16, 8, 10.5, 6.8, 3.6);
  m.each((x, y) => c.set(x, y, y >= 12 ? inks[0] : ((x + y) % 2 ? inks[2] : inks[1])));
  Mask.ellipse(16, 16, 8, 10, 5.6, 2.4).each((x, y) => c.set(x, y, inks[2]));
  return m;
}

function roastedSoybean(c: PixelCanvas): void {
  dish(c, ['straw.0', 'straw.1', 'straw.2', 'straw.3']);
  for (const [x, y] of [[4, 8], [7, 7], [10, 8], [5, 10], [8, 9], [11, 10], [6, 5], [9, 6], [7, 11]] as const)
    stamp(c, x, y, `
      ab
      bc
    `, { a: 'straw.2', b: 'earth.3', c: 'earth.2' });
  glint(c, 6, 5, 'straw.3');
}

function roastedRice(c: PixelCanvas): void {
  // shallow iron pan with a wooden handle
  const pan = Mask.ellipse(16, 16, 7, 10, 6, 3.4);
  pan.each((x, y) => c.set(x, y, y >= 12 ? 'iron.0' : 'iron.1'));
  Mask.ellipse(16, 16, 7, 9.6, 5, 2.4).each((x, y) => c.set(x, y, 'earth.3'));
  c.line(12, 9, 14, 7, 'wood.2'); c.set(14, 6, 'wood.3');
  // toasted grains, some popped white
  for (const [x, y, k] of [[4, 9, 1], [6, 8, 0], [8, 9, 2], [10, 9, 0], [5, 10, 2], [7, 10, 0], [9, 11, 1], [3, 10, 0], [8, 7, 1], [11, 10, 2]] as const)
    c.set(x, y, k === 1 ? 'paper.4' : k === 2 ? 'earth.2' : 'straw.1');
  // heap above the rim
  stamp(c, 4, 6, `
    .abcb.
    abcbbc
  `, { a: 'paper.4', b: 'straw.2', c: 'earth.3' });
  glint(c, 3, 9, 'iron.3');
}

function incense(c: PixelCanvas): void {
  // three sticks fanned in a small clay holder, glowing tips, one thread of smoke
  c.line(5, 10, 3, 3, 'earth.3'); c.line(8, 10, 8, 2, 'earth.2'); c.line(10, 10, 12, 4, 'earth.3');
  c.set(3, 3, 'ember.2'); c.set(8, 2, 'ember.3'); c.set(12, 4, 'ember.2');
  const pot = new Mask(16, 16).addEllipse(8, 12, 5, 2.6).addRect(3, 10, 11, 2);
  blob(c, pot, INK.clay, { ambient: 0.3 });
  Mask.ellipse(16, 16, 8, 10.4, 4.6, 1.1).each((x, y) => c.set(x, y, x < 8 ? 'paper.3' : 'paper.2'));
  c.set(5, 10, 'earth.3'); c.set(8, 10, 'earth.2'); c.set(10, 10, 'earth.3');
  stamp(c, 7, 0, `
    .a
    a.
  `, { a: 'mist.2' });
  glint(c, 4, 11, 'clay.3');
}

// ------------------------------------------------------------------------------------------------ export

export default [
  icon({ id: 'item.honey', draw: honey }),
  icon({ id: 'item.pickles', draw: pickles }),
  icon({ id: 'item.ember_kraut', draw: emberKraut }),
  icon({ id: 'item.salted_duck_egg', draw: saltedDuckEgg }),
  icon({ id: 'item.preserves', draw: preserves }),
  icon({ id: 'item.sweet_bean_paste', draw: sweetBeanPaste }),
  icon({ id: 'item.rice_wine', draw: riceWine }),
  icon({ id: 'item.clear_rice_wine', draw: clearRiceWine }),
  icon({ id: 'item.sweet_rice_wine', draw: sweetRiceWine }),
  icon({ id: 'item.ink_rice_wine', draw: inkRiceWine }),
  icon({ id: 'item.hill_mead', draw: hillMead }),
  icon({ id: 'item.fruit_wine', draw: fruitWine }),
  icon({ id: 'item.rice_vinegar', draw: riceVinegar }),
  icon({ id: 'item.fruit_vinegar', draw: fruitVinegar }),
  icon({ id: 'item.miso', draw: miso }),
  icon({ id: 'item.soy_sauce', draw: soySauce }),
  icon({ id: 'item.cheese', draw: cheese }),
  icon({ id: 'item.goat_cheese', draw: goatCheese }),
  icon({ id: 'item.butter', draw: butter }),
  icon({ id: 'item.sesame_oil', draw: sesameOil }),
  icon({ id: 'item.perilla_oil', draw: perillaOil }),
  icon({ id: 'item.silk_bolt', draw: (c) => bolt(c, ['paper.1', 'paper.2', 'paper.3', 'paper.4']) }),
  icon({ id: 'item.moonsilk_bolt', draw: (c) => bolt(c, ['sky.0', 'sky.1', 'sky.2', 'sky.3'], 'spirit.3') }),
  icon({ id: 'item.angora_yarn', draw: (c) => skein(c, ['mist.0', 'mist.2', 'mist.3', 'snow.3'], ['blossom.3', 'blossom.2']) }),
  icon({ id: 'item.cloud_yarn', draw: (c) => skein(c, ['silver.0', 'silver.1', 'silver.2', 'silver.3'], ['sky.2', 'sky.1'], 'snow.3') }),
  icon({ id: 'item.amber_persimmon', draw: amberPersimmon }),
  icon({ id: 'item.dried_mushroom', draw: driedMushroom }),
  icon({ id: 'item.dried_fruit', draw: driedFruit }),
  icon({ id: 'item.dried_herb', draw: driedHerb }),
  icon({ id: 'item.buckwheat_flour', draw: buckwheatFlour }),
  icon({ id: 'item.rice_flour', draw: riceFlour }),
  icon({ id: 'item.polished_rice', draw: polishedRice }),
  icon({ id: 'item.roasted_soybean', draw: roastedSoybean }),
  icon({ id: 'item.incense', draw: incense }),
  icon({ id: 'item.roasted_rice', draw: roastedRice }),
] satisfies SpriteSource[];

