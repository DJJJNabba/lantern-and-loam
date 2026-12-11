/**
 * Monster proof renders (Node tool, not loaded by the game). Outputs to .scratch/art-monsters/.
 *   npx vite-node src/art/monsters/tools/proof.ts -- sheet <id> [--scale 4] [--night]   one anim per row, labelled
 *   npx vite-node src/art/monsters/tools/proof.ts -- sheets                             every monster.* + fx sheet
 *   npx vite-node src/art/monsters/tools/proof.ts -- bestiary                           all idles by biome, names
 *   npx vite-node src/art/monsters/tools/proof.ts -- lineup                             sizes vs villager + wall tile
 *   npx vite-node src/art/monsters/tools/proof.ts -- bosses                             bosses big, both phases
 *   npx vite-node src/art/monsters/tools/proof.ts -- cave                               dark cave + light radius
 *   npx vite-node src/art/monsters/tools/proof.ts -- tells                              idle vs windup at 1x/2x
 * Per-pixel alpha is composited (unlike tools/art-preview.ts).
 */
import { readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { writePng } from '../../../../tools/png';
import type { BakedSprite, IndexedImage, SpriteSource } from '@/core/art';
import { NIGHT, blitIndexed, bloom, darken, fillRgba, forEachLabelPixel, labelWidth, rgbaImage, type PoolLight, type RgbaImage } from '@/art/kit';
import { pal, rgbOf } from '@/art/palette';
import UPPER from '@/content/monsters/depths_upper';
import LOWER from '@/content/monsters/depths_lower';
import BOSSES from '@/content/monsters/depths_bosses';

const argv = process.argv.slice(2).filter((a) => a !== '--');
const opt = (k: string, d?: string): string | undefined => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : d; };
const flag = (k: string): boolean => argv.includes(`--${k}`);
const mode = argv[0] ?? 'bestiary';
const OUT = '.scratch/art-monsters';
const DIR = resolve(import.meta.dirname ?? '.', '..');

async function loadMine(): Promise<Map<string, BakedSprite>> {
  const out = new Map<string, BakedSprite>();
  for (const f of readdirSync(DIR).filter((n) => n.endsWith('.art.ts')).sort()) {
    const mod = await import(/* @vite-ignore */ '/' + join('src/art/monsters', f).replace(/\\/g, '/'));
    for (const s of mod.default as SpriteSource[]) {
      try { out.set(s.id, s.bake()); } catch (e) { console.warn(`! ${s.id}: ${(e as Error).message}`); }
    }
  }
  return out;
}
async function loadOther(path: string, id: string): Promise<BakedSprite | undefined> {
  try {
    const mod = await import(/* @vite-ignore */ path);
    const s = (mod.default as SpriteSource[]).find((x) => x.id === id);
    return s?.bake();
  } catch { return undefined; }
}

const rgb = (n: string): [number, number, number] => rgbOf(pal(n));
function label(img: RgbaImage, text: string, x: number, y: number, s: number, fg: number[] = [246, 240, 220]): void {
  const put = (px: number, py: number, c: number[]): void => {
    for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) {
      const X = px * s + i + x, Y = py * s + j + y;
      if (X >= 0 && Y >= 0 && X < img.w && Y < img.h) img.data.set([c[0], c[1], c[2], 255], (Y * img.w + X) * 4);
    }
  };
  forEachLabelPixel(text.toUpperCase(), 0, 0, (px, py) => put(px + 1, py + 1, [26, 20, 35]));
  forEachLabelPixel(text.toUpperCase(), 0, 0, (px, py) => put(px, py, fg));
}
const lw = (t: string, s: number): number => (labelWidth(t.toUpperCase()) + 1) * s;
function save(img: RgbaImage, name: string): void {
  const p = `${OUT}/${name}`;
  writePng(p, img.w, img.h, img.data);
  console.log(`wrote ${p} (${img.w}x${img.h})`);
}
/** Draw frame with its anchor at (x, y) (output px). */
function put(img: RgbaImage, sp: BakedSprite, f: number, x: number, y: number, s: number, flipX = false): void {
  const fr: IndexedImage = sp.frames[f];
  blitIndexed(img, fr, x - sp.anchor[0] * s, y - sp.anchor[1] * s, { scale: s, flipX });
}
function shadow(img: RgbaImage, cx: number, cy: number, rx: number, ry: number, k = 0.55): void {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
    for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      if (x < 0 || y < 0 || x >= img.w || y >= img.h) continue;
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 > 1) continue;
      const d = (y * img.w + x) * 4;
      for (let c = 0; c < 3; c++) img.data[d + c] = Math.round(img.data[d + c] * k);
    }
}
function caveFloor(img: RgbaImage, seed = 3): void {
  fillRgba(img, 0, 0, img.w, img.h, rgb('stone.1'));
  let s = seed;
  const r = (): number => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  for (let i = 0; i < (img.w * img.h) / 900; i++) {
    const x = Math.floor(r() * img.w), y = Math.floor(r() * img.h), w = 4 + Math.floor(r() * 10);
    fillRgba(img, x, y, w, 4, r() < 0.5 ? rgb('stone.2') : rgb('stone.0'));
  }
}

const NAMES = new Map<string, string>();
for (const d of [...UPPER, ...LOWER, ...BOSSES]) NAMES.set(d.id, d.name);
const BIOMES: Array<[string, string[]]> = [
  ['Root Cellars', ['mossling', 'wick_moth', 'jar_mimic', 'rootnose']],
  ['Drip Galleries', ['drip_bat', 'glowsnail', 'stone_crab', 'drip_eft']],
  ['Lantern Vaults', ['gloom_wisp', 'tallow_crawler', 'cairn_sentinel', 'bell_hermit']],
  ['Mistglass Seams', ['mist_lurcher', 'prism_mite', 'glasswing', 'seam_eel']],
  ['Ember Roots', ['ember_beetle', 'ash_puff', 'slag_spitter', 'kindling_wyrm']],
  ['Sleeping Deep', ['hollow_stag', 'lullmoth', 'vein_knot', 'pale_leveret']],
];
const BOSS_IDS = ['brine_crock', 'old_gutterwhisker', 'unlit_keeper', 'fogwright', 'old_kilnback', 'delving_dream'];

/** All anims of one sprite, one row each. */
function animSheet(sp: BakedSprite, s: number, night: boolean): RgbaImage {
  const re = opt('match') ? new RegExp(opt('match')!) : null;
  const names = Object.keys(sp.anims ?? { all: { frames: sp.frames.map((_, i) => i), fps: 1 } }).filter((n) => !re || re.test(n));
  const anims = sp.anims ?? { all: { frames: sp.frames.map((_, i) => i), fps: 1 } };
  const uniq = (fr: number[]): number[] => fr.filter((f, i) => i === 0 || f !== fr[i - 1]).filter((f, i, a) => a.indexOf(f) === i || i < 6);
  const LW = Math.max(...names.map((n) => lw(n, 2))) + 12, cw = sp.w * s + 6, rh = sp.h * s + 8;
  const maxN = Math.max(...names.map((n) => uniq(anims[n].frames).length));
  const img = rgbaImage(Math.max(LW + maxN * cw + 8, lw(sp.id, 2) + 20), 24 + names.length * rh, rgb('ink.1'));
  label(img, `${sp.id}  ${sp.w}x${sp.h}  ${sp.frames.length} frames`, 8, 6, 2);
  names.forEach((n, row) => {
    const a = anims[n], y = 24 + row * rh;
    const ev = a.events ? Object.entries(a.events).map(([k, v]) => `${v}@${k}`).join(' ') : '';
    label(img, n, 8, y + 4, 2);
    label(img, `${a.frames.length}f ${a.fps}fps${a.loop === false ? ' once' : ''}`, 8, y + 18, 1, [170, 160, 190]);
    if (ev) label(img, ev, 8, y + 26, 1, [250, 200, 120]);
    uniq(a.frames).forEach((f, i) => {
      const x = LW + i * cw;
      fillRgba(img, x, y, sp.w * s, sp.h * s, rgb('stone.1'));
      put(img, sp, f, x + sp.anchor[0] * s, y + sp.anchor[1] * s, s);
    });
  });
  if (night) { darken(img, NIGHT); bloom(img, 2 * s, 0.8); }
  return img;
}

async function main(): Promise<void> {
  const all = await loadMine();
  const s = Number(opt('scale', '4'));
  if (mode === 'sheet') {
    const id = argv[1].startsWith('monster.') || argv[1].startsWith('fx.') ? argv[1] : `monster.${argv[1]}`;
    const sp = all.get(id);
    if (!sp) throw new Error(`no sprite ${id}`);
    save(animSheet(sp, s, flag('night')), `sheet-${id.replace(/^monster\./, '')}${flag('night') ? '-night' : ''}${opt('tag') ? '-' + opt('tag') : ''}.png`);
    return;
  }
  if (mode === 'sheets') {
    for (const [id, sp] of all) save(animSheet(sp, id.startsWith('monster.') && sp.w >= 48 ? 3 : 4, false), `sheet-${id.replace(/^monster\./, '')}.png`);
    return;
  }
  if (mode === 'bestiary') {
    const S = 3, cw = 130, rowH = 150, tw = 4 * cw + 180;
    const img = rgbaImage(tw, 30 + BIOMES.length * rowH, rgb('ink.1'));
    label(img, 'Lantern & Loam - bestiary (idle, 3x)', 10, 8, 2);
    BIOMES.forEach(([biome, ids], r) => {
      const y0 = 30 + r * rowH;
      label(img, biome, 10, y0 + 60, 2, [250, 210, 140]);
      ids.forEach((id, i) => {
        const sp = all.get(`monster.${id}`);
        const x = 180 + i * cw + cw / 2, y = y0 + 110;
        fillRgba(img, 180 + i * cw + 4, y0 + 4, cw - 8, rowH - 8, rgb('stone.0'));
        if (sp) {
          shadow(img, x, y, sp.w * 0.3 * S * 0.8, 2.5 * S);
          const f = sp.anims?.idle?.frames[0] ?? 0, z = (sp.meta?.flying ? 6 : 0) * S;
          put(img, sp, f, x, y - z, S);
        } else label(img, '(missing)', x - 30, y - 20, 1);
        const n = NAMES.get(id) ?? id;
        label(img, n, x - lw(n, 1) / 2, y0 + 126, 1);
      });
    });
    save(img, 'bestiary.png');
    return;
  }
  if (mode === 'lineup') {
    const player = await loadOther('/src/art/characters/player.art.ts', 'char.player');
    const S = 4;
    const ids = [...BIOMES.flatMap(([, l]) => l), ...BOSS_IDS];
    const sps = ids.map((id) => all.get(`monster.${id}`)).filter((x): x is BakedSprite => !!x);
    const rows = [sps.slice(0, 12), sps.slice(12, 24), sps.slice(24)];
    const img = rgbaImage(1700, 3 * 300 + 40, rgb('stone.1'));
    caveFloor(img);
    label(img, 'size line-up (4x): villager 24x32, Depths wall tile 16x32, then monsters', 10, 8, 2);
    rows.forEach((row, r) => {
      const base = 40 + r * 300 + 260;
      let x = 20;
      // wall tile 16 wide x 2 rows
      for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) fillRgba(img, x + k * 32, base - 128 + j * 64 + 2, 30, 30, rgb(j ? 'stone.2' : 'stone.3'));
      fillRgba(img, x, base - 128, 64, 6, rgb('stone.4'));
      fillRgba(img, x, base - 8, 64, 8, rgb('stone.0'));
      x += 90;
      if (player) { shadow(img, x + 48, base, 30, 8); put(img, player, 0, x + 48, base, S); x += 110; }
      for (const sp of row) {
        const half = sp.w * S / 2;
        x += half;
        const z = sp.meta?.flying ? 6 * S : 0;
        shadow(img, x, base, sp.w * S * 0.3, 2.5 * S);
        put(img, sp, sp.anims?.idle?.frames[0] ?? 0, x, base - z, S);
        x += half + 8;
      }
    });
    save(img, 'lineup.png');
    return;
  }
  if (mode === 'bosses') {
    const S = 3;
    for (const id of BOSS_IDS) {
      const sp = all.get(`monster.${id}`);
      if (!sp) continue;
      const names = Object.keys(sp.anims ?? {}).filter((n) => !n.startsWith('p2.'));
      const cols = 4, cw = sp.w * S + 12, ch = sp.h * S + 34;
      const pick = (n: string): number => { const fr = sp.anims![n].frames; return fr[Math.min(fr.length - 1, n.endsWith('windup') ? 3 : Math.floor(fr.length / 2))]; };
      const p1 = names.map((n) => [n, pick(n)] as const), p2 = names.filter((n) => sp.anims![`p2.${n}`]).map((n) => [`p2.${n}`, pick(`p2.${n}`)] as const);
      const list = [...p1, ...p2];
      const rows = Math.ceil(list.length / cols);
      const img = rgbaImage(cols * cw + 20, 40 + rows * ch, rgb('ink.1'));
      label(img, `${NAMES.get(id)} (${sp.w}x${sp.h}, ${S}x) - phase 1 then phase 2`, 10, 8, 2);
      list.forEach(([n, f], i) => {
        const x = 10 + (i % cols) * cw, y = 34 + Math.floor(i / cols) * ch;
        fillRgba(img, x, y, sp.w * S, sp.h * S, rgb(n.startsWith('p2.') ? 'plum.0' : 'stone.1'));
        shadow(img, x + sp.w * S / 2, y + sp.h * S - 3, sp.w * S * 0.3, 3 * S);
        put(img, sp, f, x + sp.anchor[0] * S, y + sp.anchor[1] * S, S);
        label(img, n, x, y + sp.h * S + 4, 2);
      });
      save(img, `boss-${id}.png`);
    }
    return;
  }
  if (mode === 'tells') {
    const ids = BIOMES.flatMap(([, l]) => l);
    const img = rgbaImage(40 + ids.length * 60, 260, rgb('stone.1'));
    caveFloor(img, 9);
    label(img, 'idle vs windup peak: 1x (top) and 2x', 10, 6, 2);
    ids.forEach((id, i) => {
      const sp = all.get(`monster.${id}`);
      if (!sp?.anims) return;
      const wf = sp.anims.windup?.frames ?? [0];
      const peak = wf[Math.min(wf.length - 1, 3)];
      const x = 30 + i * 60;
      put(img, sp, sp.anims.idle.frames[0], x, 60, 1);
      put(img, sp, peak, x + 24, 60, 1);
      put(img, sp, sp.anims.idle.frames[0], x + 12, 140, 2);
      put(img, sp, peak, x + 12, 220, 2);
    });
    save(img, 'tells.png');
    return;
  }
  if (mode === 'cave') {
    const S = 3, W = 1200, H = 640;
    const img = rgbaImage(W, H, rgb('stone.1'));
    caveFloor(img, 21);
    for (let x = 0; x < W; x += 48) { fillRgba(img, x, 0, 46, 70, rgb('slate.1')); fillRgba(img, x, 0, 46, 10, rgb('slate.2')); }
    const player = await loadOther('/src/art/characters/player.art.ts', 'char.player');
    const place: Array<[string, number, number, string?]> = [
      ['gloom_wisp', 160, 220, 'idle'], ['glowsnail', 300, 420], ['wick_moth', 520, 200], ['tallow_crawler', 700, 470],
      ['ember_beetle', 880, 300, 'windup'], ['hollow_stag', 1040, 520], ['lullmoth', 980, 160], ['vein_knot', 140, 560, 'windup'],
      ['slag_spitter', 420, 590, 'windup'], ['mist_lurcher', 760, 220, 'windup'], ['ash_puff', 300, 160], ['prism_mite', 640, 330, 'windup'],
      ['kindling_wyrm', 1110, 340, 'windup'], ['pale_leveret', 860, 600],
    ];
    if (player) { shadow(img, 560, 420, 30, 8); put(img, player, 0, 560, 420, S); }
    for (const [id, x, y, an] of place) {
      const sp = all.get(`monster.${id}`);
      if (!sp?.anims) continue;
      const fr = sp.anims[an ?? 'idle'].frames;
      const z = sp.meta?.flying ? 6 * S : 0;
      shadow(img, x, y, sp.w * S * 0.28, 2.5 * S);
      put(img, sp, fr[Math.min(fr.length - 1, 3)], x, y - z, S);
      label(img, NAMES.get(id) ?? id, x - lw(NAMES.get(id) ?? id, 1) / 2, y + 6, 1, [120, 110, 140]);
    }
    const lights: PoolLight[] = [{ x: 560, y: 380, radius: 230, color: [1.0, 0.75, 0.42], intensity: 1.1 }];
    darken(img, [0.16, 0.18, 0.32], lights);
    bloom(img, 6, 0.9);
    label(img, 'dark cave, player lantern radius; emissive creatures glow on their own', 10, 8, 2);
    save(img, 'cave-dark.png');
    return;
  }
  if (mode === 'fx') {
    const fx = [...all.values()].filter((sp) => sp.id.startsWith('fx.'));
    const rows: Array<{ sp: BakedSprite; S: number }> = fx.map((sp) => ({ sp, S: sp.w > 40 ? 2 : 6 }));
    const W = 1500, H = rows.reduce((a, r) => a + r.sp.h * r.S + 30, 30);
    const img = rgbaImage(W, H, rgb('stone.1'));
    caveFloor(img, 5);
    let y = 24;
    label(img, 'depths combat fx (alpha composited)', 8, 4, 2);
    for (const { sp, S } of rows) {
      label(img, `${sp.id} ${sp.w}x${sp.h} x${sp.frames.length}`, 8, y, 1);
      let x = 8;
      sp.frames.forEach((fr) => {
        if (x + sp.w * S > W) return;
        blitIndexed(img, fr, x, y + 10, { scale: S });
        x += sp.w * S + 6;
      });
      y += sp.h * S + 30;
    }
    if (flag('night')) { darken(img, [0.16, 0.18, 0.32]); bloom(img, 6, 0.8); }
    save(img, `fx${flag('night') ? '-night' : ''}.png`);
    return;
  }
  throw new Error(`unknown mode ${mode}`);
}
void main();
