/**
 * Character proof renders (Node tool, not loaded by the game).
 *   npx vite-node src/art/characters/tools/proof.ts -- sheet <id|player|preset.x> [--scale 4] [--out path]
 *   npx vite-node src/art/characters/tools/proof.ts -- sheets            (every villager's full sheet)
 *   npx vite-node src/art/characters/tools/proof.ts -- lineup [--scale 4] [--dir down|up|left|right] [--frame idle|walk]
 *   npx vite-node src/art/characters/tools/proof.ts -- square [--night]
 *   npx vite-node src/art/characters/tools/proof.ts -- swatches      (option catalogue sheet for the README)
 * Outputs default to .scratch/art-characters/.
 */
import { writePng } from '../../../../tools/png';
import type { BakedSprite, IndexedImage, SpriteSource } from '@/core/art';
import type { CharacterLook } from '@/core/schema/npc';
import { NIGHT, DUSK, blitIndexed, bloom, darken, fillRgba, forEachLabelPixel, labelWidth, rgbaImage, type PoolLight, type RgbaImage } from '@/art/kit';
import { pal, rgbOf } from '@/art/palette';
import { ANIMS, FACINGS, bakeCharacter, ACCESSORIES, HAIR_STYLES, HATS, TOPS, BOTTOMS, HAIR_COLORS, BUILDS, FACE } from '../rig';
import { CAST_LOOKS, CAST_NAMES } from '../cast-looks';
import { PLAYER_LOOK, PLAYER_PRESETS } from '../player-looks';

const argv = process.argv.slice(2).filter((a) => a !== '--');
const opt = (k: string, d?: string): string | undefined => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : d; };
const flag = (k: string): boolean => argv.includes(`--${k}`);
const mode = argv[0] ?? 'lineup';
const OUT = '.scratch/art-characters';

function lookFor(id: string): CharacterLook {
  if (id === 'player') return PLAYER_LOOK;
  if (id.startsWith('preset.')) return PLAYER_PRESETS.find((p) => p.id === id.slice(7))!.look;
  const l = CAST_LOOKS[id];
  if (!l) throw new Error(`unknown character ${id}`);
  return l;
}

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

function grassBg(img: RgbaImage, s: number): void {
  fillRgba(img, 0, 0, img.w, img.h, rgbOf(pal('grass.3')));
  // sparse tufts so the line-up reads on a busy background
  const tuft = rgbOf(pal('grass.4')), dark = rgbOf(pal('grass.2'));
  for (let y = 0; y < img.h; y += 7 * s) for (let x = ((y / s) % 3) * 5 * s; x < img.w; x += 13 * s) {
    fillRgba(img, x, y, s, s * 2, tuft); fillRgba(img, x + s, y + s, s, s, dark);
  }
}

function sheetImage(sp: BakedSprite, s: number, title: string): RgbaImage {
  const rowsList: Array<{ name: string; frames: number[] }> = [];
  for (const a of ANIMS) {
    if (a.dirs) for (const d of FACINGS) rowsList.push({ name: `${a.name}.${d}`, frames: sp.anims![`${a.name}.${d}`].frames });
    else rowsList.push({ name: a.name, frames: sp.anims![a.name].frames });
  }
  // two columns of rows
  const half = Math.ceil(rowsList.length / 2);
  const labelW = 64 * 2, cellW = sp.w * s + 4, cellH = sp.h * s + 4;
  const colW = labelW + 4 * cellW + 16;
  const img = rgbaImage(colW * 2 + 16, half * cellH + 40);
  grassBg(img, s);
  label(img, title, 8, 6, 2);
  rowsList.forEach((r, i) => {
    const col = i < half ? 0 : 1, row = i < half ? i : i - half;
    const x0 = 8 + col * colW, y0 = 30 + row * cellH;
    label(img, r.name, x0, y0 + cellH / 2 - 6, 2);
    r.frames.forEach((fi, n) => blitIndexed(img, sp.frames[fi], x0 + labelW + n * cellW, y0, { scale: s }));
  });
  return img;
}

function frameOf(sp: BakedSprite, anim: string, f = 0): IndexedImage {
  return sp.frames[sp.anims![anim].frames[f]];
}

const castIds = Object.keys(CAST_LOOKS);

async function main(): Promise<void> {
  const s = parseInt(opt('scale', '4')!, 10);
  if (mode === 'sheet') {
    const id = argv[1];
    const sp = bakeCharacter(lookFor(id), `char.${id.replace(/[^a-z0-9_.]/g, '_')}`);
    const out = opt('out', `${OUT}/sheet-${id}.png`)!;
    const img = sheetImage(sp, s, `${id}  (${sp.frames.length} frames)`);
    writePng(out, img.w, img.h, img.data);
    console.log('wrote', out);
  } else if (mode === 'sheets') {
    for (const id of [...castIds, 'player']) {
      const sp = bakeCharacter(lookFor(id), `char.${id}`);
      const img = sheetImage(sp, 3, `${CAST_NAMES[id] ?? id}  char.${id}`);
      writePng(`${OUT}/sheets/${id}.png`, img.w, img.h, img.data);
    }
    console.log('wrote sheets');
  } else if (mode === 'lineup') {
    const dir = opt('dir', 'down')!;
    const anim = opt('frame', 'idle')!;
    const ids = argv[1] && !argv[1].startsWith('--') ? argv[1].split(',') : [...castIds, 'player', ...PLAYER_PRESETS.map((p) => `preset.${p.id}`)];
    const perRow = parseInt(opt('cols', '10')!, 10);
    const cw = 30 * s, ch = 32 * s + 14 * 2;
    const img = rgbaImage(perRow * cw + 16, Math.ceil(ids.length / perRow) * ch + 16);
    grassBg(img, s);
    const t0 = Date.now();
    ids.forEach((id, i) => {
      const sp = bakeCharacter(lookFor(id), `char.${id}`);
      const x = 8 + (i % perRow) * cw, y = 8 + Math.floor(i / perRow) * ch;
      const f = frameOf(sp, `${anim}.${dir}`, parseInt(opt('f', '0')!, 10));
      blitIndexed(img, f, x + (cw - 24 * s) / 2, y, { scale: s });
      const name = (CAST_NAMES[id] ?? id).slice(0, 12);
      label(img, name, x + Math.max(0, (cw - labelWidth(name.toUpperCase()) * 2) / 2), y + 32 * s + 4, 2);
    });
    console.log(`baked ${ids.length} characters in ${Date.now() - t0} ms`);
    const out = opt('out', `${OUT}/lineup-${dir}.png`)!;
    if (flag('scale1')) { /* 1x strip */ }
    writePng(out, img.w, img.h, img.data);
    console.log('wrote', out);
  } else if (mode === 'anim') {
    // anim <id> <anim,anim,...> : rows of frames at a large scale
    const id = argv[1];
    const names = (argv[2] ?? 'walk.down,walk.up,walk.left,walk.right').split(',');
    const sp = bakeCharacter(lookFor(id), `char.${id}`);
    const sc = parseInt(opt('scale', '7')!, 10);
    const maxF = Math.max(...names.map((n) => sp.anims![n].frames.length));
    const img = rgbaImage(maxF * 26 * sc + 16, names.length * 34 * sc + 16);
    grassBg(img, sc);
    names.forEach((n, r) => sp.anims![n].frames.forEach((fi, c) => blitIndexed(img, sp.frames[fi], 8 + c * 26 * sc, 8 + r * 34 * sc, { scale: sc })));
    const out = opt('out', `${OUT}/anim-${id}.png`)!;
    writePng(out, img.w, img.h, img.data);
    console.log('wrote', out);
  } else if (mode === 'strip1x') {
    // all villagers at 1x and 2x on grass: the real readability test
    const ids = [...castIds, 'player'];
    for (const sc of [1, 2]) {
      const img = rgbaImage(ids.length * 22 * sc + 8, 40 * sc);
      grassBg(img, sc);
      ids.forEach((id, i) => blitIndexed(img, frameOf(bakeCharacter(lookFor(id), `char.${id}`), `${opt('frame', 'idle')}.${opt('dir', 'down')}`), 4 + i * 22 * sc - 1 * sc, 4 * sc, { scale: sc }));
      writePng(`${OUT}/strip-${sc}x.png`, img.w, img.h, img.data, sc === 1 ? 3 : 1);
    }
    console.log('wrote strips');
  } else if (mode === 'square') {
    await square(flag('night'));
  } else if (mode === 'swatches') {
    swatches();
  }
}

// ------------------------------------------------------------------------------------------------ village square mock

async function square(night: boolean): Promise<void> {
  const ref = new Map<string, BakedSprite>();
  for (const m of ['terrain', 'nature', 'props', 'house']) {
    const mod = await import(`/src/art/reference/${m}.art.ts`);
    for (const src of mod.default as SpriteSource[]) { try { ref.set(src.id, src.bake()); } catch { /* skip */ } }
  }
  const S = 3, TW = 26, TH = 13, T = 16;
  const img = rgbaImage(TW * T * S, TH * T * S, [0, 0, 0]);
  const grassT = ref.get('ref.terrain.grass'), dirtT = ref.get('ref.terrain.dirt');
  // plaza of dirt in the middle
  const isDirt = (x: number, y: number): boolean => x >= 3 && x <= 22 && y >= 6 && y <= 11;
  const dual = (sp: BakedSprite | undefined, has: (x: number, y: number) => boolean): void => {
    if (!sp) return;
    for (let j = 0; j <= TH; j++) for (let i = 0; i <= TW; i++) {
      const m = (has(i - 1, j - 1) ? 1 : 0) | (has(i, j - 1) ? 2 : 0) | (has(i - 1, j) ? 4 : 0) | (has(i, j) ? 8 : 0);
      if (!m) continue;
      blitIndexed(img, sp.frames[m], (i * T - T / 2) * S, (j * T - T / 2) * S, { scale: S });
    }
  };
  dual(dirtT, () => true);
  dual(grassT, (x, y) => !isDirt(x, y));
  const items: Array<[number, () => void]> = [];
  const put = (id: string, x: number, y: number, frame = 0): void => {
    const sp = ref.get(id);
    if (!sp) return;
    items.push([y, () => blitIndexed(img, sp.frames[frame % sp.frames.length], (x - sp.anchor[0]) * S, (y - sp.anchor[1]) * S, { scale: S })]);
  };
  put('ref.house.facade', 96, 92, night ? 1 : 0);
  put('ref.house.facade', 300, 92, night ? 1 : 0);
  put('ref.lantern.stone', 200, 98, night ? 1 : 0);
  put('ref.lantern.paper', 120, 75, night ? 1 : 0);
  put('ref.tree.deciduous', 390, 110);
  put('ref.tree.cedar', 20, 120);
  put('ref.bush.tea', 230, 200); put('ref.bush.tea', 252, 202);
  const who = ['lune', 'tobin', 'wren', 'posy', 'oriel', 'maribel', 'pim', 'juno', 'kesh', 'fen'];
  const spots: Array<[number, number, string, number]> = [
    [180, 110, 'down', 0], [214, 118, 'left', 1], [150, 132, 'down', 0], [118, 150, 'right', 0], [262, 128, 'down', 0],
    [300, 146, 'left', 0], [80, 170, 'walk.right', 1], [100, 176, 'down', 0], [336, 120, 'down', 0], [352, 170, 'left', 0],
  ];
  who.forEach((id, i) => {
    const sp = bakeCharacter(CAST_LOOKS[id], `char.${id}`);
    const [x, y, d, f] = spots[i];
    const anim = d.includes('.') ? d : `idle.${d}`;
    items.push([y, () => {
      // blob shadow
      for (let yy = -2; yy <= 1; yy++) for (let xx = -6; xx <= 6; xx++) if ((xx * xx) / 36 + (yy * yy) / 4 <= 1) {
        const px = (x + xx) * S, py = (y + yy) * S;
        for (let a = 0; a < S; a++) for (let b = 0; b < S; b++) { const k = ((py + b) * img.w + px + a) * 4; for (let c = 0; c < 3; c++) img.data[k + c] = Math.round(img.data[k + c] * 0.72); }
      }
      blitIndexed(img, frameOf(sp, anim, f), (x - 12) * S, (y - 32) * S, { scale: S });
    }]);
  });
  items.sort((a, b) => a[0] - b[0]).forEach(([, fn]) => fn());
  const L: PoolLight[] = [
    { x: 200 * S, y: 86 * S, radius: 80 * S, color: [1.0, 0.62, 0.25], intensity: 0.95 },
    { x: 120 * S, y: 64 * S, radius: 60 * S, color: [1.0, 0.6, 0.25], intensity: 0.85 },
    { x: 80 * S, y: 70 * S, radius: 60 * S, color: [1.0, 0.65, 0.3], intensity: 0.5 },
    { x: 290 * S, y: 70 * S, radius: 60 * S, color: [1.0, 0.65, 0.3], intensity: 0.5 },
    { x: 187 * S, y: 82 * S, radius: 40 * S, color: [1.0, 0.7, 0.3], intensity: 0.6 }, // Lune's pole flame
  ];
  if (night) { darken(img, NIGHT, L); bloom(img, 3 * S, 0.7); } else { darken(img, DUSK, L); bloom(img, 3 * S, 0.5); }
  const out = `${OUT}/square-${night ? 'night' : 'dusk'}.png`;
  writePng(out, img.w, img.h, img.data);
  console.log('wrote', out);
}

// ------------------------------------------------------------------------------------------------ swatch sheet

function swatches(): void {
  const s = 3;
  const groups: Array<[string, Array<[string, CharacterLook]>]> = [];
  const base: CharacterLook = { body: 'average', skin: 'skin2', hair: { style: 'crop', color: 'brown' }, outfit: { top: 'shirt', bottom: 'trousers', colors: ['paper', 'paper', 'slate'] } };
  groups.push(['BUILDS', BUILDS.map((b) => [b, { ...base, body: b }])]);
  groups.push(['SKIN', ['skin1', 'skin2', 'skin3', 'skin4', 'skin5'].map((k) => [k, { ...base, skin: k }])]);
  groups.push(['HAIR STYLES', HAIR_STYLES.map((h) => [h, { ...base, hair: { style: h, color: 'chestnut' } }])]);
  groups.push(['HAIR COLOURS', Object.keys(HAIR_COLORS).map((c) => [c, { ...base, hair: { style: 'bob', color: c } }])]);
  groups.push(['TOPS', TOPS.map((t) => [t, { ...base, outfit: { top: t, bottom: 'trousers', colors: ['moss', 'paper', 'earth', 'clay', 'straw'] } }])]);
  groups.push(['BOTTOMS', BOTTOMS.map((b) => [b, { ...base, outfit: { top: 'shirt', bottom: b, colors: ['paper', 'paper', 'indigo'] } }])]);
  groups.push(['HATS', HATS.map((h) => [h, { ...base, hat: h }])]);
  groups.push(['FACE', FACE.map((f) => [f, { ...base, face: [f] }])]);
  groups.push(['ACCESSORIES', ACCESSORIES.map((a) => [a, { ...base, accessories: [a] }])]);
  const perRow = 12, cw = 34 * s, ch = 32 * s + 22;
  let total = 0;
  for (const [, list] of groups) total += 26 + Math.ceil(list.length / perRow) * ch;
  const img = rgbaImage(perRow * cw + 16, total + 16);
  grassBg(img, s);
  let y = 8;
  for (const [title, list] of groups) {
    label(img, title, 8, y, 2, [255, 240, 160]);
    y += 22;
    list.forEach(([name, look], i) => {
      const sp = bakeCharacter(look, 'char.swatch');
      const x = 8 + (i % perRow) * cw, yy = y + Math.floor(i / perRow) * ch;
      blitIndexed(img, frameOf(sp, 'idle.down'), x + (cw - 24 * s) / 2, yy, { scale: s });
      label(img, name.slice(0, 16), x, yy + 32 * s + 2, 1);
    });
    y += Math.ceil(list.length / perRow) * ch + 4;
  }
  writePng('src/art/characters/swatches.png', img.w, img.h, img.data);
  console.log('wrote src/art/characters/swatches.png');
}

main().catch((e) => { console.error(e); process.exit(1); });
