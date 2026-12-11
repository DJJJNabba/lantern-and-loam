/**
 * Skin: head mass, ear, neck. Light from the upper-left: the near (left) cheek and forehead catch light, the far
 * cheek plane and the underside of the jaw turn away. Shading is painted as deliberate planes (not a pillow gradient):
 * base everywhere, a far-side shadow band that widens down the jaw, a 1 px under-jaw rim, and small lit clusters.
 */
import { Mask, type PixelCanvas } from '@/art/kit';
import { skinInks } from './colors';
import { S, type Geo } from './geom';
import type { Build, PortraitLook } from './types';

export interface SkinCtx { sk: [number, number, number, number] }

export function paintHead(c: PixelCanvas, g: Geo, look: PortraitLook): void {
  const sk = skinInks(look.skin);
  const { EY, FX, HX, chin, L, R } = g;
  const hl = new Mask(S, S)
    .addEllipse(HX + 1.5, EY - 7.5, 4.2, 2.2) // forehead
    .addEllipse(FX - 6, EY + 4.5, 1.6, 0.8); // near cheek apple
  if (g.p.chinW > 1) hl.addRect(FX - 2, chin - 2, 2, 1); // chin ball
  for (let y = 0; y < S; y++) {
    if (L[y] > R[y]) continue;
    for (let x = L[y]; x <= R[y]; x++) {
      const t = y - EY;
      const dR = R[y] - x;
      // far-side plane: 1 px at the temple, widening below the cheekbone, wide on the jaw
      const sw = t < 2 ? 1 : t < 5 ? 1.5 : t < 9 ? 2 + (t - 5) * 0.35 : 3.5;
      let k = 2;
      if (dR < sw) k = 1;
      // underside of jaw and chin (rows whose pixel below is outside the head)
      const below = y + 1 < S && x >= L[y + 1] && x <= R[y + 1];
      if (!below && t > 5) k = 1;
      // near-side jaw below the ear turns down: 1 px rim
      if (t > 7 && x - L[y] < 1 && !(y + 2 < S && x >= L[y + 2])) k = 1;
      if (k === 2 && hl.has(x, y)) k = 3;
      c.set(x, y, sk[k]);
    }
  }
  // cheekbone shadow under the far cheekbone (a 2 px cluster), and a soft temple shade
  const cy = EY + 4;
  for (const [x, y] of [[R[cy] - 2, cy + 1], [R[cy + 1] - 2, cy + 2]] as const) if (g.head.has(x, y)) c.set(x, y, sk[1]);
}

/** Near-side ear (left). Sits on the head contour around the eye line. */
export function paintEar(c: PixelCanvas, g: Geo, look: PortraitLook): void {
  const shape = look.ears ?? 'normal';
  if (shape === 'none') return;
  const sk = skinInks(look.skin);
  const ey = g.EY + 1;
  const x0 = g.L[ey + 2];
  const big = shape === 'big' ? 1 : 0, small = shape === 'small' ? 1 : 0;
  const h = 5 + big - small;
  // outer rim (lit), inner bowl (shadow), lobe
  for (let j = 0; j < h; j++) {
    const y = ey + j;
    const w = j === 0 || j === h - 1 ? 2 : 3;
    const xa = x0 - w + 1 + (j === 0 ? 0 : 0);
    for (let x = xa - 1 + 1; x <= x0 + 1; x++) {
      if (x < x0 - 2 - big) continue;
      c.set(x, y, sk[2]);
    }
  }
  // inner fold
  for (let j = 1; j < h - 1; j++) c.set(x0, ey + j, sk[1]);
  c.set(x0 - 1, ey + 2, sk[1]);
  c.set(x0 - 1, ey + 1, sk[3]);
  c.set(x0 + 1, ey + h - 1, sk[1]); // where the lobe meets the jaw
  c.set(x0 - 1 - big, ey + h - 2, sk[1]);
}

export function neckWidth(build: Build): number {
  return { slim: 8, average: 9, broad: 11, child: 7, elder: 8, huge: 12, round: 10 }[build];
}

/** Neck from under the jaw to below the collar line. Mostly in the head's shadow, with a lit strip on the left. */
export function paintNeck(c: PixelCanvas, g: Geo, look: PortraitLook): Mask {
  const sk = skinInks(look.skin);
  const w = neckWidth(look.build);
  const cx = g.HX + 1.5;
  const x0 = Math.round(cx - w / 2), x1 = x0 + w - 1;
  const y0 = g.chin - 6;
  const m = new Mask(S, S);
  for (let y = y0; y < S; y++) {
    const flare = Math.max(0, y - 40) * 0.6; // trapezius flare into the shoulders
    for (let x = Math.round(x0 - flare); x <= Math.round(x1 + flare); x++) m.set(x, y);
  }
  m.each((x, y) => {
    const underJaw = y <= g.chin + 2;
    let k = 1;
    if (x <= x0 + 1 && !underJaw) k = 2;
    if (y === g.chin + 1 && x > g.HX + 1 && x < x1) k = 0; // contact shadow right under the jaw
    c.set(x, y, sk[k]);
  });
  return m;
}
