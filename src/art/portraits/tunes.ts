/**
 * Per-villager hand tuning: signature details painted over the rig's bust (`tune`, before the outline) or over the
 * finished portrait (`tuneTop`, after the backdrop). Keep each tune small and specific to the cast bible.
 */
import { Mask, pal, rampOf, type PixelCanvas } from '@/art/kit';
import { skinInks } from './rig/colors';
import type { Geo } from './rig/geom';
import type { Emotion, Expr, PortraitLook } from './rig';

type Tune = (c: PixelCanvas, g: Geo, e: Emotion, x: Expr) => void;
const P = (n: string): number => pal(n);
const dots = (c: PixelCanvas, pts: ReadonlyArray<readonly [number, number, string]>, ox = 0, oy = 0): void => {
  for (const [x, y, n] of pts) c.set(ox + x, oy + y, P(n));
};
const isRamp = (c: PixelCanvas, x: number, y: number, name: string): boolean => rampOf(c.get(x, y))?.name === name;

/** A hand (and a bit of forearm) for gesture frames. Fingers point up-right. */
function hand(c: PixelCanvas, skin: string, x: number, y: number, sleeve?: string): void {
  const sk = skinInks(skin);
  const m = new Mask(48, 48).addEllipse(x + 2.5, y + 2.5, 3, 2.8);
  m.each((xx, yy) => c.set(xx, yy, yy < y + 2 && xx < x + 3 ? sk[3] : sk[2]));
  for (const k of [0, 1, 2]) c.set(x + 1 + k * 2, y + 1, sk[1]);
  c.set(x + 5, y + 4, sk[1]); c.set(x + 4, y + 5, sk[1]);
  if (sleeve) for (let yy = y + 5; yy < 48; yy++) for (let xx = x - 1 + Math.floor((yy - y - 5) * 0.5); xx <= x + 4 + Math.floor((yy - y - 5) * 0.5); xx++) c.set(xx, yy, P(xx < x + 1 + (yy - y - 5) * 0.5 ? `${sleeve}.3` : `${sleeve}.2`));
}

/** Neck scarf / neckerchief with a knot on the near side. */
function neckScarf(c: PixelCanvas, g: Geo, r: string, knot = true): void {
  const top = g.chin + 2 - g.dy;
  const x0 = g.HX - 4, x1 = g.HX + 7;
  for (let x = x0; x <= x1; x++) {
    c.set(x, top - 1, P(`${r}.${x < g.HX + 1 ? 3 : 2}`));
    c.set(x, top, P(`${r}.${x < g.HX + 1 ? 2 : 1}`));
    c.set(x, top + 1, P(`${r}.1`));
  }
  if (knot) dots(c, [[0, 0, `${r}.3`], [1, 0, `${r}.2`], [0, 1, `${r}.2`], [-1, 2, `${r}.2`], [0, 2, `${r}.1`], [-1, 3, `${r}.1`], [1, 2, `${r}.1`], [1, 3, `${r}.0`]], g.HX - 2, top + 1);
}

/** A diagonal strap/sash from the near shoulder to the far hip. */
function sash(c: PixelCanvas, g: Geo, r: string, w = 2, badge?: string): void {
  const top = g.chin + 2 - g.dy;
  for (let y = top + 2; y < 48; y++) {
    const x = Math.round(g.HX - 9 + (y - top - 2) * 0.95);
    for (let k = 0; k < w; k++) if (c.get(x + k, y)) c.set(x + k, y, P(`${r}.${k === 0 ? 3 : 2}`));
    if (c.get(x + w, y)) c.set(x + w, y, P(`${r}.1`));
  }
  if (badge) dots(c, [[0, 0, `${badge}.4`], [1, 0, `${badge}.3`], [0, 1, `${badge}.3`], [1, 1, `${badge}.2`]], g.HX - 4, top + 7);
}

const sable: Tune = (c, g, e, x) => {
  // full-face carved mask, paper-white and mouthless, nine dots over the brow, glowing eye slits
  const cx = g.FX + 1, cy = g.EY + 3;
  const m = Mask.ellipse(48, 48, cx, cy, 8.6, 11.2);
  const mm = Mask.fromFn(48, 48, (xx, yy) => m.has(xx, yy) && !isRamp(c, xx, yy, 'mist'));
  mm.each((xx, yy) => {
    const u = (xx + 0.5 - cx) / 7.5, v = (yy + 0.5 - cy) / 10;
    let k = u < -0.35 && v < 0.2 ? 4 : u > 0.45 || v > 0.62 ? 2 : 3;
    if (Math.abs(xx - (g.FX + 1)) < 0.5 && yy > g.EY && yy < g.EY + 6) k = u > 0 ? 2 : 4; // nose ridge
    c.set(xx, yy, P(`paper.${k}`));
  });
  mm.each((xx, yy) => { if (!mm.has(xx + 1, yy) || !mm.has(xx, yy + 1)) c.set(xx, yy, P('paper.1')); });
  // brow ridge + nine dots in an arch
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (1.12 + i * 0.095);
    c.set(Math.round(cx - 0.5 + Math.cos(a) * 5.4), Math.round(g.EY - 1 + Math.sin(a) * 3.6), P('stone.1'));
  }
  // slits: brightness carries the emotion
  const glow: Record<Emotion, [string, string]> = {
    neutral: ['spirit.1', 'spirit.0'], happy: ['spirit.2', 'spirit.1'], sad: ['indigo.2', 'indigo.1'],
    angry: ['spirit.3', 'spirit.2'], surprised: ['spirit.3', 'spirit.3'], blush: ['spirit.1', 'blossom.2'],
  };
  const [a, b] = glow[e];
  const tilt = e === 'sad' ? 1 : e === 'angry' ? -1 : 0;
  const ny = g.EY + 1, nx = g.nearEyeX - 4;
  for (let i = 0; i < 4; i++) c.set(nx + i, ny + (i === 0 ? tilt : 0), P(i === 1 || i === 2 ? a : b));
  for (let i = 0; i < 3; i++) c.set(g.farEyeX + i, ny + (i === 2 ? tilt : 0), P(i === 1 ? a : b));
  if (e === 'surprised') { c.set(nx + 1, ny - 1, P(b)); c.set(nx + 2, ny - 1, P(b)); c.set(g.farEyeX + 1, ny - 1, P(b)); }
  // one silver-white strand escaping at the jaw
  dots(c, [[0, 0, 'silver.3'], [0, 1, 'silver.2'], [1, 2, 'silver.2'], [1, 3, 'silver.1']], g.L[g.EY + 6] + 1, g.EY + 5);
  void x;
};

export const TUNES: Record<string, Partial<PortraitLook>> = {
  sable: { tune: sable },
  wren: {
    tune: (c, g, e) => {
      // ear tip peeking through the bob; goes vermilion when flustered
      const ex = g.L[g.EY + 2] - 1, ey = g.EY + 2;
      const sk = skinInks('skin2');
      const ear = e === 'blush' ? ['vermilion.3', 'vermilion.4'] : ['skin2.2', 'skin2.3'];
      c.set(ex, ey, P(ear[1])); c.set(ex, ey + 1, P(ear[0])); c.set(ex + 1, ey + 1, e === 'blush' ? P('vermilion.2') : sk[1]);
      // vermilion cords binding her sleeves, glimpsed at the shoulders
      const top = g.chin + 2 - g.dy;
      dots(c, [[0, 0, 'vermilion.2'], [1, 1, 'vermilion.2'], [2, 2, 'vermilion.1']], g.HX - 15, top + 6);
    },
  },
  tobin: {
    tune: (c, g, e) => {
      // three little brass bells on the apron strings
      const top = g.chin + 2 - g.dy;
      const bell = (x: number, y: number): void => dots(c, [[0, 0, 'straw.3'], [1, 0, 'straw.2'], [0, 1, 'straw.2'], [1, 1, 'straw.1'], [0, -1, 'wood.1']], x, y);
      bell(g.HX - 7, top + 8); bell(g.HX + 8, top + 8); bell(g.HX - 8, top + 11);
      if (e === 'blush') hand(c, 'skin4', g.HX - 14, g.EY + 6, 'skin4');
    },
  },
  sorrel: {
    tune: (c, g) => {
      // stray strands everywhere
      const top = g.HY - g.ry;
      dots(c, [[g.HX - 11, g.EY - 5, 'hair_auburn.1'], [g.HX - 12, g.EY - 4, 'hair_auburn.1'], [g.R[g.EY - 4] + 2, g.EY - 6, 'hair_auburn.2'],
        [g.R[g.EY - 4] + 3, g.EY - 5, 'hair_auburn.1'], [g.HX + 5, top - 2, 'hair_auburn.2'], [g.HX + 6, top - 3, 'hair_auburn.1'], [g.FX + 2, g.EY - 6, 'hair_auburn.1']]);
    },
  },
  kesh: { vary: { blush: { headwear: { kind: 'reed_hat', main: 'straw', trim: 'wood', dy: 2 } } } },
  maribel: {
    vary: { sad: { headwear: { kind: 'scarf_bow', main: 'vermilion', dy: 1 } } },
    tune: (c, g) => {
      // the one chestnut curl escaping over her brow
      const x = g.nearEyeX - 2, y = g.EY - 6;
      dots(c, [[0, 0, 'hair_chestnut.2'], [1, 0, 'hair_chestnut.1'], [1, 1, 'hair_chestnut.1'], [0, 2, 'hair_chestnut.2'], [-1, 1, 'hair_chestnut.0']], x, y);
    },
  },
  lune: {
    tune: (c, g) => {
      // amber-painted moth on the coat hem (glimpsed at the collar)
      const top = g.chin + 2 - g.dy;
      dots(c, [[0, 0, 'amber.2'], [2, 0, 'amber.2'], [1, 1, 'amber.3'], [0, 1, 'amber.1'], [2, 1, 'amber.1']], g.HX + 7, top + 8);
    },
  },
  oriel: {
    tune: (c, g) => {
      // vermilion knotted cord of office crossing the jacket
      const top = g.chin + 2 - g.dy;
      for (let y = top + 3; y < 48; y++) { const x = Math.round(g.HX - 10 + (y - top - 3) * 1.1); if (c.get(x, y)) { c.set(x, y, P('vermilion.3')); c.set(x + 1, y, P('vermilion.1')); } }
      dots(c, [[0, 0, 'vermilion.3'], [1, 0, 'vermilion.2'], [0, 1, 'vermilion.2'], [1, 1, 'vermilion.1'], [-1, 2, 'vermilion.2'], [2, 2, 'vermilion.1']], g.HX - 3, top + 9);
    },
  },
  posy: {
    tune: (c, g, e) => {
      if (e !== 'sad') return;
      // hat off, held to her chest
      const y = g.chin + 7;
      const brim = new Mask(48, 48).addEllipse(g.HX + 1, y + 3, 13, 3.2);
      brim.each((xx, yy) => c.set(xx, yy, P(yy < y + 3 ? (xx < g.HX ? 'straw.3' : 'straw.2') : (xx + yy) % 3 === 0 ? 'straw.0' : 'straw.1')));
      const crown = new Mask(48, 48).addEllipse(g.HX + 1, y + 6, 7, 3.4).subtract(Mask.rect(48, 48, 0, 0, 48, y + 4));
      crown.each((xx, yy) => c.set(xx, yy, P(xx < g.HX ? 'straw.2' : 'straw.1')));
      for (const [dx, col] of [[-5, 'blossom.3'], [-2, 'blossom.2'], [2, 'blossom.3']] as const) c.set(g.HX + dx, y + 2, P(col));
      hand(c, 'skin2', g.HX - 8, y + 1); hand(c, 'skin2', g.HX + 7, y + 1);
    },
  },
  hale: { tune: (c, g) => neckScarf(c, g, 'vermilion') },
  odessa: {
    tune: (c, g, e) => {
      if (e !== 'happy') return;
      // reading glasses pushed up into her hair
      const y = g.EY - 7;
      for (let x = g.nearEyeX - 4; x <= g.farEyeX + 3; x++) c.set(x, y, P(x === g.nearEyeX - 4 || x === g.nearEyeX + 1 || x === g.farEyeX || x === g.farEyeX + 3 ? 'straw.1' : 'straw.2'));
      c.set(g.nearEyeX - 2, y - 1, P('white'));
    },
  },
  pim: {
    tune: (c, g, e) => {
      if (e !== 'surprised') return;
      // hair spikier: extra spikes stand up
      const top = g.HY - g.ry;
      for (const [x, y] of [[g.HX - 3, top - 4], [g.HX + 2, top - 5], [g.HX + 6, top - 3], [g.HX - 8, top - 1]] as const)
        dots(c, [[0, 0, 'hair_chestnut.2'], [0, 1, 'hair_chestnut.1'], [-1, 2, 'hair_chestnut.1'], [0, 2, 'hair_chestnut.1'], [1, 2, 'hair_chestnut.0']], x, y);
    },
  },
  juno: {
    tune: (c, g, e) => {
      if (e !== 'neutral') return;
      // the lens held to one eye: the eye behind it magnified hugely
      const cx = g.nearEyeX - 1.5, cy = g.EY + 1;
      const ring = Mask.ellipse(48, 48, cx, cy, 5.2, 5.2), inner = ring.shrink(1);
      inner.each((x, y) => c.set(x, y, P(((x - cx) * -1 + (y - cy) * -1) > 3 ? 'mist.4' : 'mist.3')));
      const eye = Mask.ellipse(48, 48, cx + 0.5, cy + 0.5, 3.6, 2.6);
      eye.each((x, y) => c.set(x, y, P('paper.4')));
      Mask.ellipse(48, 48, cx + 1, cy + 0.8, 2.1, 2.3).each((x, y) => c.set(x, y, P(y > cy + 1 ? 'wood.2' : 'wood.1')));
      Mask.ellipse(48, 48, cx + 1, cy + 0.8, 1, 1.1).each((x, y) => c.set(x, y, P('ink.0')));
      c.set(Math.round(cx), Math.round(cy - 1), P('white')); c.set(Math.round(cx) - 1, Math.round(cy) - 1, P('white'));
      for (let x = Math.round(cx - 3); x <= Math.round(cx + 3); x++) c.set(x, Math.round(cy - 2.4), P('ink.1'));
      ring.each((x, y) => { if (!inner.has(x, y)) c.set(x, y, P(x + y < cx + cy ? 'straw.3' : 'straw.1')); });
      // handle down to her hand
      for (let y = Math.round(cy + 5); y < 48; y++) c.set(Math.round(cx - 3 - (y - cy - 5) * 0.3), y, P('wood.2'));
      hand(c, 'skin5', Math.round(cx - 9), g.chin + 3);
    },
  },
  fen: {
    vary: { sad: { headwear: { kind: 'felt_hat', main: 'earth', trim: 'clay', accent: 'autumn', dy: 2 } } },
    tune: (c, g) => {
      // patchwork: every patch a different cloth
      const top = g.chin + 2 - g.dy;
      const patches: Array<[number, number, number, number, string]> = [[-12, 5, 5, 4, 'clay'], [-6, 10, 4, 5, 'indigo'], [6, 6, 5, 4, 'straw'], [9, 11, 5, 5, 'clay'], [-14, 11, 4, 4, 'indigo']];
      for (const [dx, dy, w, h, r] of patches)
        for (let y = top + dy; y < top + dy + h; y++) for (let x = g.HX + dx; x < g.HX + dx + w; x++) {
          if (!c.get(x, y) || rampOf(c.get(x, y))?.name !== 'plum') continue;
          const edge = y === top + dy || x === g.HX + dx;
          c.set(x, y, P(`${r}.${edge ? 1 : x < g.HX ? 3 : 2}`));
        }
    },
  },
  yew: {
    tune: (c, g, e) => {
      if (e === 'surprised') hand(c, 'skin4', g.HX - 4, g.HY - g.ry - 2);
    },
  },
  berto: {
    tune: (c, g, e) => {
      neckScarf(c, g, 'vermilion');
      if (e === 'sad') dots(c, [[0, 0, 'sky.3'], [0, 1, 'sky.2'], [0, 3, 'sky.2']], g.nearEyeX - 3, g.EY + 3);
      if (e === 'sad') dots(c, [[0, 0, 'sky.3'], [0, 2, 'sky.2']], g.farEyeX + 1, g.EY + 3);
    },
  },
  maren: {
    vary: { surprised: { glasses: undefined } },
    tune: (c, g, e) => {
      // a few grey locs loose at the temple
      const x = g.L[g.EY] - 1;
      for (let y = g.EY - 3; y < g.EY + 6; y++) { c.set(x, y, P(y % 3 === 0 ? 'hair_grey.0' : 'hair_grey.1')); c.set(x + 1, y + 1, P(y % 2 ? 'hair_grey.2' : 'hair_grey.1')); }
      if (e === 'surprised') {
        const y = g.EY - 6;
        for (let xx = g.nearEyeX - 4; xx <= g.farEyeX + 2; xx++) c.set(xx, y, P('iron.2'));
      }
    },
  },
  linnet: {
    tune: (c, g) => {
      // star-chart tube strap across the chest, chalk stub behind the ear
      sash(c, g, 'wood', 2);
      dots(c, [[0, 0, 'paper.4'], [1, 0, 'paper.4'], [2, -1, 'paper.3']], g.L[g.EY] - 2, g.EY - 1);
    },
  },
  garrick: {
    tune: (c, g, e) => {
      if (e !== 'sad') return;
      // helmet off, held low: the lamp still lit
      const y = g.chin + 8;
      const m = new Mask(48, 48).addEllipse(g.HX + 9, y + 4, 6, 4.5).subtract(Mask.rect(48, 48, 0, y + 6, 48, 10));
      m.each((xx, yy) => c.set(xx, yy, P(xx < g.HX + 8 ? 'iron.3' : 'iron.2')));
      for (let xx = g.HX + 3; xx <= g.HX + 15; xx++) c.set(xx, y + 6, P('iron.1'));
      dots(c, [[0, 0, 'straw.2'], [1, 0, 'amber.4'], [2, 0, 'straw.2'], [1, -1, 'straw.3']], g.HX + 8, y + 1);
    },
  },
  bram: { tune: (c, g) => dots(c, [[0, 0, 'straw.3'], [1, 1, 'straw.2'], [2, 1, 'straw.3']], g.FX + 1, g.chin + 1) },
  nessa: {
    tune: (c, g, e) => {
      sash(c, g, 'vermilion', 2, 'straw');
      if (e === 'sad') {
        // hair falls further over her face
        for (let y = g.EY - 2; y < g.EY + 5; y++) for (let x = g.nearEyeX - 5; x <= g.nearEyeX + 1 - Math.max(0, y - g.EY - 2); x++) c.set(x, y, P(x < g.nearEyeX - 2 ? 'hair_black.2' : 'hair_black.1'));
      }
    },
  },
  anselm: {
    tuneTop: (c, g, e) => {
      if (e !== 'surprised') return;
      // hat blown back, hanging on its cord behind his head
      const cy = g.EY - 3;
      const m = new Mask(48, 48).addPolygon([[g.HX - 22, cy - 10], [g.HX - 8, cy - 14], [g.HX - 4, cy - 2], [g.HX - 18, cy + 4]]);
      m.each((x, y) => { const v = rampOf(c.get(x, y))?.name; if (v === 'paper' || v === 'mist') c.set(x, y, P((x + y) % 3 === 0 ? 'straw.1' : x < g.HX - 13 ? 'straw.3' : 'straw.2')); });
      for (let y = cy - 1; y < g.chin; y++) { const x = g.L[Math.min(y, g.chin)] - 1; if (rampOf(c.get(x, y))?.name === 'paper') c.set(x, y, P('bamboo.1')); }
    },
  },
  thessaly: {
    tune: (c, g, e) => {
      // one stubborn grey curl
      dots(c, [[0, 0, 'hair_grey.2'], [1, 0, 'hair_grey.1'], [1, 1, 'hair_grey.1'], [0, 2, 'hair_grey.2']], g.FX - 1, g.EY - 6);
      if (e === 'angry') {
        // pointing the fillet knife (playfully)
        hand(c, 'skin5', g.FX + 9, g.chin + 2);
        for (let i = 0; i < 7; i++) { c.set(g.FX + 14 + i, g.chin + 3 - Math.floor(i * 0.6), P(i < 6 ? 'iron.3' : 'iron.2')); c.set(g.FX + 14 + i, g.chin + 4 - Math.floor(i * 0.6), P('iron.2')); }
      }
    },
  },
  ysolde: {
    tune: (c, g) => {
      // silver tasting spoon on a chain
      const top = g.chin + 2 - g.dy;
      for (let y = top + 1; y < top + 9; y++) c.set(g.HX + 2 + Math.floor((y - top) * 0.25), y, P(y % 2 ? 'silver.2' : 'silver.1'));
      dots(c, [[0, 0, 'silver.3'], [1, 0, 'silver.2'], [0, 1, 'silver.2'], [1, 1, 'silver.1']], g.HX + 4, top + 9);
    },
  },
  stellan: {
    tune: (c, g) => {
      neckScarf(c, g, 'clay');
      // chalk tally marks on the jacket
      const top = g.chin + 2 - g.dy;
      for (const [dx, dy] of [[-10, 8], [-9, 8], [-8, 8], [-7, 8], [8, 10], [9, 10], [10, 10]] as const) { c.set(g.HX + dx, top + dy, P('paper.4')); c.set(g.HX + dx, top + dy + 1, P('paper.3')); }
      for (let x = -11; x <= -6; x++) c.set(g.HX + x, top + 9 - Math.floor((x + 11) * 0.4), P('paper.4'));
    },
  },
};
