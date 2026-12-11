/**
 * Default expression parameter sets. A villager's `look.expr` overrides any field per emotion, so Tobin's neutral can
 * already half-smile and Yew's "angry" can be a calm frown.
 */
import type { Emotion, Expr, PortraitLook } from './types';

const BASE: Expr = { browUp: 0, browTilt: 0, lid: 0, squint: 0, wide: false, gazeX: 0, gazeY: 0, mouth: 'flat', cheek: 0, blush: 0, headDY: 0 };

export const DEFAULT_EXPR: Record<Emotion, Expr> = {
  neutral: { ...BASE },
  happy: { ...BASE, browUp: 1, squint: 1, mouth: 'grin', cheek: 1 },
  sad: { ...BASE, browTilt: 2, lid: 1, gazeY: 0, gazeX: -1, mouth: 'wobble', headDY: 1 },
  angry: { ...BASE, browUp: 0, browTilt: -2, mouth: 'teeth', lid: 0 },
  surprised: { ...BASE, browUp: 2, wide: true, mouth: 'o', shrink: false },
  blush: { ...BASE, browTilt: 1, gazeX: -2, mouth: 'soft', blush: 1.5, lid: 1 },
};

export function exprFor(look: PortraitLook, e: Emotion): Expr {
  return { ...DEFAULT_EXPR[e], ...(look.expr?.[e] ?? {}) };
}
