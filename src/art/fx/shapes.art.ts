/**
 * White FX masks, tinted at draw time by particle colours (`shape` presets) and used for full-screen overlays.
 * Drawn in PAL_WHITE so tint = exact colour.
 */
import { sprite, sheet } from '@/art/kit';
import { asciiSheet } from './util';

const W = { '#': 'white' } as const;

export default [
  // 1x1 top-left: full-screen flash / fade overlay (scaled to the view)
  sprite({ id: 'fx.px', w: 1, h: 1, anchor: 'tl', draw: (c) => { c.set(0, 0, 'white'); } }),
  asciiSheet({ id: 'fx.shape.px', w: 1, h: 1, legend: W, frames: ['#'] }),
  asciiSheet({ id: 'fx.shape.px2', w: 2, h: 2, legend: W, frames: ['##\n##'] }),
  asciiSheet({ id: 'fx.shape.dot', w: 3, h: 3, legend: W, frames: ['.#.\n###\n.#.'] }),
  asciiSheet({ id: 'fx.shape.disc', w: 5, h: 5, legend: W, frames: ['.###.\n#####\n#####\n#####\n.###.'] }),
  asciiSheet({ id: 'fx.shape.streak', w: 5, h: 1, legend: W, frames: ['#####'] }),
  // soft additive glow ball (alpha falloff) for 'glow' layer halos
  sprite({
    id: 'fx.shape.ball', w: 16, h: 16, anchor: 'c',
    draw(c) {
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
        const d = Math.hypot(x + 0.5 - 8, y + 0.5 - 8) / 8;
        if (d >= 1) continue;
        const a = (1 - d) * (1 - d);
        c.set(x, y, 'white');
        c.setAlpha(x, y, Math.max(8, Math.round(a * 255)));
      }
    },
  }),
  // expanding ring (ripples drawn in a custom colour)
  sheet({
    id: 'fx.shape.ring', w: 24, h: 14, frames: 5, anchor: 'c',
    draw(c, f) {
      const rx = 4 + f * 2.2, ry = rx * 0.5;
      for (let a = 0; a < Math.PI * 2; a += 0.05) c.set(Math.round(12 + Math.cos(a) * rx - 0.5), Math.round(7 + Math.sin(a) * ry - 0.5), 'white');
    },
  }),
];
