/**
 * Head geometry for a 48x48 bust in 3/4 view, facing slightly to the viewer's right, light from the upper-left.
 *
 *   HX,HY   skull centre          FX   front centre line (nose bridge)       EY  eye line (top row of the iris)
 *   L[y],R[y]  inclusive x-range of the head (skull + face) on row y      chin  last face row
 *
 * Face shapes change the contour through a handful of numbers (cheek, jaw, chin length, jowls ...), so the features
 * (eyes, nose, mouth) can be placed from the same anchors on every face.
 */
import { Mask } from '@/art/kit';
import type { FaceShape, PortraitLook } from './types';

export const S = 48;

export interface FaceParams {
  /** Overall width offset (px). */
  width: number;
  /** Cheekbone fullness (px at the cheekbone). */
  cheek: number;
  /** Lower-cheek fullness (round faces, children). */
  full: number;
  /** Jaw width at the jaw corner. */
  jaw: number;
  /** Chin rows below the eye line (default 13). */
  chin: number;
  /** Half-width of the chin's flat bottom. */
  chinW: number;
  /** Jowls: bulge just above the jaw line (elders). */
  jowl: number;
  /** Hollow under the cheekbone (weathered). */
  hollow: number;
  /** Eye line shift (children: lower, +1). */
  eyeDY: number;
}

export const FACE: Record<FaceShape, FaceParams> = {
  oval: { width: 0, cheek: 0, full: 0, jaw: 0, chin: 13, chinW: 1.6, jowl: 0, hollow: 0, eyeDY: 0 },
  round: { width: 0.4, cheek: 0.2, full: 1.1, jaw: 0.6, chin: 12, chinW: 2.4, jowl: 0, hollow: 0, eyeDY: 0 },
  long: { width: -0.6, cheek: 0, full: -0.3, jaw: -0.3, chin: 15, chinW: 1.6, jowl: 0, hollow: 0.3, eyeDY: -1 },
  square: { width: 0.4, cheek: 0.2, full: 0.4, jaw: 1.7, chin: 13, chinW: 2.8, jowl: 0, hollow: 0, eyeDY: 0 },
  heart: { width: 0, cheek: 0.9, full: 0, jaw: -1.0, chin: 13, chinW: 0.9, jowl: 0, hollow: 0, eyeDY: 0 },
  weathered: { width: 0.2, cheek: 0.8, full: -0.6, jaw: 1.0, chin: 13, chinW: 2.2, jowl: 0, hollow: 0.9, eyeDY: 0 },
  child: { width: -0.2, cheek: 0.2, full: 1.0, jaw: -0.4, chin: 11, chinW: 1.8, jowl: 0, hollow: 0, eyeDY: 1 },
  elder: { width: 0.2, cheek: 0, full: 0.2, jaw: 0.6, chin: 13, chinW: 2.4, jowl: 1.3, hollow: 0.4, eyeDY: 0 },
  broad: { width: 1.0, cheek: 0.4, full: 0.6, jaw: 1.4, chin: 13, chinW: 2.8, jowl: 0, hollow: 0, eyeDY: 0 },
  narrow: { width: -0.9, cheek: 0, full: -0.4, jaw: -0.5, chin: 14, chinW: 1.2, jowl: 0, hollow: 0.2, eyeDY: -1 },
};

export interface Geo {
  /** Head offset applied to all head geometry (expression nudge). */
  dy: number;
  HX: number;
  HY: number;
  rx: number;
  ry: number;
  FX: number;
  EY: number;
  /** Last face row. */
  chin: number;
  /** Nose tip row and mouth row. */
  noseY: number;
  mouthY: number;
  /** Near (left) eye: its inner corner column. Far (right) eye: its inner corner column. */
  nearEyeX: number;
  farEyeX: number;
  /** Inclusive x-range per row; L > R where the head does not reach. */
  L: number[];
  R: number[];
  head: Mask;
  /** Just the face (below the brow), used for shading. */
  face: Mask;
  p: FaceParams;
  child: boolean;
}

const bump = (t: number, at: number, w: number): number => Math.max(0, 1 - Math.abs(t - at) / w);

export function makeGeo(look: PortraitLook, dy = 0): Geo {
  const p = FACE[look.face];
  const child = look.face === 'child';
  const HX = 22, HY = 20 + dy + (child ? 1 : 0), rx = child ? 10.4 : 10, ry = child ? 10.8 : 11;
  const FX = 24;
  const EY = 22 + dy + p.eyeDY;
  const chin = EY + p.chin;
  const L: number[] = new Array(S).fill(99), R: number[] = new Array(S).fill(-99);
  const stretch = p.chin / 13;
  for (let y = 0; y < S; y++) {
    // skull
    const v = (y + 0.5 - HY) / ry;
    let l = 99, r = -99;
    if (Math.abs(v) <= 1) {
      const half = rx * Math.sqrt(1 - v * v);
      l = HX - half;
      r = HX + half;
    }
    // face below the brow
    const t = y + 0.5 - EY;
    if (t > -3 && y <= chin) {
      const u = t <= 3 ? t : 3 + (t - 3) / stretch; // compress lower face onto the 13-row template
      // right (front) contour, relative to FX
      let fr = 7.7 - 0.15 * Math.max(0, u - 3) ** 1.55;
      fr += 0.6 * bump(u, 2.5, 2.5) - 0.3 * bump(u, 0, 1.2); // cheekbone, eye socket
      fr += p.width + p.cheek * bump(u, 3, 3) + p.full * bump(u, 7, 4) + p.jaw * bump(u, 10, 3) + p.jowl * bump(u, 10.5, 2.2) - p.hollow * bump(u, 6.5, 2);
      // left (ear side) contour, relative to HX
      let fl = -9.9 + 0.11 * Math.max(0, u - 1) ** 1.62;
      fl -= p.width * 0.8 + p.full * 0.7 * bump(u, 7, 4) + p.jaw * 0.8 * bump(u, 9.5, 3) + p.jowl * bump(u, 10, 2.5);
      // chin: pull both sides to the chin width over the last rows
      const left = chin + 0.5 - y; // rows left until the chin bottom (0.5 .. )
      let xr = FX + fr, xl = HX + fl;
      const cmid = FX - 1.2, cw = p.chinW;
      if (left < 3.2) {
        const k = (3.2 - left) / 3.2;
        const e = k * k;
        xr = xr * (1 - e) + (cmid + cw + 0.5) * e;
        xl = xl * (1 - e) + (cmid - cw - 0.8) * e;
      }
      if (t > 0) {
        l = Math.min(l === 99 ? xl : l, xl);
        r = t < 0.5 ? Math.max(r, xr) : xr;
        if (t >= 0.5) l = xl;
      } else {
        r = Math.max(r, xr);
      }
    }
    if (l < r) {
      L[y] = Math.round(l);
      R[y] = Math.round(r) - 1;
    }
  }
  const head = Mask.fromFn(S, S, (x, y) => x >= L[y] && x <= R[y]);
  const face = Mask.fromFn(S, S, (x, y) => y >= EY - 4 && x >= L[y] && x <= R[y]);
  const noseY = EY + Math.round(5 * (child ? 0.85 : stretch * 0.95 + 0.05));
  const mouthY = Math.min(chin - 3, EY + Math.round(child ? 7.5 : 8.6 * stretch + 0.4));
  return {
    dy, HX, HY, rx, ry, FX, EY, chin, noseY, mouthY,
    nearEyeX: FX - 3, farEyeX: FX + 3,
    L, R, head, face, p, child,
  };
}
