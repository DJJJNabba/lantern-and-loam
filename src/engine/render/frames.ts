/**
 * Sprite/frame and palette-row resolution against the uploaded atlas. Never throws: unknown sprites resolve to a
 * visible placeholder frame (built-in checker) and are remembered in `missing`.
 */
import type { AtlasData, Frame } from '@/core/art';
import { BUILTIN } from './palette-lut';

export class FrameResolver {
  atlas: AtlasData | null = null;
  palIndex = new Map<string, number>();
  palRows = 1;
  builtinLayer = 0;
  readonly missing = new Set<string>();
  /** Placeholder (bottom-centre anchored) and white block frames in the built-in layer. */
  placeholder: Frame;
  white: Frame;
  private season = '';
  private seasonal = new Map<string, readonly Frame[]>();

  constructor() {
    this.placeholder = this.mkPlaceholder();
    this.white = this.mkWhite();
  }

  setAtlas(atlas: AtlasData | null, palIndex: Map<string, number>, palRows: number, builtinLayer: number): void {
    this.atlas = atlas;
    this.palIndex = palIndex;
    this.palRows = palRows;
    this.builtinLayer = builtinLayer;
    this.placeholder = this.mkPlaceholder();
    this.white = this.mkWhite();
    this.seasonal.clear();
    this.missing.clear();
  }

  /** Season name from a row id like 'season.winter' (used to find '<id>@winter' variants). */
  setSeasonRow(row: string): void {
    const s = row.startsWith('season.') ? row.slice(7) : row;
    if (s !== this.season) { this.season = s; this.seasonal.clear(); }
  }

  palRow(id: string | number | undefined): number {
    if (id === undefined) return 0;
    if (typeof id === 'number') return id >= 0 && id < this.palRows ? id | 0 : 0;
    return this.palIndex.get(id) ?? 0;
  }

  frames(id: string): readonly Frame[] | undefined {
    const a = this.atlas;
    if (!a) return undefined;
    const base = a.sprites.get(id);
    if (!base || base.length === 0) return undefined;
    if (!this.season || !base[0].meta?.seasonal) return base;
    let v = this.seasonal.get(id);
    if (!v) {
      const alt = a.sprites.get(`${id}@${this.season}`);
      v = alt && alt.length ? alt : base;
      this.seasonal.set(id, v);
    }
    return v;
  }

  resolve(sprite: string | Frame | null | undefined, index = 0): Frame {
    if (sprite && typeof sprite === 'object') return sprite;
    if (typeof sprite !== 'string') return this.placeholder;
    const fr = this.frames(sprite);
    if (!fr) {
      if (!this.missing.has(sprite)) this.missing.add(sprite);
      return this.placeholder;
    }
    const i = index | 0;
    return fr[i >= 0 && i < fr.length ? i : 0];
  }

  private mkPlaceholder(): Frame {
    const c = BUILTIN.checker;
    return { sprite: '__placeholder', index: 0, page: this.builtinLayer, x: c.x, y: c.y, w: c.w, h: c.h, ax: c.w / 2, ay: c.h };
  }

  private mkWhite(): Frame {
    const c = BUILTIN.white;
    return { sprite: '__white', index: 0, page: this.builtinLayer, x: c.x, y: c.y, w: c.w, h: c.h, ax: 0, ay: 0 };
  }
}
