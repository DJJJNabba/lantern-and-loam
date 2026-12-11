/**
 * Title diorama sky: four tileable gradient strips (dusk, night, dawn, day), the moon, stars, a horizon glow, drifting
 * cloud wisps and soft mist bands. Skies are drawn UNLIT by the title system and cross-faded by time of day.
 */
import type { SpriteSource } from '@/core/art';
import { fbm, sheet, sprite } from '@/art/kit';
import { a8, bandGradient, h01 } from './lib';

export const SKY_W = 64;
export const SKY_H = 320;

/** Top -> horizon. The horizon (last stop) sits behind the far peaks. */
export const SKY_STOPS: Record<'dusk' | 'night' | 'dawn' | 'day', readonly string[]> = {
  dusk: ['indigo.1', 'indigo.1', 'indigo.2', 'plum.1', 'plum.2', 'blossom.0', 'blossom.1', 'blossom.2', 'autumn.3', 'autumn.4', 'straw.3'],
  night: ['indigo.0', 'indigo.0', 'indigo.0', 'indigo.1', 'indigo.1', 'indigo.1', 'indigo.2', 'indigo.2', 'plum.1', 'indigo.3'],
  dawn: ['indigo.2', 'indigo.3', 'indigo.4', 'plum.3', 'plum.4', 'blossom.3', 'blossom.4', 'blossom.5', 'paper.4', 'straw.4'],
  day: ['sky.0', 'sky.1', 'sky.1', 'sky.2', 'sky.2', 'sky.3', 'mist.3', 'mist.4', 'paper.4'],
};

function skyStrip(kind: keyof typeof SKY_STOPS): SpriteSource {
  return sprite({
    id: `title.sky.${kind}`, w: SKY_W, h: SKY_H, anchor: 'tl',
    draw(c) { bandGradient(c, 0, 0, SKY_W, SKY_H, SKY_STOPS[kind], 0.5); },
  });
}

/** Soft cloud wisp: horizontal streaks with feathered alpha (lit by the scene ambient). */
function cloud(i: number, w: number, h: number): SpriteSource {
  return sprite({
    id: `title.cloud.${i}`, w, h, anchor: 'c',
    draw(c) {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const nx = x / w - 0.5, ny = (y / h - 0.5) * 2;
          const body = Math.max(0, 1 - nx * nx * 4) * Math.max(0, 1 - ny * ny);
          const n = fbm(x * 1.0, y * 3.2, { seed: 40 + i, scale: 18, octaves: 3 });
          const v = body * (0.45 + n * 0.9) - 0.35;
          if (v <= 0) continue;
          const top = y < h * 0.45;
          c.set(x, y, v > 0.42 ? (top ? 'paper.4' : 'mist.3') : v > 0.22 ? (top ? 'mist.3' : 'mist.2') : 'mist.1');
          c.setAlpha(x, y, a8(Math.min(1, v * 1.9) * 0.85));
        }
      }
    },
  });
}

/** A long soft mist band (alpha feathered top and bottom, ragged edges). Two frames for variety. */
const mist = sheet({
  id: 'title.mist', w: 256, h: 26, frames: 2, anchor: 'c',
  draw(c, f) {
    const { w, h } = c;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const edgeX = Math.min(1, Math.min(x, w - 1 - x) / 48);
        const n = fbm(x, y * 2.5, { seed: 70 + f * 9, scale: 30, octaves: 3 });
        const cy = h / 2 + (fbm(x, 0, { seed: 90 + f, scale: 60, octaves: 2 }) - 0.5) * 8;
        const dy = Math.abs(y - cy) / (h / 2);
        const v = (1 - dy * dy) * edgeX * (0.35 + n * 0.9) - 0.12;
        if (v <= 0) continue;
        c.set(x, y, v > 0.5 ? 'mist.4' : v > 0.3 ? 'mist.3' : 'mist.2');
        c.setAlpha(x, y, a8(Math.min(1, v * 1.2) * 0.85));
      }
    }
  },
});

/** Horizon glow: a wide soft ellipse of warm light behind the peaks at dusk/dawn (unlit). */
const glow = sprite({
  id: 'title.horizon', w: 220, h: 70, anchor: 'bc',
  draw(c) {
    for (let y = 0; y < c.h; y++) {
      for (let x = 0; x < c.w; x++) {
        const nx = (x - c.w / 2) / (c.w / 2), ny = (c.h - y) / c.h;
        const d = Math.sqrt(nx * nx + ny * ny * 1.4);
        const v = 1 - d;
        if (v <= 0) continue;
        c.set(x, y, v > 0.62 ? 'straw.4' : v > 0.4 ? 'straw.3' : v > 0.2 ? 'autumn.4' : 'autumn.3');
        c.setAlpha(x, y, a8(Math.min(1, v * 1.4) * 0.55));
      }
    }
  },
});

/** The moon: a waxing gibbous with soft maria, plus a faint halo frame. Unlit. */
const moon = sheet({
  id: 'title.moon', w: 21, h: 21, frames: 2, anchor: 'c',
  draw(c, f) {
    if (f === 1) {
      for (let y = 0; y < 21; y++) for (let x = 0; x < 21; x++) {
        const d = Math.hypot(x - 10, y - 10) / 10.5;
        if (d > 1) continue;
        c.set(x, y, 'snow.1'); c.setAlpha(x, y, a8((1 - d) * 0.35));
      }
      return;
    }
    const cx = 10, cy = 10, r = 6.4;
    for (let y = 0; y < 21; y++) for (let x = 0; x < 21; x++) {
      const dx = x - cx, dy = y - cy;
      if (Math.hypot(dx, dy) > r) continue;
      // gibbous: the left limb falls into shadow
      const term = Math.hypot(dx + 3.6, dy) > r + 0.2;
      const lit = dx * 0.5 - dy * 0.45;
      let s = term ? 'mist.1' : lit > 1.8 ? 'snow.3' : lit > -1.5 ? 'snow.2' : 'snow.1';
      if (!term && fbm(x, y, { seed: 9, scale: 3, octaves: 1 }) > 0.64) s = 'mist.3';
      c.set(x, y, s);
    }
  },
});

/** Stars: 0 = tiny, 1 = medium, 2 = bright cross. Unlit, twinkled by alpha. */
const star = sheet({
  id: 'title.star', w: 5, h: 5, frames: 3, anchor: 'c',
  draw(c, f) {
    if (f === 0) c.set(2, 2, 'snow.2');
    else if (f === 1) { c.set(2, 2, 'snow.3'); c.set(1, 2, 'snow.0'); c.set(3, 2, 'snow.0'); }
    else {
      c.set(2, 2, 'snow.3');
      for (const [x, y] of [[1, 2], [3, 2], [2, 1], [2, 3]]) c.set(x, y, 'snow.1');
      for (const [x, y] of [[0, 2], [4, 2], [2, 0], [2, 4]]) { c.set(x, y, 'sky.2'); c.setAlpha(x, y, 140); }
    }
  },
});

/** Star field positions: pseudo-random but clustered into a faint river (the "Lantern Road" of the sky). */
export function starField(n: number, w: number, h: number): { x: number; y: number; kind: number; phase: number }[] {
  const out: { x: number; y: number; kind: number; phase: number }[] = [];
  for (let i = 0; out.length < n && i < n * 8; i++) {
    const x = Math.floor(h01(i, 1, 77) * w), y = Math.floor(h01(i, 2, 77) ** 1.25 * h);
    const river = Math.abs((y / h) - (0.2 + (x / w) * 0.5));
    if (river > 0.18 && h01(i, 3, 77) < 0.55) continue;
    const r = h01(i, 4, 77);
    out.push({ x, y, kind: r > 0.94 ? 2 : r > 0.72 ? 1 : 0, phase: h01(i, 5, 77) * Math.PI * 2 });
  }
  return out;
}

const skies = (['dusk', 'night', 'dawn', 'day'] as const).map(skyStrip);

export default [
  ...skies,
  cloud(0, 120, 16), cloud(1, 84, 12), cloud(2, 150, 18),
  mist, glow, moon, star,
] satisfies SpriteSource[];

