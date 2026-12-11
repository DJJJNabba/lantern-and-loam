/**
 * Autumn/winter festival art (owner: festivals-b): the river lanterns of Lanternfall, minigame pieces (chestnuts,
 * eggs, snow blocks), world dressing drawn by the festival modules (ice holes, the Kindling brazier) and the
 * first-place keepsake icons. See README.md.
 */
import type { SpriteSource } from '@/core/art';
import { ascii, icon, outline, sheet, sprite, type Legend, type PixelCanvas } from '@/art/kit';

/** Blit an ASCII picture into a canvas at (x, y). */
function put(c: PixelCanvas, rows: string, legend: Legend, x = 0, y = 0): void {
  const src = ascii(rows, legend, { pad: true });
  c.blit(src, x, y);
}

// ── river lanterns (paper drawn near-white so a draw-time tint gives the paper colour) ─────────────────────────
const LANTERN_FRAMES = [
  // round
  ['..rrr..', '.pPPPp.', 'pPPWPPp', 'pPWWWPp', 'pPPWPPp', '.pPPPp.', '..rrr..', '.bbbbb.', '..bbb..'],
  // square
  ['.rrrrr.', '.PPPPP.', '.PPWPP.', '.PWWWP.', '.PPWPP.', '.PPPPP.', '.rrrrr.', '.bbbbb.', '..bbb..'],
  // tall
  ['..rrr..', '..PPP..', '..PWP..', '..WWW..', '..PWP..', '..PPP..', '..rrr..', '.bbbbb.', '..bbb..'],
].map((r) => r.join('\n'));
const LANTERN_LEGEND: Legend = { r: 'ink.1', P: 'paper.4', p: 'paper.3', W: 'white', b: 'wood.1' };

const GREAT = [
  '...rrrrrr...', '..rPPPPPPr..', '.PPPPPPPPPP.', '.PPPPWWPPPP.', '.PPPWWWWPPP.', '.PPPPWWPPPP.', '.PPPPPPPPPP.',
  '..rPPPPPPr..', '...rrrrrr...', '.....yy.....', 'bbbbbbbbbbbb', '.bbbbbbbbbb.', '..bbbbbbbb..',
].join('\n');

// ── chestnuts and eggs: raw, shiver (raw), popped/ready, smoking, charred ──────────────────────────────────────
const NUT = ['....hh....', '...hHHh...', '..hHHHHh..', '.hHHHHHHh.', '.hHHHHHHh.', '.sssssssh.', '..sssssh..', '...sssh...'].join('\n');
const NUT_POP = ['...h..h...', '..hH..Hh..', '.hHHyyHHh.', '.hHyYYyHh.', '.hHyYYyHh.', '.sssyysss.', '..sssssh..', '...sssh...'].join('\n');
const nutLegend = (k: 'raw' | 'pop' | 'smoke' | 'char'): Legend => ({
  h: k === 'char' ? 'ink.0' : k === 'smoke' ? 'earth.0' : 'earth.1',
  H: k === 'char' ? 'ink.1' : k === 'smoke' ? 'earth.1' : 'clay.1',
  s: k === 'char' ? 'ink.0' : 'earth.2',
  y: 'straw.3', Y: 'straw.4',
});
const EGG = ['...www...', '..wWWWw..', '.wWWWWWw.', '.wWWWWWw.', '.wWWWWWw.', '.wWWWWWw.', '..wWWWw..', '...www...'].join('\n');
const EGG_READY = ['...www...', '..wWWWw..', '.wWWyWWw.', '.wWyYyWw.', '.wWWyWWw.', '.wWWWWWw.', '..wWWWw..', '...www...'].join('\n');
const eggLegend = (k: 'raw' | 'ready' | 'over' | 'char'): Legend => ({
  w: k === 'char' ? 'ink.1' : k === 'over' ? 'stone.3' : 'paper.2',
  W: k === 'char' ? 'stone.1' : k === 'over' ? 'stone.4' : k === 'ready' ? 'paper.4' : 'paper.3',
  y: 'amber.2', Y: 'amber.3',
});

// ── snow pieces (16x16): block, round top, slope ◢, slope ◣ ─────────────────────────────────────────────────────
function snowPiece(c: PixelCanvas, kind: number): void {
  const inside = (x: number, y: number): boolean => {
    if (kind === 1) return true;
    if (kind === 2) return y >= 8 || Math.hypot(x - 7.5, y - 8) <= 8;
    if (kind === 3) return x >= 15 - y;
    return x <= y;
  };
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    if (!inside(x + 0.5, y + 0.5)) continue;
    const edgeTop = !inside(x + 0.5, y - 0.5);
    const edgeLeft = !inside(x - 0.5, y + 0.5);
    const edgeRight = !inside(x + 1.5, y + 0.5);
    const shade = y > 12 || edgeRight ? 'snow.0' : edgeTop || edgeLeft ? 'snow.3' : (x + y * 3) % 11 === 0 ? 'snow.1' : 'snow.2';
    c.set(x, y, shade);
  }
}

export default [
  sheet({
    id: 'fx.festb.lantern', w: 7, h: 9, frames: 3, anchor: 'bc', outline: false,
    draw(c, f) { put(c, LANTERN_FRAMES[f]!, LANTERN_LEGEND); },
  }),
  sprite({ id: 'fx.festb.lantern.great', w: 12, h: 13, anchor: 'bc', draw(c) { put(c, GREAT, { r: 'ink.1', P: 'paper.4', W: 'white', y: 'amber.4', b: 'wood.2' }); } }),
  // the player's lantern: a bigger body (12x11 paper) the motif is painted over at draw time
  sheet({
    id: 'fx.festb.lantern.own', w: 14, h: 15, frames: 3, anchor: 'bc', outline: false,
    draw(c, f) {
      for (let y = 1; y < 12; y++) for (let x = 1; x < 13; x++) {
        const nx = (x - 6.5) / 6.2, ny = (y - 6.5) / 5.8;
        const inRound = nx * nx + ny * ny <= 1.05;
        const ok = f === 1 ? true : f === 2 ? x >= 2 && x <= 11 : inRound;
        if (ok) c.set(x, y, x === 1 || x === 12 ? 'paper.3' : 'paper.4');
      }
      c.hline(4, 9, 0, 'ink.1'); c.hline(4, 9, 12, 'ink.1');
      c.hline(1, 12, 13, 'wood.1'); c.hline(3, 10, 14, 'wood.1');
    },
  }),
  sheet({
    id: 'ui.festb.chestnut', w: 10, h: 8, frames: 5, anchor: 'tl', outline: false,
    draw(c, f) { put(c, f === 2 ? NUT_POP : NUT, nutLegend(f <= 1 ? 'raw' : f === 2 ? 'pop' : f === 3 ? 'smoke' : 'char')); },
  }),
  sheet({
    id: 'ui.festb.egg', w: 9, h: 8, frames: 5, anchor: 'tl', outline: false,
    draw(c, f) { put(c, f === 2 ? EGG_READY : EGG, eggLegend(f <= 1 ? 'raw' : f === 2 ? 'ready' : f === 3 ? 'over' : 'char')); },
  }),
  sheet({ id: 'ui.festb.snow', w: 16, h: 16, frames: 4, anchor: 'tl', outline: false, draw(c, f) { snowPiece(c, f + 1); } }),
  sprite({
    id: 'fx.festb.ice_hole', w: 16, h: 11, anchor: 'c',
    draw(c) {
      c.ellipse(8, 5.5, 8, 5.5, 'snow.2');
      c.ellipse(8, 5.5, 6.5, 4, 'snow.1');
      c.ellipse(8, 6, 5, 3, 'deep.1');
      c.ellipse(8, 6.5, 3.5, 2, 'deep.0');
      c.set(5, 5, 'water.3'); c.set(6, 5, 'water.3');
      outline(c, {});
    },
  }),
  sheet({
    id: 'fx.festb.brazier', w: 16, h: 22, frames: 2, anchor: 'bc', outline: false,
    draw(c, f) {
      // legs
      c.line(4, 21, 6, 13, 'iron.0'); c.line(11, 21, 9, 13, 'iron.0'); c.vline(8, 14, 21, 'iron.0');
      // bowl
      c.rect(2, 10, 12, 4, 'iron.1'); c.hline(2, 13, 10, 'iron.2'); c.hline(3, 12, 13, 'iron.0'); c.hline(1, 14, 9, 'iron.0');
      if (f === 1) {
        c.rect(4, 6, 8, 3, 'ember.2'); c.rect(5, 3, 6, 3, 'amber.3'); c.rect(6, 1, 3, 2, 'amber.4'); c.set(7, 0, 'amber.4');
        c.set(4, 5, 'ember.1'); c.set(11, 5, 'ember.1'); c.set(9, 2, 'amber.3');
      } else {
        c.rect(4, 7, 8, 2, 'wood.1'); c.hline(5, 10, 6, 'wood.2');
      }
    },
  }),
  sprite({
    id: 'fx.festb.snow_plot', w: 32, h: 8, anchor: 'bc',
    draw(c) { c.rect(0, 2, 32, 6, 'snow.1'); c.hline(0, 31, 2, 'snow.3'); c.rect(1, 3, 30, 1, 'snow.2'); for (let x = 0; x < 32; x += 5) c.set(x, 7, 'wood.1'); },
  }),
  // ── keepsakes ──────────────────────────────────────────────────────────────────────────────────────────────
  icon({
    id: 'item.maple_ribbon',
    draw(c) {
      c.line(8, 8, 4, 15, 'vermilion.2'); c.line(9, 8, 12, 15, 'vermilion.1');
      const leaf = ['.....#.....', '..#.###.#..', '..#######..', '.#########.', '..#######..', '...#####...', '.....#.....'].join('\n');
      put(c, leaf, { '#': 'autumn.3' }, 3, 1);
      c.set(8, 4, 'autumn.5'); c.vline(8, 4, 7, 'autumn.1');
    },
  }),
  icon({
    id: 'item.village_book_page',
    draw(c) {
      c.rect(3, 2, 10, 13, 'paper.4'); c.vline(3, 2, 14, 'paper.2'); c.hline(3, 12, 14, 'paper.2');
      for (const y of [5, 7, 9, 11]) c.hline(5, y === 11 ? 8 : 11, y, 'ink.2');
      c.rect(9, 9, 3, 3, 'vermilion.2');
    },
  }),
  icon({
    id: 'item.painted_lantern_charm',
    draw(c) {
      c.vline(8, 0, 2, 'ink.1');
      c.ellipse(8, 8, 5, 5.5, 'amber.3'); c.ellipse(7, 7, 3, 3.5, 'amber.4');
      c.hline(5, 10, 2, 'ink.1'); c.hline(5, 10, 13, 'ink.1');
      c.set(7, 7, 'indigo.2'); c.set(8, 8, 'indigo.2'); c.set(9, 7, 'indigo.2'); c.set(8, 6, 'indigo.2');
      c.vline(8, 14, 15, 'vermilion.2');
    },
  }),
  icon({
    id: 'item.snow_warden_figure',
    draw(c) {
      c.ellipse(8, 11, 6, 4.5, 'snow.2'); c.ellipse(8, 6, 4, 4, 'snow.3');
      c.set(6, 3, 'snow.3'); c.set(10, 3, 'snow.3'); c.set(6, 2, 'snow.2'); c.set(10, 2, 'snow.2');
      c.set(7, 6, 'ink.1'); c.set(9, 6, 'ink.1'); c.set(8, 7, 'amber.2');
      c.hline(3, 13, 15, 'wood.1');
    },
  }),
  icon({
    id: 'item.kindling_taper',
    draw(c) {
      c.rect(7, 6, 3, 9, 'paper.3'); c.vline(7, 6, 14, 'paper.4'); c.hline(6, 10, 15, 'wood.1');
      c.set(8, 5, 'ink.1'); c.set(8, 4, 'amber.3'); c.set(8, 3, 'amber.4'); c.set(8, 2, 'amber.4'); c.set(9, 3, 'ember.2');
    },
  }),
] satisfies SpriteSource[];
