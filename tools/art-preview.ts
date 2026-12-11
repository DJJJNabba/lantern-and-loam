/**
 * Art contact sheets.  npx vite-node tools/art-preview.ts -- <id-prefix...> --out .scratch/<you>/sheet.png
 *
 *   <id-prefix...>     sprite id prefixes to include (none = everything)
 *   --out <png>        output path (default .scratch/art-preview.png)
 *   --scale <n>        pixel scale (default 4)
 *   --bg <kind>        grass | dirt | dark | checker | paper (default checker)
 *   --row <id>         palette row, e.g. season.autumn, windows.lit, tier.silver, dye.indigo
 *   --night            simulate night ambient (emissive pixels stay bright, with bloom)
 *   --anim             lay out every frame of every sprite (default: frame 0, all frames for tilesets/walls/connects)
 *   --palette          swatch sheet of every ramp and every palette row instead of sprites
 *   --cols <px>        target sheet width in output px (default 1400)
 *
 * Art modules that fail to import or bake are skipped with a warning; the sheet still renders.
 */
import { readdirSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { writePng } from './png';
import type { BakedSprite, IndexedImage, SpriteSource } from '@/core/art';
import {
  NIGHT, blitIndexed, bloom, darken, fillRgba, fitLabel, forEachLabelPixel, labelWidth, rgbaImage, type RgbaImage,
} from '@/art/kit';
import { RAMPS, palette, pal, ramp, rgbOf, rowIndex } from '@/art/palette';

interface Args { prefixes: string[]; out: string; scale: number; bg: string; row?: string; night: boolean; anim: boolean; palette: boolean; cols: number }

function parseArgs(argv: string[]): Args {
  const a: Args = { prefixes: [], out: '.scratch/art-preview.png', scale: 4, bg: 'checker', night: false, anim: false, palette: false, cols: 1400 };
  for (let i = 0; i < argv.length; i++) {
    const t = argv[i];
    if (t === '--') continue;
    else if (t === '--out') a.out = argv[++i];
    else if (t === '--scale') a.scale = Math.max(1, parseInt(argv[++i], 10) || 4);
    else if (t === '--bg') a.bg = argv[++i];
    else if (t === '--row') a.row = argv[++i];
    else if (t === '--night') a.night = true;
    else if (t === '--anim') a.anim = true;
    else if (t === '--palette') a.palette = true;
    else if (t === '--cols') a.cols = parseInt(argv[++i], 10) || 1400;
    else if (t.startsWith('--')) console.warn(`art-preview: unknown option ${t}`);
    else a.prefixes.push(t);
  }
  return a;
}

const ROOT = resolve(import.meta.dirname ?? '.', '..');

function findArtFiles(dir: string, out: string[] = []): string[] {
  let entries: string[] = [];
  try { entries = readdirSync(dir); } catch { return out; }
  for (const e of entries) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) findArtFiles(p, out);
    else if (e.endsWith('.art.ts')) out.push(p);
  }
  return out;
}

/** Import every *.art.ts module under src/art and bake the sprites matching the prefixes. Never throws. */
async function loadSprites(prefixes: string[], warn: (m: string) => void = console.warn): Promise<BakedSprite[]> {
  const files = findArtFiles(join(ROOT, 'src', 'art')).sort();
  const out: BakedSprite[] = [];
  const seen = new Set<string>();
  for (const f of files) {
    const rel = '/' + relative(ROOT, f).replace(/\\/g, '/');
    let srcs: SpriteSource[];
    try {
      const mod = await import(/* @vite-ignore */ rel);
      srcs = mod.default;
      if (!Array.isArray(srcs)) throw new Error('default export is not a SpriteSource[]');
    } catch (e) {
      warn(`art-preview: SKIP module ${rel}: ${(e as Error).message ?? e}`);
      continue;
    }
    for (const s of srcs) {
      if (!s || typeof s.id !== 'string' || typeof s.bake !== 'function') { warn(`art-preview: ${rel}: invalid SpriteSource`); continue; }
      if (prefixes.length && !prefixes.some((p) => s.id.startsWith(p))) continue;
      if (seen.has(s.id)) { warn(`art-preview: duplicate id ${s.id} in ${rel}`); continue; }
      seen.add(s.id);
      try { out.push(s.bake()); } catch (e) { warn(`art-preview: SKIP sprite ${s.id}: ${(e as Error).message ?? e}`); }
    }
  }
  return out;
}

const BG: Record<string, [number, number, number]> = {};
function bgColor(kind: string): [number, number, number] {
  if (BG[kind]) return BG[kind];
  const name = { grass: 'grass.3', dirt: 'earth.3', dark: 'ink.1', paper: 'paper.3', checker: 'stone.4' }[kind] ?? 'stone.4';
  return (BG[kind] = rgbOf(pal(name)));
}

function paintBg(img: RgbaImage, kind: string): void {
  if (kind === 'checker') {
    const a = rgbOf(pal('stone.4')), b = rgbOf(pal('stone.5'));
    for (let y = 0; y < img.h; y += 8) for (let x = 0; x < img.w; x += 8) fillRgba(img, x, y, 8, 8, ((x + y) / 8) % 2 ? a : b);
  } else fillRgba(img, 0, 0, img.w, img.h, bgColor(kind));
}

function drawLabel(img: RgbaImage, text: string, x: number, y: number, s: number, dark: boolean): void {
  const fg = dark ? [246, 240, 220] : [26, 20, 35];
  const sh = dark ? [26, 20, 35] : [240, 230, 200];
  const put = (px: number, py: number, c: number[]): void => {
    for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) {
      const X = px * s + i + x, Y = py * s + j + y;
      if (X >= 0 && Y >= 0 && X < img.w && Y < img.h) img.data.set([c[0], c[1], c[2], 255], (Y * img.w + X) * 4);
    }
  };
  forEachLabelPixel(text, 0, 0, (px, py) => put(px + 1, py + 1, sh));
  forEachLabelPixel(text, 0, 0, (px, py) => put(px, py, fg));
}

/** Nine-slice an indexed image to w x h (stretch edges/centre by repetition of the middle bands). */
function nineSlice(img: IndexedImage, sl: [number, number, number, number], w: number, h: number): IndexedImage {
  const [l, t, r, b] = sl, out = new Uint8Array(w * h);
  const map = (v: number, n: number, a0: number, a1: number, src: number): number =>
    v < a0 ? v : v >= n - a1 ? src - (n - v) : a0 + ((v - a0) % Math.max(1, src - a0 - a1));
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) out[y * w + x] = img.idx[map(y, h, t, b, img.h) * img.w + map(x, w, l, r, img.w)];
  return { w, h, idx: out };
}

/** Sprites with meta.slice get an extra pseudo-sprite showing the panel stretched to a realistic size. */
function withSliceDemos(sprites: BakedSprite[]): BakedSprite[] {
  const out: BakedSprite[] = [];
  for (const s of sprites) {
    out.push(s);
    const sl = s.meta?.slice;
    if (sl) out.push({ ...s, id: `${s.id} (9-slice 96x48)`, w: 96, h: 48, frames: [nineSlice(s.frames[0], sl, 96, 48)], meta: {} });
  }
  return out;
}

function contactSheet(sprites: BakedSprite[], a: Args): RgbaImage {
  sprites = withSliceDemos(sprites);
  const s = a.scale, ls = s >= 3 ? 2 : 1, GAP = 6 * ls, LH = 8 * ls;
  const showAll = (sp: BakedSprite): boolean => a.anim || !!(sp.meta && (sp.meta.autotile || sp.meta.wall || sp.meta.connects));
  interface Cell { sp: BakedSprite; frames: number[]; perRow: number; w: number; h: number; label: string }
  const cells: Cell[] = sprites.map((sp) => {
    const frames = showAll(sp) ? sp.frames.map((_, i) => i) : [0];
    const fw = sp.w * s + 2 * ls;
    const perRow = Math.max(1, Math.min(frames.length, Math.floor((a.cols - 2 * GAP) / fw), sp.meta?.autotile ? 16 : 99));
    const rows = Math.ceil(frames.length / perRow);
    const gw = perRow * fw, gh = rows * (sp.h * s + 2 * ls);
    const extra = sp.frames.length > 1 ? ` [${sp.frames.length}]` : '';
    const label = sp.id + extra;
    const w = Math.max(gw, Math.min(labelWidth(label) * ls, Math.max(gw, 200 * ls)));
    return { sp, frames, perRow, w, h: gh + LH + ls, label: fitLabel(label, Math.floor(w / ls)) };
  });
  // flow layout
  let x = GAP, y = GAP, rowH = 0, W = 0;
  const pos: [number, number][] = [];
  for (const c of cells) {
    if (x + c.w > a.cols && x > GAP) { x = GAP; y += rowH + GAP; rowH = 0; }
    pos.push([x, y]);
    x += c.w + GAP;
    rowH = Math.max(rowH, c.h);
    W = Math.max(W, x);
  }
  const H = y + rowH + GAP;
  const img = rgbaImage(Math.max(W, 64), Math.max(H, 32));
  paintBg(img, a.bg);
  cells.forEach((c, k) => {
    const [cx, cy] = pos[k];
    c.frames.forEach((fi, n) => {
      const col = n % c.perRow, row = Math.floor(n / c.perRow);
      const fx = cx + col * (c.sp.w * s + 2 * ls) + ls, fy = cy + row * (c.sp.h * s + 2 * ls) + ls;
      blitIndexed(img, c.sp.frames[fi], fx, fy, { scale: s, row: a.row });
    });
  });
  if (a.night) { darken(img, NIGHT); bloom(img, Math.max(2, s * 2), 0.8); }
  const dark = a.night || a.bg === 'dark' || a.bg === 'grass';
  cells.forEach((c, k) => {
    const [cx, cy] = pos[k];
    drawLabel(img, c.label, cx, cy + c.h - LH, ls, dark);
  });
  return img;
}

function paletteSheet(a: Args): RgbaImage {
  const sw = 12, ls = 2, rowH = sw + 4, labelW = 120;
  const rowsTables = palette.rows;
  const maxSteps = Math.max(...RAMPS.map((r) => r.colors.length));
  const leftW = labelW + maxSteps * sw + 16;
  const colH = Math.ceil(RAMPS.length / 2) * rowH + 30;
  const tableW = (palette.size - 1) * 4;
  const W = Math.max(leftW * 2 + 20, tableW + labelW + 40);
  const H = colH + 30 + rowsTables.length * 14 + 20;
  const img = rgbaImage(W, H, rgbOf(pal('ink.1')));
  drawLabel(img, `PALETTE ${palette.size} COLOURS, ${rowsTables.length} ROWS  (* = EMISSIVE)`, 8, 6, ls, true);
  RAMPS.forEach((r, i) => {
    const col = i < Math.ceil(RAMPS.length / 2) ? 0 : 1;
    const ri = col ? i - Math.ceil(RAMPS.length / 2) : i;
    const x0 = 8 + col * (leftW + 10), y0 = 26 + ri * rowH;
    drawLabel(img, r.name + (r.emissive ? '*' : ''), x0, y0 + 2, ls, true);
    ramp(r.name).forEach((idx, s) => {
      const [cr, cg, cb] = rgbOf(idx);
      fillRgba(img, x0 + labelW + s * sw, y0, sw - 1, sw, [cr, cg, cb]);
    });
  });
  const y1 = colH + 20;
  drawLabel(img, 'ROWS (EVERY INDEX UNDER EACH ROW; BRIGHT BAR = EMISSIVE)', 8, y1 - 4, 1, true);
  rowsTables.forEach((row, k) => {
    const y = y1 + 6 + k * 14;
    drawLabel(img, row.id, 8, y + 2, 1, true);
    for (let i = 1; i < palette.size; i++) {
      fillRgba(img, labelW + i * 4, y, 4, 10, [row.rgba[i * 4], row.rgba[i * 4 + 1], row.rgba[i * 4 + 2]]);
      if (row.emissive[i]) fillRgba(img, labelW + i * 4, y + 11, 4, 1, [255, 240, 160]);
    }
  });
  void rowIndex;
  return img;
}

async function main(): Promise<void> {
  const a = parseArgs(process.argv.slice(2));
  let img: RgbaImage;
  if (a.palette) img = paletteSheet(a);
  else {
    const sprites = await loadSprites(a.prefixes);
    if (!sprites.length) console.warn(`art-preview: no sprites match ${a.prefixes.join(' ') || '(all)'}`);
    img = contactSheet(sprites, a);
    console.log(`art-preview: ${sprites.length} sprites`);
  }
  writePng(a.out, img.w, img.h, img.data);
  console.log(`art-preview: wrote ${a.out} (${img.w}x${img.h})`);
}

main().catch((e) => { console.error(e); process.exit(1); });
