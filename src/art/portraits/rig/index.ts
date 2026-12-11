/**
 * Portrait rig public API.
 *   drawPortrait(look, emotion) -> 48x48 PixelCanvas
 *   portraitSheet(id, look)      -> SpriteSource with 6 frames and anims neutral/happy/sad/angry/surprised/blush
 *   bakePortrait(look, id)       -> BakedSprite (for a customised player at runtime)
 */
import type { BakedSprite, SpriteSource } from '@/core/art';
import { sheet } from '@/art/kit';
import { drawPortrait } from './compose';
import { S } from './geom';
import { EMOTIONS, type PortraitLook } from './types';

export * from './types';
export { drawPortrait } from './compose';
export { makeGeo, FACE, S as PORTRAIT_SIZE } from './geom';
export { STYLES as HAIR_STYLES } from './hair';
export { DEFAULT_EXPR, exprFor } from './expressions';

export const EMOTION_ANIMS = Object.fromEntries(EMOTIONS.map((e, i) => [e, { frames: [i], fps: 1, loop: false }]));

export function portraitSheet(id: string, look: PortraitLook, meta?: Record<string, unknown>): SpriteSource {
  return sheet({
    id, w: S, h: S, frames: EMOTIONS.length, anchor: 'tl', anims: EMOTION_ANIMS, meta: { portrait: true, emotions: [...EMOTIONS], ...meta },
    draw: (c, f) => { c.blit(drawPortrait(look, EMOTIONS[f]), 0, 0); },
  });
}
