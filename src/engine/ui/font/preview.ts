/**
 * Font specimen sheets (Node): `npx vite-node src/engine/ui/font/preview.ts`
 * Writes .scratch/fonts/*.png using the software blitter (soft-blit.ts) and tools/png.ts.
 */
import type { BakedSprite } from '@/core/art';
import type { RGBA } from '@/core/types';
import { writePng } from '../../../../tools/png';
import bodySrc from '@/art/fonts/body.art';
import smallSrc from '@/art/fonts/small.art';
import titleSrc from '@/art/fonts/title.art';
import { FontRegistry } from './registry';
import { drawRichText } from './draw';
import { measureText } from './layout';
import { builtinColor } from './colors';
import { SoftCanvas } from './soft-blit';
import type { DrawTextOptions, LayoutOptions } from './types';

const OUT = '.scratch/fonts';
const C = (n: string): RGBA => builtinColor(n)!;

// ---- sprites: the three fonts + two procedural test icons
const sprites = new Map<string, BakedSprite>();
const registry = new FontRegistry([]);
for (const s of [...bodySrc, ...smallSrc, ...titleSrc]) { const b = s.bake(); sprites.set(b.id, b); registry.register(b); }

const PAL: Record<number, RGBA> = { 1: [1, 1, 1, 1], 10: C('ink.1'), 11: C('plum.2'), 12: C('blossom.3'), 13: C('snow.2'), 14: C('leaf.2'), 15: C('leaf.4'), 16: C('straw.1'), 17: C('straw.3'), 18: C('straw.4') };
const palette = (i: number): RGBA => PAL[i] ?? [1, 0, 1, 1];

function icon(id: string, rows: string[], map: Record<string, number>): void {
  const idx = new Uint8Array(256);
  rows.forEach((r, y) => [...r].forEach((ch, x) => { idx[y * 16 + x] = map[ch] ?? 0; }));
  sprites.set(id, { id, w: 16, h: 16, anchor: [0, 0], frames: [{ w: 16, h: 16, idx }] });
}
icon('item.turnip', [
  '................', '......g..G......', '.....gG.gG......', '......gGG.......', '.......gG.......', '.....oooooo.....',
  '....oppppppo....', '...oppppwwwwo...', '...opppwwwwwo...', '...oppwwwwwwo...', '....owwwwwwo....', '.....owwwwo.....',
  '......owwo......', '.......oo.......', '........o.......', '................',
], { o: 10, p: 11, w: 13, g: 14, G: 15 });
icon('item.coin', [
  '................', '................', '.....oooooo.....', '....oyyyyyyo....', '...oyYYyyyyyo...', '...oyYyyoyyyo...',
  '...oyyyoooyyo...', '...oyyyyoyyyo...', '...oyyyyyyyyo...', '...oyyyyyyyyo...', '....oyyyyyyo....', '.....oooooo.....',
  '................', '................', '................', '................',
], { o: 16, y: 17, Y: 18 });

function canvas(w: number, h: number, bg: RGBA): SoftCanvas { const c = new SoftCanvas(w, h, sprites, palette); c.fill(bg); return c; }
function text(c: SoftCanvas, s: string, x: number, y: number, o: LayoutOptions & DrawTextOptions = {}) { return drawRichText(c, s, x, y, o, registry); }
function save(c: SoftCanvas, name: string, scales: number[]) {
  for (const k of scales) writePng(`${OUT}/${name}${k === 1 ? '' : `@${k}x`}.png`, c.w, c.h, c.rgba, k);
}
function frameBox(c: SoftCanvas, x: number, y: number, w: number, h: number) {
  c.rect(x, y, w, h, C('wood.1')); c.rect(x + 1, y + 1, w - 2, h - 2, C('wood.3')); c.rect(x + 2, y + 2, w - 4, h - 4, C('wood.0'));
  c.rect(x + 3, y + 3, w - 6, h - 6, C('paper.3'));
  for (const [cx, cy] of [[x, y], [x + w - 3, y], [x, y + h - 3], [x + w - 3, y + h - 3]]) c.rect(cx, cy, 3, 3, C('straw.3'));
}

const PANGRAM = 'Quick foxes vow to jump high, dazzling bright lanterns in wintry mist.';
const PANGRAM_UC = 'QUICK FOXES VOW TO JUMP HIGH, DAZZLING BRIGHT LANTERNS IN WINTRY MIST.';
const ASCII = Array.from({ length: 94 }, (_, i) => String.fromCharCode(33 + i)).join('');

// ---- 1. glyph sheets (every glyph in its cell, baseline marked)
for (const id of ['body', 'small', 'title']) {
  const f = registry.get(id), m = f.metrics;
  const chars = Object.keys(m.glyphs);
  const cols = 16, pw = m.cellW + 4, ph = m.cellH + 4;
  const c = canvas(cols * pw + 4, Math.ceil(chars.length / cols) * ph + 4, C('paper.4'));
  chars.forEach((ch, i) => {
    const x = 4 + (i % cols) * pw, y = 4 + Math.floor(i / cols) * ph;
    const g = m.glyphs[ch];
    c.rect(x - 1, y - 1, m.cellW + 2, m.cellH + 2, C('paper.2'));
    c.rect(x, y, m.cellW, m.cellH, C('paper.4'));
    c.rect(x, y + m.baseline, m.cellW, 1, [0.55, 0.8, 0.95, 1]);
    c.rect(x + g.advance, y, 1, m.cellH, [1, 0.75, 0.7, 1]);
    c.sprite(f.sprite, x, y, { frame: g.frame, tint: [C('ink.0')[0], C('ink.0')[1], C('ink.0')[2]] });
  });
  save(c, `glyphs-${id}`, [4]);
}

// ---- 2. specimens per font: dark on paper (top) and light on dark (bottom)
function specimen(id: string, w: number, lines: string[], extra: LayoutOptions = {}) {
  const lh = registry.get(id).metrics.lineHeight;
  const ph = lines.length * (lh + 2) + 8;
  const c = canvas(w, ph * 2, C('paper.3'));
  c.rect(0, ph, w, ph, C('indigo.1'));
  lines.forEach((s, i) => {
    text(c, s, 5, 5 + i * (lh + 2), { font: id, color: 'ink.0', ...extra });
    text(c, s, 5, ph + 5 + i * (lh + 2), { font: id, color: 'paper.4', ...extra });
  });
  return c;
}
const body = specimen('body', 340, [
  ASCII.slice(0, 47), ASCII.slice(47),
  '“Curly” ‘quotes’ – en — em … • 20° × ♥ ★ ← → ↑ ↓ café à über niño öl',
  PANGRAM, PANGRAM_UC.slice(0, 44), PANGRAM_UC.slice(44),
  'Kerning: AVA To Ta Ty Yo We LT r. y, F. P. Tw Va Wo — AV vs A V',
  'Sixteen tea bushes, 3,450 chimes and 12 moonsteel ingots.',
  'Hello! Is it really you? (Yes.) {b}Bold words{/b} next to plain words.',
]);
save(body, 'specimen-body', [1, 3]);
const small = specimen('small', 170, [
  'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz', '0123456789 .,:;!?\'"-+/\\()[]', '%*#=<>_&@$^~`{}| × • ° … ♥ ★ ← → ↑ ↓',
  'Quick foxes vow to jump high,', 'dazzling bright lanterns in wintry mist.', 'SPRING 12  MON  6:40 PM  12,480', 'Stack x999  Lv 10  HP 125/125',
]);
save(small, 'specimen-small', [1, 5]);
const title = specimen('title', 330, [
  'ABCDEFGHIJKLM', 'NOPQRSTUVWXYZ', 'abcdefghijklm', 'nopqrstuvwxyz', '0123456789 !?.,:;\'"-()&/+=*%', 'Lantern & Loam', 'Quick foxes vow to jump high',
]);
save(title, 'specimen-title', [1, 3]);

// ---- 3. mock dialogue box (inside a 400x216 safe box), wrapping + colour + icons + bold + reveal
{
  const c = canvas(400, 216, C('grass.2'));
  for (let y = 0; y < 216; y += 8) for (let x = (y / 8) % 2 ? 0 : 8; x < 400; x += 16) c.rect(x, y, 8, 8, C('grass.3'));
  text(c, 'Kettlewick Square', 8, 6, { font: 'title', color: 'paper.4', outline: 'ink.0' });
  text(c, 'Over the world: shadow, outline, plain', 8, 26, { color: 'paper.4', shadow: true });
  text(c, 'Over the world: shadow, outline, plain', 8, 38, { color: 'paper.4', outline: true });
  text(c, 'Over the world: shadow, outline, plain', 8, 50, { color: 'paper.4' });
  frameBox(c, 8, 120, 384, 88);
  c.rect(16, 128, 52, 52, C('wood.2')); c.rect(18, 130, 48, 48, C('sky.2')); // portrait slot
  frameBox(c, 14, 182, 56, 18);
  text(c, 'Wren', 14, 186, { color: 'vermilion.1', align: 'center', wrap: 56 });
  const msg = 'Morning, {player}! The {c:vermilion.2}lantern festival{/c} starts at {c:indigo.3}dusk{/c} tonight. ' +
    'Bring me three {i:item.turnip} {b}moon turnips{/b} from {farm} and I’ll pay {c:straw.1}{i:item.coin} 1,250{/c} — “don’t be late…” ' +
    'Supercalifragilisticexpialidociouslylongword!';
  const resolve = (n: string) => (n === 'player' ? 'Ash' : n === 'farm' ? 'Mossgate Farm' : undefined);
  text(c, msg, 76, 128, { color: 'ink.0', wrap: 306, resolve });
  save(c, 'dialogue', [1, 3]);

  // the same box half-revealed (typewriter), and centred / right-aligned variants
  const d = canvas(400, 150, C('indigo.0'));
  frameBox(d, 4, 4, 392, 56);
  text(d, msg, 12, 12, { wrap: 376, resolve, reveal: 90 });
  frameBox(d, 4, 64, 194, 82); frameBox(d, 202, 64, 194, 82);
  const para = 'Centred text wraps inside its box and every line is centred on its own. Long lines stay balanced.';
  text(d, para, 12, 72, { wrap: 178, align: 'center' });
  text(d, para, 210, 72, { wrap: 178, align: 'right', color: 'plum.1' });
  save(d, 'dialogue-variants', [1, 3]);

  // narrow tag: long-word breaking, hyphen breaks, bold, title-font heading
  const t = canvas(200, 96, C('wood.2'));
  frameBox(t, 2, 2, 96, 92); frameBox(t, 102, 2, 96, 92);
  text(t, 'Moonsteel', 8, 7, { font: 'title', color: 'vermilion.1' });
  text(t, 'Antidisestablishment-arianism of the well-known {b}tea-house{/b} chef.', 8, 26, { wrap: 84, color: 'ink.1' });
  text(t, '{b}Quality{/b} Radiant\n{c:grass.1}+25 energy{/c}\n{c:vermilion.2}Sells{/c} {i:item.coin} 480', 108, 8, { wrap: 84 });
  text(t, 'SMALL TAG TEXT WRAPS ON NARROW LABELS TOO', 108, 44, { font: 'small', wrap: 84, color: 'ink.0' });
  text(t, '{b}Bold small{/b} vs plain', 108, 66, { font: 'small', color: 'ink.0' });
  text(t, '{b}Bold title{/b}', 108, 74, { font: 'title', color: 'ink.0' });
  save(t, 'tags', [1, 4]);
}

// ---- 4. HUD bits: stack counts in small digits over item slots, clock, money
{
  const c = canvas(240, 70, C('leaf.3'));
  const counts = ['1', '7', '24', '99', '128', '999', '5', '42'];
  counts.forEach((n, i) => {
    const x = 6 + i * 20, y = 6;
    c.rect(x, y, 18, 18, C('wood.1')); c.rect(x + 1, y + 1, 16, 16, C('paper.2'));
    c.sprite(i % 2 ? 'item.coin' : 'item.turnip', x + 1, y + 1);
    const tw = measureText(n, { font: 'small' }, registry).w;
    text(c, n, x + 17 - tw, y + 11, { font: 'small', color: 'paper.4', outline: 'ink.0' });
  });
  frameBox(c, 6, 30, 100, 34);
  text(c, 'MON 12', 12, 35, { font: 'small', color: 'ink.0' });
  text(c, '6:40 PM', 12, 43, { font: 'small', color: 'vermilion.2' });
  text(c, 'Spring, year 2', 12, 51, { font: 'small', color: 'ink.1' });
  frameBox(c, 112, 30, 122, 34);
  text(c, '{i:item.coin} 12,480,960', 118, 37, { color: 'ink.0' });
  text(c, '0123456789', 118, 50, { font: 'small', color: 'ink.0' });
  c.rect(160, 47, 70, 12, C('indigo.1'));
  text(c, '0123456789', 163, 50, { font: 'small', color: 'paper.4', shadow: 'ink.0' });
  save(c, 'hud', [1, 4]);
}
console.log(`wrote specimens to ${OUT}`);
