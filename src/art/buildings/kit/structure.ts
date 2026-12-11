/**
 * Building kit — custom (hand-composed) structures with the same conventions as `building()`:
 * frame 0 = unlit/day, frame 1 = lit (emissive) by default, plus an optional `@winter` variant made by the generic
 * snow pass. Use for lanterns, wells, stalls, ruins, the mine mouth, special farm buildings.
 */
import { PixelCanvas, outline, sheet } from '@/art/kit';
import type { SpriteSource } from '@/core/art';
import type { AnimDef, SpriteMeta } from '@/core/art';
import type { OutlineOpts } from '@/art/kit';
import { lightGlass, snowCaps } from './paint';

export interface StructureOpts { lit: boolean; winter: boolean; frame: number }

export interface StructureDef {
  id: string;
  w: number;
  h: number;
  /** Default bottom-centre [w/2, h-1] (one transparent outline row under the base). */
  anchor?: [number, number];
  /** Number of frames (default 2: unlit, lit). */
  frames?: number;
  /** Which frames are lit (default: frame 1). */
  litFrames?: number[];
  anims?: Record<string, AnimDef>;
  meta?: SpriteMeta;
  /** Also emit `<id>@winter` (default true). */
  winter?: boolean;
  outline?: boolean | OutlineOpts;
  /** Snow-cap pass depth in winter (0 = skip and let draw() handle it). */
  snow?: number;
  draw(c: PixelCanvas, o: StructureOpts): void;
}

export function structure(d: StructureDef): SpriteSource[] {
  const n = d.frames ?? 2;
  const lit = d.litFrames ?? (n >= 2 ? [1] : []);
  const make = (winter: boolean): SpriteSource => sheet({
    id: winter ? `${d.id}@winter` : d.id,
    w: d.w, h: d.h, frames: n, anims: d.anims,
    anchor: d.anchor ?? [Math.floor(d.w / 2), d.h - 1],
    meta: { shadow: 'cast', ...(d.meta ?? {}) },
    draw: (c, f) => {
      const o = { lit: lit.includes(f), winter, frame: f };
      d.draw(c, o);
      if (winter && (d.snow ?? 2) > 0) snowCaps(c, d.snow ?? 2);
      if (o.lit) lightGlass(c);
      if (d.outline !== false) outline(c, d.outline === true || d.outline === undefined ? {} : d.outline);
    },
  });
  return d.winter === false ? [make(false)] : [make(false), make(true)];
}
