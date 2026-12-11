/** Test helpers: a tiny deterministic monospace font and a recording UiDraw. Not used at runtime. */
import type { BakedSprite, Frame } from '@/core/art';
import type { UiDraw } from '@/core/render';
import type { RGBA } from '@/core/types';
import { FontRegistry } from './registry';
import type { FontMetrics } from './types';

/** 'mono': every printable ASCII glyph is 3 px of ink with advance 4; space 2; line 8; kerning AV = -1. */
export function monoRegistry(extra: Partial<FontMetrics> = {}): FontRegistry {
  const glyphs: FontMetrics['glyphs'] = {};
  for (let c = 33; c < 127; c++) glyphs[String.fromCharCode(c)] = { frame: c - 33, advance: 4, w: 3 };
  const metrics: FontMetrics = { lineHeight: 8, baseline: 6, cellW: 4, cellH: 8, space: 2, tracking: 1, bold: 1, glyphs, kerning: { AV: -1 }, ...extra };
  const reg = new FontRegistry([]);
  const sprite: BakedSprite = { id: 'font.mono', w: 4, h: 8, anchor: [0, 0], frames: [], meta: { font: metrics } };
  reg.register(sprite);
  return reg;
}

export interface DrawCall { sprite: string; x: number; y: number; opts: Record<string, unknown> }

export function recordingDraw(): UiDraw & { calls: DrawCall[] } {
  const calls: DrawCall[] = [];
  return {
    w: 400, h: 216, calls,
    sprite(sprite: string | Frame, x: number, y: number, opts = {}) { calls.push({ sprite: typeof sprite === 'string' ? sprite : sprite.sprite, x, y, opts: snap(opts) }); },
    nine() {},
    rect(_x: number, _y: number, _w: number, _h: number, _c: RGBA) {},
    pushClip() {},
    popClip() {},
  };
}

/** UiDraw implementations copy options immediately (drawText reuses its option objects): record a deep copy. */
function snap(o: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(o)) { const v = o[k]; out[k] = Array.isArray(v) ? v.slice() : v; }
  return out;
}
