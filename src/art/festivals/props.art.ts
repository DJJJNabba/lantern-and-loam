/**
 * Festival props (owner: festivals-a). World objects `obj.fest.*` (ObjectDefs registered by src/systems/festivals/core/
 * props.ts), cosmetic string pieces `fx.fest.*` (bunting / lantern strings drawn by the festival system), and the
 * spring/summer keepsake icons `item.<id>`.
 */
import { icon, sheet, sprite, type PixelCanvas } from '@/art/kit';
import { glint } from '@/art/kit';
import type { SpriteSource } from '@/core/art';

type C = PixelCanvas;

// ------------------------------------------------------------------------------------------------ helpers
function post(c: C, x: number, top: number, bottom: number): void {
  c.rect(x, top, 2, bottom - top, 'wood.2');
  c.vline(x, top, bottom - 1, 'wood.3');
}
function ribbon(c: C, x: number, y: number, ink: string, len = 5, dir = 1): void {
  for (let i = 0; i < len; i++) c.set(x + Math.round(i * 0.4) * dir, y + i, i % 2 ? ink : ink.replace(/\.(\d)$/, (_, d: string) => `.${Math.max(0, Number(d) - 1)}`));
}
function bush(c: C, cx: number, cy: number, r: number): void {
  c.ellipse(cx, cy, r, r * 0.8, 'tea.1');
  c.ellipse(cx - 1, cy - 1, r - 1.2, r * 0.8 - 1.2, 'tea.2');
  c.ellipse(cx - 2, cy - 2, r - 3, r * 0.8 - 3, 'tea.3');
  for (const [dx, dy] of [[-3, -3], [2, -4], [4, -1], [-5, 0], [0, -1]] as const) c.set(Math.round(cx + dx), Math.round(cy + dy), 'tea.4');
}

// ------------------------------------------------------------------------------------------------ world props
const PROPS: SpriteSource[] = [
  // Festival board: a little roofed notice post with paper sheets, green ribbons and a bell.
  sprite({
    id: 'obj.fest.post', w: 16, h: 30, outline: true, draw: (c) => {
      post(c, 7, 8, 29);
      c.rect(2, 9, 12, 10, 'wood.3'); c.rect(3, 10, 10, 8, 'paper.3');
      c.rect(4, 11, 4, 3, 'paper.4'); c.rect(9, 11, 3, 5, 'paper.4'); c.rect(4, 15, 4, 2, 'vermilion.3');
      c.hline(4, 7, 12, 'ink.2'); c.hline(9, 11, 13, 'ink.2'); c.hline(9, 11, 14, 'ink.2');
      // little roof
      c.polygon([[0, 9], [8, 3], [16, 9]], 'wood.1'); c.hline(1, 14, 8, 'wood.2'); c.hline(3, 12, 6, 'wood.2');
      ribbon(c, 2, 18, 'tea.4', 6, 1); ribbon(c, 13, 18, 'tea.4', 6, -1);
      c.rect(7, 19, 2, 2, 'amber.2');
    },
  }),
  // Potted tea bush with pale new shoots.
  sprite({
    id: 'obj.fest.tea_pot', w: 16, h: 20, outline: true, draw: (c) => {
      c.rect(3, 13, 10, 6, 'clay.1'); c.rect(4, 13, 8, 5, 'clay.2'); c.hline(2, 13, 12, 'clay.3'); c.hline(3, 12, 13, 'clay.2'); c.vline(5, 14, 17, 'clay.3');
      bush(c, 8, 8, 6.5);
      for (const [x, y] of [[5, 3], [9, 2], [12, 5], [3, 7]] as const) { c.set(x, y, 'tea.5'); c.set(x, y - 1, 'snow.2'); }
    },
  }),
  // Picnic mats: woven straw with a family-colour border (4 variants).
  sheet({
    id: 'obj.fest.mat', w: 32, h: 32, frames: 4, anchor: [16, 32], draw: (c, f) => {
      const border = ['vermilion.2', 'indigo.3', 'tea.3', 'plum.3'][f]!;
      const border2 = ['vermilion.3', 'indigo.4', 'tea.4', 'plum.4'][f]!;
      c.rect(1, 3, 30, 27, border);
      c.rect(3, 5, 26, 23, 'straw.3');
      for (let y = 5; y < 28; y += 2) c.hline(3, 28, y, 'straw.2');
      for (let x = 4; x < 29; x += 4) for (let y = 6; y < 28; y += 4) c.set(x + ((y >> 2) % 2) * 2, y, 'straw.4');
      c.hline(1, 30, 3, border2); c.hline(1, 30, 29, 'ink.2');
      // fringe
      for (let x = 2; x < 30; x += 2) { c.set(x, 2, 'straw.2'); c.set(x, 30, 'straw.2'); }
    },
  }),
  // Lane stake: bamboo with a pennant.
  sheet({
    id: 'obj.fest.stake', w: 10, h: 22, frames: 2, outline: true, draw: (c, f) => {
      c.vline(3, 3, 21, 'bamboo.2'); c.vline(4, 3, 21, 'bamboo.3'); c.set(3, 9, 'bamboo.0'); c.set(3, 15, 'bamboo.0');
      const ink = f ? 'indigo.3' : 'vermilion.3';
      c.polygon([[5, 3], [9, 5], [5, 7]], ink); c.set(5, 4, f ? 'indigo.4' : 'vermilion.4');
    },
  }),
  // Tasting table: white cloth, nine little cups and a kettle.
  sprite({
    id: 'obj.fest.judge_table', w: 48, h: 22, outline: true, draw: (c) => {
      c.rect(2, 14, 2, 7, 'wood.1'); c.rect(44, 14, 2, 7, 'wood.1');
      c.rect(1, 8, 46, 7, 'paper.4'); c.hline(1, 46, 14, 'paper.2'); c.hline(1, 46, 8, 'snow.3');
      for (let x = 3; x < 46; x += 6) c.set(x, 14, 'paper.1');
      for (let i = 0; i < 9; i++) { const x = 4 + i * 4 + (i > 4 ? 3 : 0); c.rect(x, 6, 3, 3, 'snow.3'); c.set(x + 1, 6, i % 3 === 0 ? 'tea.3' : i % 3 === 1 ? 'clay.3' : 'straw.3'); }
      c.ellipse(41, 5, 3, 2.5, 'iron.1'); c.set(40, 3, 'iron.3'); c.line(44, 5, 46, 3, 'iron.1');
    },
  }),
  // Hooded lantern (Firefly Vigil): stone post, indigo cloth hood, a blue smudge of light.
  sheet({
    id: 'obj.fest.hooded_lantern', w: 12, h: 26, frames: 2, outline: true, draw: (c, f) => {
      c.rect(5, 14, 2, 11, 'stone.2'); c.rect(3, 23, 6, 2, 'stone.1');
      c.rect(3, 7, 6, 7, f ? 'spirit.1' : 'indigo.2'); c.rect(4, 8, 4, 5, f ? 'spirit.2' : 'indigo.3');
      c.polygon([[1, 8], [6, 2], [11, 8]], 'indigo.2'); c.hline(2, 9, 7, 'indigo.1'); c.set(6, 3, 'indigo.4');
      c.set(2, 9, 'indigo.1'); c.set(9, 10, 'indigo.1');
    },
  }),
  // Small paper lantern with a painted blossom, hung low in the trees.
  sheet({
    id: 'obj.fest.blossom_lantern', w: 10, h: 18, frames: 2, draw: (c, f) => {
      c.vline(5, 0, 6, 'ink.2');
      c.ellipse(5, 11, 4, 4.6, f ? 'amber.3' : 'blossom.4'); c.ellipse(4.5, 10.5, 2.6, 3, f ? 'amber.4' : 'blossom.5');
      c.hline(3, 7, 7, 'wood.1'); c.hline(3, 7, 15, 'wood.1');
      c.set(4, 11, 'blossom.2'); c.set(6, 10, 'blossom.2'); c.set(5, 12, 'blossom.1');
      c.vline(5, 16, 17, 'vermilion.3');
    },
  }),
  // Duck gate: two bamboo posts and a ribboned crossbar.
  sprite({
    id: 'obj.fest.duck_gate', w: 16, h: 20, outline: true, draw: (c) => {
      c.vline(1, 4, 19, 'bamboo.2'); c.vline(14, 4, 19, 'bamboo.2'); c.vline(2, 4, 19, 'bamboo.3'); c.vline(15, 4, 19, 'bamboo.3');
      c.hline(1, 15, 4, 'bamboo.1'); c.hline(1, 15, 5, 'bamboo.3');
      for (let x = 3; x < 14; x += 3) c.polygon([[x, 6], [x + 2, 6], [x + 1, 9]], x % 2 ? 'vermilion.3' : 'straw.4');
    },
  }),
  // Ribboned post (First Flush): green cloth tied in the picker's knot.
  sprite({
    id: 'obj.fest.ribbon_post', w: 10, h: 24, outline: true, draw: (c) => {
      post(c, 4, 2, 23);
      c.rect(3, 6, 4, 2, 'tea.3'); ribbon(c, 3, 8, 'tea.4', 7, -1); ribbon(c, 6, 8, 'tea.3', 8, 1);
      c.set(4, 1, 'wood.4'); c.set(5, 1, 'wood.4');
    },
  }),
];

// ------------------------------------------------------------------------------------------------ string pieces
const PENNANT_INKS = [['vermilion.2', 'vermilion.3'], ['straw.3', 'straw.4'], ['tea.3', 'tea.4'], ['blossom.3', 'blossom.4'], ['paper.3', 'paper.4'], ['indigo.3', 'indigo.4']];
const STRINGS: SpriteSource[] = [
  sprite({ id: 'fx.fest.cord', w: 1, h: 1, anchor: [0, 0], draw: (c) => { c.set(0, 0, 'wood.1'); } }),
  sheet({
    id: 'fx.fest.pennant', w: 6, h: 7, frames: PENNANT_INKS.length, anchor: [3, 0], draw: (c, f) => {
      const [a, b] = PENNANT_INKS[f]!;
      c.polygon([[0, 0], [6, 0], [3, 7]], a!); c.hline(1, 4, 0, b!); c.set(2, 1, b!);
    },
  }),
  sheet({
    id: 'fx.fest.lantern', w: 5, h: 8, frames: 4, anchor: [2, 0], draw: (c, f) => {
      const body = ['amber.3', 'blossom.4', 'indigo.3', 'tea.4'][f]!;
      const hi = ['amber.4', 'blossom.5', 'indigo.4', 'tea.5'][f]!;
      c.set(2, 0, 'ink.2'); c.rect(0, 2, 5, 5, body); c.rect(1, 2, 2, 4, hi); c.hline(0, 4, 1, 'wood.1'); c.hline(1, 3, 7, 'wood.1');
    },
  }),
  sheet({
    id: 'fx.fest.leaf', w: 5, h: 4, frames: 2, anchor: [2, 0], draw: (c, f) => {
      c.ellipse(2.5, 2, 2.4, 1.6, f ? 'tea.4' : 'tea.3'); c.set(2, 1, 'tea.5'); c.set(0, 0, 'tea.2');
    },
  }),
  // Wish lantern (Firefly Vigil): paper sky-lantern, unlit/lit.
  sheet({
    id: 'fx.fest.wish_lantern', w: 10, h: 13, frames: 2, anchor: [5, 13], draw: (c, f) => {
      c.polygon([[1, 1], [9, 1], [8, 10], [2, 10]], f ? 'amber.3' : 'paper.3');
      c.polygon([[3, 2], [6, 2], [6, 9], [3, 9]], f ? 'amber.4' : 'paper.4');
      c.hline(1, 8, 0, 'paper.2'); c.hline(2, 7, 10, 'wood.1');
      if (f) { c.set(4, 11, 'amber.4'); c.set(5, 12, 'amber.2'); }
    },
  }),
];

// ------------------------------------------------------------------------------------------------ keepsake icons
const KEEPSAKES: SpriteSource[] = [
  // Champion's Bud Saucer: white saucer, green rim, a single silver bud.
  icon({
    id: 'item.bud_saucer', draw: (c) => {
      c.ellipse(8, 10.5, 7, 3.6, 'paper.2'); c.ellipse(8, 10, 6.4, 3, 'snow.2'); c.ellipse(8, 9.6, 4.6, 2, 'snow.3');
      c.hline(2, 13, 12, 'tea.3');
      c.ellipse(8, 7, 1.6, 2.6, 'mist.3'); c.set(8, 5, 'snow.3'); c.line(9, 8, 11, 6, 'tea.4'); c.set(11, 5, 'tea.3');
      glint(c, 5, 9, 'snow.3');
    },
  }),
  // Mistblossom Fan: folded paper fan painted with petals.
  icon({
    id: 'item.blossom_fan', draw: (c) => {
      c.polygon([[8, 14], [1, 5], [4, 2], [8, 1], [12, 2], [15, 5]], 'paper.4');
      for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) c.line(8, 14, Math.round(8 + Math.sin(a) * 7), Math.round(14 - Math.cos(a) * 12), 'paper.2');
      for (const [x, y] of [[4, 5], [7, 3], [11, 4], [6, 7], [10, 7]] as const) { c.set(x, y, 'blossom.3'); c.set(x + 1, y, 'blossom.4'); }
      c.rect(7, 13, 2, 2, 'wood.1'); c.set(8, 15, 'vermilion.3');
    },
  }),
  // Golden Seedling Pin: a brass rice seedling on a pin.
  icon({
    id: 'item.golden_seedling_pin', draw: (c) => {
      c.ellipse(8, 12, 4, 2, 'amber.1'); c.ellipse(8, 11.6, 3, 1.4, 'amber.2');
      c.line(8, 11, 8, 3, 'amber.3'); c.line(8, 7, 4, 3, 'amber.3'); c.line(8, 6, 12, 2, 'amber.4'); c.line(8, 9, 11, 6, 'amber.2');
      c.set(4, 3, 'amber.4'); c.set(12, 2, 'amber.4');
      glint(c, 9, 4, 'amber.4');
    },
  }),
  // Captain's Feather: a glossy drake feather tied with red string.
  icon({
    id: 'item.captain_feather', draw: (c) => {
      c.line(3, 14, 12, 2, 'paper.2');
      c.polygon([[4, 11], [9, 3], [13, 1], [12, 5], [7, 12]], 'water.3');
      c.polygon([[6, 9], [10, 4], [12, 3], [11, 6], [8, 10]], 'tea.3');
      c.line(5, 11, 11, 3, 'water.5');
      c.rect(3, 12, 3, 1, 'vermilion.3'); c.set(2, 13, 'vermilion.2');
    },
  }),
  // Firefly Glass: a stoppered jar holding a soft green glow.
  icon({
    id: 'item.firefly_jar', draw: (c) => {
      c.rect(4, 5, 8, 9, 'glass.1'); c.rect(5, 6, 6, 7, 'indigo.1');
      for (const [x, y, k] of [[6, 8, 2], [9, 10, 1], [8, 7, 1], [7, 11, 2], [10, 7, 0]] as const) c.set(x, y, `firefly.${k}`);
      c.rect(5, 3, 6, 2, 'wood.2'); c.hline(5, 10, 3, 'wood.3'); c.vline(4, 6, 12, 'glass.2');
      c.set(11, 6, 'snow.3');
    },
  }),
];

export default [...PROPS, ...STRINGS, ...KEEPSAKES];
