/**
 * Small livestock: `animal.bee_colony` (a swirling bee cluster to hover at hives and flowers, 16x16, centre anchor,
 * mostly transparent, anim `idle` 4 f 10 fps; `.baby` = two bees) and silk moths:
 *   `animal.silk_moth`       16x16 bottom-centre: `rest` (2 f, antennae/wing settle) · `flutter` (4 f)
 *   `animal.silk_moth.baby`  silkworm crawling, 16x16, `idle`/`walk` (2 f)
 *   `animal.silk_moth.tray`  prop: shallow bamboo tray of mulberry leaves with silkworms + two cocoons, 24x16,
 *                            anim `idle` (2 f, worms wriggle). Placed as object `yard.silkworm_tray`.
 */
import { Mask, outline, sheet, shadeBlob } from '@/art/kit';
import type { SpriteSource } from '@/core/art';
import { Rig } from './_lib';

function bees(n: number, id: string): SpriteSource {
  return sheet({
    id, w: 16, h: 16, frames: 4, anchor: 'c', meta: { shadow: 'none' },
    anims: { idle: { frames: [0, 1, 2, 3], fps: 10 } },
    draw: (c, f) => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + f * (Math.PI / 2) * (i % 2 ? 1 : -1) + i;
        const rx = 3 + (i % 3) * 1.6, ry = 2 + (i % 2) * 1.5;
        const x = Math.round(8 + Math.cos(a) * rx), y = Math.round(8 + Math.sin(a) * ry + (i % 3) - 1);
        const dir = Math.sin(a) * (i % 2 ? 1 : -1) > 0 ? 1 : -1;
        c.set(x, y, 'straw.3'); c.set(x + dir, y, 'ink.1');
        c.set(x, y - 1, (f + i) % 2 ? 'mist.4' : 'mist.2'); // wing blur
      }
    },
  });
}

function moth(c: import('@/art/kit').PixelCanvas, f: number, flutter: boolean): void {
  const r = new Rig(c);
  const lift = flutter ? [0, -1, -2, -1][f] : 0;
  r.oy = flutter ? -3 + lift : 0;
  // wings: rest = folded tent seen from above; flutter = spread up / level / down
  const wingUp = flutter ? [1, 0, -1, 0][f] : 0;
  const wing = (s: number): Mask => {
    if (!flutter) return r.poly([[8, 9], [8 + s * 5.5, 12 + (f ? 0.4 : 0)], [8 + s * 5, 14], [8, 14]]);
    const tip = 9 - wingUp * 3;
    return r.poly([[8, 9.5], [8 + s * 6.5, tip], [8 + s * 6, tip + 3.5], [8 + s * 2, 13.5], [8, 13]]);
  };
  for (const s of [-1, 1]) shadeBlob(c, wing(s), { ramp: 'paper', from: 2, to: 4, flat: 0.5 });
  // faint wing bands (the silk moth's two soft lines)
  if (!flutter) { r.dots([[5, 12], [6, 12], [10, 12], [11, 12]], 'paper.1'); }
  else for (const s of [-1, 1]) r.dot(8 + s * 4 - (s > 0 ? 1 : 0), Math.round(10.5 - wingUp * 2), 'paper.1');
  // fuzzy body
  shadeBlob(c, r.ell(8, 11.5, 1.6, 3), { ramp: 'paper', from: 2, to: 4 });
  shadeBlob(c, r.ell(8, 8.6, 1.7, 1.5), { ramp: 'paper', from: 3, to: 4 });
  // feathery antennae (twitch on rest frame 1)
  const tw = !flutter && f === 1 ? 1 : 0;
  r.dots([[7, 7], [6, 6 - tw], [5, 6 - tw], [9, 7], [10, 6], [11, 6]], 'earth.2');
  r.dots([[5, 5 - tw], [11, 5]], 'earth.3');
  r.dots([[7, 9], [9, 9]], 'ink.1');
  outline(c, {});
}

function worm(c: import('@/art/kit').PixelCanvas, x: number, y: number, f: number, len = 5): void {
  for (let i = 0; i < len; i++) {
    const yy = y + ((i + f) % 4 === 0 ? -1 : 0);
    c.set(x + i, yy, i === len - 1 ? 'paper.2' : i % 2 ? 'paper.4' : 'paper.3');
  }
  c.set(x + len - 1, y + ((len - 1 + f) % 4 === 0 ? -1 : 0), 'stone.3');
}

export default [
  bees(6, 'animal.bee_colony'),
  bees(2, 'animal.bee_colony.baby'),
  sheet({
    id: 'animal.silk_moth', w: 16, h: 16, frames: 6, meta: { shadow: 'blob' },
    anims: { rest: { frames: [0, 1], fps: 1 }, idle: { frames: [0, 1], fps: 1 }, flutter: { frames: [2, 3, 4, 5], fps: 12 } },
    draw: (c, f) => moth(c, f < 2 ? f : f - 2, f >= 2),
  }),
  sheet({
    id: 'animal.silk_moth.baby', w: 16, h: 16, frames: 2, meta: { shadow: 'none' },
    anims: { idle: { frames: [0, 1], fps: 2 }, walk: { frames: [0, 1], fps: 4 } },
    draw: (c, f) => {
      // a fat cream silkworm, inching
      const hump = f === 1;
      for (let i = 0; i < 8; i++) {
        const x = 4 + i - (hump ? 0 : 0) + (hump && i > 3 ? -1 : 0);
        const y = 14 - (hump && (i === 3 || i === 4) ? 2 : hump && (i === 2 || i === 5) ? 1 : 0);
        c.set(x, y, i % 2 ? 'paper.4' : 'paper.3'); c.set(x, y + 1, 'paper.2');
      }
      c.set(hump ? 10 : 11, 13, 'paper.3'); c.set(hump ? 10 : 11, 14, 'stone.2');
      outline(c, {});
    },
  }),
  sheet({
    id: 'animal.silk_moth.tray', w: 24, h: 16, frames: 2, meta: { shadow: 'blob' },
    anims: { idle: { frames: [0, 1], fps: 2 } },
    draw: (c, f) => {
      // woven bamboo tray (¾: rim top + front lip)
      const rim = Mask.ellipse(24, 16, 12, 10, 11, 4.6);
      shadeBlob(c, rim, { ramp: 'bamboo', from: 1, to: 4, flat: 0.8 });
      const inner = Mask.ellipse(24, 16, 12, 9.6, 9.6, 3.4);
      c.paintMask(inner, 'bamboo.1');
      for (let x = 2; x < 22; x += 2) for (let y = 7; y < 15; y++) if (rim.has(x, y) && !inner.has(x, y)) c.set(x, y, 'bamboo.2');
      // mulberry leaves
      for (const [x, y, rx] of [[7, 9, 3], [13, 8.6, 3.4], [17, 10, 2.6], [10, 11, 3]] as const)
        shadeBlob(c, Mask.ellipse(24, 16, x, y, rx, 1.6).intersect(inner.grow(1)), { ramp: 'leaf', from: 2, to: 5 });
      c.set(13, 8, 'leaf.1'); c.set(7, 9, 'leaf.1');
      // worms + cocoons
      worm(c, 5, 10, f, 4); worm(c, 12, 9, f + 2, 5); worm(c, 9, 12, f + 1, 4);
      shadeBlob(c, Mask.ellipse(24, 16, 18.5, 9.5, 1.6, 1.1), { ramp: 'paper', from: 3, to: 4 });
      shadeBlob(c, Mask.ellipse(24, 16, 16.5, 11.5, 1.6, 1.1), { ramp: 'paper', from: 2, to: 4 });
      outline(c, {});
    },
  }),
];
