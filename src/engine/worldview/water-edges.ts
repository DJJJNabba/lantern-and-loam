/**
 * Water shore frames (the terrain artist's "request 1"). Water sets are dual-layout sheets whose edge frames
 * (`variant * 16 + mask`, mask 1..14) carry the bank lip, dark waterline and foam over the land. The open-water body
 * in those frames is opaque art, which would hide the renderer's animated water shader near every shore, so the view
 * registers an edge-only copy (`wv.edge.<setId>`) with the body colour cleared: drawn on the ground layer over the
 * land, the shader water keeps rippling right up to the art's foam line. Pure (no DOM); shared with the preview tool.
 */
import type { AtlasData, BakedSprite, Frame, IndexedImage } from '@/core/art';
import { edgeSpriteId } from './terrain-art';

/** Copy one atlas frame out of its page. */
export function frameImage(atlas: AtlasData, f: Frame): IndexedImage | null {
  const page = atlas.pages[f.page];
  if (!page) return null;
  const idx = new Uint8Array(f.w * f.h);
  const alpha = page.alpha ? new Uint8Array(f.w * f.h) : undefined;
  for (let y = 0; y < f.h; y++) {
    const so = (f.y + y) * page.w + f.x, d = y * f.w;
    idx.set(page.idx.subarray(so, so + f.w), d);
    if (alpha && page.alpha) alpha.set(page.alpha.subarray(so, so + f.w), d);
  }
  return alpha ? { w: f.w, h: f.h, idx, alpha } : { w: f.w, h: f.h, idx };
}

/** Most frequent non-transparent palette index of an image (the open-water body colour of a full water frame). */
export function bodyIndex(img: IndexedImage): number {
  const n = new Uint32Array(256);
  for (let i = 0; i < img.idx.length; i++) n[img.idx[i]]++;
  let best = 0, bn = 0;
  for (let v = 1; v < 256; v++) if (n[v] > bn) { bn = n[v]; best = v; }
  return best;
}

/**
 * Edge-only copy of a water set: for every variant, pixels equal to that variant's body colour (most common index of
 * its full frame `v * 16 + 15`) are cleared in all its frames. Frame layout and size are unchanged.
 */
export function deriveEdgeSprite(setId: string, frames: readonly IndexedImage[]): BakedSprite | null {
  if (frames.length < 16) return null;
  const w = frames[0].w, h = frames[0].h;
  const out: IndexedImage[] = [];
  for (let i = 0; i < frames.length; i++) {
    const v = Math.floor(i / 16);
    const full = frames[Math.min(frames.length - 1, v * 16 + 15)];
    const body = bodyIndex(full);
    const src = frames[i];
    const idx = new Uint8Array(src.idx);
    const alpha = src.alpha ? new Uint8Array(src.alpha) : undefined;
    for (let p = 0; p < idx.length; p++) if (idx[p] === body) { idx[p] = 0; if (alpha) alpha[p] = 0; }
    out.push(alpha ? { w, h, idx, alpha } : { w, h, idx });
  }
  return { id: edgeSpriteId(setId), w, h, anchor: [0, 0], frames: out, meta: { derived: 'water-edge' } };
}

/** Build the edge-only sprites for the given water sets from an atlas (skips sets already derived or missing). */
export function deriveEdgeSprites(atlas: AtlasData, setIds: Iterable<string>): BakedSprite[] {
  const out: BakedSprite[] = [];
  for (const id of setIds) {
    if (atlas.sprites.has(edgeSpriteId(id))) continue;
    const fr = atlas.sprites.get(id);
    if (!fr || fr.length < 16) continue;
    const imgs: IndexedImage[] = [];
    for (const f of fr) { const im = frameImage(atlas, f); if (!im) break; imgs.push(im); }
    if (imgs.length !== fr.length) continue;
    const b = deriveEdgeSprite(id, imgs);
    if (b) out.push(b);
  }
  return out;
}
