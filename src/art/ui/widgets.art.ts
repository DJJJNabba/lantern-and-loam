/**
 * UI skin — widgets: slots, lacquer-plaque buttons, paper index tabs, bars, scroll/slider parts, checkbox, cursors,
 * arrows, quality pips, bond knots, close seal. Top-left anchors. See ./README.md for sizes and insets.
 */
import { ascii, sheet, sprite, type Legend, type PixelCanvas } from '@/art/kit';
import type { SpriteSource } from '@/core/art';
import { ring, ringTL, rings, roundCorners } from './lib';

type Slice = [number, number, number, number];
const nine = (id: string, w: number, h: number, slice: Slice, draw: (c: PixelCanvas) => void, meta: Record<string, unknown> = {}): SpriteSource =>
  sprite({ id, w, h, anchor: 'tl', meta: { slice, ...meta }, draw });
const plain = (id: string, w: number, h: number, draw: (c: PixelCanvas) => void, meta?: Record<string, unknown>, outlined = false): SpriteSource =>
  sprite({ id, w, h, anchor: 'tl', meta, outline: outlined, draw });
const art = (rows: string, legend: Legend) => (c: PixelCanvas): void => { c.blit(ascii(rows, legend), 0, 0); };

// ------------------------------------------------------------------------------------------- slots
/** Recessed paper well: rim, soft inner shadow top-left, light catch bottom-right. */
function slot(c: PixelCanvas): void {
  const { w, h } = c;
  c.rect(0, 0, w, h, 'paper.2');
  rings(c, 0, 0, w, h, [ring('wood.1'), ringTL('paper.0', 'paper.4'), ringTL('paper.1', 'paper.3'), ringTL('paper.2', 'paper.2')]);
  roundCorners(c, 1);
}

function slotSelected(c: PixelCanvas): void {
  const { w, h } = c;
  c.rect(0, 0, w, h, 'paper.3');
  rings(c, 0, 0, w, h, [ring('amber.1'), ring('amber.3'), ringTL('amber.4', 'amber.2'), ringTL('paper.2', 'paper.4')]);
  roundCorners(c, 1);
  // glints on the glow ring
  c.set(2, 1, 'amber.4'); c.set(1, 2, 'amber.4'); c.set(w - 3, h - 2, 'amber.4');
}

function slotHotbar(c: PixelCanvas): void {
  const { w, h } = c;
  c.rect(0, 0, w, h, 'paper.2');
  rings(c, 0, 0, w, h, [
    ring('wood.0'),
    { top: 'wood.4', left: 'wood.3', right: 'wood.1', bottom: 'wood.1' },
    ring('wood.1'),
    ringTL('paper.0', 'paper.4'),
    ringTL('paper.1', 'paper.3'),
  ]);
  roundCorners(c, 1);
  for (const [x, y] of [[1, 1], [w - 2, 1], [1, h - 2], [w - 2, h - 2]]) c.set(x, y, 'straw.3');
  c.set(1, 1, 'straw.4'); c.set(w - 2, h - 2, 'straw.1');
}

// ------------------------------------------------------------------------------------------- buttons
type BtnState = 'up' | 'hover' | 'down' | 'disabled';
/** Lacquer plaque: vermilion face, glossy top edge, 2 px plaque thickness below, brass nail heads in the corners. */
function button(state: BtnState) {
  return (c: PixelCanvas): void => {
    const { w, h } = c;
    const P = state === 'disabled'
      ? { out: 'stone.2', hi: 'stone.5', face: 'stone.4', lo: 'stone.3', depth: 'stone.3', nail: 'stone.3' }
      : state === 'hover'
        ? { out: 'wood.0', hi: 'vermilion.4', face: 'vermilion.2', lo: 'vermilion.1', depth: 'vermilion.0', nail: 'straw.4' }
        : state === 'down'
          ? { out: 'wood.0', hi: 'vermilion.1', face: 'vermilion.1', lo: 'vermilion.1', depth: 'vermilion.0', nail: 'straw.2' }
          : { out: 'wood.0', hi: 'vermilion.3', face: 'vermilion.2', lo: 'vermilion.1', depth: 'vermilion.0', nail: 'straw.3' };
    const dy = state === 'down' ? 1 : 0; // the face sinks 1 px: draw the label 1 px lower too
    const depth = state === 'down' ? 1 : 2;
    c.rect(0, 0, w, h, P.out);
    // face rect
    const fy = 1 + dy, fh = h - 2 - depth - dy;
    c.rect(1, fy, w - 2, fh, P.face);
    c.hline(1, w - 2, fy, P.hi);
    if (state !== 'down') c.hline(2, w - 3, fy + 1, state === 'disabled' ? P.face : P.face);
    c.vline(1, fy, fy + fh - 1, state === 'down' ? P.face : P.hi);
    c.hline(1, w - 2, fy + fh - 1, P.lo);
    c.vline(w - 2, fy + 1, fy + fh - 1, P.lo);
    if (state === 'down') c.hline(1, w - 2, 1, 'wood.0');
    // plaque thickness
    for (let k = 0; k < depth; k++) c.hline(1, w - 2, fy + fh + k, P.depth);
    // brass nail heads (corners only)
    for (const [x, y] of [[3, 3], [w - 4, 3]]) c.set(x, y, P.nail); // top corners only (bands tile)
    roundCorners(c, 1);
    if (state === 'hover') { // amber halo glints at the corners of the outline
      c.set(1, 0, 'amber.3'); c.set(0, 1, 'amber.3'); c.set(w - 2, 0, 'amber.3'); c.set(w - 1, 1, 'amber.3');
    }
  };
}

/**
 * Secondary plaque (Back / Cancel, F-25): cream paper on a thin lacquer rim, same geometry and slice as `ui.button`
 * so it sits in the same rows; label `ink.0` (the toolkit draws ink on any non-primary button style).
 */
function buttonSecondary(state: BtnState) {
  return (c: PixelCanvas): void => {
    const { w, h } = c;
    const P = state === 'disabled'
      ? { out: 'stone.2', hi: 'stone.5', face: 'stone.4', lo: 'stone.3', depth: 'stone.3', mark: 'stone.3' }
      : state === 'hover'
        ? { out: 'wood.0', hi: 'snow.3', face: 'paper.4', lo: 'paper.2', depth: 'wood.1', mark: 'amber.2' }
        : state === 'down'
          ? { out: 'wood.0', hi: 'paper.2', face: 'paper.2', lo: 'paper.2', depth: 'wood.1', mark: 'wood.2' }
          : { out: 'wood.1', hi: 'paper.4', face: 'paper.3', lo: 'paper.1', depth: 'wood.0', mark: 'wood.2' };
    const dy = state === 'down' ? 1 : 0;
    const depth = state === 'down' ? 1 : 2;
    c.rect(0, 0, w, h, P.out);
    const fy = 1 + dy, fh = h - 2 - depth - dy;
    c.rect(1, fy, w - 2, fh, P.face);
    c.hline(1, w - 2, fy, P.hi);
    c.vline(1, fy, fy + fh - 1, state === 'down' ? P.face : P.hi);
    c.hline(1, w - 2, fy + fh - 1, P.lo);
    c.vline(w - 2, fy + 1, fy + fh - 1, P.lo);
    if (state === 'down') c.hline(1, w - 2, 1, 'wood.1');
    for (let k = 0; k < depth; k++) c.hline(1, w - 2, fy + fh + k, P.depth);
    // ink tick marks at the top corners instead of the lacquer plaque's brass nails
    for (const [x, y] of [[3, 3], [w - 4, 3]]) c.set(x, y, P.mark); // row 3 = inside the top slice band
    roundCorners(c, 1);
    if (state === 'hover') { c.set(1, 0, 'amber.3'); c.set(0, 1, 'amber.3'); c.set(w - 2, 0, 'amber.3'); c.set(w - 1, 1, 'amber.3'); }
  };
}

// ------------------------------------------------------------------------------------------- tabs
/** Paper index tab: rounded top, open bottom (overlap the panel frame by 2 px). Active tab has a vermilion index band. */
function tab(active: boolean) {
  return (c: PixelCanvas): void => {
    const { w, h } = c;
    const face = active ? 'paper.3' : 'paper.2';
    c.rect(0, 0, w, h, face);
    for (let y = 0; y < h; y++) { c.set(0, y, 'wood.1'); c.set(w - 1, y, 'wood.1'); c.set(1, y, active ? 'paper.4' : 'paper.3'); c.set(w - 2, y, active ? 'paper.2' : 'paper.1'); }
    c.hline(0, w - 1, 0, 'wood.1');
    if (active) {
      c.hline(1, w - 2, 1, 'vermilion.3'); c.hline(1, w - 2, 2, 'vermilion.2'); c.hline(1, w - 2, 3, 'vermilion.1');
    } else {
      c.hline(1, w - 2, 1, 'paper.3');
      c.hline(1, w - 2, h - 1, 'paper.1'); // inactive tabs sit behind: shaded foot
    }
    for (const [x, y] of [[0, 0], [1, 0], [0, 1], [w - 1, 0], [w - 2, 0], [w - 1, 1]]) c.set(x, y, 0);
    c.set(1, 1, 'wood.1'); c.set(w - 2, 1, 'wood.1');
  };
}

// ------------------------------------------------------------------------------------------- bars
/** Bar frame: lacquer rim + dark inset well. Draw the fill in the frame rect inset by 2 px. */
function barFrame(c: PixelCanvas): void {
  const { w, h } = c;
  c.rect(0, 0, w, h, 'ink.1');
  rings(c, 0, 0, w, h, [ring('wood.0'), { top: 'wood.3', left: 'wood.2', right: 'wood.1', bottom: 'wood.1' }, { top: 'ink.0', left: 'ink.0', right: 'ink.1', bottom: 'ink.2' }]);
  roundCorners(c, 1);
}

/** Bar fills, 6 px tall: rows light->dark, rounded base on the left, a cap on the right. */
function barFill(rows: string[], cap: 'leaf' | 'round' | 'flat', vein?: string) {
  return (c: PixelCanvas): void => {
    const { w, h } = c;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) c.set(x, y, rows[y]);
    if (vein) for (let x = 1; x < w - 3; x++) c.set(x, 2, vein);
    // base: rounded
    c.set(0, 0, 0); c.set(0, h - 1, 0); c.set(0, 1, rows[2]);
    const R = w - 5; // cap start
    if (cap === 'leaf') {
      // a tea-leaf tip: tapers to a point at row 2, slight upward curl
      const keep = [2, 3, 5, 4, 3, 1]; // pixels kept per row within the 5 px cap
      for (let y = 0; y < h; y++) for (let i = 0; i < 5; i++) if (i >= keep[y]) c.set(R + i, y, 0);
      c.set(R + 4, 2, rows[1]); c.set(R + 3, 2, vein ?? rows[1]);
      c.set(R + 2, 0, 0); c.set(R + 1, 0, rows[1]);
    } else if (cap === 'round') {
      const keep = [3, 4, 5, 5, 4, 3];
      for (let y = 0; y < h; y++) for (let i = 0; i < 5; i++) if (i >= keep[y]) c.set(R + i, y, 0);
      c.set(R + 2, 0, rows[0]); c.set(R + 3, 1, rows[0]);
    } else {
      for (let y = 0; y < h; y++) c.set(w - 1, y, rows[Math.min(h - 1, y + 1)]);
    }
  };
}

// ------------------------------------------------------------------------------------------- scroll / slider
function scrollTrack(c: PixelCanvas): void {
  const { w, h } = c;
  c.rect(0, 0, w, h, 'paper.1');
  rings(c, 0, 0, w, h, [ring('wood.1'), ringTL('paper.0', 'paper.2')]);
  roundCorners(c, 1);
}
function scrollThumb(c: PixelCanvas): void {
  const { w, h } = c;
  c.rect(0, 0, w, h, 'wood.2');
  rings(c, 0, 0, w, h, [ring('wood.0'), { top: 'wood.4', left: 'wood.4', right: 'wood.1', bottom: 'wood.1' }]);
  for (let y = 2; y < h - 2; y++) c.set(2, y, 'wood.3');
  roundCorners(c, 1);
}
function sliderTrack(c: PixelCanvas): void {
  const { w, h } = c;
  c.rect(0, 0, w, h, 'paper.1');
  rings(c, 0, 0, w, h, [ring('wood.1'), ringTL('paper.0', 'paper.2')]);
  roundCorners(c, 1);
}

// ------------------------------------------------------------------------------------------- small plain sprites
const KNOB = `
  ..ooooo..
  .oYYyyZo.
  .oyyyyZo.
  .ooooooo.
  .obBbbco.
  .oBbbbco.
  .obbkbco.
  .obbkbco.
  .obbbbco.
  .oCcccCo.
  ..ooooo..
  .........
`;
const CHECK = `
  ............
  ............
  ............
  ooooooooo...
  oWwwwwwwPo..
  owpppppp1o..
  owpppppp1o..
  owpppppp1o..
  owpppppp1o..
  owpppppp1o..
  oP111111qo..
  .oooooooo...
`;
const TICK = `
  ..........rR
  .........rRo
  ........rro.
  .......rRo..
  ..o...rRo...
  .oRo.rRo....
  .oRrrRo.....
  ..oRRro.....
  ...orro.....
  ....oo......
  ............
  ............
`;
// brush-tip pointer, hotspot (0,0): ink bristles, brass ferrule, bamboo shaft, red cord
const CURSOR = `
  k...........
  Kk..........
  Kkk.........
  wKkkk.......
  .wKkkkk.....
  ..wkkkyy....
  ...wkyYyz...
  ....oyyzbo..
  .....obBbbo.
  ......obBbbo
  .......obbbo
  ........obr.
  .........r.r
  ..........r.
`;
// pointing hand for clickable things, hotspot (2,0)
const HAND = `
  ..oo........
  .oWpo.......
  .oWpo.......
  .oWpo.......
  .oWpooooo...
  .oWpoWpoWoo.
  ooWpoWpoWpWo
  oWoWwwwwwwpo
  oWwWwwwwwwpo
  .oWwwwwwwwpo
  ..owwwwwwpo.
  ...orrrrRo..
  ...oeeeeeo..
  ....ooooo...
`;
const ARROW_NEXT = `
  ooooooooo
  oRRRRrrro
  .oRrrrro.
  .orrrree.
  ..oreeo..
  ...oeo...
  ....o....
`;
const ARROW_RIGHT = `
  oo......
  oRo.....
  oRro....
  oRrro...
  oRrrro..
  oRrrrro.
  orrrreo.
  orrreo..
  orreo...
  oreo....
  oo......
`;
const ARROW_LEFT = `
  ......oo
  .....oRo
  ....oRro
  ...oRrro
  ..oRrrro
  .oRrrrro
  .orrrreo
  ..orreeo
  ...oreeo
  ....oreo
  ......oo
`;
const Q_LEAF = `
  ....oo.
  ..ooHo.
  .oHhho.
  oHhhdo.
  ohhddo.
  ohdd o.
  .oo.o..
`;
const Q_LANTERN = `
  ..ooo..
  .oAaAo.
  oAaaaao
  orrrrro
  oaaaamo
  .oammo.
  ..ooo..
`;
const KNOT = `
  .oo.....oo.
  oCCo...oCCo
  oCoCo.oCoCo
  oCooCoCooCo
  .oCCCCCCCo.
  ..oCcCcCo..
  ..oCCcCCo..
  .oCoocooCo.
  .oCo.o.oCo.
  .oCo...oCo.
  ..o.....o..
`;
const CLOSE = `
  ...ooooo...
  ..oRRrrro..
  .oRrrrrrro.
  oRrwrrrwrro
  oRrrwrwrreo
  orrrrwrrreo
  orrrwrwrreo
  orrwrrrwreo
  .orrrrrreo.
  ..oeeeeeo..
  ...ooooo...
`;

function knot(fill: 'empty' | 'half' | 'full') {
  return (c: PixelCanvas): void => {
    const full: Legend = { o: 'vermilion.0', C: 'vermilion.2', c: 'vermilion.3' };
    const empty: Legend = { o: 'paper.0', C: 'paper.2', c: 'paper.3' };
    c.blit(ascii(KNOT, empty), 0, 0);
    if (fill === 'full') c.blit(ascii(KNOT, full), 0, 0);
    if (fill === 'half') {
      const half = ascii(KNOT, full);
      c.blit(half, 0, 0, { sw: 6 });
    }
  };
}

export default [
  // slots (nine-slices: 18 px default, draw at 20 for touch)
  nine('ui.slot', 18, 18, [4, 4, 4, 4], slot, { content: 1 }),
  nine('ui.slot.selected', 18, 18, [4, 4, 4, 4], slotSelected, { content: 1 }),
  nine('ui.slot.hotbar', 20, 20, [5, 5, 5, 5], slotHotbar, { content: 2 }),
  // buttons (label: paper.4, outline/shadow vermilion.0; on .down draw the label 1 px lower)
  nine('ui.button', 32, 18, [4, 4, 4, 6], button('up'), { content: [4, 3, 4, 4], labelDy: 0 }),
  nine('ui.button.hover', 32, 18, [4, 4, 4, 6], button('hover'), { content: [4, 3, 4, 4], labelDy: 0 }),
  nine('ui.button.down', 32, 18, [4, 4, 4, 6], button('down'), { content: [4, 3, 4, 4], labelDy: 1 }),
  nine('ui.button.disabled', 32, 18, [4, 4, 4, 6], button('disabled'), { content: [4, 3, 4, 4], labelDy: 0 }),
  // secondary buttons (Back / Cancel): paper plaque, ink label (F-25)
  nine('ui.button.secondary', 32, 18, [4, 4, 4, 6], buttonSecondary('up'), { content: [4, 3, 4, 4], labelDy: 0 }),
  nine('ui.button.secondary.hover', 32, 18, [4, 4, 4, 6], buttonSecondary('hover'), { content: [4, 3, 4, 4], labelDy: 0 }),
  nine('ui.button.secondary.down', 32, 18, [4, 4, 4, 6], buttonSecondary('down'), { content: [4, 3, 4, 4], labelDy: 1 }),
  nine('ui.button.secondary.disabled', 32, 18, [4, 4, 4, 6], buttonSecondary('disabled'), { content: [4, 3, 4, 4], labelDy: 0 }),
  // tabs
  nine('ui.tab', 24, 16, [4, 5, 4, 2], tab(false), { content: [4, 4, 4, 2] }),
  nine('ui.tab.active', 24, 16, [4, 5, 4, 2], tab(true), { content: [4, 5, 4, 2] }),
  // bars
  nine('ui.bar.frame', 16, 10, [3, 3, 3, 3], barFrame, { content: 2 }),
  nine('ui.bar.energy', 16, 6, [2, 2, 5, 2], barFill(['tea.5', 'tea.4', 'tea.4', 'tea.3', 'tea.3', 'tea.2'], 'leaf', 'tea.5')),
  nine('ui.bar.health', 16, 6, [2, 2, 5, 2], barFill(['vermilion.4', 'vermilion.3', 'vermilion.3', 'vermilion.2', 'vermilion.2', 'vermilion.1'], 'round')),
  nine('ui.bar.fill', 16, 6, [2, 2, 5, 2], barFill(['amber.4', 'amber.3', 'amber.3', 'amber.2', 'amber.2', 'amber.1'], 'round')),
  // scroll / slider
  nine('ui.scroll.track', 6, 16, [2, 3, 2, 3], scrollTrack),
  nine('ui.scroll.thumb', 6, 12, [2, 3, 2, 3], scrollThumb),
  nine('ui.slider.track', 16, 6, [3, 2, 3, 2], sliderTrack),
  plain('ui.slider.knob', 9, 12, art(KNOB, { o: 'wood.0', Y: 'straw.4', y: 'straw.3', Z: 'straw.1', B: 'wood.4', b: 'wood.3', c: 'wood.2', C: 'wood.1', k: 'wood.1' }), { center: [4, 5] }),
  // checkbox
  plain('ui.check', 12, 12, art(CHECK, { o: 'wood.1', W: 'paper.3', w: 'paper.4', p: 'paper.4', P: 'paper.2', '1': 'paper.2', q: 'paper.1' })),
  plain('ui.check.on', 12, 12, (c) => {
    c.blit(ascii(CHECK, { o: 'wood.1', W: 'paper.3', w: 'paper.4', p: 'paper.4', P: 'paper.2', '1': 'paper.2', q: 'paper.1' }), 0, 0);
    c.blit(ascii(TICK, { o: 'vermilion.0', r: 'vermilion.2', R: 'vermilion.3' }), 0, 0);
  }),
  // cursors: anchor = hotspot (meta.hotspot too)
  sprite({ id: 'ui.cursor', w: 12, h: 14, anchor: [0, 0], meta: { hotspot: [0, 0] },
    draw: art(CURSOR, { k: 'ink.1', K: 'ink.2', w: 'paper.4', y: 'straw.3', Y: 'straw.4', z: 'straw.1', o: 'ink.0', b: 'bamboo.2', B: 'bamboo.4', r: 'vermilion.2' }) }),
  sprite({ id: 'ui.cursor.hand', w: 12, h: 14, anchor: [2, 0], meta: { hotspot: [2, 0] },
    draw: art(HAND, { o: 'ink.0', W: 'snow.3', w: 'paper.4', p: 'paper.2', r: 'vermilion.2', R: 'vermilion.3', e: 'vermilion.1' }) }),
  // arrows
  sheet({ id: 'ui.arrow.next', w: 9, h: 8, frames: 2, anchor: 'tl', anims: { bob: { frames: [0, 1], fps: 3 } },
    draw: (c, f) => c.blit(ascii(ARROW_NEXT, { o: 'vermilion.0', R: 'vermilion.4', r: 'vermilion.2', e: 'vermilion.1' }), 0, f) }),
  plain('ui.arrow.right', 8, 11, art(ARROW_RIGHT, { o: 'vermilion.0', R: 'vermilion.4', r: 'vermilion.2', e: 'vermilion.1' })),
  plain('ui.arrow.left', 8, 11, art(ARROW_LEFT, { o: 'vermilion.0', R: 'vermilion.4', r: 'vermilion.2', e: 'vermilion.1' })),
  // quality pips (7x7, draw at the slot's bottom-left)
  plain('ui.quality.1', 7, 7, art(Q_LEAF, { o: 'copper.0', H: 'copper.3', h: 'copper.2', d: 'copper.1', ' ': 'copper.1' })),
  plain('ui.quality.2', 7, 7, art(Q_LEAF, { o: 'silver.0', H: 'silver.3', h: 'silver.2', d: 'silver.1', ' ': 'silver.1' })),
  plain('ui.quality.3', 7, 7, art(Q_LANTERN, { o: 'wood.0', A: 'amber.4', a: 'amber.3', m: 'amber.2', r: 'vermilion.2' })),
  // bonds (knotted red cords)
  plain('ui.bond.empty', 11, 11, knot('empty')),
  plain('ui.bond.half', 11, 11, knot('half')),
  plain('ui.bond.full', 11, 11, knot('full')),
  plain('ui.close', 11, 11, art(CLOSE, { o: 'vermilion.0', R: 'vermilion.3', r: 'vermilion.2', e: 'vermilion.1', w: 'paper.4' })),
];
