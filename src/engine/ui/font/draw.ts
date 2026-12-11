/**
 * Draws a TextLayout through UiDraw.sprite: glyph frames of the font sprite (drawn in PAL_WHITE) tinted per run,
 * inline icons untinted, optional 1-px drop shadow or 4-direction outline drawn underneath everything.
 */
import type { RGB, RGBA } from '@/core/types';
import type { UiDraw } from '@/core/render';
import type { DrawTextOptions, LayoutOptions, TextLayout } from './types';
import { luminance, resolveColor } from './colors';
import { layoutText } from './layout';
import { FontRegistry, fonts as defaultFonts } from './registry';

const SHADOW_DIRS: readonly [number, number][] = [[1, 1]];
const OUTLINE_DIRS: readonly [number, number][] = [[-1, 0], [1, 0], [0, -1], [0, 1]];

function contrastFor(fill: RGBA, local?: (name: string) => RGBA | undefined): RGBA {
  return luminance(fill) > 0.45 ? resolveColor('ink.0', local) : resolveColor('paper.1', local);
}

/** Reused per call (UiDraw implementations copy options immediately): no garbage per glyph. */
const SO: { frame: number; tint: RGB | undefined; alpha: number; topLeft: boolean; scale: number } = { frame: 0, tint: undefined, alpha: 1, topLeft: true, scale: 1 };
const TINT: [number, number, number] = [0, 0, 0];
const ICON_SO: { tint: RGB | undefined; alpha: number; topLeft: boolean; scale: number } = { tint: undefined, alpha: 1, topLeft: true, scale: 1 };

/**
 * Draw a layout. `opts.reveal` draws only items with a typewriter index below it — lay a text out ONCE (no reveal)
 * and grow `reveal` per frame instead of re-laying it out (the dialogue box does this).
 */
export function drawText(draw: UiDraw, layout: TextLayout, x: number, y: number, opts: DrawTextOptions = {}): void {
  const local = opts.resolveColor;
  const alpha = opts.alpha ?? 1;
  if (alpha <= 0) return;
  const scale = Math.max(1, Math.round(opts.scale ?? 1));
  const reveal = opts.reveal ?? Infinity;
  const sprite = layout.font.sprite;
  const ox = Math.round(x), oy = Math.round(y);
  const base = resolveColor(opts.color ?? 'ink.0', local);
  let colorCache: Map<string, RGBA> | null = null;
  const fillOf = (c: string | undefined): RGBA => {
    if (c === undefined) return base;
    colorCache ??= new Map();
    let v = colorCache.get(c);
    if (!v) { v = resolveColor(c, local); colorCache.set(c, v); }
    return v;
  };
  const faux = layout.font.metrics.boldOffset === undefined;
  SO.scale = scale; SO.topLeft = true; SO.tint = TINT;
  const glyph = (fx: number, fy: number, frame: number, bold: boolean, c: RGBA, a: number) => {
    TINT[0] = c[0]; TINT[1] = c[1]; TINT[2] = c[2];
    SO.frame = frame; SO.alpha = a; SO.tint = TINT; SO.scale = scale; SO.topLeft = true;
    draw.sprite(sprite, ox + fx * scale, oy + fy * scale, SO);
    if (bold && faux) draw.sprite(sprite, ox + (fx + 1) * scale, oy + fy * scale, SO);
  };
  const items = layout.items;

  // Under-pass: shadow or outline (both may be given; outline wins over shadow where they overlap).
  for (let pi = 0; pi < 2; pi++) {
    const val = pi === 0 ? opts.shadow : opts.outline;
    if (!val) continue;
    const dirs = pi === 0 ? SHADOW_DIRS : OUTLINE_DIRS;
    const fixed = val === true ? null : resolveColor(val as string | RGBA, local);
    for (let i = 0; i < items.length; i++) {
      const it = items[i]!;
      if (it.index >= reveal) continue;
      if (it.kind === 'glyph') {
        const c = fixed ?? contrastFor(fillOf(it.color), local);
        const a = c[3] * alpha;
        for (const [dx, dy] of dirs) glyph(it.x + dx, it.y + dy, it.frame, it.bold, c, a);
      } else {
        const c = fixed ?? resolveColor('ink.0', local);
        TINT[0] = c[0]; TINT[1] = c[1]; TINT[2] = c[2];
        ICON_SO.tint = TINT; ICON_SO.alpha = c[3] * alpha * 0.8; ICON_SO.topLeft = true; ICON_SO.scale = it.scale * scale;
        for (const [dx, dy] of dirs) draw.sprite(it.sprite, ox + (it.x + dx) * scale, oy + (it.y + dy) * scale, ICON_SO);
      }
    }
  }

  for (let i = 0; i < items.length; i++) {
    const it = items[i]!;
    if (it.index >= reveal) continue;
    if (it.kind === 'glyph') {
      const c = fillOf(it.color);
      glyph(it.x, it.y, it.frame, it.bold, c, c[3] * alpha);
    } else {
      ICON_SO.tint = undefined; ICON_SO.alpha = alpha; ICON_SO.topLeft = true; ICON_SO.scale = it.scale * scale;
      draw.sprite(it.sprite, ox + it.x * scale, oy + it.y * scale, ICON_SO);
    }
  }
}

/** Layout + draw in one call (what `UiFrame.text` does). Returns the measured size. */
export function drawRichText(
  draw: UiDraw, text: string, x: number, y: number,
  opts: LayoutOptions & DrawTextOptions = {}, registry: FontRegistry = defaultFonts,
): { w: number; h: number; layout: TextLayout } {
  const layout = layoutText(text, opts, registry);
  drawText(draw, layout, x, y, opts);
  return { w: layout.w, h: layout.h, layout };
}
