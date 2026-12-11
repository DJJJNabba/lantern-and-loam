/**
 * Pure helpers that turn art contracts into GPU-ready byte arrays (unit tested, no GL).
 */
import type { AtlasData, IndexedImage, PaletteData } from '@/core/art';

export interface PaletteLut {
  /** 256 x rows RGBA8: RGB colour, A = emissive strength. */
  data: Uint8Array;
  rows: number;
  /** Row id -> row index. */
  index: Map<string, number>;
}

/** Build the palette lookup table. Row 0 is always the base palette (from `rows[0]` or `rgba`/`emissive`). */
export function buildPaletteLut(p: PaletteData | undefined): PaletteLut {
  const rows = p?.rows?.length ? p.rows : [];
  const n = Math.max(1, rows.length);
  const data = new Uint8Array(256 * 4 * n);
  const index = new Map<string, number>();
  if (rows.length === 0) {
    writeRow(data, 0, p?.rgba, p?.emissive);
    index.set('base', 0);
  } else {
    rows.forEach((r, i) => {
      writeRow(data, i, r.rgba?.length ? r.rgba : p?.rgba, r.emissive?.length ? r.emissive : p?.emissive);
      if (!index.has(r.id)) index.set(r.id, i);
    });
    if (!index.has('base')) index.set('base', 0);
  }
  // Index 0 is transparent and reserved; guarantee PAL_WHITE (1) is usable as a tint mask even with a broken palette.
  return { data, rows: n, index };
}

function writeRow(out: Uint8Array, row: number, rgba: Uint8Array | undefined, emissive: Uint8Array | undefined): void {
  const o = row * 1024;
  for (let i = 0; i < 256; i++) {
    const s = i * 4;
    if (rgba && s + 3 < rgba.length) {
      out[o + s] = rgba[s]; out[o + s + 1] = rgba[s + 1]; out[o + s + 2] = rgba[s + 2];
    } else if (i === 1) {
      out[o + s] = 255; out[o + s + 1] = 255; out[o + s + 2] = 255;
    } else if (i === 2) {
      out[o + s] = 26; out[o + s + 1] = 20; out[o + s + 2] = 35;
    } else {
      // Unknown index: loud magenta so missing colours are visible but never crash.
      out[o + s] = 255; out[o + s + 1] = 0; out[o + s + 2] = 255;
    }
    out[o + s + 3] = emissive && i < emissive.length ? emissive[i] : 0;
  }
}

/** Built-in renderer layer appended after the atlas pages: a white block (rects) and a placeholder checker. */
export const BUILTIN = {
  white: { x: 0, y: 0, w: 4, h: 4 },
  checker: { x: 8, y: 0, w: 16, h: 16 },
  minSize: 32,
} as const;

export interface AtlasLayers {
  /** Common layer size (the largest page, at least BUILTIN.minSize). */
  w: number;
  h: number;
  /** Texture-array layers actually allocated (small pages share layers). */
  layers: number;
  /** RG8 data for all layers: R = palette index, G = alpha. Length w*h*2*layers. */
  data: Uint8Array;
  /** Virtual page index of the built-in frames (white block, placeholder) = pages.length. */
  builtinLayer: number;
  /** Per virtual page (atlas pages, then the built-in block): [layer, x, y] in the texture array. */
  map: Int32Array;
  /** Bytes the texture array occupies (w*h*2*layers). */
  bytes: number;
}

/** Empty texels kept between pages packed into one layer (outline / shadow-blur / ripple reads reach 3 px out). */
export const PAGE_GAP = 4;

/**
 * Convert indexed pages to RG8 texture-array data. Every layer has the size of the largest page, but pages that
 * leave room (the short last boot page, runtime player-sprite pages, the built-in block) are shelf-packed into shared
 * layers instead of each being padded to a full layer: a typical boot atlas of 2048x2036 + 2048x2048 + 2048x536 +
 * built-in goes from 4 x 8 MB to 3 x 8 MB, and every runtime page added later costs ~0 instead of 8 MB.
 */
/** Where every page goes (no texel data): shared by the CPU fill below and the renderer's GPU repack. */
export type AtlasPlan = Omit<AtlasLayers, 'data'>;

export function planAtlasLayers(atlas: Pick<AtlasData, 'pages'> | undefined, maxSize = 8192): AtlasPlan {
  const pages: IndexedImage[] = atlas?.pages ?? [];
  let w: number = BUILTIN.minSize, h: number = BUILTIN.minSize;
  for (const p of pages) { w = Math.max(w, p.w); h = Math.max(h, p.h); }
  w = Math.min(w, maxSize); h = Math.min(h, maxSize);
  const bw = BUILTIN.checker.x + BUILTIN.checker.w, bh = Math.max(BUILTIN.white.h, BUILTIN.checker.h);
  const n = pages.length + 1;
  const map = new Int32Array(n * 3);
  // shelf packing, tallest first (stable): a full-size page simply fills a layer of its own
  const order = Array.from({ length: n }, (_, i) => i);
  const dims = (i: number): [number, number] => (i < pages.length ? [Math.min(pages[i]!.w, w), Math.min(pages[i]!.h, h)] : [bw, bh]);
  order.sort((a, b) => dims(b)[1] - dims(a)[1] || a - b);
  interface Shelf { y: number; h: number; x: number }
  const layers: { shelves: Shelf[]; nextY: number }[] = [];
  for (const i of order) {
    const [pw, ph] = dims(i);
    const rw = pw + PAGE_GAP, rh = ph + PAGE_GAP;
    let placed = false;
    for (let li = 0; li < layers.length && !placed; li++) {
      const L = layers[li]!;
      for (const sh of L.shelves) {
        if (rh <= sh.h && sh.x + pw <= w) { map[i * 3] = li; map[i * 3 + 1] = sh.x; map[i * 3 + 2] = sh.y; sh.x += rw; placed = true; break; }
      }
      if (!placed && L.nextY + ph <= h) {
        L.shelves.push({ y: L.nextY, h: rh, x: rw });
        map[i * 3] = li; map[i * 3 + 1] = 0; map[i * 3 + 2] = L.nextY;
        L.nextY += rh;
        placed = true;
      }
    }
    if (!placed) {
      const li = layers.length;
      layers.push({ shelves: [{ y: 0, h: rh, x: rw }], nextY: rh });
      map[i * 3] = li; map[i * 3 + 1] = 0; map[i * 3 + 2] = 0;
    }
  }
  const count = Math.max(1, layers.length);
  return { w, h, layers: count, builtinLayer: pages.length, map, bytes: w * h * 2 * count };
}

/** The built-in block (white + placeholder checker) as RG8 texels, `w` x `h`. */
export function builtinBlock(): { w: number; h: number; data: Uint8Array } {
  const w = BUILTIN.checker.x + BUILTIN.checker.w, h = Math.max(BUILTIN.white.h, BUILTIN.checker.h);
  const data = new Uint8Array(w * h * 2);
  const put = (x: number, y: number, idx: number) => { const d = (y * w + x) * 2; data[d] = idx; data[d + 1] = idx ? 255 : 0; };
  for (let y = 0; y < BUILTIN.white.h; y++) for (let x = 0; x < BUILTIN.white.w; x++) put(BUILTIN.white.x + x, BUILTIN.white.y + y, 1);
  for (let y = 0; y < BUILTIN.checker.h; y++) for (let x = 0; x < BUILTIN.checker.w; x++) {
    const edge = x === 0 || y === 0 || x === BUILTIN.checker.w - 1 || y === BUILTIN.checker.h - 1;
    put(BUILTIN.checker.x + x, BUILTIN.checker.y + y, edge || ((x >> 2) + (y >> 2)) % 2 === 0 ? 2 : 1);
  }
  return { w, h, data };
}

/** Plan + RG8 texel data on the CPU (tests, and the renderer's fallback when the GPU repack is unavailable). */
export function buildAtlasLayers(atlas: Pick<AtlasData, 'pages'> | undefined, maxSize = 8192): AtlasLayers {
  const plan = planAtlasLayers(atlas, maxSize);
  const pages: IndexedImage[] = atlas?.pages ?? [];
  const { w, h, layers: count, map } = plan;
  const data = new Uint8Array(w * h * 2 * count);
  // Hot at boot (4 pages x 4 M texels): one 16-bit store per texel (R = index, G = alpha) on little-endian hosts.
  const le = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;
  const data16 = le ? new Uint16Array(data.buffer, data.byteOffset, data.byteLength >> 1) : null;
  pages.forEach((p, pi) => {
    const base = map[pi * 3]! * w * h * 2, ox = map[pi * 3 + 1]!, oy = map[pi * 3 + 2]!;
    const pw = Math.min(p.w, w - ox), ph = Math.min(p.h, h - oy);
    const src = p.idx, alpha = p.alpha, sw = p.w, n = src.length;
    for (let y = 0; y < ph; y++) {
      const srow = y * sw, drow = base + ((y + oy) * w + ox) * 2;
      if (data16) {
        let d = drow >> 1;
        if (alpha) for (let x = 0; x < pw; x++, d++) { const si = srow + x; const idx = si < n ? src[si]! : 0; data16[d] = idx === 0 ? 0 : idx | (alpha[si]! << 8); }
        else for (let x = 0; x < pw; x++, d++) { const si = srow + x; const idx = si < n ? src[si]! : 0; data16[d] = idx === 0 ? 0 : idx | 0xff00; }
        continue;
      }
      for (let x = 0; x < pw; x++) {
        const si = srow + x;
        const idx = si < n ? src[si]! : 0;
        const d = drow + x * 2;
        data[d] = idx; data[d + 1] = idx === 0 ? 0 : alpha ? alpha[si]! : 255;
      }
    }
  });
  // Built-in block (white + placeholder checker).
  const bl = pages.length, base = map[bl * 3]! * w * h * 2, bx = map[bl * 3 + 1]!, by = map[bl * 3 + 2]!;
  const blk = builtinBlock();
  for (let y = 0; y < blk.h; y++) data.set(blk.data.subarray(y * blk.w * 2, (y + 1) * blk.w * 2), base + ((y + by) * w + bx) * 2);
  return { ...plan, data, bytes: data.byteLength };
}
