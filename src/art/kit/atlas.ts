/**
 * Atlas baker: packs BakedSprite frames into indexed pages (<= 2048 x 2048, 1 px transparent padding) -> AtlasData.
 * Identical frames are stored once. A 'debug.missing' placeholder sprite is always included.
 */
import type { AnimDef, AtlasData, BakedSprite, Frame, IndexedImage, PaletteData } from '@/core/art';
import { pal } from '../palette';

export const MISSING_ID = 'debug.missing';
export const MAX_PAGE = 2048;

/** 16x16 magenta / ink checker, the placeholder for unknown sprite ids. */
export function missingSprite(): BakedSprite {
  const idx = new Uint8Array(256), m = pal('debug.0'), k = pal('ink.0');
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) idx[y * 16 + x] = ((x >> 2) + (y >> 2)) & 1 ? k : m;
  return { id: MISSING_ID, w: 16, h: 16, anchor: [8, 16], frames: [{ w: 16, h: 16, idx }] };
}

function hashImg(img: IndexedImage): string {
  let h = 2166136261;
  for (let i = 0; i < img.idx.length; i++) h = Math.imul(h ^ img.idx[i], 16777619);
  if (img.alpha) for (let i = 0; i < img.alpha.length; i++) h = Math.imul(h ^ img.alpha[i], 16777619);
  return `${img.w}x${img.h}:${h >>> 0}`;
}
const sameImg = (a: IndexedImage, b: IndexedImage): boolean => {
  if (a.w !== b.w || a.h !== b.h) return false;
  for (let i = 0; i < a.idx.length; i++) if (a.idx[i] !== b.idx[i]) return false;
  if (!!a.alpha !== !!b.alpha) return false;
  if (a.alpha && b.alpha) for (let i = 0; i < a.alpha.length; i++) if (a.alpha[i] !== b.alpha[i]) return false;
  return true;
};

interface Slot { page: number; x: number; y: number }

export interface BakeAtlasOpts {
  /** Max page side (default 2048). */
  maxPage?: number;
  /** Called for sprites that are skipped (duplicate id, too large). */
  onWarn?: (msg: string) => void;
}

/** Pack sprites into an atlas. Later sprites with a duplicate id are skipped (first wins) with a warning. */
export function bakeAtlas(sprites: readonly BakedSprite[], palette: PaletteData, o: BakeAtlasOpts = {}): AtlasData {
  const maxPage = o.maxPage ?? MAX_PAGE, PAD = 1;
  const list: BakedSprite[] = [];
  const seen = new Set<string>();
  for (const s of [missingSprite(), ...sprites]) {
    if (seen.has(s.id)) { o.onWarn?.(`atlas: duplicate sprite id '${s.id}' skipped`); continue; }
    if (s.w + 2 * PAD > maxPage || s.h + 2 * PAD > maxPage) { o.onWarn?.(`atlas: sprite '${s.id}' (${s.w}x${s.h}) too large`); continue; }
    seen.add(s.id);
    list.push(s);
  }
  // unique images
  const uniq: IndexedImage[] = [];
  const byHash = new Map<string, number[]>();
  const ref = new Map<IndexedImage, number>();
  for (const s of list)
    for (const f of s.frames) {
      const h = hashImg(f);
      const cands = byHash.get(h) ?? [];
      let id = cands.find((u) => sameImg(uniq[u], f));
      if (id === undefined) {
        id = uniq.length;
        uniq.push(f);
        cands.push(id);
        byHash.set(h, cands);
      }
      ref.set(f, id);
    }
  // page width: roughly square, power of two, within limits
  let area = 0;
  for (const u of uniq) area += (u.w + 2 * PAD) * (u.h + 2 * PAD);
  const widest = Math.max(...uniq.map((u) => u.w + 2 * PAD));
  let pw = 256;
  while (pw < maxPage && (pw * pw < area * 1.25 || pw < widest)) pw *= 2;
  pw = Math.min(pw, maxPage);
  // shelf packing, tallest first
  const order = uniq.map((_, i) => i).sort((a, b) => uniq[b].h - uniq[a].h || uniq[b].w - uniq[a].w);
  const slots: Slot[] = new Array(uniq.length);
  const pageH: number[] = [];
  let page = 0, x = 0, y = 0, shelf = 0;
  for (const i of order) {
    const w = uniq[i].w + 2 * PAD, h = uniq[i].h + 2 * PAD;
    if (x + w > pw) { x = 0; y += shelf; shelf = 0; }
    if (y + h > maxPage) { pageH[page] = y; page++; x = 0; y = 0; shelf = 0; }
    slots[i] = { page, x: x + PAD, y: y + PAD };
    x += w;
    shelf = Math.max(shelf, h);
    pageH[page] = Math.max(pageH[page] ?? 0, y + shelf);
  }
  const pages: IndexedImage[] = pageH.map((h) => {
    const ph = Math.min(maxPage, Math.max(4, Math.ceil(h / 4) * 4));
    return { w: pw, h: ph, idx: new Uint8Array(pw * ph) };
  });
  const needAlpha = new Set<number>();
  uniq.forEach((u, i) => { if (u.alpha) needAlpha.add(slots[i].page); });
  for (const p of needAlpha) pages[p].alpha = new Uint8Array(pages[p].w * pages[p].h);
  uniq.forEach((u, i) => {
    const s = slots[i], pg = pages[s.page];
    for (let yy = 0; yy < u.h; yy++) {
      pg.idx.set(u.idx.subarray(yy * u.w, (yy + 1) * u.w), (s.y + yy) * pg.w + s.x);
      if (pg.alpha) {
        for (let xx = 0; xx < u.w; xx++) {
          const v = u.idx[yy * u.w + xx];
          pg.alpha[(s.y + yy) * pg.w + s.x + xx] = u.alpha ? u.alpha[yy * u.w + xx] : v ? 255 : 0;
        }
      }
    }
  });
  const spritesMap = new Map<string, Frame[]>();
  const anims = new Map<string, Record<string, AnimDef>>();
  for (const s of list) {
    spritesMap.set(s.id, s.frames.map((f, index) => {
      const sl = slots[ref.get(f)!];
      const fr: Frame = { sprite: s.id, index, page: sl.page, x: sl.x, y: sl.y, w: s.w, h: s.h, ax: s.anchor[0], ay: s.anchor[1] };
      if (s.meta) fr.meta = s.meta;
      return fr;
    }));
    if (s.anims) anims.set(s.id, s.anims);
  }
  return { pages, sprites: spritesMap, anims, palette };
}
