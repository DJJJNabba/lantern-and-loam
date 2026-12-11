/**
 * Font registry: font id -> metrics + sprite id. Fonts are read from baked `font.<id>` sprites (meta.font).
 * Until the atlas is baked, the registry falls back to baking the built-in sources in src/art/fonts directly
 * (cheap, pure), so layout and measuring work from the first frame; drawing then uses the sprite id as usual.
 */
import type { BakedSprite, SpriteSource } from '@/core/art';
import type { Font, FontGlyph, FontMetrics } from './types';
import bodySources from '@/art/fonts/body.art';
import smallSources from '@/art/fonts/small.art';
import titleSources from '@/art/fonts/title.art';

const BUILTIN: SpriteSource[] = [...bodySources, ...smallSources, ...titleSources];

/** Last-resort metrics when nothing at all is available (monospace boxes). */
const PLACEHOLDER: FontMetrics = { lineHeight: 10, baseline: 8, cellW: 5, cellH: 10, space: 3, glyphs: {}, kerning: {} };

export function isFontMetrics(v: unknown): v is FontMetrics {
  const m = v as FontMetrics;
  return !!m && typeof m === 'object' && typeof m.lineHeight === 'number' && typeof m.cellH === 'number' &&
    typeof m.space === 'number' && !!m.glyphs && typeof m.glyphs === 'object';
}

export class FontRegistry {
  private readonly fonts = new Map<string, Font>();
  private builtinTried = false;

  constructor(private readonly builtin: SpriteSource[] = BUILTIN) {}

  /** Register a baked font sprite ('font.body' -> font id 'body'). Returns null if the sprite has no font metrics. */
  register(baked: BakedSprite, opts: { builtin?: boolean } = {}): Font | null {
    const metrics = baked.meta?.font;
    if (!isFontMetrics(metrics)) return null;
    const id = baked.id.startsWith('font.') ? baked.id.slice(5) : baked.id;
    const font: Font = { id, sprite: baked.id, metrics };
    if (opts.builtin) font.builtin = true;
    // A baked atlas sprite always replaces a builtin fallback; a builtin never replaces a real one.
    const prev = this.fonts.get(id);
    if (prev && !prev.builtin && opts.builtin) return prev;
    this.fonts.set(id, font);
    return font;
  }

  /** Register many sprites at once (non-font sprites are ignored). */
  registerAll(sprites: Iterable<BakedSprite>): number {
    let n = 0;
    for (const s of sprites) if (s.id.startsWith('font.') && this.register(s)) n++;
    return n;
  }

  has(id: string): boolean {
    this.ensureBuiltin();
    return this.fonts.has(id);
  }

  ids(): string[] {
    this.ensureBuiltin();
    return [...this.fonts.keys()];
  }

  /** The font with this id; unknown ids fall back to 'body', and to a placeholder if even that is missing. Never throws. */
  get(id = 'body'): Font {
    let f = this.fonts.get(id);
    if (f) return f;
    this.ensureBuiltin();
    f = this.fonts.get(id) ?? this.fonts.get('body');
    return f ?? { id, sprite: `font.${id}`, metrics: PLACEHOLDER };
  }

  private ensureBuiltin(): void {
    if (this.builtinTried) return;
    this.builtinTried = true;
    for (const src of this.builtin) {
      try { this.register(src.bake(), { builtin: true }); } catch { /* a broken source must not take text down */ }
    }
  }
}

/** The shared registry the UI uses. Call `registerFont(baked)` for each `font.*` sprite once the atlas is baked. */
export const fonts = new FontRegistry();

export function registerFont(baked: BakedSprite, registry: FontRegistry = fonts): Font | null {
  return registry.register(baked);
}

const FALLBACK_CHARS: Record<string, string> = { '‘': "'", '’': "'", '“': '"', '”': '"', '–': '-', '—': '-', '…': '.', ' ': ' ' };

/** Glyph for a character with graceful fallbacks: exact, typographic -> ASCII, accent-stripped, other case, '?'. */
export function glyphFor(m: FontMetrics, ch: string): FontGlyph | undefined {
  const g = m.glyphs[ch];
  if (g) return g;
  const alt = FALLBACK_CHARS[ch];
  if (alt && m.glyphs[alt]) return m.glyphs[alt];
  const base = ch.normalize('NFD')[0];
  if (base && base !== ch && m.glyphs[base]) return m.glyphs[base];
  const up = ch.toUpperCase(), lo = ch.toLowerCase();
  if (m.glyphs[up]) return m.glyphs[up];
  if (m.glyphs[lo]) return m.glyphs[lo];
  return m.glyphs['?'];
}
