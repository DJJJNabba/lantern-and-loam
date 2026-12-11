/**
 * Guide glyphs and markers (owner: onboarding): input glyphs drawn inline in hint tags (mouse buttons, touch
 * gestures, mini touch buttons, stick), the where-next lantern marker, the bobbing arrow and a soft glow.
 * All anchored top-left. Ink outline `ink.0`, paper `paper.4`, accents amber.
 */
import { ascii, sheet, sprite, type PixelCanvas } from '@/art/kit';
import type { SpriteSource } from '@/core/art';

const LEG = { o: 'ink.0', w: 'paper.4', W: 'snow.3', p: 'paper.2', P: 'paper.1', a: 'amber.3', A: 'amber.4', r: 'amber.1', i: 'indigo.1', I: 'indigo.2', s: 'sky.2', k: 'ink.2' } as const;

const tl = (id: string, rows: string, w = 12, h = 12): SpriteSource =>
  sprite({ id, w, h, anchor: 'tl', draw: (c) => c.blit(ascii(rows, LEG), 0, 0) });

// ------------------------------------------------------------------ mouse
const MOUSE_L = `
  ...oooooo...
  ..oaaaowwo..
  .oaaaaowwwo.
  .oaaaaowwwo.
  .oooooooooo.
  .owwwwwwwpo.
  .owwwwwwwpo.
  .owwwwwwwpo.
  .owwwwwwppo.
  ..owwwwppo..
  ...oooooo...
  ............
`;
const MOUSE_R = `
  ...oooooo...
  ..owwoaaao..
  .owwwoaaaao.
  .owwwoaaaao.
  .oooooooooo.
  .owwwwwwwpo.
  .owwwwwwwpo.
  .owwwwwwwpo.
  .owwwwwwppo.
  ..owwwwppo..
  ...oooooo...
  ............
`;
const WHEEL = `
  ...oooooo...
  ..owwoawwo..
  .owwwoawwwo.
  .owwwoawwwo.
  .oooooooooo.
  .owwwwwwwpo.
  .owwwwwwwpo.
  .owwwwwwwpo.
  .owwwwwwppo.
  ..owwwwppo..
  ...oooooo...
  ............
`;
// ------------------------------------------------------------------ stick (virtual joystick / left stick)
const STICK = `
  ....oooo....
  ..oopppPoo..
  .opp....pPo.
  .op.oooo.Po.
  op.owwwpo.Po
  op.owwwpo.Po
  op.owwppo.Po
  op.oppppo.Po
  .op.oooo.Po.
  .oPp....PPo.
  ..ooPPPPoo..
  ....oooo....
`;
// ------------------------------------------------------------------ gestures (fingertip + motion cues)
const HOLD = `
  ..a......a..
  .a..oooo..a.
  ...oWwpo....
  ...oWwpo....
  ...oWwpoo...
  ...oWwpWpo..
  .ooWwwwwpo..
  .oWwwwwwpo..
  ..owwwwwpo..
  ...oppppo...
  ....oooo....
  .aaaaaaaaaa.
`;
const DRAG = `
  ...oooo.....
  ...oWwpo....
  ...oWwpo....
  ...oWwpoo...
  ...oWwpWpo..
  .ooWwwwwpo..
  .oWwwwwwpo.a
  ..owwwwwpoaa
  ...oppppaaaa
  ....ooooa.aa
  .aaaaaaaa..a
  ............
`;
const PINCH = `
  a..........a
  .a..o..o..a.
  ..aoWooWoa..
  ...oWooWo...
  ...oWooWo...
  ..oWwwwwWo..
  ..oWwwwwwo..
  ..owwwwwpo..
  ...owwwpo...
  ...oppppo...
  ....oooo....
  ............
`;
const SWIPE = `
  ............
  ...oooo.....
  ...oWwpo....
  ...oWwpo....
  ...oWwpoo...
  .ooWwwwWpo..
  .oWwwwwwpo..
  ..owwwwwpo..
  ...oppppo...
  ....oooo....
  aaaaaaaaaaa.
  .........a..
`;
// ------------------------------------------------------------------ mini touch buttons (match ui.touch.btn.*)
function miniButton(c: PixelCanvas, inner: string): void {
  for (let y = 0; y < 13; y++) for (let x = 0; x < 13; x++) {
    const d = Math.hypot(x + 0.5 - 6.5, y + 0.5 - 6.5);
    if (d > 6.5) continue;
    if (d > 5.6) c.set(x, y, 'ink.0');
    else if (d > 4.7) c.set(x, y, x + y < 12 ? 'paper.4' : 'paper.1');
    else c.set(x, y, 'indigo.1');
  }
  c.blit(ascii(inner, LEG), 3, 3);
}
const IN_USE = `
  ....oo.
  ...owo.
  ..owo..
  ooowo..
  owwo...
  .owo...
  ..o....
`;
const IN_ACT = `
  .......
  ooooooo
  owwwwwo
  owkwkwo
  owwwwwo
  oowoooo
  .oo....
`;
const IN_MENU = `
  .......
  ooooooo
  owwwwwo
  ooooooo
  owwwwwo
  ooooooo
  .......
`;
const IN_DODGE = `
  .......
  ..o..o.
  .ow.ow.
  owwowwo
  .ow.ow.
  ..o..o.
  .......
`;
const IN_EMOTE = `
  .ooooo.
  owwwwwo
  owkwkwo
  owwwwwo
  .ooowo.
  ...oo..
  .......
`;
const mini = (id: string, inner: string): SpriteSource => sprite({ id, w: 13, h: 13, anchor: 'tl', draw: (c) => miniButton(c, inner) });

// ------------------------------------------------------------------ where-next marker
/** Paper lantern, 11x15, two flicker frames. */
function lantern(c: PixelCanvas, f: number): void {
  c.rect(3, 0, 5, 1, 'ink.0');
  c.rect(2, 1, 7, 2, 'wood.1'); c.rect(3, 1, 4, 1, 'wood.3');
  for (let y = 3; y < 12; y++) {
    const half = y < 5 || y > 9 ? 4 : 5;
    for (let x = 5 - half; x <= 5 + half; x++) {
      const edge = x === 5 - half || x === 5 + half;
      const rib = y === 5 || y === 8;
      const core = Math.abs(x - 5) <= 1 && y >= 5 && y <= 9;
      c.set(x, y, edge ? 'ink.0' : rib ? 'amber.1' : core ? (f ? 'amber.4' : 'amber.3') : x < 5 ? 'amber.3' : 'amber.2');
    }
  }
  c.rect(2, 12, 7, 1, 'wood.1');
  c.rect(3, 13, 5, 1, 'ink.0');
  c.set(5, 14, 'vermilion.2');
}
const ARROW = `
  .ooooooo.
  .oaAAAao.
  .oaAAAao.
  ooaAAAaoo
  oaaAAAaao
  .oaaAaao.
  ..oaaao..
  ...oao...
  ....o....
`;
function glow(c: PixelCanvas): void {
  const W2 = 32, H2 = 14;
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
    const d = Math.hypot((x + 0.5 - W2 / 2) / (W2 / 2), (y + 0.5 - H2 / 2) / (H2 / 2));
    if (d >= 1) continue;
    c.set(x, y, d < 0.45 ? 'amber.4' : 'amber.3');
    c.setAlpha(x, y, Math.round(150 * (1 - d) * (1 - d)));
  }
}
/** A small round "spark" ring for the map's selected node. */
function ringSprite(c: PixelCanvas): void {
  for (let y = 0; y < 11; y++) for (let x = 0; x < 11; x++) {
    const d = Math.hypot(x + 0.5 - 5.5, y + 0.5 - 5.5);
    if (d > 4.3 && d <= 5.4) c.set(x, y, 'amber.3');
  }
}

export default [
  tl('guide.glyph.mouse_l', MOUSE_L),
  tl('guide.glyph.mouse_r', MOUSE_R),
  tl('guide.glyph.wheel', WHEEL),
  tl('guide.glyph.stick', STICK),
  tl('guide.glyph.hold', HOLD),
  tl('guide.glyph.drag', DRAG),
  tl('guide.glyph.pinch', PINCH),
  tl('guide.glyph.swipe', SWIPE),
  mini('guide.glyph.btn_use', IN_USE),
  mini('guide.glyph.btn_act', IN_ACT),
  mini('guide.glyph.btn_menu', IN_MENU),
  mini('guide.glyph.btn_dodge', IN_DODGE),
  mini('guide.glyph.btn_emote', IN_EMOTE),
  sheet({ id: 'guide.marker.lantern', w: 11, h: 15, frames: 2, anchor: 'tl', anims: { flicker: { frames: [0, 1, 0, 0, 1], fps: 6 } }, draw: (c, f) => lantern(c, f) }),
  sprite({ id: 'guide.marker.arrow', w: 9, h: 9, anchor: 'tl', draw: (c) => c.blit(ascii(ARROW, LEG), 0, 0) }),
  sprite({ id: 'guide.glow', w: 32, h: 14, anchor: 'tl', draw: glow }),
  sprite({ id: 'guide.map.ring', w: 11, h: 11, anchor: 'tl', draw: ringSprite }),
] satisfies SpriteSource[];
