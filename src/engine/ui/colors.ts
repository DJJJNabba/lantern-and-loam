/**
 * Palette colour names -> RGBA for UI drawing. Reads the baked palette (game.sprites.atlas.palette) when available,
 * else the font module's built-in ART_BIBLE table, else a visible magenta. Results are cached (no per-frame garbage).
 */
import type { PaletteData } from '@/core/art';
import type { RGBA } from '@/core/types';
import { builtinColor } from '@/engine/ui/font';

const MAGENTA: RGBA = [1, 0, 1, 1];

export class ColorTable {
  private readonly cache = new Map<string, RGBA>();
  private palette: PaletteData | null = null;

  constructor(private readonly paletteSource: () => PaletteData | null | undefined = () => null) {}

  /** Resolve a name ('ink.0', 'amber.2', alias 'red', '#rrggbb'); undefined when unknown. */
  find(name: string): RGBA | undefined {
    const hit = this.cache.get(name);
    if (hit) return hit;
    const pal = this.currentPalette();
    let v: RGBA | undefined;
    if (pal && !name.startsWith('#')) {
      const idx = pal.names[name];
      if (idx !== undefined && idx * 4 + 3 < pal.rgba.length) {
        const o = idx * 4;
        v = [pal.rgba[o] / 255, pal.rgba[o + 1] / 255, pal.rgba[o + 2] / 255, 1];
      }
    }
    if (!v) v = builtinColor(name);
    if (v) this.cache.set(name, v);
    return v;
  }

  get(name: string): RGBA { return this.find(name) ?? MAGENTA; }

  /** Same colour with a different alpha (cached per name+alpha step). */
  alpha(name: string, a: number): RGBA {
    const step = Math.round(Math.max(0, Math.min(1, a)) * 64);
    let steps = this.alphaCache.get(name);
    if (!steps) { steps = new Array<RGBA | undefined>(65); this.alphaCache.set(name, steps); }
    let v = steps[step];
    if (!v) {
      const c = this.get(name);
      v = [c[0], c[1], c[2], c[3] * (step / 64)];
      steps[step] = v;
    }
    return v;
  }

  private readonly alphaCache = new Map<string, (RGBA | undefined)[]>();

  private currentPalette(): PaletteData | null {
    if (this.palette) return this.palette;
    try {
      const p = this.paletteSource();
      if (p) { this.palette = p; this.cache.clear(); this.alphaCache.clear(); }
      return p ?? null;
    } catch { return null; }
  }
}
