/**
 * Weapons (24): blades, staffs, sickles, mallets. Same diagonal convention as tools: butt at the bottom-left, hand at
 * GRIP (3,12), business end upper-right. Grandeur climbs with level: farm-yard starts, ornate late pieces with
 * spirit / ember / moonsteel accents.
 */
import { icon, type PixelCanvas } from '@/art/kit';
import type { SpriteSource } from '@/core/art';
import { GRIP, handle, overlay } from './lib';

/** Diagonal coordinates: s = x - y runs along the weapon towards the tip; p = x + y runs across it (15/16 = centre). */
function diag(c: PixelCanvas, fn: (s: number, p: number, x: number, y: number) => string | null | undefined): void {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const v = fn(x - y, x + y, x, y); if (v) c.set(x, y, v); }
}

const meta = { grip: [...GRIP] };
const W = (id: string, draw: (c: PixelCanvas) => void): SpriteSource => icon({ id, meta, draw });

// ------------------------------------------------------------------------------------------------ blades
interface BladeOpts {
  /** s of the tip (11 = (13,2)). */
  tip: number;
  /** blade starts at this s (just above the guard). */
  base?: number;
  /** half-width in p units: 1 = 2 px wide, 1.5 = 3 px. */
  half?: number;
  /** [edge-light, light, mid, dark]. */
  steel: [string, string, string, string];
  /** fuller (dark centre line) colour. */
  fuller?: string;
  guard: [string, string];
  /** guard half-span in p. */
  guardSpan?: number;
  grip: [string, string];
  pommel: [string, string];
}

function blade(c: PixelCanvas, o: BladeOpts): void {
  const base = o.base ?? -5, half = o.half ?? 1;
  const [edge, light, mid, dark] = o.steel;
  diag(c, (s, p) => {
    // blade body, tapering over the last 3 units to the tip
    if (s >= base && s <= o.tip) {
      const taper = s > o.tip - 3 ? (o.tip - s) / 3 : 1;
      const h = Math.max(0.5, half * taper + (taper < 1 ? 0.2 : 0));
      const d = p - (half >= 1.5 ? 15.5 : 15);
      if (Math.abs(d) > h + 0.01) return null;
      if (o.fuller && Math.abs(d) < 0.6 && s < o.tip - 3 && s > base + 1 && half >= 1.5) return o.fuller;
      if (d < -half + 0.6) return edge;      // upper-left edge, honed and lit
      if (d > half - 0.6) return dark;       // lower-right edge in shade
      return d < 0 ? light : mid;
    }
    // guard: a short bar across the blade
    if (s === base - 1 || s === base - 2) {
      const span = o.guardSpan ?? 2.5;
      if (Math.abs(p - 15.5) <= span) return p < 15.5 || s === base - 1 ? o.guard[0] : o.guard[1];
    }
    // grip (wrapped) and pommel
    if (s >= -12 && s <= base - 3 && (p === 15 || p === 16)) return (s + p) % 2 === 0 ? o.grip[0] : o.grip[1];
    if (s >= -14 && s <= -13 && p >= 14 && p <= 17) return p <= 15 ? o.pommel[0] : o.pommel[1];
    return null;
  });
}

// ------------------------------------------------------------------------------------------------ staffs
function staff(c: PixelCanvas, o: { top: number; lit: string; dark: string }): void {
  handle(c, { top: o.top, lit: o.lit, dark: o.dark });
}

// ------------------------------------------------------------------------------------------------ sickles
/** Crescent blade on a short haft (shared with the tool sickle geometry, parameterised). */
function crescent(c: PixelCanvas, o: { cx?: number; cy?: number; r?: number; end?: number; thick?: number; inner: string; body: string; back: string; tipCol?: string }): void {
  const cx = o.cx ?? 10.2, cy = o.cy ?? 7.2, R = o.r ?? 5.3, end = o.end ?? 385, th = o.thick ?? 2.1;
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) {
      const r = Math.hypot(x - cx, y - cy);
      const a0 = Math.atan2(y - cy, x - cx) * 180 / Math.PI;
      const ang = a0 < 135 ? a0 + 360 : a0;
      const u = (ang - 135) / (end - 135);
      if (u < 0 || u > 1) continue;
      const outer = R - u * 1.1, inner = outer - (0.9 + th * Math.sin(Math.PI * Math.min(1, u * 0.95 + 0.12)));
      if (r > outer || r < inner) continue;
      c.set(x, y, u > 0.93 && o.tipCol ? o.tipCol : r < inner + 0.9 ? o.inner : r > outer - 0.9 ? o.back : o.body);
    }
}

// ------------------------------------------------------------------------------------------------ mallets
/** A cylindrical mallet head set across the haft top: axis along p, end cap (lit) at the upper-left end. */
function malletHead(c: PixelCanvas, o: { sc: number; pc: number; hs: number; hp: number; side: [string, string, string]; cap: [string, string]; bands?: { at: number[]; col: [string, string] } }): void {
  diag(c, (s, p) => {
    const ds = s - o.sc, dp = p - o.pc;
    if (Math.abs(ds) > o.hs || Math.abs(dp) > o.hp) return null;
    if (dp < -o.hp + 1.5) return ds > 0 ? o.cap[0] : o.cap[1];            // lit end face
    if (o.bands && o.bands.at.some((b) => Math.abs(dp - b) < 0.6)) return ds > 0 ? o.bands.col[0] : o.bands.col[1];
    return ds > o.hs - 1.2 ? o.side[0] : ds < -o.hs + 1.2 ? o.side[2] : o.side[1];
  });
}

// ================================================================================================= the 24
const weapons: SpriteSource[] = [
  // ---- blades
  W('item.rusted_delver_blade', (c) => {
    blade(c, { tip: 8, half: 1.5, steel: ['iron.3', 'iron.2', 'iron.2', 'iron.1'], guard: ['iron.3', 'iron.0'], guardSpan: 3, grip: ['straw.2', 'straw.1'], pommel: ['wood.3', 'wood.1'] });
    for (const [x, y] of [[8, 6], [10, 5], [7, 8], [11, 3]] as const) if (c.get(x, y)) c.set(x, y, 'clay.1');
    c.set(9, 6, 'clay.2'); c.set(10, 4, 0);
  }),
  W('item.copper_shortblade', (c) => {
    blade(c, { tip: 9, half: 1.5, steel: ['copper.3', 'copper.2', 'copper.2', 'copper.0'], guard: ['straw.4', 'straw.1'], guardSpan: 3.5, grip: ['earth.3', 'earth.1'], pommel: ['straw.3', 'straw.1'] });
    c.set(8, 5, 'white');
  }),
  W('item.iron_hewing_blade', (c) => {
    blade(c, { tip: 10, half: 1.5, steel: ['iron.3', 'iron.2', 'iron.2', 'iron.1'], fuller: 'iron.1', guard: ['iron.3', 'iron.0'], guardSpan: 3, grip: ['indigo.3', 'indigo.1'], pommel: ['iron.3', 'iron.1'] });
    c.set(9, 4, 'white');
  }),
  W('item.vault_sword', (c) => {
    blade(c, { tip: 12, half: 1, steel: ['silver.3', 'silver.2', 'iron.2', 'iron.1'], guard: ['straw.3', 'straw.1'], guardSpan: 3.5, grip: ['wood.2', 'wood.1'], pommel: ['straw.2', 'straw.1'] });
    // pommel: a tiny bronze lantern (unlit), roof + paper
    overlay(c, { r: 'straw.3', R: 'straw.1', p: 'paper.3', P: 'paper.1' }, `
      ................
      ................
      ................
      ................
      ................
      ................
      ................
      ................
      ................
      ................
      ................
      ................
      .rR.............
      pPp.............
      .R..............`);
    c.set(11, 3, 'white');
  }),
  W('item.seamcutter', (c) => {
    blade(c, { tip: 11, half: 1.5, steel: ['spirit.3', 'mist.3', 'slate.3', 'slate.1'], fuller: 'slate.2', guard: ['silver.3', 'silver.1'], guardSpan: 3, grip: ['mist.1', 'slate.1'], pommel: ['spirit.2', 'spirit.1'] });
    // mistglass edge: a faint spirit shimmer along the honed side
    for (const [x, y] of [[6, 7], [8, 5], [10, 3]] as const) if (c.get(x, y)) c.set(x, y, 'spirit.2');
    c.set(10, 4, 'white');
  }),
  W('item.moonsteel_longblade', (c) => {
    blade(c, { tip: 12, base: -4, half: 1.5, steel: ['moonsteel.3', 'moonsteel.2', 'moonsteel.2', 'moonsteel.1'], fuller: 'indigo.3', guard: ['straw.4', 'straw.2'], guardSpan: 4, grip: ['plum.3', 'plum.1'], pommel: ['spirit.3', 'spirit.1'] });
    // crescent guard tips curl towards the blade
    c.set(4, 8, 'straw.3'); c.set(8, 12, 'straw.2');
    c.set(10, 4, 'white'); c.set(7, 8, 'spirit.3');
  }),

  // ---- staffs
  W('item.cedar_staff', (c) => {
    staff(c, { top: 3, lit: 'wood.4', dark: 'wood.2' });
    overlay(c, { a: 'wood.5', b: 'wood.4', d: 'wood.2', e: 'wood.1', r: 'autumn.5', R: 'autumn.4' }, `
      ................
      ...........bbd..
      ..........abbde.
      ..........bbdde.
      .........r.dde..
      .........R......
      ................
      ......bd........
      ................
      ...bd...........`);
  }),
  W('item.lantern_pole', (c) => {
    staff(c, { top: 4, lit: 'bamboo.3', dark: 'bamboo.1' });
    // brass lamplighter's hook
    overlay(c, { h: 'straw.4', H: 'straw.3', j: 'straw.1' }, `
      ................
      ...........hHj..
      ..........h...j.
      ..........H...j.
      ..........jj.Hj.
      ..........H.....`);
    c.set(6, 9, 'bamboo.0'); c.set(9, 6, 'bamboo.0');
  }),
  W('item.iron_shod_staff', (c) => {
    staff(c, { top: 2, lit: 'wood.4', dark: 'wood.2' });
    for (const [x, y] of [[12, 2], [13, 2], [11, 3], [12, 3]] as const) c.set(x, y, x + y === 14 ? 'iron.3' : 'iron.1');
    for (const [x, y] of [[1, 14], [2, 14], [2, 13], [3, 13]] as const) c.set(x, y, x + y === 15 ? 'iron.3' : 'iron.1');
    c.set(7, 8, 'iron.2'); c.set(8, 8, 'iron.1');
    c.set(13, 1, 'iron.3'); c.set(12, 2, 'white');
  }),
  W('item.keepers_pole', (c) => {
    staff(c, { top: 6, lit: 'wood.3', dark: 'wood.1' });
    // a bronze lamp-cage holding a small patient flame
    overlay(c, { r: 'straw.3', R: 'straw.1', A: 'amber.4', B: 'amber.3', C: 'amber.2', s: 'copper.2' }, `
      ................
      ..........rrR...
      .........r.s.R..
      .........rABCR..
      .........rBACR..
      .........rCCCR..
      .........RRRRR..
      ..........R.....`);
  }),
  W('item.fogpiercer_staff', (c) => {
    staff(c, { top: 5, lit: 'slate.3', dark: 'slate.1' });
    overlay(c, { a: 'snow.3', b: 'mist.3', c: 'spirit.2', d: 'spirit.1', s: 'silver.3', S: 'silver.1', f: 'mist.2' }, `
      ................
      .............a..
      ............abc.
      ...........abcd.
      ..........abcd..
      .........sbcd...
      .........sS.....
      ................
      ......fff.......
      .....ff.........`);
  }),
  W('item.emberwood_staff', (c) => {
    staff(c, { top: 5, lit: 'wood.2', dark: 'wood.1' });
    // twisted root crown cradling an ember core; glowing cracks down the shaft
    overlay(c, { a: 'wood.3', b: 'wood.2', d: 'wood.1', e: 'ember.3', f: 'ember.2', g: 'ember.1' }, `
      ................
      ..........a..a..
      ..........ba.bd.
      ..........befbd.
      .........abfgd..
      ..........bdd...
      .........f......
      ................
      .......g........
      ................
      .....f..........`);
  }),

  // ---- sickles
  W('item.grass_hook', (c) => {
    handle(c, { top: 9, lit: 'wood.4', dark: 'wood.2' });
    crescent(c, { inner: 'iron.3', body: 'iron.2', back: 'iron.1' });
    for (const [x, y] of [[6, 4], [7, 3], [9, 2]] as const) if (c.get(x, y)) c.set(x, y, 'grass.3');
  }),
  W('item.moss_reaper', (c) => {
    handle(c, { top: 9, lit: 'wood.3', dark: 'wood.1' });
    crescent(c, { r: 4.9, inner: 'iron.3', body: 'iron.2', back: 'iron.1' });
    // fur of moss along the back
    for (const [x, y] of [[5, 5], [6, 3], [5, 4], [7, 2], [8, 2], [10, 1], [11, 2], [9, 1]] as const) c.set(x, y, (x + y) % 2 ? 'moss.3' : 'moss.4');
    c.set(6, 4, 'moss.2');
  }),
  W('item.whisker_crescent', (c) => {
    handle(c, { top: 9, lit: 'paper.2', dark: 'paper.0' });
    crescent(c, { r: 5.6, thick: 2.4, inner: 'snow.2', body: 'paper.3', back: 'paper.1', end: 395 });
    c.set(7, 3, 'white');
  }),
  W('item.silver_moon_sickle', (c) => {
    handle(c, { top: 9, lit: 'vermilion.3', dark: 'vermilion.1' });
    crescent(c, { r: 5.7, thick: 1.5, inner: 'white', body: 'silver.2', back: 'silver.1', end: 400 });
    c.set(7, 8, 'straw.3');
  }),
  W('item.glasswing_sickle', (c) => {
    handle(c, { top: 9, lit: 'slate.3', dark: 'slate.1' });
    crescent(c, { r: 5.6, thick: 2.4, inner: 'snow.3', body: 'sky.2', back: 'sky.1', end: 390 });
    // fused scale seams
    for (const [x, y] of [[6, 4], [8, 2], [11, 2], [13, 4]] as const) if (c.get(x, y)) c.set(x, y, 'sky.0');
    c.set(7, 3, 'white');
  }),
  W('item.cinder_crescent', (c) => {
    handle(c, { top: 9, lit: 'stone.2', dark: 'stone.0' });
    crescent(c, { r: 5.6, thick: 2.4, inner: 'ember.2', body: 'ink.1', back: 'ink.0', end: 395, tipCol: 'ember.3' });
    c.set(8, 4, 'ember.3');
  }),

  // ---- mallets
  W('item.rice_pounder', (c) => {
    handle(c, { top: 6, lit: 'wood.4', dark: 'wood.2' });
    malletHead(c, { sc: 5.5, pc: 15.5, hs: 2.6, hp: 5, side: ['wood.4', 'wood.3', 'wood.2'], cap: ['wood.5', 'wood.4'] });
    for (const [x, y] of [[9, 2], [12, 5], [13, 7], [10, 4]] as const) if (c.get(x, y)) c.set(x, y, 'paper.4');
  }),
  W('item.crock_breaker', (c) => {
    handle(c, { top: 6, lit: 'wood.3', dark: 'wood.1' });
    malletHead(c, { sc: 5.5, pc: 15.5, hs: 2.6, hp: 5, side: ['clay.3', 'clay.2', 'clay.1'], cap: ['clay.3', 'clay.2'], bands: { at: [-1.5, 3], col: ['iron.2', 'iron.1'] } });
    c.set(11, 4, 'plum.2');
  }),
  W('item.cooper_mallet', (c) => {
    handle(c, { top: 6, lit: 'wood.4', dark: 'wood.2' });
    malletHead(c, { sc: 5.5, pc: 15.5, hs: 3.1, hp: 5.5, side: ['wood.5', 'wood.4', 'wood.3'], cap: ['paper.3', 'wood.5'], bands: { at: [0], col: ['wood.3', 'wood.2'] } });
  }),
  W('item.stonebreaker_maul', (c) => {
    handle(c, { top: 5, lit: 'wood.4', dark: 'wood.2' });
    malletHead(c, { sc: 6.5, pc: 15.5, hs: 3.1, hp: 5.5, side: ['stone.4', 'stone.3', 'stone.2'], cap: ['stone.5', 'stone.4'], bands: { at: [3.5], col: ['iron.2', 'iron.1'] } });
    c.set(10, 4, 'stone.2'); c.set(12, 6, 'stone.2');
  }),
  W('item.kilnback_maul', (c) => {
    handle(c, { top: 5, lit: 'wood.2', dark: 'wood.1' });
    malletHead(c, { sc: 6.5, pc: 15.5, hs: 3.1, hp: 5.5, side: ['clay.2', 'clay.1', 'clay.0'], cap: ['clay.3', 'clay.2'] });
    // glowing cracks
    for (const [x, y] of [[10, 3], [11, 4], [11, 5], [12, 6], [13, 6]] as const) if (c.get(x, y)) c.set(x, y, 'ember.2');
    c.set(11, 4, 'ember.3'); c.set(9, 5, 'ember.1');
  }),
  W('item.heartstone_mallet', (c) => {
    handle(c, { top: 5, lit: 'moonsteel.2', dark: 'moonsteel.1' });
    malletHead(c, { sc: 6.5, pc: 15.5, hs: 3.1, hp: 5.5, side: ['snow.2', 'mist.3', 'mist.1'], cap: ['white', 'snow.2'], bands: { at: [-2, 3.5], col: ['moonsteel.3', 'moonsteel.1'] } });
    c.set(11, 5, 'blossom.3'); c.set(12, 5, 'blossom.2'); c.set(11, 6, 'blossom.2');
  }),
];

export default weapons;
