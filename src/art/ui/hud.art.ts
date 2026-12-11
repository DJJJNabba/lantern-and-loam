/**
 * UI skin — HUD pieces and glyphs: clock dial (day/dusk/night faces) with sun/moon tokens, emote bubbles, gamepad
 * button blanks, tap icon, map pin, and the touch overlay (translucent, per-pixel alpha so the world shows through).
 */
import { ascii, sheet, sprite, type Legend, type PixelCanvas } from '@/art/kit';
import type { SpriteSource } from '@/core/art';
import { dist } from './lib';

const tl = (id: string, w: number, h: number, draw: (c: PixelCanvas) => void, meta?: Record<string, unknown>, outline = false): SpriteSource =>
  sprite({ id, w, h, anchor: 'tl', meta, outline, draw });

// ------------------------------------------------------------------------------------------- clock
const CX = 22, CY = 22, HORIZON = 24, TRACK_R = 12;
/** Dial: lacquer ring + brass bezel; upper window = sky over terraced hills with a dotted sun/moon track; lower = paper
 * face where the weather stamp sits. Frames: 0 day, 1 dusk, 2 night. */
function dial(c: PixelCanvas, frame: number): void {
  const sky = [['sky.1', 'sky.2', 'sky.3'], ['plum.2', 'blossom.2', 'autumn.4'], ['indigo.0', 'indigo.1', 'indigo.2']][frame];
  for (let y = 0; y < 44; y++) for (let x = 0; x < 44; x++) {
    const d = dist(x, y, CX, CY), dx = x + 0.5 - CX, dy = y + 0.5 - CY, lit = -(dx + dy) / (d || 1);
    if (d > 21.6) continue;
    if (d > 20.6) { c.set(x, y, 'wood.0'); continue; }
    if (d > 17.6) { c.set(x, y, d > 19.6 ? (lit > 0.4 ? 'wood.4' : lit > -0.3 ? 'wood.2' : 'wood.1') : lit > 0.5 ? 'wood.3' : 'wood.1'); continue; }
    if (d > 16.6) { c.set(x, y, lit > 0.3 ? 'straw.4' : lit > -0.4 ? 'straw.3' : 'straw.1'); continue; }
    if (d > 15.8) { c.set(x, y, 'wood.0'); continue; }
    if (y < HORIZON) {
      const t = (y - 6) / (HORIZON - 6);
      c.set(x, y, t < 0.4 ? sky[0] : t < 0.75 ? sky[1] : sky[2]);
    } else c.set(x, y, y === HORIZON ? 'paper.1' : y === HORIZON + 1 ? 'paper.2' : 'paper.3');
  }
  // terraced hills on the horizon (tea green by day, dark at night)
  const hill = frame === 2 ? ['cedar.0', 'cedar.1'] : frame === 1 ? ['moss.1', 'moss.2'] : ['tea.2', 'tea.3'];
  for (let x = 6; x < 38; x++) {
    const hgt = Math.round(2.2 + 1.8 * Math.sin(x * 0.33) + (x > 24 ? 1.5 : 0) - (x > 31 ? 1 : 0));
    for (let k = 0; k < hgt; k++) {
      const y = HORIZON - 1 - k;
      if (dist(x, y, CX, CY) < 15.8) c.set(x, y, k === hgt - 1 ? hill[1] : (x + k) % 5 === 0 ? hill[1] : hill[0]);
    }
  }
  // dotted track
  for (let a = 10; a <= 170; a += 20) {
    const r = (a * Math.PI) / 180, x = Math.round(CX - 0.5 + TRACK_R * Math.cos(r)), y = Math.round(HORIZON - 0.5 - TRACK_R * Math.sin(r));
    c.set(x, y, frame === 2 ? 'indigo.4' : frame === 1 ? 'blossom.4' : 'sky.3');
  }
  if (frame === 2) for (const [x, y] of [[14, 11], [27, 9], [31, 15], [19, 16], [24, 13]]) c.set(x, y, 'snow.3');
  // tick marks on the paper face (6 o'clock style hour notches at the ring)
  for (const x of [8, 36]) { c.set(x, HORIZON + 1, 'ink.2'); }
}

function sun(c: PixelCanvas): void {
  for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) {
    const d = dist(x, y, 4.5, 4.5), l = -((x - 4) + (y - 4)) / 6;
    if (d <= 3.2) c.set(x, y, l > 0.2 ? 'amber.4' : l > -0.3 ? 'amber.3' : 'amber.2');
    else if (d <= 4.5 && (x === 4 || y === 4 || Math.abs(x - y) === 0 || x + y === 8) ) c.set(x, y, 'amber.1');
  }
}
function moon(c: PixelCanvas): void {
  for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) {
    const a = dist(x, y, 4.5, 4.5), b = dist(x, y, 6.2, 3.2);
    if (a <= 3.9 && b > 3.0) c.set(x, y, a > 3 ? 'spirit.2' : 'spirit.3');
    else if (a <= 3.9) c.setAlpha(x, y, 0);
  }
}

// ------------------------------------------------------------------------------------------- emotes
const EMOTE_GLYPHS: Record<string, [string, Legend]> = {
  happy: [`
    ........
    .k....k.
    k.k..k.k
    ........
    .r....r.
    ..kkkk..
    ........
  `, { k: 'ink.1', r: 'blossom.3' }],
  sad: [`
    ........
    kk....kk
    ..k..k..
    ........
    .l.kkk..
    .lk...k.
    ........
  `, { k: 'ink.1', l: 'sky.1' }],
  angry: [`
    ..r..r..
    .rr..rr.
    ..r..r..
    ........
    ..r..r..
    .rr..rr.
    ..r..r..
  `, { r: 'vermilion.2' }],
  love: [`
    .RR.Rr..
    RERrrre.
    RRrrrre.
    .rrrre..
    ..rre...
    ...e....
    ........
  `, { r: 'vermilion.2', R: 'vermilion.3', E: 'vermilion.4', e: 'vermilion.1' }],
  question: [`
    ..kkk...
    .k...k..
    .....k..
    ....k...
    ...k....
    ........
    ...k....
  `, { k: 'indigo.2' }],
  exclaim: [`
    ...rr...
    ...rr...
    ...rr...
    ...rr...
    ........
    ...rr...
    ........
  `, { r: 'vermilion.2' }],
  sleep: [`
    ....kkkk
    ......k.
    .....k..
    kkk.kkkk
    ..k.....
    .k......
    kkk.....
  `, { k: 'indigo.3' }],
  music: [`
    ...kkkk.
    ...k..k.
    ...k..k.
    ...k..k.
    .kkk.kk.
    kkkk.kk.
    .kk.....
  `, { k: 'plum.2' }],
  idea: [`
    ..kkk...
    .kAAak..
    .kAaak..
    .krrrk..
    .kamak..
    ..kkk...
    ...r....
  `, { k: 'wood.0', A: 'amber.4', a: 'amber.3', m: 'amber.2', r: 'vermilion.2' }],
  // added by art-direction: awkward / disliked-gift face with a big sweat drop (used by npc talk + overlay)
  sweat: [`
    ......d.
    .....dLd
    kk..dLWd
    ....dLLd
    ..k..dd.
    .k.k.k..
    ........
  `, { k: 'ink.1', d: 'sky.0', L: 'sky.2', W: 'snow.3' }],
};
/** 16x16 paper speech bubble, tail at the bottom centre (tail tip at x=7, y=15); glyph 8x7 at (4, 3). */
function emote(c: PixelCanvas, glyph: string, legend: Legend): void {
  const x0 = 1, y0 = 0, w = 14, h = 12;
  c.rect(x0, y0, w, h, 'paper.4');
  for (let x = x0; x < x0 + w; x++) { c.set(x, y0, 'ink.1'); c.set(x, y0 + h - 1, 'ink.1'); c.set(x, y0 + h - 2, 'paper.2'); }
  for (let y = y0; y < y0 + h; y++) { c.set(x0, y, 'ink.1'); c.set(x0 + w - 1, y, 'ink.1'); c.set(x0 + w - 2, y, y > y0 && y < y0 + h - 1 ? 'paper.2' : 'ink.1'); }
  for (const [x, y] of [[x0, y0], [x0 + w - 1, y0], [x0, y0 + h - 1], [x0 + w - 1, y0 + h - 1]]) c.set(x, y, 0);
  for (const [x, y] of [[x0 + 1, y0 + 1], [x0 + w - 2, y0 + 1], [x0 + 1, y0 + h - 2], [x0 + w - 2, y0 + h - 2]]) c.set(x, y, 'ink.1');
  // tail
  c.set(6, h - 1, 'paper.2'); c.set(7, h - 1, 'paper.2'); c.set(8, h - 1, 'ink.1');
  c.set(6, h, 'ink.1'); c.set(7, h, 'paper.2'); c.set(8, h, 'ink.1');
  c.set(7, h + 1, 'ink.1'); c.set(6, h + 1, 'ink.1');
  c.set(6, h + 2, 'ink.1');
  c.blit(ascii(glyph, legend), 4, 2);
}

// ------------------------------------------------------------------------------------------- gamepad / tap / pin
/** Round face-button blank (13x13); a notch on the ring shows its position (A bottom, B right, X left, Y top). */
function padButton(pos: 'a' | 'b' | 'x' | 'y') {
  return (c: PixelCanvas): void => {
    for (let y = 0; y < 13; y++) for (let x = 0; x < 13; x++) {
      const d = dist(x, y, 6.5, 6.5), l = -((x - 6) + (y - 6)) / 8;
      if (d > 6.4) continue;
      c.set(x, y, d > 5.5 ? 'ink.0' : d > 4.6 ? (l > 0.1 ? 'indigo.3' : 'indigo.1') : 'indigo.2');
    }
    const n: Record<string, Array<[number, number]>> = { a: [[5, 11], [6, 11], [7, 11]], b: [[11, 5], [11, 6], [11, 7]], x: [[1, 5], [1, 6], [1, 7]], y: [[5, 1], [6, 1], [7, 1]] };
    for (const [x, y] of n[pos]) c.set(x, y, 'paper.4');
  };
}
const TAP = `
  ............
  ..aa...aa...
  .a..ooo..a..
  ...oWwpo....
  ...oWwpo....
  ...oWwpoo...
  ...oWwpWpo..
  .ooWwwwwpo..
  .oWwwwwwpo..
  ..owwwwwpo..
  ...oppppo...
  ....oooo....
`;
const PIN = `
  ..ooooo..
  .oRRrrro.
  oRRwwrreo
  oRwwwwreo
  oRrwwrreo
  orrrrreeo
  .orrreeo.
  ..oreeo..
  ...oeo...
  ...oeo...
  ....o....
  .........
  ...kkk...
`;

// ------------------------------------------------------------------------------------------- touch overlay
function setA(c: PixelCanvas, x: number, y: number, ink: string, a: number): void { c.set(x, y, ink); c.setAlpha(x, y, a); }

function stickBase(c: PixelCanvas): void {
  const C = 24;
  for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) {
    const d = dist(x, y, C, C), l = -((x - C) + (y - C)) / (d || 1);
    if (d > 23.5) continue;
    if (d > 22.5) setA(c, x, y, 'ink.0', 150);
    else if (d > 21.2) setA(c, x, y, l > 0 ? 'paper.4' : 'paper.2', l > 0 ? 170 : 120);
    else if (d > 13 && d < 14) setA(c, x, y, 'paper.3', 55);
    else setA(c, x, y, 'indigo.0', 92);
  }
  // direction chevrons
  const chev = (pts: Array<[number, number]>): void => { for (const [x, y] of pts) setA(c, x, y, 'paper.4', 190); };
  for (let k = 0; k < 3; k++) {
    chev([[C - 1 - k, 5 + k], [C + k, 5 + k]]);
    chev([[C - 1 - k, 42 - k], [C + k, 42 - k]]);
    chev([[5 + k, C - 1 - k], [5 + k, C + k]]);
    chev([[42 - k, C - 1 - k], [42 - k, C + k]]);
  }
}
function stickKnob(c: PixelCanvas): void {
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
    const d = dist(x, y, 12, 12), l = -((x - 12) + (y - 12)) / 14;
    if (d > 11.5) continue;
    if (d > 10.5) setA(c, x, y, 'ink.0', 200);
    else if (d > 9.4) setA(c, x, y, l > 0.15 ? 'snow.3' : 'paper.2', 225);
    else setA(c, x, y, l > 0.25 ? 'paper.4' : l > -0.35 ? 'paper.3' : 'paper.2', 205);
    if (d > 4.2 && d < 5.2) setA(c, x, y, 'paper.1', 205); // thumb ring
  }
}
function touchBtn(c: PixelCanvas): void {
  for (let y = 0; y < 28; y++) for (let x = 0; x < 28; x++) {
    const d = dist(x, y, 14, 14), l = -((x - 14) + (y - 14)) / (d || 1);
    if (d > 13.6) continue;
    if (d > 12.6) setA(c, x, y, 'ink.0', 170);
    else if (d > 11.4) setA(c, x, y, l > 0.2 ? 'paper.4' : l > -0.4 ? 'paper.2' : 'paper.1', l > 0.2 ? 190 : 140);
    else setA(c, x, y, 'indigo.0', 110);
  }
}
const GLYPH_USE = `
  ..........oo..
  .........oBbo.
  ........oBbo..
  .......oBbo...
  ......oBbo....
  .oooooBbo.....
  oSSSSobo......
  oSssssSo......
  .oSsssso......
  ..oSssso......
  ...oSsso......
  ....oSso......
  .....oso......
  ......o.......
`;
const GLYPH_INTERACT = `
  ..............
  ..oooooooooo..
  .owwwwwwwwwwo.
  owwwwwwwwwwwpo
  owwkwwkwwkwwpo
  owwkwwkwwkwwpo
  owwwwwwwwwwwpo
  .owwwwwwwwwpo.
  ..oopwwpoooo..
  ....owpo......
  ....opo.......
  ....oo........
  ..............
  ..............
`;
const GLYPH_MENU = `
  ..............
  ..............
  .oooooooooooo.
  .owwwwwwwwwwo.
  .oppppppppppo.
  .oooooooooooo.
  .owwwwwwwwwwo.
  .oppppppppppo.
  .oooooooooooo.
  .owwwwwwwwwwo.
  .oppppppppppo.
  .oooooooooooo.
  ..............
  ..............
`;
const glyph = (rows: string) => (c: PixelCanvas): void => {
  c.blit(ascii(rows, { o: 'ink.0', w: 'paper.4', p: 'paper.2', k: 'ink.1', S: 'iron.3', s: 'iron.2', B: 'wood.4', b: 'wood.2' }), 7, 7);
};

export default [
  sheet({ id: 'ui.clock.dial', w: 44, h: 44, frames: 3, anchor: 'tl', draw: dial,
    meta: { track: { cx: CX, cy: HORIZON, r: TRACK_R }, stamp: [16, 26], faces: ['day', 'dusk', 'night'] } }),
  tl('ui.clock.sun', 9, 9, sun, { center: [4, 4] }),
  tl('ui.clock.moon', 9, 9, moon, { center: [4, 4] }),
  ...Object.entries(EMOTE_GLYPHS).map(([k, [rows, legend]]) =>
    sprite({ id: `ui.emote.${k}`, w: 16, h: 16, anchor: [7, 15], draw: (c) => emote(c, rows, legend) })),
  ...(['a', 'b', 'x', 'y'] as const).map((p) => tl(`ui.pad.${p}`, 13, 13, padButton(p))),
  tl('ui.tap', 12, 12, (c) => c.blit(ascii(TAP, { a: 'amber.3', o: 'ink.0', w: 'paper.4', W: 'snow.3', p: 'paper.2' }), 0, 0)),
  // the world prompt looks for `ui.icon.tap` (F-27: it fell back to a 2 px dot); same finger-tap art
  tl('ui.icon.tap', 12, 12, (c) => c.blit(ascii(TAP, { a: 'amber.3', o: 'ink.0', w: 'paper.4', W: 'snow.3', p: 'paper.2' }), 0, 0)),
  sprite({ id: 'ui.map.pin', w: 9, h: 13, anchor: [4, 12], draw: (c) => c.blit(ascii(PIN, { o: 'vermilion.0', R: 'vermilion.3', r: 'vermilion.2', e: 'vermilion.1', w: 'paper.4', k: 'ink.0' }), 0, 0) }),
  tl('ui.touch.stick.base', 48, 48, stickBase, { center: [24, 24] }),
  tl('ui.touch.stick.knob', 24, 24, stickKnob, { center: [12, 12] }),
  tl('ui.touch.btn', 28, 28, touchBtn, { center: [14, 14] }),
  tl('ui.touch.btn.use', 28, 28, glyph(GLYPH_USE)),
  tl('ui.touch.btn.interact', 28, 28, glyph(GLYPH_INTERACT)),
  tl('ui.touch.btn.menu', 28, 28, glyph(GLYPH_MENU)),
];
