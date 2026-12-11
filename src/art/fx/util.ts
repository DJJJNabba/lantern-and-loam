/**
 * Helpers for FX art: ASCII frames of any size placed into a fixed cell (centred, or bottom-aligned), so frames can be
 * authored tightly without counting padding.
 */
import type { SpriteMeta, SpriteSource, AnimDef } from '@/core/art';
import { ascii, outline, sheet, type Legend, type OutlineOpts, type PixelCanvas } from '@/art/kit';

export interface AsciiSheetDef {
  id: string;
  w: number;
  h: number;
  frames: readonly string[];
  legend: Legend;
  /** 'c' (default, particles) or 'bc' (splashes sitting on a surface). */
  anchor?: 'c' | 'bc' | 'tl';
  /** Vertical placement of each frame inside the cell. Default 'center'. */
  align?: 'center' | 'bottom';
  outline?: boolean | OutlineOpts;
  meta?: SpriteMeta;
  anims?: Record<string, AnimDef>;
  post?(c: PixelCanvas, frame: number): void;
}

export function asciiSheet(d: AsciiSheetDef): SpriteSource {
  return sheet({
    id: d.id, w: d.w, h: d.h, frames: d.frames.length, anchor: d.anchor ?? 'c', meta: d.meta, anims: d.anims,
    draw(c, f) {
      const src = ascii(d.frames[f], d.legend, { pad: true });
      const x = Math.floor((d.w - src.w) / 2);
      const y = d.align === 'bottom' ? d.h - src.h : Math.floor((d.h - src.h) / 2);
      c.blit(src, x, y);
      d.post?.(c, f);
      if (d.outline) outline(c, d.outline === true ? {} : d.outline);
    },
  });
}
