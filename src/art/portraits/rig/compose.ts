/**
 * Layer order (back to front): backdrop | back hair, hair extras behind | neck | body + collar | head skin | ear |
 * age lines, marks, cheeks | eyes, brows, nose, mouth | facial hair | front hair (+ cast shadow) | headwear |
 * accessories, glasses | tune() | selective coloured outline | composite on the backdrop | tuneTop().
 */
import { bayer4, darkest, pal, PixelCanvas, rampOf, rgbOf, shade } from '@/art/kit';
import { at, HAIR } from './colors';
import { exprFor } from './expressions';
import { paintEar, paintHead, paintNeck } from './face';
import { paintAge, paintBrows, paintCheeks, paintEyes, paintMouth, paintNose } from './features';
import { paintFacialHair, paintMarks, paintGlasses, paintAccessories } from './details';
import { S, makeGeo } from './geom';
import { hairShadow, paintHair } from './hair';
import { paintHeadwear } from './headwear';
import { paintBody } from './outfit';
import type { Emotion, PortraitLook } from './types';

const hairOutline = new Map<number, number>();
for (const r of Object.values(HAIR)) for (let i = 1; i < 5; i++) if (!hairOutline.has(r[i])) hairOutline.set(r[i], r[0]);

const lum = (i: number): number => {
  const [r, g, b] = rgbOf(i);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};

/** Outline colour for a figure pixel: hair ramps use their extended outline, pale ramps use ink. Lit side one step up. */
function outlineFor(v: number, litSide: boolean): number {
  let d = hairOutline.get(v);
  if (d === undefined) {
    d = v === pal('white') ? pal('ink.1') : darkest(v);
    if (lum(d) > 0.42) d = pal('ink.1');
  }
  if (litSide) {
    const r = rampOf(d);
    if (r && r.name.startsWith('skin')) d = shade(d, 1);
  }
  return d;
}

export function outlineFigure(c: PixelCanvas): void {
  const src = c.clone();
  const N: Array<[number, number]> = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      if (src.get(x, y)) continue;
      let best = 0, bestL = 9, lit = false;
      for (const [dx, dy] of N) {
        const v = src.get(x + dx, y + dy);
        if (!v) continue;
        const l = lum(outlineFor(v, false)) + (dx < 0 || dy < 0 ? 0.001 : 0);
        if (l < bestL) { bestL = l; best = v; lit = dx > 0 || dy > 0; }
      }
      if (best) c.set(x, y, outlineFor(best, lit));
    }
}

export function paintBackdrop(c: PixelCanvas, rampName: string): void {
  const hi = at(rampName, -2), mid = at(rampName, -3), lo = at(rampName, -4);
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const d = Math.hypot((x + 0.5 - 23) / 1.05, y + 0.5 - 19) / 30; // 0 centre .. ~1.1 corners
      const t1 = (d - 0.62) / 0.16, t2 = (d - 0.98) / 0.12;
      const b = bayer4(x, y);
      let v = hi;
      if (t1 > b) v = mid;
      if (t2 > b) v = lo;
      c.set(x, y, v);
    }
}

export function drawPortrait(base: PortraitLook, emotion: Emotion): PixelCanvas {
  const look: PortraitLook = { ...base, ...(base.vary?.[emotion] ?? {}) };
  const x = exprFor(look, emotion);
  const g = makeGeo(look, x.headDY);
  const mk = (): PixelCanvas => new PixelCanvas(S, S);
  const fig = mk();
  const hair = paintHair(look, g, mk);
  fig.blit(hair.back, 0, 0);
  const neck = paintNeck(fig, g, look);
  paintBody(fig, g, look, neck);
  paintHead(fig, g, look);
  paintEar(fig, g, look);
  paintAge(fig, g, look, x);
  paintMarks(fig, g, look, x, 'under');
  paintCheeks(fig, g, look, x);
  paintEyes(fig, g, look, x);
  paintBrows(fig, g, look, x);
  paintNose(fig, g, look);
  paintMouth(fig, g, look, x.mouth, x.mouthX ?? 0);
  paintFacialHair(fig, g, look, x);
  fig.blit(hair.front, 0, 0);
  hairShadow(fig, hair.masks.front, g, look);
  paintMarks(fig, g, look, x, 'over');
  paintHeadwear(fig, g, look, x, emotion);
  paintAccessories(fig, g, look, x);
  paintGlasses(fig, g, look, x);
  look.tune?.(fig, g, emotion, x);
  outlineFigure(fig);
  const out = mk();
  paintBackdrop(out, look.backdrop ?? 'paper');
  out.blit(fig, 0, 0);
  look.tuneTop?.(out, g, emotion, x);
  return out;
}
