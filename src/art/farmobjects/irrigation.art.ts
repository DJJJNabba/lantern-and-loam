/**
 * Irrigation and field gear: bamboo flume (connects set, dry + flowing), flume gate, drip head, paddy sluice,
 * scare-chimes and the mushroom log. Owner: art-farmobjects.
 *
 * FLUME FRAME LAYOUT (farm.flume, farm.paddy_sluice): frame = mask (N=1 E=2 S=4 W=8) is DRY. Flowing frames are
 * 16 + phase*16 + mask (phase 0..3) and each mask has a named anim `flow.<mask>` (4 frames, 6 fps).
 * farm.flume_gate: 0..15 open+dry, 16..31 closed, 32 + phase*16 + mask open+flowing; anims `flow.<mask>`.
 * farm.drip_head (object, 16x20): 0..15 dry, 16 + phase*16 + mask flowing; anims `flow.<mask>`.
 */
import type { AnimDef } from '@/core/art';
import { Mask, PixelCanvas, box3q, glint, hash3, outline, shadeBlob, sheet, sprite } from '@/art/kit';
import { bambooV, beamH, ellipseFace, postV } from './_lib';

const PHASES = 4;

/** `flow.<mask>` anims for a sheet whose flowing frames start at `base`. */
function flowAnims(base: number): Record<string, AnimDef> {
  const a: Record<string, AnimDef> = {};
  for (let m = 0; m < 16; m++) a[`flow.${m}`] = { frames: Array.from({ length: PHASES }, (_, p) => base + p * 16 + m), fps: 6 };
  return a;
}

interface Arms { n: boolean; e: boolean; s: boolean; w: boolean }
const armsOf = (m: number): Arms => ({ n: !!(m & 1), e: !!(m & 2), s: !!(m & 4), w: !!(m & 8) });

/**
 * Channel masks for a tile at vertical offset oy. Outer = the bamboo/stone body, inner = the open channel.
 * Horizontal channel: body rows 6..10, channel rows 7..8. Vertical: body cols 5..10, channel cols 6..8.
 */
function channel(w: number, h: number, a: Arms, oy: number): { outer: Mask; inner: Mask } {
  const outer = Mask.rect(w, h, 5, 6 + oy, 6, 5), inner = Mask.rect(w, h, 6, 7 + oy, 3, 2);
  if (a.e) { outer.addRect(10, 6 + oy, 6, 5); inner.addRect(8, 7 + oy, 8, 2); }
  if (a.w) { outer.addRect(0, 6 + oy, 6, 5); inner.addRect(0, 7 + oy, 8, 2); }
  if (a.n) { outer.addRect(5, oy, 6, 7); inner.addRect(6, oy, 3, 9); }
  if (a.s) { outer.addRect(5, 10 + oy, 6, 6); inner.addRect(6, 7 + oy, 3, 9); }
  return { outer, inner };
}

/** Paint the water (or dry bed) in the channel. phase < 0 = dry. */
function channelFill(c: PixelCanvas, inner: Mask, a: Arms, oy: number, phase: number, dry: [string, string]): void {
  inner.each((x, y) => {
    const ly = y - oy;
    const vertical = x >= 6 && x <= 8 && (ly < 7 || ly > 8);
    if (phase < 0) {
      // dry bed: shadow under the lit rim / left wall, a few dry leaves
      const shadow = vertical ? x === 6 : ly === 7;
      c.set(x, y, shadow ? dry[0] : dry[1]);
      if (hash3(x, y, 3) > 0.93) c.set(x, y, 'earth.3');
      return;
    }
    // flowing: bright water with dashes that travel E along rows and S along columns (period 8 px)
    const along = vertical ? ly : x, lane = vertical ? x - 6 : ly - 7;
    const k = (((along - phase * 2 - lane * 4) % 8) + 8) % 8;
    let col = lane === 0 && !vertical ? 'water.3' : 'water.4';
    if (vertical && lane === 0) col = 'water.3';
    if (k === 0) col = 'water.5';
    else if (k === 1) col = 'water.4';
    c.set(x, y, col);
  });
  void a;
}

/** Shade the body (rim / walls / lip) from its relation to the channel. ramp: bamboo or stone. */
function channelBody(c: PixelCanvas, outer: Mask, inner: Mask, oy: number, ramp: 'bamboo' | 'stone'): void {
  const st = ramp === 'bamboo' ? { rim: 3, left: 3, right: 1, lip: 2, under: 1, node: 1 } : { rim: 4, left: 3, right: 1, lip: 3, under: 1, node: 2 };
  outer.each((x, y) => {
    if (inner.has(x, y)) return;
    let s = st.under;
    if (inner.has(x, y + 1)) s = st.rim;
    else if (inner.has(x + 1, y)) s = st.left;
    else if (inner.has(x - 1, y)) s = st.right;
    else if (inner.has(x, y - 1)) s = st.lip;
    else if (inner.has(x + 1, y + 1)) s = st.rim;
    else if (inner.has(x - 1, y - 1)) s = st.lip - 1;
    if (ramp === 'stone' && hash3(x >> 1, y, 7) > 0.8) s = Math.max(1, s - 1);
    c.set(x, y, `${ramp}.${s}`);
  });
  if (ramp === 'bamboo') {
    // nodes: darker rings every 8 px along the tube (aligned to the tile so neighbours match)
    outer.each((x, y) => {
      if (inner.has(x, y)) return;
      const ly = y - oy;
      const horizontalPart = ly >= 6 && ly <= 10 && (x < 5 || x > 10);
      const verticalPart = (ly < 6 || ly > 10) && x >= 5 && x <= 10;
      if ((horizontalPart && (x === 2 || x === 13)) || (verticalPart && (ly === 2 || ly === 13))) c.set(x, y, `bamboo.${st.node}`);
    });
  }
}

/** Crossed support sticks (under horizontal runs) or side legs (vertical runs). */
function supports(c: PixelCanvas, a: Arms, oy: number): void {
  if (a.e || a.w || (!a.n && !a.s)) {
    if (!a.s) { c.line(5, 14 + oy, 9, 10 + oy, 'wood.2'); c.line(10, 14 + oy, 6, 10 + oy, 'wood.1'); }
    else { c.line(1, 14 + oy, 3, 10 + oy, 'wood.2'); c.line(14, 14 + oy, 12, 10 + oy, 'wood.1'); }
  } else {
    c.hline(3, 4, 12 + oy, 'wood.2'); c.hline(11, 12, 12 + oy, 'wood.1');
    c.set(3, 13 + oy, 'wood.1'); c.set(12, 13 + oy, 'wood.0');
  }
}

/** One flume tile (16x16 at oy). */
function flumeTile(c: PixelCanvas, mask: number, phase: number, ramp: 'bamboo' | 'stone', oy = 0): Arms {
  const a = armsOf(mask);
  if (ramp === 'bamboo') supports(c, a, oy);
  const { outer, inner } = channel(c.w, c.h, a, oy);
  channelBody(c, outer, inner, oy, ramp);
  channelFill(c, inner, a, oy, phase, ramp === 'bamboo' ? ['bamboo.0', 'bamboo.1'] : ['earth.1', 'earth.2']);
  return a;
}

/** Outline everything except the tile edges where an arm continues (so connected pieces join with no seam). */
function outlineOpen(c: PixelCanvas): void {
  outline(c, {});
}

// ---------------------------------------------------------------------------------------------- flume

const flume = sheet({
  id: 'obj.farm.flume', w: 16, h: 16, frames: 16 + 16 * PHASES, anims: flowAnims(16),
  meta: { connects: true, shadow: 'none', flowBase: 16, flowPhases: PHASES },
  draw: (c, f) => {
    const mask = f & 15, phase = f < 16 ? -1 : Math.floor((f - 16) / 16);
    flumeTile(c, mask, phase, 'bamboo');
    outlineOpen(c);
  },
});

// ---------------------------------------------------------------------------------------------- flume gate

/** Little paddle-gate frame straddling the channel. */
function gateFrame(c: PixelCanvas, closed: boolean): void {
  postV(c, 3, 2, 12, 'wood', 3, 1);
  postV(c, 11, 2, 12, 'wood', 2, 1);
  beamH(c, 2, 13, 1, 2, 'wood', 4);
  if (closed) {
    box3q(c, 5, 5, 6, 1, 5, { ramp: 'wood', steps: [5, 4, 3, 2, 1] });
    c.hline(5, 10, 8, 'wood.1');
  } else {
    box3q(c, 5, 3, 6, 1, 2, { ramp: 'wood', steps: [5, 4, 3, 2, 1] });
  }
  // the handle on top
  c.vline(7, 0, 1, 'wood.4'); c.vline(8, 0, 1, 'wood.2');
}

const flumeGate = sheet({
  id: 'obj.farm.flume_gate', w: 16, h: 16, frames: 32 + 16 * PHASES, anims: flowAnims(32),
  meta: { connects: true, shadow: 'none', closedBase: 16, flowBase: 32, flowPhases: PHASES },
  draw: (c, f) => {
    const mask = f & 15;
    const closed = f >= 16 && f < 32;
    const phase = f < 32 ? -1 : Math.floor((f - 32) / 16);
    flumeTile(c, mask, phase, 'bamboo');
    gateFrame(c, closed);
    outlineOpen(c);
  },
});

// ---------------------------------------------------------------------------------------------- drip head

const dripHead = sheet({
  id: 'obj.farm.drip_head', w: 16, h: 22, frames: 16 + 16 * PHASES, anims: flowAnims(16),
  meta: { connects: true, shadow: 'blob', flowBase: 16, flowPhases: PHASES },
  draw: (c, f) => {
    const mask = f & 15, phase = f < 16 ? -1 : Math.floor((f - 16) / 16);
    const oy = 6;
    flumeTile(c, mask, phase, 'bamboo', oy);
    // wet ring on the ground while flowing
    if (phase >= 0) for (const [x, y] of [[2, 19], [3, 20], [12, 20], [13, 19], [7, 21], [8, 21]] as const) c.set(x, y, 'earth.1');
    // clay drip head on a bamboo riser: squat pot, ring of pin-holes, little cap knob
    bambooV(c, 7, 8, 14, 4);
    const pot = Mask.ellipse(c.w, c.h, 8, 6.5, 3.6, 2.6);
    shadeBlob(c, pot, { ramp: 'clay', ambient: 0.25 });
    c.hline(5, 10, 4, 'clay.2'); c.hline(6, 9, 3, 'clay.3'); c.set(6, 3, 'clay.3');
    c.rect(7, 1, 2, 2, 'clay.2'); c.set(7, 1, 'clay.3');
    for (const x of [5, 7, 9, 11]) c.set(x, 7, 'clay.0');
    outline(c, {});
    if (phase >= 0) {
      // droplets weeping from the holes in a little crown
      for (const [x, dir, k] of [[4, -1, 0], [5, -1, 2], [11, 1, 1], [12, 1, 3]] as const) {
        const p = (phase + k) % PHASES;
        c.set(x + dir * p, 8 + p * 2 + (p > 1 ? p - 1 : 0), p === 0 ? 'water.4' : 'water.5');
      }
    }
  },
});

// ---------------------------------------------------------------------------------------------- paddy sluice

const paddySluice = sheet({
  id: 'obj.farm.paddy_sluice', w: 16, h: 16, frames: 16 + 16 * PHASES, anims: flowAnims(16),
  meta: { connects: true, shadow: 'none', flowBase: 16, flowPhases: PHASES },
  draw: (c, f) => {
    const mask = f & 15, phase = f < 16 ? -1 : Math.floor((f - 16) / 16);
    const a = flumeTile(c, mask, phase, 'stone');
    // a wide stone apron around the notch + the slotted wooden board
    const apron = Mask.rect(c.w, c.h, 3, 4, 10, 9).subtract(channel(c.w, c.h, a, 0).outer);
    apron.each((x, y) => c.set(x, y, (x + (y >> 1)) % 4 === 0 ? 'stone.1' : y < 7 ? 'stone.4' : x > 10 ? 'stone.2' : 'stone.3'));
    // board standing in grooves, a notch cut in its top through which water spills
    box3q(c, 4, 5, 8, 1, 3, { ramp: 'wood', steps: [4, 3, 3, 2, 1] });
    c.rect(7, 5, 2, 2, phase >= 0 ? 'water.4' : 'wood.0');
    if (phase >= 0) { c.set(7, 7, 'water.5'); c.set(8, 7 + (phase % 2), 'water.5'); c.set(7, 8, 'water.4'); }
    outline(c, {});
  },
});

// ---------------------------------------------------------------------------------------------- scare-chimes

/** Bamboo post, cedar crossbar, hanging bamboo tubes and shell pieces. Frames: 0 rest, 1 swing left, 2 swing right. */
function scareChime(c: PixelCanvas, f: number): void {
  bambooV(c, 7, 6, 30, 6);
  // little thatched cap
  c.hline(5, 10, 3, 'straw.4'); c.hline(4, 11, 4, 'straw.3'); c.hline(4, 11, 5, 'straw.1'); c.set(4, 4, 'straw.4');
  beamH(c, 1, 14, 8, 2, 'wood', 4);
  const sw = [0, -1, 1][f];
  const tubes: Array<[number, number, string]> = [[2, 7, 'bamboo'], [5, 9, 'bamboo'], [10, 8, 'bamboo'], [13, 6, 'bamboo']];
  for (const [x, len] of tubes) {
    c.set(x, 10, 'straw.1');
    const tx = x + sw;
    for (let y = 11; y < 11 + len; y++) { c.set(tx, y, y === 11 ? 'bamboo.4' : 'bamboo.3'); }
    c.set(tx, 10 + len, 'bamboo.1');
  }
  // shell pieces on short strings
  for (const [x, y] of [[4, 15], [11, 17]] as const) {
    c.set(x - sw, y - 1, 'straw.1');
    c.rect(x - sw, y, 2, 2, 'paper.4'); c.set(x - sw + 1, y + 1, 'paper.2');
  }
  // foot stake
  c.set(6, 30, 'earth.2'); c.set(9, 30, 'earth.1');
}

/** Cedar post, slate cap, three bronze bells and a red tassel. */
function bronzeChime(c: PixelCanvas, f: number): void {
  postV(c, 7, 6, 30, 'wood', 3, 1);
  for (let y = 1; y <= 5; y++) {
    const inset = Math.max(0, 4 - y) * 2;
    for (let x = 2 + inset; x <= 13 - inset; x++) c.set(x, y, y === 5 ? 'slate.1' : x < 7 ? 'slate.4' : x < 10 ? 'slate.3' : 'slate.2');
  }
  c.set(1, 4, 'slate.3'); c.set(14, 4, 'slate.2');
  beamH(c, 1, 14, 7, 2, 'wood', 4);
  const sw = [0, -1, 1][f];
  for (const [x, y0] of [[3, 9], [8, 11], [12, 9]] as const) {
    c.set(x, y0, 'straw.1');
    const bx = x + (x === 8 ? 0 : sw), by = y0 + 1;
    const bell = new Mask(c.w, c.h).addRect(bx - 1, by, 3, 2).addRect(bx - 2, by + 2, 5, 1);
    shadeBlob(c, bell, { ramp: 'copper', from: 1, to: 3 });
    c.set(bx - 1, by, 'straw.4');
    c.set(bx, by + 3, 'copper.0');
  }
  c.vline(8, 15, 17, 'vermilion.2'); c.set(7 + sw, 18, 'vermilion.3'); c.set(8, 18, 'vermilion.1');
}

const chimeAnims: Record<string, AnimDef> = { idle: { frames: [0], fps: 1 }, ring: { frames: [0, 1, 0, 2], fps: 6 } };

const scare = sheet({
  id: 'obj.farm.scare_chime', w: 16, h: 32, frames: 3, anims: chimeAnims, meta: { sway: 1, shadow: 'blob' },
  draw: (c, f) => { scareChime(c, f); outline(c, {}); glint(c, 4 - [0, -1, 1][f], 15, 'snow.3'); },
});
const bronze = sheet({
  id: 'obj.farm.bronze_scare_chime', w: 16, h: 32, frames: 3, anims: chimeAnims, meta: { sway: 1, shadow: 'blob' },
  draw: (c, f) => { bronzeChime(c, f); outline(c, {}); glint(c, 2 + [0, -1, 1][f], 10, 'snow.3'); },
});

// ---------------------------------------------------------------------------------------------- mushroom log

const mushroomLog = sprite({
  id: 'obj.farm.mushroom_log', w: 16, h: 14, meta: { shadow: 'blob' },
  draw: (c) => {
    // lying log: horizontal cylinder (light from above), cut end on the left
    const body = Mask.rect(c.w, c.h, 3, 5, 12, 7);
    body.each((x, y) => {
      const v = (y - 5) / 6;
      const s = v < 0.2 ? 3 : v < 0.6 ? 2 : 1;
      c.set(x, y, hash3(x >> 1, y, 4) > 0.82 ? 'wood.1' : `wood.${s}`);
    });
    // bark ridges
    for (let x = 4; x < 15; x += 3) c.set(x, 8 + (x % 2), 'wood.0');
    // drilled holes with wax plugs
    for (const [x, y] of [[6, 7], [10, 6], [12, 9], [8, 10]] as const) { c.set(x, y, 'wood.0'); c.set(x + 1, y, 'straw.2'); }
    // cut end: rings
    const end = Mask.ellipse(c.w, c.h, 3, 8.5, 2.6, 3.6);
    end.each((x, y) => {
      const d = Math.hypot((x + 0.5 - 3) / 2.6, (y + 0.5 - 8.5) / 3.6);
      c.set(x, y, d > 0.75 ? 'wood.2' : d > 0.45 ? 'wood.5' : d > 0.25 ? 'wood.4' : 'wood.3');
    });
    // moss on top
    for (const [x, y] of [[6, 5], [7, 5], [8, 4], [9, 5], [13, 5], [12, 5]] as const) c.set(x, y, hash3(x, y, 2) > 0.5 ? 'moss.4' : 'moss.3');
    outline(c, {});
  },
});

export default [flume, flumeGate, dripHead, paddySluice, scare, bronze, mushroomLog];
