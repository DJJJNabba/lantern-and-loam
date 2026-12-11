/**
 * Prebake the sprite atlas (owner: bootperf).
 *
 *   npx vite-node tools/bake-atlas.ts                 bake every art module -> public/atlas/, icons, boot-screen images
 *   npx vite-node tools/bake-atlas.ts -- --check      exit 1 if public/atlas is missing or stale (CI / prebuild guard)
 *   npx vite-node tools/bake-atlas.ts -- --force      bake even if the hash already matches
 *   npx vite-node tools/bake-atlas.ts -- --previews .scratch/bootperf   also write page PNGs + icon previews there
 *
 * Writes
 *   public/atlas/manifest.json, public/atlas/p<i>-<hash>.bin          (format: src/engine/sprites/atlas-format.ts)
 *   src/engine/boot-screen/images.generated.ts                       logo + lantern data URIs for the boot screen
 *   public/icons/icon-192.png, icon-512.png, maskable-192.png, maskable-512.png, public/apple-touch-icon.png,
 *   public/favicon-32.png, public/manifest.webmanifest
 * The atlas is skipped (fast exit) when public/atlas/manifest.json already has the current art hash, unless --force.
 */
import { deflateSync } from 'node:zlib';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, posix, resolve } from 'node:path';
import type { AtlasData, BakedSprite, IndexedImage } from '@/core/art';
import { bakeAtlas } from '@/art/kit/atlas';
import { blitIndexed, rgbaImage, type RgbaImage } from '@/art/kit/rgba';
import { palette } from '@/art/palette';
import { artHash, artSources } from '@/engine/sprites/art-sources';
import { ATLAS_FORMAT, encodePage, toManifest, type AtlasManifest } from '@/engine/sprites/atlas-format';
import { bakeItems, loadSources, mergeBaked, type ErrorRecord, type Loader } from '@/engine/sprites/bake-core';
import { encodePng } from './png';

const ROOT = resolve(import.meta.dirname ?? '.', '..');
const PUBLIC = join(ROOT, 'public');
const ATLAS_OUT = join(PUBLIC, 'atlas');
const IMAGES_TS = join(ROOT, 'src/engine/boot-screen/images.generated.ts');

/** Theme colours (ink.0 / indigo ramp of the master palette). */
const BG: [number, number, number] = [0x1a, 0x14, 0x23];
const BG_HEX = '#1a1423';

interface Args { check: boolean; force: boolean; previews?: string; quiet: boolean }
function parseArgs(argv: string[]): Args {
  const a: Args = { check: false, force: false, quiet: false };
  for (let i = 0; i < argv.length; i++) {
    const t = argv[i];
    if (t === '--check') a.check = true;
    else if (t === '--force') a.force = true;
    else if (t === '--quiet') a.quiet = true;
    else if (t === '--previews') a.previews = argv[++i];
  }
  return a;
}

const kb = (n: number): string => `${(n / 1024).toFixed(0)} KB`;

function readManifest(): AtlasManifest | null {
  try { return JSON.parse(readFileSync(join(ATLAS_OUT, 'manifest.json'), 'utf8')) as AtlasManifest; } catch { return null; }
}

/**
 * Follow the runtime import graph from every *.art.ts module and list files it reaches that are NOT art inputs (the
 * hash would miss their edits). Regex based: good enough for this codebase's import style.
 */
function checkClosure(files: Record<string, string>): string[] {
  const known = new Set(Object.keys(files));
  const missing = new Set<string>();
  const re = /(?:^|\n)\s*(import|export)\s+(type\s+)?[^'"`;]*?from\s+['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g;
  const queue = Object.keys(files).filter((p) => p.endsWith('.art.ts'));
  const visited = new Set(queue);
  while (queue.length) {
    const path = queue.pop()!;
    const text = files[path] ?? (existsSync(join(ROOT, path)) ? readFileSync(join(ROOT, path), 'utf8') : '');
    for (const m of text.matchAll(re)) {
      if (m[2]) continue; // type-only import: no runtime effect
      const spec = m[3] ?? m[4];
      if (!spec || spec.startsWith('node:') || spec === 'vitest' || spec.includes('?')) continue;
      let abs: string;
      if (spec.startsWith('@/')) abs = '/src/' + spec.slice(2);
      else if (spec.startsWith('.')) abs = posix.join(posix.dirname(path), spec);
      else continue;
      abs = abs.replace(/\.ts$/, '');
      const hit = [`${abs}.ts`, `${abs}/index.ts`].find((c) => existsSync(join(ROOT, c)));
      if (!hit) continue;
      if (!known.has(hit)) missing.add(`${hit} (imported by ${path})`);
      if (!visited.has(hit)) { visited.add(hit); queue.push(hit); }
    }
  }
  return [...missing].sort();
}

/** Bounding-box statistics: how much page area trimming transparent borders would save. */
function trimStats(baked: readonly BakedSprite[]): { full: number; trimmed: number } {
  const seen = new Set<IndexedImage>();
  let full = 0, trimmed = 0;
  for (const s of baked) for (const f of s.frames) {
    if (seen.has(f)) continue;
    seen.add(f);
    let x0 = f.w, y0 = f.h, x1 = -1, y1 = -1;
    for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) if (f.idx[y * f.w + x]) {
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    full += (f.w + 2) * (f.h + 2);
    trimmed += x1 < 0 ? 0 : (x1 - x0 + 3) * (y1 - y0 + 3);
  }
  return { full, trimmed };
}

// ------------------------------------------------------------------ images (logo, lantern, icons)

function findFrame(atlasSprites: Map<string, BakedSprite>, ids: string[], frame = 0): BakedSprite & { img: IndexedImage } | null {
  for (const id of ids) {
    const s = atlasSprites.get(id);
    if (s && s.frames[frame]) return Object.assign({}, s, { img: s.frames[frame] });
  }
  return null;
}

function render(img: IndexedImage, scale: number, pad = 0, bg?: [number, number, number]): RgbaImage {
  const out = rgbaImage(img.w * scale + 2 * pad, img.h * scale + 2 * pad, bg);
  blitIndexed(out, img, pad, pad, { scale });
  if (!bg) for (let i = 0; i < out.w * out.h; i++) if (!out.data[i * 4 + 3]) out.data.set([0, 0, 0, 0], i * 4);
  return out;
}

function dataUri(img: RgbaImage): string {
  return `data:image/png;base64,${encodePng(img.w, img.h, img.data).toString('base64')}`;
}

/** Square icon: art centred on the theme background, integer-scaled to fit `fill` of the side. */
function icon(size: number, art: IndexedImage, fill: number, glow: boolean): RgbaImage {
  const out = rgbaImage(size, size, BG);
  // soft radial warm glow behind the lantern
  if (glow) {
    const cx = size / 2, cy = size / 2, r = size * 0.48;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const d = Math.hypot(x - cx, y - cy) / r;
      if (d >= 1) continue;
      const k = (1 - d) * (1 - d) * 0.8, i = (y * size + x) * 4;
      out.data[i] = Math.round(out.data[i] + (0x9c - out.data[i]) * k);
      out.data[i + 1] = Math.round(out.data[i + 1] + (0x5a - out.data[i + 1]) * k);
      out.data[i + 2] = Math.round(out.data[i + 2] + (0x40 - out.data[i + 2]) * k);
    }
  }
  const scale = Math.max(1, Math.floor((size * fill) / Math.max(art.w, art.h)));
  blitIndexed(out, art, Math.round((size - art.w * scale) / 2), Math.round((size - art.h * scale) / 2), { scale });
  return out;
}

function writeFile(path: string, data: string | Uint8Array): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, data);
}

/** Crop rect of a hanging lantern: opaque bounds, with the long string shortened to 3 px above the first wide row. */
function lanternCrop(f: IndexedImage): { x: number; y: number; w: number; h: number } {
  let x0 = f.w, y0 = f.h, x1 = -1, y1 = -1;
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) if (f.idx[y * f.w + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 < 0) return { x: 0, y: 0, w: f.w, h: f.h };
  let top = y0;
  for (let y = y0; y <= y1; y++) { let n = 0; for (let x = 0; x < f.w; x++) if (f.idx[y * f.w + x]) n++; if (n > 3) { top = Math.max(y0, y - 3); break; } }
  return { x: x0, y: top, w: x1 - x0 + 1, h: y1 - top + 1 };
}

function crop(f: IndexedImage, r: { x: number; y: number; w: number; h: number }): IndexedImage {
  const idx = new Uint8Array(r.w * r.h);
  for (let y = 0; y < r.h; y++) idx.set(f.idx.subarray((r.y + y) * f.w + r.x, (r.y + y) * f.w + r.x + r.w), y * r.w);
  const out: IndexedImage = { w: r.w, h: r.h, idx };
  if (f.alpha) {
    const a = new Uint8Array(r.w * r.h);
    for (let y = 0; y < r.h; y++) a.set(f.alpha.subarray((r.y + y) * f.w + r.x, (r.y + y) * f.w + r.x + r.w), y * r.w);
    out.alpha = a;
  }
  return out;
}

function writeImages(baked: readonly BakedSprite[], previews?: string): string[] {
  const byId = new Map(baked.map((s) => [s.id, s] as const));
  const notes: string[] = [];
  const logo = findFrame(byId, ['ui.logo', 'ui.logo.small']);
  // lit / unlit lantern: title.lantern has anims lit (frame 0) / unlit (frame 1)
  const litS = findFrame(byId, ['title.lantern', 'ref.lantern.paper', 'obj.lantern.paper_amber'], 0);
  const unlitS = litS && litS.id === 'title.lantern' ? findFrame(byId, ['title.lantern'], 1) : null;
  const rect = litS ? lanternCrop(litS.img) : null;
  const art = litS && rect ? crop(litS.img, rect) : null;
  const unlitArt = unlitS && rect ? crop(unlitS.img, rect) : null;
  const logoUri = logo ? dataUri(render(logo.img, 1)) : '';
  const litUri = art ? dataUri(render(art, 1)) : '';
  let unlitUri = '';
  if (unlitArt) unlitUri = dataUri(render(unlitArt, 1));
  else if (art) { // no unlit frame: darken the lit one
    const r = render(art, 1);
    for (let i = 0; i < r.w * r.h; i++) { r.data[i * 4] *= 0.35; r.data[i * 4 + 1] *= 0.36; r.data[i * 4 + 2] *= 0.55; }
    unlitUri = dataUri(r);
  }
  if (!logo) notes.push('ui.logo missing: boot screen shows a text title');
  if (!art) notes.push('no lantern sprite: boot screen uses its CSS lantern');
  const ts = `// GENERATED by tools/bake-atlas.ts - do not edit. Pre-rendered art for the DOM boot screen (base palette, 1x).
export const LOGO = ${JSON.stringify({ uri: logoUri, w: logo?.img.w ?? 0, h: logo?.img.h ?? 0 })};
export const LANTERN_LIT = ${JSON.stringify({ uri: litUri, w: art?.w ?? 0, h: art?.h ?? 0 })};
export const LANTERN_UNLIT = ${JSON.stringify({ uri: unlitUri, w: art?.w ?? 0, h: art?.h ?? 0 })};
`;
  writeFile(IMAGES_TS, ts);

  // icons: the lit paper lantern on the night-indigo background
  if (art) {
    const icons: [string, number, number][] = [
      ['icons/icon-192.png', 192, 0.78], ['icons/icon-512.png', 512, 0.78],
      ['icons/maskable-192.png', 192, 0.56], ['icons/maskable-512.png', 512, 0.56],
      ['apple-touch-icon.png', 180, 0.7], ['favicon-32.png', 32, 0.94],
    ];
    for (const [file, size, fill] of icons) {
      const img = icon(size, art, fill, size >= 128);
      const png = encodePng(img.w, img.h, img.data);
      writeFile(join(PUBLIC, file), png);
      if (previews) writeFile(join(previews, file.replace(/\//g, '_')), png);
    }
  } else notes.push('icons not written (no lantern art)');

  const manifest = {
    name: 'Lantern & Loam', short_name: 'Lantern & Loam',
    description: 'Tend a misty highland farm, brew tea and relight the great lanterns.',
    start_url: './', scope: './', display: 'fullscreen', display_override: ['fullscreen', 'standalone'],
    orientation: 'landscape', background_color: BG_HEX, theme_color: BG_HEX, categories: ['games'],
    icons: [
      { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: 'icons/maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
      { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
  writeFile(join(PUBLIC, 'manifest.webmanifest'), JSON.stringify(manifest, null, 2) + '\n');
  return notes;
}

function pagePng(p: IndexedImage): Uint8Array {
  const img = rgbaImage(p.w, p.h, [40, 34, 56]);
  blitIndexed(img, p, 0, 0);
  return encodePng(img.w, img.h, img.data);
}

// ------------------------------------------------------------------ main

export interface BakeResult { atlas: AtlasData; baked: BakedSprite[]; errors: ErrorRecord[]; warnings: string[]; modules: string[]; hash: string }

/** Bake every art module in this process (exported for tests). */
export async function bakeAllArt(): Promise<BakeResult> {
  const loaders = import.meta.glob('/src/art/**/*.art.ts') as Record<string, Loader>;
  const errors: ErrorRecord[] = [];
  const items = await loadSources(loaders, errors);
  const baked = mergeBaked([await bakeItems(items, { sliceMs: 0 }, errors)]);
  const warnings: string[] = [];
  const atlas = bakeAtlas(baked, palette, { onWarn: (m) => warnings.push(m) });
  return { atlas, baked, errors, warnings, modules: Object.keys(loaders).sort(), hash: artHash() };
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const t0 = performance.now();
  const files = artSources();
  const hash = artHash();
  const current = readManifest();
  const fresh = !!current && current.format === ATLAS_FORMAT && current.hash === hash &&
    current.pages.every((p) => existsSync(join(ATLAS_OUT, p.file)));
  if (args.check) {
    console.log(fresh ? `bake-atlas: up to date (${hash})` : `bake-atlas: STALE - art hash ${hash}, atlas ${current?.hash ?? 'missing'}. Run: npm run bake`);
    process.exit(fresh ? 0 : 1);
  }
  for (const m of checkClosure(files)) console.warn(`bake-atlas: WARNING art input not covered by the hash: ${m} - add it to src/engine/sprites/art-sources.ts`);
  if (fresh && !args.force && existsSync(IMAGES_TS)) {
    console.log(`bake-atlas: up to date (${hash}, ${current!.sprites.length} sprites) - use --force to rebake`);
    return;
  }

  const { atlas, baked, errors, warnings, modules } = await bakeAllArt();
  const t1 = performance.now();
  for (const w of warnings) console.warn(`bake-atlas: ${w}`);
  for (const e of errors) console.warn(`bake-atlas: ERROR ${e.source}: ${e.message}`);

  // atlas files
  rmSync(ATLAS_OUT, { recursive: true, force: true });
  mkdirSync(ATLAS_OUT, { recursive: true });
  const ts = trimStats(baked);
  const rawBytes = atlas.pages.reduce((s, p) => s + p.w * p.h * (p.alpha ? 2 : 1), 0);
  const manifest = toManifest(atlas, {
    hash, modules, pageFile: (i) => `p${i}-${hash.slice(0, 10)}.bin`,
    stats: {
      sprites: atlas.sprites.size, frames: [...atlas.sprites.values()].reduce((s, f) => s + f.length, 0), errors: errors.length,
      pages: atlas.pages.map((p) => `${p.w}x${p.h}`).join(' '), rawBytes,
      trimSavingPct: +(100 * (1 - ts.trimmed / Math.max(1, ts.full))).toFixed(1),
    },
  });
  let total = 0;
  for (let i = 0; i < atlas.pages.length; i++) {
    const bin = await encodePage(atlas.pages[i], (d) => deflateSync(d, { level: 9 }));
    manifest.pages[i].bytes = bin.length;
    total += bin.length;
    writeFileSync(join(ATLAS_OUT, manifest.pages[i].file), bin);
    if (args.previews) writeFile(join(args.previews, `atlas-page-${i}.png`), pagePng(atlas.pages[i]));
  }
  const json = JSON.stringify(manifest);
  writeFileSync(join(ATLAS_OUT, 'manifest.json'), json);
  const notes = writeImages(baked, args.previews);
  for (const n of notes) console.warn(`bake-atlas: ${n}`);

  const extra = readdirSync(ATLAS_OUT).length;
  console.log([
    `bake-atlas: ${atlas.sprites.size} sprites from ${modules.length} modules in ${((t1 - t0) / 1000).toFixed(1)} s, hash ${hash}`,
    `  pages ${atlas.pages.map((p) => `${p.w}x${p.h}${p.alpha ? '+a' : ''}`).join(', ')} (raw ${kb(rawBytes)}) -> ${kb(total)} compressed + manifest ${kb(json.length)} (${extra} files)`,
    `  trimming transparent borders would cut packed area by ${manifest.stats!.trimSavingPct}% (${kb(ts.full)} -> ${kb(ts.trimmed)} px)`,
    errors.length ? `  ${errors.length} error(s) above: those sprites are missing from the atlas` : '  no errors',
  ].join('\n'));
}

if (!process.env.VITEST) await main();
