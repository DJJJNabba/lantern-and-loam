/**
 * Portrait proof sheets (Node):  npx vite-node src/art/portraits/proofs.ts [-- ids...]
 * Writes to .scratch/art-portraits/:
 *   cast-wall-4x.png / cast-wall-1x.png   28 neutral portraits with names
 *   expressions-all.png                    every villager x 6 emotions (3x)
 *   expr/<id>.png                          one villager's 6 emotions (6x)
 *   players.png                            the 6 player presets x 6 emotions
 *   dialogue-mock.png                      a dialogue box at real UI size (400x216 safe box), shown 1x and 3x
 */
import type { BakedSprite, IndexedImage } from '@/core/art';
import { blitIndexed, fillRgba, forEachLabelPixel, labelWidth, pal, rgbaImage, rgbOf, type RgbaImage } from '@/art/kit';
import { writePng } from '../../../tools/png';
import { CAST } from './cast';
import { EMOTIONS, portraitSheet } from './rig';
import { PLAYER_PRESETS } from './player';

const OUT = '.scratch/art-portraits';
const argv = process.argv.slice(2).filter((a) => a !== '--');
const ids = argv.length ? argv : Object.keys(CAST);

const rgb = (n: string): [number, number, number] => rgbOf(pal(n));
function label(img: RgbaImage, text: string, x: number, y: number, s: number, col: [number, number, number]): void {
  forEachLabelPixel(text.toUpperCase(), 0, 0, (px, py) => fillRgba(img, x + px * s, y + py * s, s, s, col));
}
const bake = (id: string): BakedSprite => portraitSheet(`portrait.${id}`, CAST[id]).bake();

function wall(scale: number, file: string): void {
  const cols = 7, cw = 48 * scale + (scale > 1 ? 12 : 4), ch = 48 * scale + (scale > 1 ? 26 : 10);
  const rows = Math.ceil(ids.length / cols);
  const img = rgbaImage(cols * cw + 8, rows * ch + 8, rgb('wood.1'));
  ids.forEach((id, i) => {
    const x = 6 + (i % cols) * cw, y = 6 + Math.floor(i / cols) * ch;
    blitIndexed(img, bake(id).frames[0], x, y, { scale });
    if (scale > 1) label(img, id, x, y + 48 * scale + 5, 2, rgb('paper.3'));
    else label(img, id.slice(0, 12), x, y + 49, 1, rgb('paper.3'));
  });
  writePng(`${OUT}/${file}`, img.w, img.h, img.data);
}

function exprSheet(list: string[], scale: number, file: string, src: (id: string) => BakedSprite = bake): void {
  const cw = 48 * scale + 6, lw = 70;
  const img = rgbaImage(lw + EMOTIONS.length * cw + 6, list.length * (48 * scale + 6) + 20, rgb('wood.1'));
  EMOTIONS.forEach((e, k) => label(img, e, lw + k * cw, 6, 1, rgb('paper.3')));
  list.forEach((id, r) => {
    const b = src(id);
    const y = 16 + r * (48 * scale + 6);
    label(img, id, 4, y + 4, 1, rgb('paper.3'));
    b.frames.forEach((f, k) => blitIndexed(img, f, lw + k * cw, y, { scale }));
  });
  writePng(`${OUT}/${file}`, img.w, img.h, img.data);
}

// ------------------------------------------------------------------ dialogue mock (real UI size: 400x216 safe box)

async function dialogueMock(): Promise<void> {
  const W = 400, H = 216;
  const img = rgbaImage(W, H, rgb('grass.3'));
  // a calm backdrop so the box has context: path + grass bands
  fillRgba(img, 0, 120, W, 20, rgb('earth.3'));
  fillRgba(img, 0, 0, W, 40, rgb('sky.2'));
  // box
  const bx = 12, by = 136, bw = W - 24, bh = 72;
  fillRgba(img, bx, by, bw, bh, rgb('wood.1'));
  fillRgba(img, bx + 2, by + 2, bw - 4, bh - 4, rgb('wood.2'));
  fillRgba(img, bx + 4, by + 4, bw - 8, bh - 8, rgb('paper.3'));
  for (const [cx, cy] of [[bx, by], [bx + bw - 4, by], [bx, by + bh - 4], [bx + bw - 4, by + bh - 4]]) fillRgba(img, cx, cy, 4, 4, rgb('straw.3'));
  // portrait slot
  const px = bx + 8, py = by + 8;
  fillRgba(img, px - 2, py - 2, 52, 52, rgb('wood.1'));
  const speaker = ids.includes('wren') ? 'wren' : ids[0];
  const b = bake(speaker);
  blitIndexed(img, b.frames[1], px, py, { scale: 1 });
  // nameplate
  const name = speaker[0].toUpperCase() + speaker.slice(1);
  fillRgba(img, px - 2, py + 52, 52, 10, rgb('vermilion.1'));
  label(img, name, px + 2, py + 54, 1, rgb('paper.4'));
  // text with the real body font when available
  const text = "Oh. You're early. Or I'm late. - No. You're early. Sit; the second steep is the one that matters.";
  const tx = px + 60, ty = py + 2, wrap = bw - 80;
  let drew = false;
  try {
    const mod = await import('../fonts/body.art');
    const font = (mod.default as Array<{ id: string; bake(): BakedSprite }>).find((s) => s.id === 'font.body')!.bake();
    const { layoutText } = await import('@/engine/ui/font/layout');
    const { FontRegistry, registerFont } = await import('@/engine/ui/font/registry');
    const reg = new FontRegistry();
    registerFont(font, reg);
    const lay = layoutText(text, { font: 'body', wrap }, reg);
    const ink = rgb('ink.0');
    for (const it of lay.items) {
      if (it.kind !== 'glyph') continue;
      const f: IndexedImage = font.frames[it.frame];
      for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) if (f.idx[y * f.w + x]) fillRgba(img, tx + it.x + x, ty + it.y + y, 1, 1, ink);
    }
    drew = true;
  } catch (e) {
    console.warn('proofs: body font unavailable, using label font', (e as Error).message);
  }
  if (!drew) {
    let line = '', ly = ty;
    for (const w of text.split(' ')) {
      if (labelWidth(line + ' ' + w) > wrap) { label(img, line, tx, ly, 1, rgb('ink.0')); line = w; ly += 8; } else line = line ? line + ' ' + w : w;
    }
    label(img, line, tx, ly, 1, rgb('ink.0'));
  }
  writePng(`${OUT}/dialogue-mock-1x.png`, W, H, img.data);
  writePng(`${OUT}/dialogue-mock.png`, W, H, img.data, 3);
}

wall(4, 'cast-wall-4x.png');
wall(1, 'cast-wall-1x.png');
exprSheet(ids, 3, 'expressions-all.png');
for (const id of ids) exprSheet([id], 6, `expr/${id}.png`);
exprSheet(PLAYER_PRESETS.map((_, i) => String(i)), 4, 'players.png', (i) => portraitSheet(`portrait.player`, PLAYER_PRESETS[Number(i)]).bake());
await dialogueMock();
console.log(`proofs: wrote ${OUT}/ (${ids.length} villagers)`);
