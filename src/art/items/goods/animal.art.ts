/**
 * Animal products (category `animal_product`): eggs, down, wool, milk, silk, koi, honey.
 * Deluxe products (tag `deluxe`) carry a small gold seal in the top-right corner (`goldSeal`).
 * Milk comes in a lidded wooden pail (cattle) vs a small clay jug (goat). Honeys differ by vessel and colour.
 */
import { Mask, contactLine, glint, icon, type PixelCanvas } from '@/art/kit';
import type { SpriteSource } from '@/core/art';
import { INK, blob, clothCap, cyl, glassJar, goldSeal, leaf, stamp, type Inks } from './vessels';

// ------------------------------------------------------------------------------------------------ eggs

function egg(c: PixelCanvas, cx: number, cy: number, rx: number, ry: number, inks: Inks): Mask {
  // slightly pointed top: narrower upper half
  const m = Mask.fromFn(16, 16, (x, y) => {
    const v = (y + 0.5 - cy) / ry, r = v < 0 ? rx * (1 + v * 0.18) : rx;
    const u = (x + 0.5 - cx) / r;
    return u * u + v * v <= 1;
  });
  return blob(c, m, inks, { ambient: 0.3 });
}

function henEgg(c: PixelCanvas): void {
  egg(c, 8, 8.5, 4.6, 5.8, ['earth.2', 'earth.3', 'earth.4', 'earth.5']);
  for (const [x, y] of [[6, 7], [9, 5], [10, 9], [7, 11], [11, 11], [8, 9]] as const) c.set(x, y, 'earth.2');
  // wisp of straw
  c.line(9, 14, 14, 11, 'straw.3'); c.set(13, 12, 'straw.1'); c.set(10, 14, 'straw.2');
  glint(c, 6, 5, 'paper.4');
}

function doubleYolkEgg(c: PixelCanvas): void {
  egg(c, 7.5, 8, 4.4, 6.6, ['earth.3', 'earth.4', 'earth.5', 'paper.4']);
  for (const [x, y] of [[5, 8], [9, 6], [8, 11], [10, 10]] as const) c.set(x, y, 'earth.3');
  glint(c, 5, 4, 'snow.3');
  goldSeal(c);
}

function duckEgg(c: PixelCanvas): void {
  egg(c, 8, 8.5, 4.8, 5.7, ['water.2', 'water.3', 'water.4', 'water.5']);
  c.set(10, 11, 'water.2'); c.set(11, 10, 'water.2');
  // smudge of paddy mud
  c.set(9, 12, 'earth.3'); c.set(10, 12, 'earth.2');
  glint(c, 6, 5, 'snow.3');
}

// ------------------------------------------------------------------------------------------------ down, wool, silk

function fluff(c: PixelCanvas, blobs: ReadonlyArray<readonly [number, number, number]>, inks: Inks): Mask {
  let all = new Mask(16, 16);
  for (const [x, y, r] of blobs) {
    const m = Mask.ellipse(16, 16, x, y, r, r * 0.85);
    blob(c, m, inks, { ambient: 0.4 });
    all = all.union(m);
  }
  // soft edge: knock a few notches, add wisps
  return all;
}

function duckDown(c: PixelCanvas): void {
  // a handful of soft grey down: three fluffy tufts with drifting filaments
  const I: Inks = ['mist.0', 'mist.1', 'mist.2', 'mist.4'];
  fluff(c, [[5, 10, 3.2], [10.5, 10.5, 3], [7.5, 7, 3.6]], I);
  for (const [x, y] of [[2, 7], [1, 10], [3, 4], [13, 7], [14, 11], [11, 4], [5, 14], [10, 14]] as const) c.set(x, y, 'mist.2');
  for (const [x, y] of [[6, 9], [9, 11], [8, 8]] as const) c.set(x, y, 'mist.0');
  glint(c, 6, 5, 'snow.3');
  goldSeal(c);
}

function angoraWool(c: PixelCanvas): void {
  const I: Inks = ['mist.0', 'mist.2', 'mist.3', 'snow.3'];
  fluff(c, [[4.5, 9.5, 3.2], [8, 7.5, 4], [11.5, 9.5, 3.2], [8, 11, 3.2]], I);
  for (const [x, y] of [[1, 8], [2, 11], [14, 8], [13, 12], [7, 3], [10, 3]] as const) c.set(x, y, 'mist.2');
  glint(c, 6, 5, 'snow.3');
}

function cloudAngora(c: PixelCanvas): void {
  // a silver cloud of fur with long, faintly lustrous fibres trailing out of it
  fluff(c, [[5, 9, 3.4], [8.5, 7, 3.6], [7, 11, 3]], ['silver.0', 'silver.1', 'silver.2', 'silver.3']);
  stamp(c, 9, 8, `
    .aab..
    ...bbc
    ab...c
    .bbcc.
    ...c..
  `, { a: 'snow.3', b: 'silver.3', c: 'silver.1' });
  c.set(2, 6, 'snow.3'); c.set(6, 3, 'silver.3');
  glint(c, 6, 5, 'snow.3');
  goldSeal(c);
}

function cocoon(c: PixelCanvas, inks: Inks, fibre: string): Mask {
  // a peanut-waisted oval hanging below the twig (y 4..14), soft wrap lines across it
  const m = new Mask(16, 16).addEllipse(8, 7.6, 3.6, 3.4).addEllipse(8, 11.4, 3.6, 3.2).addRect(5, 8, 7, 3);
  blob(c, m, inks, { ambient: 0.4 });
  for (const [x0, y0] of [[5, 7], [6, 11]] as const) for (let i = 0; i < 4; i++) if (m.has(x0 + i + 1, y0 + (i > 1 ? 1 : 0))) c.set(x0 + i + 1, y0 + (i > 1 ? 1 : 0), fibre);
  return m;
}

function silkCocoon(c: PixelCanvas): void {
  // two cocoons resting on a mulberry leaf: soft white ovals wound in fine fibre
  const lf = new Mask(16, 16).addEllipse(8, 11.5, 7, 3.2);
  blob(c, lf, ['leaf.1', 'leaf.2', 'leaf.3', 'leaf.4'], { ambient: 0.3, flat: 0.5 });
  for (let x = 2; x <= 13; x++) if (lf.has(x, 12)) c.set(x, 12, 'leaf.1'); // midrib
  const inks = ['paper.1', 'paper.2', 'paper.3', 'snow.2'] as Inks;
  const a = blob(c, new Mask(16, 16).addEllipse(6, 7.5, 4, 2.8), inks, { ambient: 0.4 });
  const b = blob(c, new Mask(16, 16).addEllipse(10.5, 9.8, 3.6, 2.5), inks, { ambient: 0.4 });
  contactLine(c, b, a);
  for (const [x, y] of [[4, 8], [5, 9], [7, 6], [8, 7], [9, 10], [10, 11], [11, 9], [12, 10]] as const) c.set(x, y, 'paper.2');
  c.set(3, 6, 'paper.4'); c.set(14, 9, 'paper.2');
  glint(c, 4, 6, 'white');
}

function moonsilkCocoon(c: PixelCanvas): void {
  c.line(2, 2, 13, 3, 'wood.1'); c.set(2, 2, 'wood.2'); c.set(13, 3, 'wood.0');
  c.set(7, 3, 'sky.3'); c.set(8, 4, 'sky.3');
  cocoon(c, ['spirit.0', 'sky.1', 'sky.2', 'snow.2'], 'sky.1');
  c.set(7, 8, 'spirit.2'); c.set(8, 10, 'spirit.3'); c.set(9, 12, 'spirit.2');
  glint(c, 6, 6, 'snow.3');
  goldSeal(c);
}

// ------------------------------------------------------------------------------------------------ koi

function koiScale(c: PixelCanvas): void {
  // a small round plate of orange glass, tilted, with a notched base, concentric growth ridges and a bright sheen
  const m = Mask.fromFn(16, 16, (x, y) => {
    const X = x + 0.5 - 8, Y = y + 0.5 - 8;
    const u = (X * 0.94 + Y * 0.34) / 5.6, v = (-X * 0.34 + Y * 0.94) / 5;
    return u * u + v * v <= 1 && v < 0.78;
  });
  blob(c, m, ['autumn.1', 'autumn.2', 'autumn.3', 'autumn.4'], { ambient: 0.4, flat: 0.5 });
  m.each((x, y) => {
    const X = x + 0.5 - 8, Y = y + 0.5 - 8;
    const v = (-X * 0.34 + Y * 0.94), u = (X * 0.94 + Y * 0.34);
    const d = Math.hypot(u, v - 4.4);
    if ([3.4, 6.2].some((r) => Math.abs(d - r) < 0.45)) c.set(x, y, 'autumn.2');
  });
  // sheen band and translucent edge
  for (const [x, y] of [[5, 5], [6, 4], [4, 6], [7, 4], [4, 7]] as const) if (m.has(x, y)) c.set(x, y, 'straw.4');
  for (const [x, y] of [[6, 5], [5, 6]] as const) if (m.has(x, y)) c.set(x, y, 'autumn.5');
  glint(c, 6, 4, 'snow.3');
}

function koiPearl(c: PixelCanvas): void {
  // a pearl resting on a lily pad
  const pad = Mask.ellipse(16, 16, 8, 11.5, 6.4, 2.8);
  pad.each((x, y) => c.set(x, y, y >= 13 ? 'moss.1' : x < 8 ? 'moss.3' : 'moss.2'));
  c.set(12, 10, 0); c.set(13, 11, 0); c.set(12, 11, 'moss.1');
  const pearl = Mask.ellipse(16, 16, 7.5, 7.5, 4, 4);
  blob(c, pearl, ['blossom.2', 'blossom.3', 'blossom.4', 'snow.3'], { ambient: 0.4 });
  // orange swirl
  for (const [x, y] of [[8, 6], [9, 7], [9, 8], [8, 9], [6, 8]] as const) c.set(x, y, 'autumn.4');
  c.set(7, 9, 'autumn.3');
  glint(c, 5, 5, 'snow.3');
  goldSeal(c);
}

// ------------------------------------------------------------------------------------------------ milk

/** Wooden pail with two iron hoops and a bail handle. `lid` = closed lid; else shows milk/cream at the mouth. */
function pail(c: PixelCanvas, surface: Inks | null): void {
  // tapered body
  const body = new Mask(16, 16).addPolygon([[3, 6], [13, 6], [12, 14.5], [4, 14.5]]);
  cyl(c, 3, 6, 10, 9, INK.paleWood, { mask: body, ambient: 0.3 });
  // staves
  for (const x of [6, 9]) for (let y = 7; y <= 13; y++) c.set(x, y, 'wood.2');
  // hoops
  for (const y of [8, 12]) for (let x = 3; x <= 12; x++) if (body.has(x, y)) c.set(x, y, x < 7 ? 'iron.2' : x < 10 ? 'iron.1' : 'iron.0');
  // mouth
  const mouth = Mask.ellipse(16, 16, 8, 6, 5, 1.6);
  if (surface) {
    mouth.each((x, y) => c.set(x, y, 'wood.3'));
    Mask.ellipse(16, 16, 8, 6, 4, 1.0).each((x, y) => c.set(x, y, x < 8 ? surface[3] : surface[2]));
  } else {
    // round lid with a knob
    mouth.each((x, y) => c.set(x, y, x < 8 ? 'wood.4' : 'wood.3'));
    c.hline(3, 12, 7, 'wood.2');
    c.set(7, 4, 'wood.4'); c.set(8, 4, 'wood.3'); c.set(7, 5, 'wood.3'); c.set(8, 5, 'wood.2');
  }
  // bail handle
  c.set(2, 7, 'iron.1'); c.set(2, 6, 'iron.2'); c.set(13, 6, 'iron.1'); c.set(13, 7, 'iron.0');
  c.line(2, 5, 4, 2, 'iron.2'); c.line(5, 1, 10, 1, 'iron.2'); c.line(11, 2, 13, 5, 'iron.1');
}

function milk(c: PixelCanvas): void {
  pail(c, null);
  // a drip of milk down the side
  c.set(11, 8, 'snow.3'); c.set(11, 9, 'snow.2');
  glint(c, 4, 9, 'wood.5');
}

function creamTopMilk(c: PixelCanvas): void {
  pail(c, ['paper.2', 'paper.3', 'straw.4', 'paper.4']);
  // a finger-thick cream lip spilling over
  c.set(5, 6, 'paper.4'); c.set(4, 7, 'paper.4'); c.set(4, 8, 'paper.3');
  glint(c, 4, 10, 'wood.5');
  goldSeal(c, 12, 1);
}

/** Small clay jug with a pinched spout and handle; cloth tied over the mouth. */
function jug(c: PixelCanvas, surface: Inks, cloth?: boolean): void {
  const body = new Mask(16, 16).addEllipse(7, 10.5, 4.4, 3.8).addRect(5, 5, 4, 4);
  blob(c, body, ['clay.0', 'clay.1', 'clay.2', 'clay.3'], { ambient: 0.3 });
  // neck rim + spout
  c.hline(4, 9, 4, 'clay.2'); c.set(4, 4, 'clay.3'); c.set(3, 3, 'clay.2');
  // milk at the mouth
  c.hline(5, 8, 4, surface[3]); c.set(8, 4, surface[2]);
  // handle
  c.set(10, 5, 'clay.1'); c.set(11, 6, 'clay.1'); c.set(12, 7, 'clay.1'); c.set(12, 8, 'clay.0'); c.set(11, 9, 'clay.0');
  // pale slip band
  for (let x = 2; x <= 12; x++) if (body.has(x, 9)) c.set(x, 9, x < 7 ? 'paper.3' : 'paper.2');
  if (cloth) { c.set(5, 5, 'snow.3'); c.set(6, 5, 'snow.2'); }
}

function goatMilk(c: PixelCanvas): void {
  jug(c, ['mist.1', 'mist.3', 'snow.2', 'snow.3']);
  // milk drip from the spout
  c.set(3, 4, 'snow.3'); c.set(3, 5, 'snow.2');
  glint(c, 4, 9, 'clay.3');
}

function richGoatMilk(c: PixelCanvas): void {
  jug(c, ['paper.1', 'paper.2', 'paper.3', 'paper.4']);
  // clover sprig at the foot
  stamp(c, 10, 10, `
    .ab.
    abba
    .cb.
    ..c.
  `, { a: 'leaf.4', b: 'leaf.3', c: 'leaf.1' });
  c.set(11, 10, 'blossom.3');
  glint(c, 4, 9, 'clay.3');
  goldSeal(c);
}

// ------------------------------------------------------------------------------------------------ honey

function dipper(c: PixelCanvas, x: number, y: number): void {
  c.line(x, y + 4, x + 4, y, 'wood.3'); c.line(x + 1, y + 4, x + 5, y, 'wood.2');
  c.set(x + 4, y, 'wood.4');
}

function wildHoney(c: PixelCanvas): void {
  // squat clay honey pot, cloth tied on, cloudy honey dripping down
  const body = new Mask(16, 16).addEllipse(8, 10, 6, 4.4).addRect(4, 6, 8, 3);
  blob(c, body, ['clay.0', 'clay.1', 'clay.2', 'clay.3'], { ambient: 0.3 });
  clothCap(c, 3, 2, 10, ['paper.1', 'paper.2', 'paper.3', 'paper.4'], ['straw.3', 'straw.1']);
  // honey drips over the cloth
  stamp(c, 5, 3, `
    abbc..
    b..c..
    b.....
    c.....
  `, { a: 'autumn.5', b: 'autumn.4', c: 'straw.1' });
  // a flake of wax
  c.set(10, 3, 'straw.4'); c.set(11, 3, 'straw.3');
  glint(c, 4, 9, 'clay.3');
}

function combHoney(c: PixelCanvas): void {
  // a square of capped comb on its wooden frame bar
  const comb = new Mask(16, 16).addRect(2, 4, 12, 10);
  comb.each((x, y) => {
    const row = Math.floor((y - 4) / 2), off = row % 2 ? 1 : 0;
    const cell = (x - 2 + off) % 3, line = (y - 4) % 2 === 1;
    c.set(x, y, cell === 0 || line ? 'straw.1' : x + y < 12 ? 'straw.4' : 'straw.3');
  });
  // a few open cells oozing honey
  for (const [x, y] of [[9, 9], [10, 9], [6, 11], [7, 11]] as const) c.set(x, y, 'autumn.4');
  c.set(10, 14, 'autumn.3');
  // frame bar
  for (let x = 1; x <= 14; x++) { c.set(x, 3, x < 8 ? 'wood.4' : 'wood.3'); c.set(x, 4, 'wood.2'); }
  glint(c, 3, 6, 'paper.4');
  goldSeal(c);
}

function buckwheatHoney(c: PixelCanvas): void {
  glassJar(c, { x: 4, y: 4, w: 8, h: 10, fill: ['ink.0', 'wood.0', 'wood.1', 'clay.0'], level: 0.85, r: 2 });
  for (let i = 0; i < 8; i++) c.set(4 + i, 3, i === 0 ? 'mist.3' : i < 4 ? 'snow.2' : 'mist.1');
  dipper(c, 8, 0);
  // buckwheat flower label
  stamp(c, 6, 8, `
    aba
    bcb
    .d.
  `, { a: 'snow.3', b: 'blossom.4', c: 'blossom.2', d: 'leaf.2' });
  glint(c, 5, 6, 'snow.3');
}

function chestnutHoney(c: PixelCanvas): void {
  glassJar(c, { x: 2, y: 5, w: 10, h: 9, fill: ['wood.0', 'wood.1', 'wood.2', 'clay.1'], level: 0.8, r: 2 });
  // turned wooden lid
  stamp(c, 1, 2, `
    ...aab....
    .abbbbbcc.
    abbbbbbccd
    dddddddddd
  `, { a: 'wood.5', b: 'wood.4', c: 'wood.3', d: 'wood.1' });
  // a chestnut at the foot
  stamp(c, 10, 9, `
    ..a..
    .bcd.
    bccdd
    bcdde
    .eee.
  `, { a: 'wood.1', b: 'clay.2', c: 'clay.1', d: 'clay.0', e: 'paper.2' });
  glint(c, 3, 7, 'snow.3');
}

export default [
  icon({ id: 'item.hen_egg', draw: henEgg }),
  icon({ id: 'item.double_yolk_egg', draw: doubleYolkEgg }),
  icon({ id: 'item.duck_egg', draw: duckEgg }),
  icon({ id: 'item.duck_down', draw: duckDown }),
  icon({ id: 'item.angora_wool', draw: angoraWool }),
  icon({ id: 'item.cloud_angora', draw: cloudAngora }),
  icon({ id: 'item.milk', draw: milk }),
  icon({ id: 'item.cream_top_milk', draw: creamTopMilk }),
  icon({ id: 'item.goat_milk', draw: goatMilk }),
  icon({ id: 'item.rich_goat_milk', draw: richGoatMilk }),
  icon({ id: 'item.silk_cocoon', draw: silkCocoon }),
  icon({ id: 'item.moonsilk_cocoon', draw: moonsilkCocoon }),
  icon({ id: 'item.koi_scale', draw: koiScale }),
  icon({ id: 'item.koi_pearl', draw: koiPearl }),
  icon({ id: 'item.wild_honey', draw: wildHoney }),
  icon({ id: 'item.comb_honey', draw: combHoney }),
  icon({ id: 'item.buckwheat_honey', draw: buckwheatHoney }),
  icon({ id: 'item.chestnut_honey', draw: chestnutHoney }),
] satisfies SpriteSource[];

