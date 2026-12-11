/**
 * Shared geometry of the title diorama (pure data, no drawing). The art modules paint to these numbers and the title
 * system (src/systems/title/diorama.ts) places lights, lamps and windows with the very same numbers.
 *
 * Coordinates of a land layer: u = px from the layer's horizontal centre (+ right), v = px ABOVE the layer's bottom.
 */
import { fbm, hash3 } from '@/art/kit/noise';

/** Width of every land layer sprite (wider than any view so the slow parallax pan never shows an edge). */
export const LAND_W = 704;

export interface LayerSpec {
  id: string;
  h: number;
  /** Bottom of the layer, px above the bottom of the view. */
  base: number;
  /** Horizontal parallax factor (1 = moves with the foreground). */
  par: number;
}

/** Back to front. */
export const LAYERS = {
  peaksFar: { id: 'title.peaks.far', h: 150, base: 92, par: 0.06 },
  peaksNear: { id: 'title.peaks.near', h: 110, base: 82, par: 0.12 },
  flank: { id: 'title.flank', h: 150, base: 54, par: 0.24 },
  village: { id: 'title.village', h: 96, base: 46, par: 0.42 },
  tea: { id: 'title.tea', h: 64, base: 18, par: 0.7 },
  wall: { id: 'title.wall', h: 40, base: -4, par: 1 },
} as const satisfies Record<string, LayerSpec>;

/** Grandmother's summit (far range), u of the peak. */
export const SUMMIT_U = 150;

/** Far range ridge height (v) at u. */
export function farRidge(u: number): number {
  const summit = 128 * Math.exp(-(((u - SUMMIT_U) / 92) ** 2));
  const shoulder = 70 * Math.exp(-(((u + 170) / 120) ** 2));
  const n = fbm(u + 1000, 3, { seed: 11, scale: 46, octaves: 3 });
  return Math.max(18, 26 + summit + shoulder + (n - 0.5) * 34);
}

/** Near (second) range ridge height. */
export function nearRidge(u: number): number {
  const n = fbm(u + 500, 7, { seed: 23, scale: 34, octaves: 3 });
  const hump = 30 * Math.exp(-(((u + 60) / 150) ** 2)) + 22 * Math.exp(-(((u - 260) / 90) ** 2));
  return Math.max(10, 22 + hump + (n - 0.5) * 30);
}

/** Top of the mountain flank (v) at u: low on the left, climbing to the right under the summit. */
export function flankTop(u: number): number {
  const t = Math.min(1, Math.max(0, (u + 330) / 560));
  const s = t * t * (3 - 2 * t);
  const n = fbm(u + 300, 1, { seed: 5, scale: 28, octaves: 2 });
  return 34 + s * 92 + (n - 0.5) * 10;
}

/** v of terrace lip `k` (k = 1 lowest) at u: contour lines that dip gently towards the viewer at the centre. */
export function terraceLip(k: number, u: number): number {
  const wob = (fbm(u, k * 13, { seed: 31, scale: 40, octaves: 2 }) - 0.5) * 5;
  return k * 11 + 2 - (u * u) * 0.00003 * k + wob + u * 0.006 * k;
}

/** The switchback path of lamps up the flank, from above the village to under the summit. [u, v] in flank coords. */
export const FLANK_LAMPS: readonly (readonly [number, number])[] = (() => {
  const pts: [number, number][] = [];
  // zig-zag legs (u0, v0) -> (u1, v1)
  const legs: [number, number, number, number, number][] = [
    [10, 34, 96, 44, 3], [96, 44, 40, 60, 3], [40, 60, 122, 74, 3], [122, 74, 80, 90, 2], [80, 90, 146, 102, 3], [146, 102, 124, 116, 2],
  ];
  for (const [u0, v0, u1, v1, n] of legs) {
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      pts.push([Math.round(u0 + (u1 - u0) * t), Math.round(v0 + (v1 - v0) * t)]);
    }
  }
  return pts;
})();

/** The switchback legs as polylines for drawing the path. */
export const FLANK_PATH: readonly (readonly [number, number])[] = [[-20, 26], [10, 34], [96, 44], [40, 60], [122, 74], [80, 90], [146, 102], [124, 116], [136, 124]];

export interface HouseSpec {
  /** Centre u and base v (in village coords), body size, roof height, storeys, kind. */
  u: number; v: number; w: number; h: number; roof: number; kind: 'house' | 'hall' | 'tower' | 'shed';
}

/** Kettlewick: houses back to front (drawn in order). */
export const HOUSES: readonly HouseSpec[] = [
  { u: 92, v: 40, w: 22, h: 9, roof: 9, kind: 'house' },
  { u: 140, v: 44, w: 18, h: 8, roof: 8, kind: 'house' },
  { u: 188, v: 38, w: 24, h: 9, roof: 9, kind: 'house' },
  { u: 118, v: 30, w: 14, h: 26, roof: 10, kind: 'tower' },
  { u: 30, v: 26, w: 26, h: 10, roof: 10, kind: 'hall' },
  { u: 64, v: 24, w: 20, h: 9, roof: 9, kind: 'house' },
  { u: 160, v: 24, w: 28, h: 11, roof: 11, kind: 'hall' },
  { u: -12, v: 16, w: 18, h: 8, roof: 8, kind: 'shed' },
  { u: 96, v: 12, w: 24, h: 10, roof: 10, kind: 'house' },
  { u: 210, v: 12, w: 20, h: 9, roof: 9, kind: 'house' },
  { u: 132, v: 8, w: 18, h: 9, roof: 8, kind: 'house' },
];

/** Window centres [u, v] of each house body (used for the window lights). */
export function houseWindows(hs: HouseSpec): [number, number][] {
  const out: [number, number][] = [];
  if (hs.kind === 'tower') {
    for (let s = 0; s < 3; s++) out.push([hs.u, hs.v + 4 + s * 8]);
    return out;
  }
  const n = hs.w >= 24 ? 3 : hs.w >= 18 ? 2 : 1;
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0.5 : (i + 0.5) / n;
    if (hash3(hs.u, i, 7) < 0.25 && n > 1) continue; // some windows stay dark
    out.push([Math.round(hs.u - hs.w / 2 + 3 + t * (hs.w - 6)), hs.v + Math.floor(hs.h / 2) + 1]);
  }
  return out;
}

/** Street lanterns of the village [u, v] (paper lanterns on posts). */
export const VILLAGE_LANTERNS: readonly (readonly [number, number])[] = [[-30, 10], [48, 6], [116, 4], [178, 6], [236, 8]];

/** Big foreground lantern: hanging point in view-relative coords (u from view centre, v above view bottom). */
export const BIG_LANTERN = { u: 196, v: 214, len: 22 } as const;
