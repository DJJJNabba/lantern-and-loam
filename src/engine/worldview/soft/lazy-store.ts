/**
 * A lazily-baking ISpriteStore for Node tools (tools/map-preview.ts) and tests: sprites are baked on first use and
 * every frame becomes its own "page", so the software renderer and `deriveEdgeSprites` read pixels exactly like they
 * would from a packed atlas. Missing ids resolve to a magenta placeholder and are listed by `missing()`.
 */
import type { AnimDef, AtlasData, BakedSprite, Frame, IndexedImage, ISpriteStore, PaletteData, SpriteSource } from '@/core/art';

export const LAZY_MISSING = 'debug.missing';

export class LazySprites implements ISpriteStore {
  readonly atlas: AtlasData;
  private readonly miss = new Set<string>();
  private readonly failed = new Set<string>();
  private readonly placeholder: Frame;
  /** Diagnostics: sprites baked lazily and the ms spent in `bake()`. */
  bakeMs = 0;
  baked = 0;
  /** Every sprite this store baked from `sources` (tools persist them as a bake cache). */
  readonly bakedList: BakedSprite[] = [];

  /**
   * `base` = an already baked atlas (the prebaked `public/atlas` when its art hash is current): its sprites are served
   * as-is and only ids it lacks are baked from `sources` (tools/map-preview: no per-sprite baking at all).
   */
  constructor(private sources: ReadonlyMap<string, SpriteSource>, palette: PaletteData, private readonly onWarn: (m: string) => void = () => {}, base?: AtlasData) {
    this.atlas = base
      ? { pages: [...base.pages], sprites: new Map(base.sprites), anims: new Map(base.anims), palette: base.palette }
      : { pages: [], sprites: new Map(), anims: new Map(), palette };
    const ph: IndexedImage = { w: 12, h: 12, idx: new Uint8Array(144) };
    const mag = palette.names['debug.magenta'] ?? palette.names['vermilion.3'] ?? 2;
    for (let i = 0; i < 144; i++) ph.idx[i] = ((i % 12) >> 2) + ((i / 12) >> 2) & 1 ? mag : 2;
    this.placeholder = this.push(LAZY_MISSING, [ph], [6, 12], undefined)[0];
  }

  private push(id: string, frames: readonly IndexedImage[], anchor: readonly [number, number], meta: BakedSprite['meta']): Frame[] {
    const out: Frame[] = [];
    frames.forEach((img, index) => {
      const page = this.atlas.pages.length;
      this.atlas.pages.push(img);
      const f: Frame = { sprite: id, index, page, x: 0, y: 0, w: img.w, h: img.h, ax: anchor[0], ay: anchor[1] };
      if (meta) f.meta = meta;
      out.push(f);
    });
    this.atlas.sprites.set(id, out);
    return out;
  }

  /** Swap in (more) art sources: ids that were missing are tried again. */
  setSources(sources: ReadonlyMap<string, SpriteSource>): void { this.sources = sources; this.failed.clear(); this.miss.clear(); }

  /** Register baked sprites (same id replaces). */
  add(baked: readonly BakedSprite[]): AtlasData {
    for (const b of baked) {
      this.push(b.id, b.frames, b.anchor, b.meta);
      if (b.anims) this.atlas.anims.set(b.id, b.anims); else this.atlas.anims.delete(b.id);
      this.miss.delete(b.id);
    }
    return this.atlas;
  }

  private load(id: string): Frame[] | undefined {
    const have = this.atlas.sprites.get(id);
    if (have) return have;
    if (this.failed.has(id)) return undefined;
    const src = this.sources.get(id);
    if (!src) return undefined;
    try {
      const t0 = performance.now();
      const b = src.bake();
      this.bakeMs += performance.now() - t0; this.baked++;
      this.bakedList.push(b);
      if (!b.frames.length) throw new Error('no frames');
      this.add([b]);
      return this.atlas.sprites.get(id);
    } catch (e) {
      this.failed.add(id);
      this.onWarn(`SKIP sprite ${id}: ${(e as Error).message ?? e}`);
      return undefined;
    }
  }

  has(id: string): boolean { return !!this.load(id); }

  frame(id: string, index = 0, season?: string): Frame {
    const fr = (season ? this.load(`${id}@${season}`) : undefined) ?? this.load(id);
    if (!fr?.length) { this.miss.add(id); return this.placeholder; }
    return fr[index] ?? fr[((index % fr.length) + fr.length) % fr.length] ?? fr[0];
  }

  frames(id: string): readonly Frame[] {
    const fr = this.load(id);
    if (!fr) { this.miss.add(id); return [this.placeholder]; }
    return fr;
  }

  anim(id: string, anim: string): AnimDef | undefined {
    this.load(id);
    return this.atlas.anims.get(id)?.[anim];
  }

  animFrame(id: string, anim: string, t: number): Frame {
    const a = this.anim(id, anim);
    if (!a || !a.frames.length) return this.frame(id, 0);
    const n = a.frames.length, step = Math.floor(Math.max(0, t) * a.fps);
    return this.frame(id, a.frames[a.loop === false ? Math.min(n - 1, step) : step % n]);
  }

  missing(): string[] { return [...this.miss].filter((id) => id !== LAZY_MISSING).sort(); }

  /** Every sprite id the sources (and the base atlas) know (baked or not). */
  ids(): string[] { return [...new Set([...this.sources.keys(), ...this.atlas.sprites.keys()])]; }
}
