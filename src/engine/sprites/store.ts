/**
 * ISpriteStore implementation over a baked AtlasData. Missing ids resolve to the 'debug.missing' checker frame and are
 * recorded (once) for the validator.
 *
 * Runtime sprites (player avatars, co-op guests' looks) are added after boot with `add(baked)`: every runtime sprite is
 * re-packed into its own set of "dynamic" atlas pages appended after the boot pages, the atlas object is replaced, and
 * `onAtlas` (wired by the provider to `renderer.setAtlas`) is called. Adding an id that already exists replaces it.
 */
import type { AnimDef, AtlasData, BakedSprite, Frame, ISpriteStore } from '@/core/art';
import { MISSING_ID, bakeAtlas } from '@/art/kit/atlas';

export class SpriteStore implements ISpriteStore {
  private readonly miss = new Set<string>();
  private readonly placeholder: Frame;
  private current: AtlasData;
  private readonly base: AtlasData;
  private readonly dynamic = new Map<string, BakedSprite>();
  /** Called with the new atlas after add(); the provider sets this to renderer.setAtlas. */
  onAtlas?: (atlas: AtlasData) => void;

  constructor(atlas: AtlasData, private readonly onMissing?: (id: string) => void) {
    const ph = atlas.sprites.get(MISSING_ID)?.[0];
    if (!ph) throw new Error('sprite store: atlas has no placeholder frame');
    this.placeholder = ph;
    this.base = atlas;
    this.current = atlas;
  }

  get atlas(): AtlasData {
    return this.current;
  }

  /**
   * Register sprites after boot (re-packs all runtime sprites into appended pages, then calls onAtlas). Returns the
   * new atlas. Runtime sprites override boot sprites with the same id.
   */
  add(baked: readonly BakedSprite[]): AtlasData {
    if (!baked.length) return this.current;
    for (const b of baked) {
      if (b.id === MISSING_ID) continue;
      this.dynamic.set(b.id, b);
      this.miss.delete(b.id);
    }
    const dyn = bakeAtlas([...this.dynamic.values()], this.base.palette);
    const offset = this.base.pages.length;
    const sprites = new Map(this.base.sprites);
    const anims = new Map(this.base.anims);
    for (const [id, frames] of dyn.sprites) {
      if (id === MISSING_ID) continue;
      sprites.set(id, frames.map((f) => ({ ...f, page: f.page + offset })));
      const a = dyn.anims.get(id);
      if (a) anims.set(id, a); else anims.delete(id);
    }
    this.current = { pages: [...this.base.pages, ...dyn.pages], sprites, anims, palette: this.base.palette };
    this.onAtlas?.(this.current);
    return this.current;
  }

  /** Forget runtime sprites (e.g. a guest left); boot sprites with the same id become visible again. */
  remove(ids: readonly string[]): void {
    let changed = false;
    for (const id of ids) changed = this.dynamic.delete(id) || changed;
    if (!changed) return;
    if (!this.dynamic.size) { this.current = this.base; this.onAtlas?.(this.current); return; }
    const keep = [...this.dynamic.values()];
    this.dynamic.clear();
    this.add(keep);
  }

  has(id: string): boolean {
    return this.current.sprites.has(id);
  }

  private record(id: string): void {
    if (this.miss.has(id)) return;
    this.miss.add(id);
    this.onMissing?.(id);
  }

  private resolve(id: string, season?: string): Frame[] | undefined {
    if (season) {
      const v = this.current.sprites.get(`${id}@${season}`);
      if (v) return v;
    }
    return this.current.sprites.get(id);
  }

  frame(id: string, index = 0, season?: string): Frame {
    const fr = this.resolve(id, season);
    if (!fr || !fr.length) {
      this.record(id);
      return this.placeholder;
    }
    return fr[index] ?? fr[((index % fr.length) + fr.length) % fr.length] ?? fr[0];
  }

  frames(id: string): readonly Frame[] {
    const fr = this.current.sprites.get(id);
    if (!fr) {
      this.record(id);
      return [this.placeholder];
    }
    return fr;
  }

  anim(id: string, anim: string): AnimDef | undefined {
    return this.current.anims.get(id)?.[anim];
  }

  animFrame(id: string, anim: string, t: number): Frame {
    const a = this.anim(id, anim);
    if (!a || !a.frames.length) return this.frame(id, 0);
    const n = a.frames.length, step = Math.floor(Math.max(0, t) * a.fps);
    const k = a.loop === false ? Math.min(n - 1, step) : step % n;
    return this.frame(id, a.frames[k]);
  }

  missing(): string[] {
    return [...this.miss].sort();
  }
}
