/**
 * Prebaked atlas format (pure, Node + browser). An AtlasData becomes
 *   - a JSON manifest: sprites (frame rects, anchors, meta, anims), page list, palette + rows (typed arrays base64),
 *     the art content hash and the art module list;
 *   - one binary file per page: 16-byte header ('LLP1', w, h, flags; little-endian u32) + zlib(deflate) of
 *     `idx` (w*h bytes) followed, when flags&1, by `alpha XOR (idx ? 255 : 0)` (w*h bytes, almost all zero).
 * `toManifest` / `fromManifest` round-trip exactly (same frames, order, anims, meta, palette) - see atlas-format.test.ts.
 */
import type { AnimDef, AtlasData, Frame, IndexedImage, PaletteData, SpriteMeta } from '@/core/art';

/** Bump when the manifest or page layout changes (it is mixed into the art hash, so old atlases are rejected). */
export const ATLAS_FORMAT = 1;
export const PAGE_MAGIC = 0x3150_4c4c; // 'LLP1' little-endian

export interface ManifestPage { file: string; w: number; h: number; alpha: boolean; bytes: number }

/** Full per-frame record, used only when a sprite's frames do not share size/anchor/meta. */
export interface ManifestFrame { page: number; x: number; y: number; w: number; h: number; ax: number; ay: number; meta?: SpriteMeta }

export interface ManifestSprite {
  id: string;
  w: number; h: number; ax: number; ay: number;
  /** Flattened [page, x, y] per frame. */
  f: number[];
  meta?: SpriteMeta;
  anims?: Record<string, AnimDef>;
  /** Present instead of w/h/ax/ay/f/meta sharing when frames differ (never produced by bakeAtlas). */
  frames?: ManifestFrame[];
}

export interface SerialPalette {
  size: number; rgba: string; emissive: string; names: Record<string, number>;
  rows: { id: string; rgba: string; emissive: string }[];
}

export interface AtlasManifest {
  format: number;
  /** Content hash of the art inputs (src/engine/sprites/art-sources.ts) the atlas was baked from. */
  hash: string;
  /** Sorted art module paths ('/src/art/.../x.art.ts') - the production sanity check. */
  modules: string[];
  created: string;
  pages: ManifestPage[];
  sprites: ManifestSprite[];
  /** Anims of ids that have no frames entry (should not happen; kept for exactness). */
  orphanAnims?: Record<string, Record<string, AnimDef>>;
  palette: SerialPalette;
  stats?: Record<string, number | string>;
}

// ------------------------------------------------------------------ base64 (no Buffer: works in browsers + Node)

export function toB64(u8: Uint8Array): string {
  let s = '';
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000));
  return btoa(s);
}
export function fromB64(b64: string): Uint8Array {
  const s = atob(b64), out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

export function serialPalette(p: PaletteData): SerialPalette {
  return { size: p.size, rgba: toB64(p.rgba), emissive: toB64(p.emissive), names: { ...p.names },
    rows: p.rows.map((r) => ({ id: r.id, rgba: toB64(r.rgba), emissive: toB64(r.emissive) })) };
}
export function parsePalette(s: SerialPalette): PaletteData {
  return { size: s.size, rgba: fromB64(s.rgba), emissive: fromB64(s.emissive), names: { ...s.names },
    rows: s.rows.map((r) => ({ id: r.id, rgba: fromB64(r.rgba), emissive: fromB64(r.emissive) })) };
}

// ------------------------------------------------------------------ manifest

export interface ManifestInfo { hash: string; modules: readonly string[]; pageFile?: (i: number) => string; stats?: AtlasManifest['stats'] }

/** Describe an atlas (pages are written separately with `encodePage`). */
export function toManifest(atlas: AtlasData, info: ManifestInfo): AtlasManifest {
  const pageFile = info.pageFile ?? ((i: number) => `p${i}.bin`);
  const sprites: ManifestSprite[] = [];
  for (const [id, frames] of atlas.sprites) {
    const f0 = frames[0];
    const shared = !!f0 && frames.every((f, i) => f.index === i && f.sprite === id && f.w === f0.w && f.h === f0.h && f.ax === f0.ax && f.ay === f0.ay && f.meta === f0.meta);
    const e: ManifestSprite = shared
      ? { id, w: f0.w, h: f0.h, ax: f0.ax, ay: f0.ay, f: frames.flatMap((f) => [f.page, f.x, f.y]) }
      : { id, w: 0, h: 0, ax: 0, ay: 0, f: [], frames: frames.map((f) => ({ page: f.page, x: f.x, y: f.y, w: f.w, h: f.h, ax: f.ax, ay: f.ay, ...(f.meta ? { meta: f.meta } : {}) })) };
    if (shared && f0.meta) e.meta = f0.meta;
    const a = atlas.anims.get(id);
    if (a) e.anims = a;
    sprites.push(e);
  }
  let orphanAnims: AtlasManifest['orphanAnims'];
  for (const [id, a] of atlas.anims) if (!atlas.sprites.has(id)) (orphanAnims ??= {})[id] = a;
  return {
    format: ATLAS_FORMAT, hash: info.hash, modules: [...info.modules], created: new Date().toISOString(),
    pages: atlas.pages.map((p, i) => ({ file: pageFile(i), w: p.w, h: p.h, alpha: !!p.alpha, bytes: 0 })),
    sprites, ...(orphanAnims ? { orphanAnims } : {}), palette: serialPalette(atlas.palette), ...(info.stats ? { stats: info.stats } : {}),
  };
}

/** Rebuild an AtlasData from a manifest and its decoded pages (same order as `manifest.pages`). */
export function fromManifest(m: AtlasManifest, pages: IndexedImage[]): AtlasData {
  if (m.format !== ATLAS_FORMAT) throw new Error(`atlas format ${m.format} != ${ATLAS_FORMAT}`);
  if (pages.length !== m.pages.length) throw new Error('atlas page count mismatch');
  const sprites = new Map<string, Frame[]>();
  const anims = new Map<string, Record<string, AnimDef>>();
  for (const s of m.sprites) {
    let frames: Frame[];
    if (s.frames) {
      frames = s.frames.map((f, index) => {
        const fr: Frame = { sprite: s.id, index, page: f.page, x: f.x, y: f.y, w: f.w, h: f.h, ax: f.ax, ay: f.ay };
        if (f.meta) fr.meta = f.meta;
        return fr;
      });
    } else {
      frames = new Array(s.f.length / 3);
      for (let i = 0, k = 0; k < s.f.length; i++, k += 3) {
        const fr: Frame = { sprite: s.id, index: i, page: s.f[k], x: s.f[k + 1], y: s.f[k + 2], w: s.w, h: s.h, ax: s.ax, ay: s.ay };
        if (s.meta) fr.meta = s.meta; // one shared meta object per sprite, like bakeAtlas
        frames[i] = fr;
      }
    }
    sprites.set(s.id, frames);
    if (s.anims) anims.set(s.id, s.anims);
  }
  if (m.orphanAnims) for (const [id, a] of Object.entries(m.orphanAnims)) anims.set(id, a);
  return { pages, sprites, anims, palette: parsePalette(m.palette) };
}

// ------------------------------------------------------------------ pages

export type Codec = (data: Uint8Array) => Uint8Array | Promise<Uint8Array>;

/** Page -> header + zlib payload. `deflate` must produce zlib format (Node: zlib.deflateSync). */
export async function encodePage(img: IndexedImage, deflate: Codec): Promise<Uint8Array> {
  const n = img.w * img.h;
  const raw = new Uint8Array(img.alpha ? n * 2 : n);
  raw.set(img.idx.subarray(0, n));
  if (img.alpha) for (let i = 0; i < n; i++) raw[n + i] = img.alpha[i] ^ (img.idx[i] ? 255 : 0);
  const z = await deflate(raw);
  const out = new Uint8Array(16 + z.length);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, PAGE_MAGIC, true); dv.setUint32(4, img.w, true); dv.setUint32(8, img.h, true); dv.setUint32(12, img.alpha ? 1 : 0, true);
  out.set(z, 16);
  return out;
}

/** Inverse of encodePage. `inflate` must accept zlib format (browser: DecompressionStream('deflate')). */
export async function decodePage(bytes: Uint8Array, inflate: Codec): Promise<IndexedImage> {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.byteLength < 16 || dv.getUint32(0, true) !== PAGE_MAGIC) throw new Error('not an atlas page');
  const w = dv.getUint32(4, true), h = dv.getUint32(8, true), hasAlpha = (dv.getUint32(12, true) & 1) === 1, n = w * h;
  const raw = await inflate(bytes.subarray(16));
  if (raw.length !== (hasAlpha ? 2 * n : n)) throw new Error(`atlas page size mismatch (${raw.length})`);
  const img: IndexedImage = { w, h, idx: raw.subarray(0, n) };
  if (hasAlpha) {
    const alpha = raw.subarray(n, 2 * n);
    for (let i = 0; i < n; i++) alpha[i] ^= raw[i] ? 255 : 0;
    img.alpha = alpha;
  }
  return img;
}

/** Browser zlib inflate via DecompressionStream (null when unsupported). */
export function streamInflate(): Codec | null {
  const DS = (globalThis as { DecompressionStream?: new (f: string) => TransformStream<Uint8Array, Uint8Array> }).DecompressionStream;
  if (!DS) return null;
  return async (data) => {
    const stream = new Blob([data as BlobPart]).stream().pipeThrough(new DS('deflate'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  };
}
