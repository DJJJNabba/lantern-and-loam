/**
 * Dev-only procedural test atlas for the renderer demo: terrain (dual-grid grass/dirt over water), water, tree, bush,
 * house with windows, paper lantern (emissive), villager, details, fx, UI nine-slice panel/slot/icons, tiny font.
 * Not game art - the art kit agents own src/art.
 */
import type { AtlasData, BakedSprite, Frame, IndexedImage } from '@/core/art';
import { buildTestPalette } from './test-palette';

class Img {
  idx: Uint8Array;
  alpha?: Uint8Array;
  constructor(public w: number, public h: number) { this.idx = new Uint8Array(w * h); }
  set(x: number, y: number, i: number, a?: number): void {
    x = Math.floor(x); y = Math.floor(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.idx[y * this.w + x] = i;
    if (a !== undefined) { this.alpha ??= new Uint8Array(this.w * this.h).fill(255); this.alpha[y * this.w + x] = a; }
  }
  get(x: number, y: number): number { return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.idx[y * this.w + x]; }
  rect(x: number, y: number, w: number, h: number, i: number): void { for (let j = 0; j < h; j++) for (let k = 0; k < w; k++) this.set(x + k, y + j, i); }
  image(): IndexedImage { return { w: this.w, h: this.h, idx: this.idx, alpha: this.alpha }; }
}

const hash = (x: number, y: number, s = 0): number => {
  let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const vnoise = (x: number, y: number, cell: number, s: number, period = 0): number => {
  const gx = x / cell, gy = y / cell, x0 = Math.floor(gx), y0 = Math.floor(gy);
  const fx = gx - x0, fy = gy - y0, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const w = (v: number) => (period ? ((v % period) + period) % period : v);
  const a = hash(w(x0), w(y0), s), b = hash(w(x0 + 1), w(y0), s), c = hash(w(x0), w(y0 + 1), s), d = hash(w(x0 + 1), w(y0 + 1), s);
  return (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
};

export function buildTestAtlas(): AtlasData {
  const { data: palette, P } = buildTestPalette();
  const sprites: BakedSprite[] = [];
  const add = (id: string, frames: Img[], anchor: [number, number], meta?: BakedSprite['meta']) =>
    sprites.push({ id, w: frames[0].w, h: frames[0].h, anchor, frames: frames.map((f) => f.image()), meta });

  // ---- dual-grid terrain: frame index = corner mask (TL=1, TR=2, BL=4, BR=8); frames 16..18 = full variants
  const dual = (fill: (img: Img, x: number, y: number, v: number) => void, rim: number, seed: number, extra = 3): Img[] => {
    const out: Img[] = [];
    for (let m = 0; m < 16 + extra; m++) {
      const mask = m >= 16 ? 15 : m;
      const img = new Img(16, 16);
      const c = [mask & 1, (mask >> 1) & 1, (mask >> 2) & 1, (mask >> 3) & 1];
      const inside = (x: number, y: number) => {
        if (x < 0 || y < 0 || x > 15 || y > 15) return true;
        const u = (x + 0.5) / 16, v = (y + 0.5) / 16;
        const bil = (c[0] * (1 - u) + c[1] * u) * (1 - v) + (c[2] * (1 - u) + c[3] * u) * v;
        const n = (vnoise(x, y, 8, seed + m, 2) * 0.6 + vnoise(x, y, 4, seed * 3 + m, 4) * 0.4 - 0.5) * 0.75;
        return bil + (mask === 15 ? 1 : n) > 0.5;
      };
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
        if (!inside(x, y)) continue;
        fill(img, x, y, vnoise(x + m * 16, y, 3, seed * 7 + (m >= 16 ? m : 0), 0));
        if (mask !== 15 && (!inside(x, y + 1) || !inside(x + 1, y) || !inside(x - 1, y))) img.set(x, y, rim);
        if (mask !== 15 && !inside(x, y + 2) && inside(x, y + 1)) img.set(x, y, rim);
      }
      out.push(img);
    }
    return out;
  };
  const grassFill = (img: Img, x: number, y: number, v: number) => {
    let i = v < 0.3 ? P('grass.2') : v > 0.72 ? P('grass.4') : P('grass.3');
    const h = hash(x, y, 5);
    if (h > 0.93) i = P('grass.5');
    else if (h < 0.05) i = P('grass.1');
    img.set(x, y, i);
  };
  add('terrain.grass', dual(grassFill, P('grass.1'), 3), [0, 0], { seasonal: true });
  const dirtFill = (img: Img, x: number, y: number, v: number) => {
    let i = v < 0.35 ? P('earth.2') : v > 0.7 ? P('earth.4') : P('earth.3');
    if (hash(x, y, 9) > 0.95) i = P('earth.5');
    img.set(x, y, i);
  };
  add('terrain.dirt', dual(dirtFill, P('earth.1'), 11), [0, 0]);

  // ---- water (seamless 16x16, 4 frames)
  const water: Img[] = [];
  for (let f = 0; f < 1; f++) {
    const img = new Img(16, 16);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const v = vnoise(x, y, 4, 21, 4);
      let i = v > 0.62 ? P('water.3') : v < 0.3 ? P('water.1') : P('water.2');
      const w = Math.sin(((x + y * 0.5) / 16) * Math.PI * 2) + Math.sin((y / 8) * Math.PI * 2 + 1);
      if (w > 1.55) i = P('water.4');
      img.set(x, y, i);
    }
    water.push(img);
  }
  add('terrain.water', water, [0, 0]);

  // ---- canopy helper (blobby clusters, light from upper-left)
  const canopy = (img: Img, blobs: [number, number, number][], ramp: string, seed: number) => {
    for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) {
      let best = -1, bx = 0, by = 0, br = 1;
      for (const [cx, cy, r] of blobs) {
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / r;
        const wob = (vnoise(x, y, 3, seed) - 0.5) * 0.35;
        if (d + wob < 1 && 1 - d > best) { best = 1 - d; bx = cx; by = cy; br = r; }
      }
      if (best < 0) continue;
      const nx = (x + 0.5 - bx) / br, ny = (y + 0.5 - by) / br;
      const lit = -nx * 0.55 - ny * 0.75 + (vnoise(x, y, 2.5, seed + 3) - 0.5) * 0.7;
      const step = lit > 0.55 ? 5 : lit > 0.2 ? 4 : lit > -0.15 ? 3 : lit > -0.5 ? 2 : 1;
      img.set(x, y, P(`${ramp}.${step}`));
    }
    // dark coloured rim on the lower-right
    for (let y = img.h - 1; y >= 0; y--) for (let x = img.w - 1; x >= 0; x--) {
      if (!img.get(x, y)) continue;
      if (!img.get(x + 1, y) || !img.get(x, y + 1)) img.set(x, y, P(`${ramp}.0`));
    }
  };

  // ---- tree 48x64
  {
    const img = new Img(48, 64);
    for (let y = 36; y < 64; y++) for (let x = 20; x < 28; x++) {
      const flare = y > 58 ? (y - 58) * 0.6 : 0;
      if (x < 20 - flare || x > 27 + flare) continue;
      img.set(x, y, x < 22 ? P('wood.3') : x > 25 ? P('wood.1') : P('wood.2'));
    }
    for (let y = 58; y < 64; y++) { img.set(18 - (y - 58) / 2, y, P('wood.1')); img.set(29 + (y - 58) / 2, y, P('wood.0')); }
    canopy(img, [[24, 22, 17], [13, 32, 11], [35, 31, 11], [24, 36, 10], [17, 14, 9], [31, 14, 9]], 'leaf', 41);
    add('tree.oak', [img], [24, 64], { seasonal: true, sway: 1.6, shadow: 'cast' });
  }
  // ---- conifer 32x56 (cedar-ish via moss ramp; not seasonal)
  {
    const img = new Img(32, 56);
    for (let y = 46; y < 56; y++) for (let x = 14; x < 18; x++) img.set(x, y, x < 15 ? P('wood.2') : P('wood.1'));
    for (let t = 0; t < 4; t++) {
      const top = 2 + t * 10, h = 16, half0 = 3 + t * 2.5;
      for (let y = 0; y < h; y++) {
        const half = (y / h) * (half0 + 7) + 1;
        for (let x = Math.floor(16 - half); x < 16 + half; x++) {
          const lit = (16 - x) / half * 0.6 - y / h * 0.5 + (hash(x, y + top, 3) - 0.5) * 0.4;
          img.set(x, top + y, P(`moss.${lit > 0.35 ? 4 : lit > 0 ? 3 : lit > -0.35 ? 2 : 1}`));
        }
      }
    }
    for (let y = 55; y >= 0; y--) for (let x = 31; x >= 0; x--) {
      const i = img.get(x, y);
      if (i && i !== P('wood.1') && i !== P('wood.2') && (!img.get(x + 1, y) || !img.get(x, y + 1))) img.set(x, y, P('moss.0'));
    }
    add('tree.pine', [img], [16, 56], { sway: 1.1, shadow: 'cast' });
  }
  // ---- bush 24x18
  {
    const img = new Img(24, 18);
    canopy(img, [[12, 10, 9], [6, 12, 6], [18, 12, 6]], 'leaf', 77);
    for (const [x, y] of [[7, 7], [15, 5], [17, 10], [10, 12]]) { img.set(x, y, P('blossom.3')); img.set(x + 1, y, P('blossom.4')); }
    add('obj.bush', [img], [12, 18], { seasonal: true, sway: 0.8, shadow: 'cast' });
  }
  // ---- house 64x64
  {
    const img = new Img(64, 64);
    // footing
    for (let y = 56; y < 64; y++) for (let x = 4; x < 60; x++) {
      const row = Math.floor((y - 56) / 4), off = row * 3;
      const edge = (x + off) % 7 === 0 || (y - 56) % 4 === 3;
      img.set(x, y, edge ? P('stone.1') : hash(x, y, 2) > 0.6 ? P('stone.3') : P('stone.2'));
    }
    // plaster walls with timber frames
    for (let y = 30; y < 56; y++) for (let x = 5; x < 59; x++) img.set(x, y, y < 33 ? P('paper.1') : hash(x, y, 4) > 0.85 ? P('paper.2') : P('paper.3'));
    for (const px of [5, 6, 31, 32, 57, 58]) for (let y = 30; y < 56; y++) img.set(px, y, px % 2 ? P('wood.1') : P('wood.2'));
    for (let x = 5; x < 59; x++) { img.set(x, 46, P('wood.1')); img.set(x, 55, P('wood.0')); }
    // windows (glass -> amber via windows.lit row)
    for (const wx of [11, 43]) {
      img.rect(wx - 1, 35, 12, 10, P('wood.0'));
      img.rect(wx, 36, 10, 8, P('glass.0'));
      img.rect(wx, 36, 4, 3, P('glass.1'));
      for (let y = 36; y < 44; y++) img.set(wx + 5, y, P('wood.1'));
      for (let x = wx; x < wx + 10; x++) img.set(x, 40, P('wood.1'));
    }
    // sliding door
    img.rect(25, 39, 14, 17, P('wood.0'));
    img.rect(26, 40, 12, 16, P('paper.2'));
    for (let y = 40; y < 56; y += 4) for (let x = 26; x < 38; x++) img.set(x, y, P('wood.2'));
    for (let y = 40; y < 56; y++) { img.set(31, y, P('wood.1')); img.set(32, y, P('wood.2')); }
    // slate roof with deep eaves and upturned corners
    for (let y = 6; y < 31; y++) {
      const inset = Math.max(0, Math.floor((18 - y) * 1.1));
      const lift = y > 26 ? 0 : 0;
      for (let x = inset; x < 64 - inset; x++) {
        const row = Math.floor((y - 6) / 3);
        const seam = (y - 6) % 3 === 2 || (x + row * 2) % 6 === 0;
        let i = seam ? P('slate.1') : x < 32 ? P('slate.3') : P('slate.2');
        if (y < 9) i = P('slate.4');
        if (y >= 29) i = P('slate.0');
        img.set(x, y - lift, i);
      }
    }
    for (let x = 18; x < 46; x++) { img.set(x, 5, P('slate.0')); img.set(x, 6, P('slate.4')); }
    for (const [x, y] of [[0, 27], [1, 26], [0, 26], [63, 27], [62, 26], [63, 26]]) img.set(x, y, P('slate.3'));
    // hanging paper lantern under the eave
    img.rect(48, 31, 1, 2, P('ink.1'));
    img.rect(46, 33, 5, 6, P('amber.2'));
    img.rect(46, 33, 2, 3, P('amber.4'));
    img.rect(46, 33, 5, 1, P('ember.1')); img.rect(46, 38, 5, 1, P('ember.1'));
    add('build.house', [img], [32, 64], { shadow: 'cast' });
  }
  // ---- paper lantern on a post 12x30
  {
    const img = new Img(12, 30);
    for (let y = 12; y < 28; y++) { img.set(5, y, P('wood.3')); img.set(6, y, P('wood.1')); }
    img.rect(3, 27, 6, 3, P('stone.2')); img.rect(3, 27, 6, 1, P('stone.4'));
    img.rect(2, 1, 8, 2, P('slate.2')); img.rect(1, 2, 10, 1, P('slate.1'));
    img.rect(2, 3, 8, 9, P('wood.0'));
    img.rect(3, 4, 6, 7, P('amber.2'));
    img.rect(3, 4, 3, 3, P('amber.4')); img.rect(6, 4, 2, 2, P('amber.3'));
    img.rect(3, 10, 6, 1, P('amber.1'));
    img.set(5, 7, P('amber.3')); img.set(7, 8, P('amber.1'));
    add('obj.lantern', [img], [6, 30], { shadow: 'cast' });
  }
  // ---- villager 16x24 (2 idle frames)
  {
    const frames: Img[] = [];
    for (let f = 0; f < 2; f++) {
      const img = new Img(16, 24);
      const b = f; // breathing bob
      img.rect(5, 18, 2, 6, P('ink.1')); img.rect(9, 18, 2, 6, P('ink.1'));
      img.rect(4, 10 + b, 8, 9 - b, P('indigo.2'));
      img.rect(4, 10 + b, 3, 4, P('indigo.3'));
      img.rect(4, 15, 8, 1, P('vermilion.2'));
      img.rect(3, 11 + b, 1, 6, P('skin.2')); img.rect(12, 11 + b, 1, 6, P('skin.1'));
      img.rect(5, 3 + b, 6, 7, P('skin.2'));
      img.rect(5, 3 + b, 3, 3, P('skin.3'));
      img.rect(4, 1 + b, 8, 3, P('hair.1')); img.rect(4, 4 + b, 1, 3, P('hair.1')); img.rect(11, 4 + b, 1, 4, P('hair.0'));
      img.rect(5, 1 + b, 3, 1, P('hair.2'));
      img.set(6, 6 + b, P('ink.0')); img.set(9, 6 + b, P('ink.0'));
      // coloured outline
      const out: [number, number][] = [];
      for (let y = 0; y < 24; y++) for (let x = 0; x < 16; x++) {
        if (img.get(x, y)) continue;
        if (img.get(x + 1, y) || img.get(x - 1, y) || img.get(x, y + 1) || img.get(x, y - 1)) out.push([x, y]);
      }
      for (const [x, y] of out) img.set(x, y, P('ink.1'));
      frames.push(img);
    }
    add('char.villager', frames, [8, 24], { shadow: 'blob' });
  }
  // ---- details
  {
    const img = new Img(16, 16);
    for (const [x, y, c] of [[3, 4, 'blossom.3'], [10, 3, 'straw.3'], [7, 10, 'blossom.4'], [13, 12, 'sky.2']] as [number, number, string][]) {
      img.set(x, y + 1, P('leaf.2')); img.set(x, y + 2, P('leaf.1'));
      img.set(x - 1, y, P(c)); img.set(x + 1, y, P(c)); img.set(x, y - 1, P(c)); img.set(x, y, P('straw.4'));
    }
    add('detail.flowers', [img], [8, 8]);
    const peb = new Img(16, 16);
    for (const [x, y] of [[4, 5], [11, 9], [7, 12]]) { peb.rect(x, y, 2, 2, P('stone.3')); peb.set(x, y, P('stone.4')); peb.set(x + 1, y + 1, P('stone.1')); }
    add('detail.pebbles', [peb], [8, 8]);
    const tuft = new Img(10, 9);
    for (const [x, h] of [[1, 5], [3, 8], [4, 6], [6, 7], [8, 4]]) for (let y = 0; y < h; y++) tuft.set(x, 8 - y, P(y > h - 3 ? 'grass.5' : y > 2 ? 'grass.4' : 'grass.2'));
    add('detail.tuft', [tuft], [5, 9], { seasonal: true, sway: 1.2 });
  }
  // ---- fx
  {
    const ff = new Img(3, 3);
    ff.set(1, 1, P('firefly.2')); ff.set(0, 1, P('firefly.0')); ff.set(2, 1, P('firefly.0')); ff.set(1, 0, P('firefly.0')); ff.set(1, 2, P('firefly.0'));
    add('fx.firefly', [ff], [1, 1]);
    const glow = new Img(16, 16);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const d = Math.hypot(x - 7.5, y - 7.5) / 8;
      if (d < 1) glow.set(x, y, P('white'), Math.round(Math.pow(1 - d, 2) * 255));
    }
    add('fx.glow', [glow], [8, 8]);
    const rain = new Img(1, 7);
    for (let y = 0; y < 7; y++) rain.set(0, y, P('mist.3'), 40 + y * 25);
    add('fx.rain', [rain], [0, 0]);
    const mote = new Img(2, 2); mote.rect(0, 0, 2, 2, P('white'));
    add('fx.mote', [mote], [1, 1]);
  }
  // ---- UI
  {
    const panel = new Img(24, 24);
    for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
      const e = Math.min(x, y, 23 - x, 23 - y);
      let i: number;
      if (e === 0) i = P('ink.0');
      else if (e < 3) i = x + y < 23 ? P('wood.2') : P('wood.1');
      else if (e === 3) i = P('wood.0');
      else i = hash(x, y, 8) > 0.82 ? P('paper.2') : hash(x, y, 9) > 0.9 ? P('paper.4') : P('paper.3');
      panel.set(x, y, i);
    }
    for (const [cx, cy] of [[0, 0], [20, 0], [0, 20], [20, 20]]) { panel.rect(cx, cy, 4, 4, P('straw.2')); panel.rect(cx + 1, cy + 1, 2, 2, P('straw.4')); }
    add('ui.panel', [panel], [0, 0], { slice: [6, 6, 6, 6] });
    const slot = new Img(18, 18);
    for (let y = 0; y < 18; y++) for (let x = 0; x < 18; x++) {
      const e = Math.min(x, y, 17 - x, 17 - y);
      slot.set(x, y, e === 0 ? P('wood.1') : e === 1 ? (x + y < 17 ? P('paper.1') : P('paper.4')) : P('paper.2'));
    }
    add('ui.slot', [slot], [0, 0], { slice: [3, 3, 3, 3] });
    const cup = new Img(16, 16);
    for (let y = 7; y < 14; y++) for (let x = 3; x < 12; x++) {
      const inC = Math.hypot((x - 7) / 4.6, (y - 7) / 6.5) < 1;
      if (inC) cup.set(x, y, x < 6 ? P('paper.4') : P('paper.3'));
    }
    cup.rect(3, 7, 9, 1, P('paper.1')); cup.rect(4, 10, 7, 1, P('indigo.3'));
    cup.set(12, 9, P('paper.2')); cup.set(13, 10, P('paper.2')); cup.set(12, 11, P('paper.2'));
    for (const [x, y] of [[6, 2], [7, 3], [6, 4], [9, 1], [10, 2], [9, 3], [9, 4]]) cup.set(x, y, P('mist.2'));
    cup.rect(4, 14, 7, 1, P('ink.1'));
    add('ui.icon.tea', [cup], [0, 0]);
  }
  // ---- tiny 3x5 font (white, tintable). frame order = FONT_CHARS
  {
    const frames: Img[] = [];
    for (const g of FONT_GLYPHS) {
      const img = new Img(4, 6);
      for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) if (g[y * 3 + x] === '#') img.set(x, y, 1);
      frames.push(img);
    }
    add('font.tiny', frames, [0, 0], { chars: FONT_CHARS });
  }
  return pack(sprites, palette);
}

export const FONT_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 .:&-!';
const FONT_GLYPHS = [
  '.#.#.#####.##.#',
  '##.#.###.#.###.',
  '.###..#..#...##',
  '##.#.##.##.###.',
  '####..##.#..###',
  '####..##.#..#..',
  '.###..#.##.#.##',
  '#.##.#####.##.#',
  '###.#..#..#.###',
  '..#..#..##.#.#.',
  '#.##.###.#.##.#',
  '#..#..#..#..###',
  '#.########.##.#',
  '##.#.##.##.##.#',
  '.#.#.##.##.#.#.',
  '##.#.###.#..#..',
  '.#.#.##.###..##',
  '##.#.###.#.##.#',
  '.###...#...###.',
  '###.#..#..#..#.',
  '#.##.##.##.####',
  '#.##.##.##.#.#.',
  '#.##.########.#',
  '#.##.#.#.#.##.#',
  '#.##.#.#..#..#.',
  '###..#.#.#..###',
  '####.##.##.####',
  '.#.##..#..#.###',
  '##...#.#.#..###',
  '##...#.#...###.',
  '#.##.####..#..#',
  '####..##...###.',
  '.###..####.####',
  '###..#.#..#..#.',
  '####.#####.####',
  '####.####..###.',
  '...............',
  '.............#.',
  '....#.....#....',
  '.#.#.#.#.#.#.##',
  '......###......',
  '.#..#..#.....#.',
];

function pack(src: BakedSprite[], palette: AtlasData['palette']): AtlasData {
  const PAGE = 512;
  const pages: { idx: Uint8Array; alpha: Uint8Array; w: number; h: number }[] = [];
  const sprites = new Map<string, Frame[]>();
  let page = -1, cx = 0, cy = 0, rowH = 0;
  const newPage = () => { pages.push({ w: PAGE, h: PAGE, idx: new Uint8Array(PAGE * PAGE), alpha: new Uint8Array(PAGE * PAGE) }); page++; cx = 0; cy = 0; rowH = 0; };
  newPage();
  const sorted = [...src].sort((a, b) => b.h - a.h);
  for (const s of sorted) {
    const frames: Frame[] = [];
    s.frames.forEach((img, fi) => {
      if (cx + img.w + 1 > PAGE) { cx = 0; cy += rowH + 1; rowH = 0; }
      if (cy + img.h + 1 > PAGE) newPage();
      const pg = pages[page];
      for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) {
        const i = img.idx[y * img.w + x];
        const d = (cy + y) * PAGE + cx + x;
        pg.idx[d] = i;
        pg.alpha[d] = i ? (img.alpha ? img.alpha[y * img.w + x] : 255) : 0;
      }
      frames.push({ sprite: s.id, index: fi, page, x: cx, y: cy, w: img.w, h: img.h, ax: s.anchor[0], ay: s.anchor[1], meta: s.meta });
      cx += img.w + 1;
      rowH = Math.max(rowH, img.h);
    });
    sprites.set(s.id, frames);
  }
  return { pages, sprites, anims: new Map(), palette };
}
