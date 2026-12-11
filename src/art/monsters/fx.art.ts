/**
 * Combat FX for the Depths: projectiles (`fx.proj.<id>`, 2-frame spin unless noted, anchor centre), the generic
 * monster spawn puff and death poof, and ground telegraph markers (`fx.telegraph.*`, soft emissive warning colour
 * with per-pixel alpha so they read in a dark cave). See README.md for sizes and frame meanings.
 */
import type { SpriteSource } from '@/core/art';
import { Mask, PixelCanvas, outline, sheet, type Ink } from '@/art/kit';
import { C, E, P, blob, dots, poof } from './lib';

/** Small projectile: draw(c, frame) on an s×s canvas, outlined, 2 frames. */
function proj(id: string, s: number, draw: (c: PixelCanvas, f: number) => void, o: { frames?: number; outline?: boolean; meta?: Record<string, unknown> } = {}): SpriteSource {
  const n = o.frames ?? 2;
  return sheet({
    id, w: s, h: s, frames: n, anchor: 'c', meta: { shadow: 'blob', ...o.meta },
    anims: { fly: { frames: Array.from({ length: n }, (_, i) => i), fps: 10 } },
    draw: (c, f) => { draw(c, f); if (o.outline !== false) outlineDark(c); },
  });
}
/** Outline in ink (never an emissive outline). */
function outlineDark(c: PixelCanvas): void { outline(c, { color: 'ink.1' }); }

const ball = (c: PixelCanvas, cx: number, cy: number, r: number, ramp: Ink[] | string): Mask => blob(c, E(c, cx, cy, r, r), ramp, { ambient: 0.4 });

const PROJ: SpriteSource[] = [
  // drip-eft / gutterwhisker: a bead of cold water
  proj('fx.proj.water_bead', 8, (c, f) => {
    ball(c, 4, 4, 2.6, ['water.2', 'water.3', 'water.4', 'water.5']);
    c.set(f ? 4 : 3, 3, 'white');
  }),
  // generic spit glob (brine)
  proj('fx.proj.spit_glob', 8, (c, f) => {
    blob(c, E(c, 4, 4, f ? 2.8 : 2.4, f ? 2.2 : 2.6), ['bamboo.1', 'bamboo.2', 'bamboo.3', 'bamboo.4'], {});
    c.set(3, 3, 'water.5');
  }),
  // slag spitter: molten glob, emissive
  proj('fx.proj.slag_glob', 10, (c, f) => {
    blob(c, E(c, 5, 5, 3.2, 3), 'ember', { from: 0, to: 3 });
    dots(c, f ? [[4, 4, 'amber.4'], [6, 6, 'ember.1']] : [[5, 4, 'amber.4'], [3, 6, 'ember.1']]);
  }),
  // kilnback coal (lobbed), emissive
  proj('fx.proj.ember_coal', 10, (c, f) => {
    blob(c, P(c, f ? [[2, 4], [5, 2], [8, 4], [7, 8], [3, 8]] : [[2, 3], [6, 2], [8, 6], [5, 8], [2, 7]]), ['ink.1', 'stone.1', 'stone.2'], {});
    dots(c, f ? [[4, 5, 'ember.3'], [5, 4, 'ember.2'], [6, 6, 'ember.1']] : [[5, 5, 'ember.3'], [4, 4, 'ember.2'], [3, 6, 'ember.1']]);
  }),
  // small spark (ember trails, beetles)
  proj('fx.proj.ember_spark', 6, (c, f) => {
    dots(c, f ? [[3, 2, 'ember.3'], [2, 3, 'ember.2'], [3, 3, 'amber.4'], [4, 3, 'ember.2'], [3, 4, 'ember.1']]
      : [[2, 2, 'ember.2'], [4, 2, 'ember.1'], [3, 3, 'amber.4'], [2, 4, 'ember.1'], [4, 4, 'ember.2']]);
  }, { outline: false }),
  // vein knot: a spinning shard of ore
  proj('fx.proj.ore_shard', 10, (c, f) => {
    const pts: Array<[number, number]> = f ? [[1, 5], [5, 2], [9, 5], [5, 7]] : [[5, 1], [7, 5], [5, 9], [3, 5]];
    blob(c, P(c, pts), ['moonsteel.0', 'moonsteel.1', 'silver.2', 'moonsteel.3'], { ambient: 0.4 });
    c.set(f ? 4 : 5, f ? 4 : 3, 'white');
  }),
  // seams: crystal shard and mist dart
  proj('fx.proj.crystal_shard', 10, (c, f) => {
    const pts: Array<[number, number]> = f ? [[1, 6], [7, 2], [9, 3], [3, 8]] : [[2, 2], [4, 1], [8, 7], [6, 9]];
    blob(c, P(c, pts), ['sky.0', 'sky.1', 'sky.2', 'snow.3'], { ambient: 0.45 });
    c.set(f ? 6 : 4, f ? 4 : 3, 'white');
  }),
  proj('fx.proj.mist_dart', 12, (c, f) => {
    blob(c, C(c, 2, 6, 10, 6, 1.2, 2.2), ['mist.1', 'mist.2', 'mist.3', 'snow.3'], {});
    dots(c, f ? [[1, 5, 'mist.3'], [0, 7, 'mist.2']] : [[1, 7, 'mist.3'], [0, 5, 'mist.2']]);
    c.set(9, 5, 'spirit.3');
  }),
  // unlit keeper phase two: a slow homing blue flame; gloom wisps' bolt
  proj('fx.proj.wisp_bolt', 12, (c, f) => {
    const flame = C(c, 6, 8, 6 + (f ? 1 : -1), 2, 3, 0.6);
    blob(c, flame, 'spirit', { from: 0, to: 3 });
    dots(c, [[6, 7, 'white'], [5, 8, 'spirit.3'], [6, 8, 'spirit.3']]);
  }),
  // bell hermit ring segment (tile it around the ring; the gap is left by the game) + a grown-ring strip
  proj('fx.proj.sound_ring.seg', 8, (c, f) => {
    for (let x = 0; x < 8; x++) { c.set(x, 3 + (f && x % 4 === 0 ? 1 : 0), 'straw.4'); c.set(x, 4, 'straw.3'); }
  }, { outline: false, meta: { tile: 'x', note: 'arc segment; draw along the ring' } }),
  // dream swell moonlight ring segment
  proj('fx.proj.moon_ring.seg', 8, (c, f) => {
    for (let x = 0; x < 8; x++) { c.set(x, 3, f && x % 3 === 0 ? 'white' : 'moonsteel.3'); c.set(x, 4, 'moonsteel.2'); }
  }, { outline: false, meta: { tile: 'x' } }),
];

/** Bell hermit ring as a growing strip: 6 frames, radius 4 -> 15 px, one 40° gap facing +x (rotate to aim). */
const soundRing = sheet({
  id: 'fx.proj.sound_ring', w: 32, h: 32, frames: 6, anchor: 'c', meta: { shadow: 'none', radii: [4, 6, 8, 10, 12, 15], gapDeg: 40 },
  anims: { grow: { frames: [0, 1, 2, 3, 4, 5], fps: 10, loop: false } },
  draw: (c, f) => {
    const r = [4, 6, 8, 10, 12, 15][f];
    for (let a = 0; a < 360; a += 2) {
      if (a < 20 || a > 340) continue;
      const x = Math.round(16 + Math.cos((a * Math.PI) / 180) * r - 0.5), y = Math.round(16 + Math.sin((a * Math.PI) / 180) * r - 0.5);
      c.set(x, y, f < 4 ? 'straw.4' : 'straw.3');
      if (r > 6) c.set(Math.round(16 + Math.cos((a * Math.PI) / 180) * (r - 1) - 0.5), Math.round(16 + Math.sin((a * Math.PI) / 180) * (r - 1) - 0.5), 'straw.2');
    }
  },
});

/** Fogwright glass spine erupting from the floor (anchor bottom-centre): 4 frames rise -> shatter. */
const glassSpine = sheet({
  id: 'fx.proj.glass_spine', w: 16, h: 24, frames: 4, meta: { shadow: 'blob' },
  anims: { erupt: { frames: [0, 1, 2, 3], fps: 10, loop: false, events: { 1: 'impact' } } },
  draw: (c, f) => {
    const h = [6, 18, 20, 8][f];
    if (f < 3) {
      blob(c, P(c, [[4, 23], [8, 23 - h], [12, 23]]), ['indigo.3', 'sky.0', 'sky.1', 'sky.2', 'snow.3'], { ambient: 0.45 });
      blob(c, P(c, [[9, 23], [12, 23 - h * 0.55], [14, 23]]), ['sky.0', 'sky.1', 'sky.2'], {});
      c.set(7, 24 - h + 2, 'white');
    } else poof(c, 1, 3, 8, 18, 6, 'shard', ['snow.3', 'sky.2', 'sky.0'], 4);
    outlineDark(c);
  },
});

/** Falling dripstone / rocks (gutterwhisker p2, kilnback slide): anchor bottom-centre, 3 frames falling -> shatter. */
const dripstone = sheet({
  id: 'fx.proj.dripstone', w: 16, h: 24, frames: 3, meta: { shadow: 'blob' },
  anims: { fall: { frames: [0], fps: 1 }, shatter: { frames: [1, 2], fps: 10, loop: false, events: { 0: 'impact' } } },
  draw: (c, f) => {
    if (f === 0) blob(c, P(c, [[4, 2], [12, 2], [8, 22]]), 'slate', { from: 1, to: 4 });
    else poof(c, f - 1, 2, 8, 20, 7, 'dust', ['stone.4', 'stone.3', 'stone.1'], 9);
    if (f === 0) outlineDark(c);
  },
});

// ---------------------------------------------------------------------------------------------- spawn + poof
const spawnPuff = sheet({
  id: 'fx.monster.spawn', w: 24, h: 24, frames: 5, meta: { shadow: 'none' },
  anims: { play: { frames: [0, 1, 2, 3, 4], fps: 12, loop: false, events: { 2: 'spawn' } } },
  draw: (c, f) => {
    // ground swirl gathering into a puff of cave dust with motes: the monster appears on frame 2
    if (f < 2) {
      const r = 10 - f * 4;
      for (let a = 0; a < 12; a++) {
        const ang = a * 0.52 + f;
        c.set(Math.round(12 + Math.cos(ang) * r), Math.round(19 + Math.sin(ang) * r * 0.4), a % 2 ? 'spirit.2' : 'mist.3');
      }
      dots(c, [[12, 18 - f * 4, 'spirit.3'], [11, 19 - f * 4, 'spirit.2']]);
    } else poof(c, f - 2, 3, 12, 17, 8, 'dust', ['mist.4', 'mist.2', 'stone.3'], 3);
  },
});
const deathPoof = sheet({
  id: 'fx.monster.poof', w: 24, h: 24, frames: 5, meta: { shadow: 'none' },
  anims: { play: { frames: [0, 1, 2, 3, 4], fps: 12, loop: false } },
  draw: (c, f) => poof(c, f, 5, 12, 16, 8, 'dust', ['paper.3', 'stone.4', 'stone.2'], 5),
});

// ---------------------------------------------------------------------------------------------- telegraph markers
const WARN_FILL = 'ember.1', WARN_RIM = 'ember.2', WARN_HOT = 'ember.3';
const FILL_A = 56, RIM_A = 170;
const RADII = [8, 16, 24, 32, 40, 48, 56, 64, 72];
/** Circle: one frame per radius (meta.radii), anchor centre. Frame k has radius RADII[k]. Dashed inner ring. */
const circle = sheet({
  id: 'fx.telegraph.circle', w: 148, h: 148, frames: RADII.length, anchor: 'c', meta: { shadow: 'none', radii: RADII, telegraph: true },
  draw: (c, f) => {
    const r = RADII[f], cx = 74, cy = 74;
    for (let y = 0; y < c.h; y++)
      for (let x = 0; x < c.w; x++) {
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
        if (d > r) continue;
        if (d > r - 1.5) { c.set(x, y, WARN_RIM); c.setAlpha(x, y, RIM_A); }
        else if (Math.abs(d - r * 0.6) < 0.6 && Math.floor(Math.atan2(y - cy, x - cx) * r * 0.25) % 2 === 0) { c.set(x, y, WARN_RIM); c.setAlpha(x, y, 110); }
        else { c.set(x, y, WARN_FILL); c.setAlpha(x, y, FILL_A); }
      }
  },
});
/** 9-slice circle (fallback for odd sizes): 32x32, slice 12 on each side. */
const circleSlice = sheet({
  id: 'fx.telegraph.circle.slice', w: 32, h: 32, frames: 1, anchor: 'c', meta: { shadow: 'none', slice: [12, 12, 12, 12], telegraph: true },
  draw: (c) => {
    for (let y = 0; y < 32; y++)
      for (let x = 0; x < 32; x++) {
        const d = Math.hypot(x + 0.5 - 16, y + 0.5 - 16);
        if (d > 16) continue;
        c.set(x, y, d > 14.5 ? WARN_RIM : WARN_FILL); c.setAlpha(x, y, d > 14.5 ? RIM_A : FILL_A);
      }
  },
});
/** Line (dash / charge path / spine row): tile horizontally. Frames: 0 start cap, 1 mid (tile), 2 end cap (arrow). 12 px tall band. */
const line = sheet({
  id: 'fx.telegraph.line', w: 16, h: 16, frames: 3, anchor: [0, 8], meta: { shadow: 'none', tile: 'x', band: 12, telegraph: true },
  draw: (c, f) => {
    for (let y = 2; y < 14; y++)
      for (let x = 0; x < 16; x++) {
        const edge = y === 2 || y === 13;
        if (f === 0 && x < 3 && (y < 2 + (3 - x) || y > 13 - (3 - x))) continue;
        if (f === 2 && x > 16 - Math.abs(y - 7.5) - 3) continue;
        const chevron = f === 1 && (x + Math.abs(y - 7.5)) % 8 < 1.5 && !edge;
        const rim = edge || (f === 0 && x === 0) || (f === 2 && x >= 16 - Math.abs(y - 7.5) - 4);
        c.set(x, y, rim || chevron ? WARN_RIM : WARN_FILL);
        c.setAlpha(x, y, rim ? RIM_A : chevron ? 120 : FILL_A);
      }
  },
});
/** Cone wedges pointing +x from the apex (anchor = apex): frames 0 = 60°, 1 = 90°, 2 = 180°, 3 = 270°. Radius 56. */
const CONES = [60, 90, 180, 270];
const cone = sheet({
  id: 'fx.telegraph.cone', w: 116, h: 116, frames: CONES.length, anchor: [58, 58], meta: { shadow: 'none', degrees: CONES, radius: 56, telegraph: true },
  draw: (c, f) => {
    const half = (CONES[f] / 2) * (Math.PI / 180);
    for (let y = 0; y < c.h; y++)
      for (let x = 0; x < c.w; x++) {
        const dx = x + 0.5 - 58, dy = y + 0.5 - 58, d = Math.hypot(dx, dy), a = Math.abs(Math.atan2(dy, dx));
        if (d > 56 || a > half) continue;
        const rim = d > 54.5 || (half * d - a * d < 1.4 && CONES[f] < 360);
        const arc = Math.abs(d - 36) < 0.6 && Math.floor(a * 36 * 0.3) % 2 === 0;
        c.set(x, y, rim || arc ? WARN_RIM : WARN_FILL);
        c.setAlpha(x, y, rim ? RIM_A : arc ? 110 : FILL_A);
      }
    c.set(58, 58, WARN_HOT);
  },
});

export default [...PROJ, soundRing, glassSpine, dripstone, spawnPuff, deathPoof, circle, circleSlice, line, cone];
