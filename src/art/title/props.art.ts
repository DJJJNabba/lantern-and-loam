/**
 * Title diorama props: the big swaying paper lantern (lit / unlit), its bamboo pole, the tiny lamps of the switchback
 * and the village, fireflies, foreground grass tufts, and a soft UI halo for the logo glow pulse.
 */
import type { SpriteSource } from '@/core/art';
import { Mask, fbm, outline, sheet, sprite } from '@/art/kit';
import { a8, h01 } from './lib';

/** String length inside the lantern sprite (the anchor is the hanging point at the top of the string). */
export const LANTERN_STRING = 12;

const lantern = sheet({
  id: 'title.lantern', w: 28, h: LANTERN_STRING + 44, frames: 2, anchor: [14, 0],
  anims: { lit: { frames: [0], fps: 1 }, unlit: { frames: [1], fps: 1 } },
  draw(c, f) {
    const lit = f === 0;
    const S = LANTERN_STRING;
    for (let y = 0; y < S; y++) c.set(14, y, 'wood.0');
    // top cap
    for (let y = S; y < S + 4; y++) for (let x = 8; x <= 19; x++) c.set(x, y, y === S ? 'wood.2' : x < 12 ? 'wood.2' : 'wood.1');
    c.set(14, S - 1, 'wood.1');
    // paper body: a slightly squashed sphere with ribs
    const cx = 13.5, cy = S + 18.5, rx = 12.5, ry = 14;
    const body = new Mask(c.w, c.h).addEllipse(cx, cy, rx, ry);
    body.each((x, y) => {
      const nx = (x - cx) / rx, ny = (y - cy) / ry;
      const d = Math.sqrt(nx * nx + ny * ny);
      const rib = (y - S - 4) % 4 === 0;
      let s: string;
      if (lit) {
        const heat = 1 - d * 0.9 - nx * 0.15;
        s = heat > 0.72 ? 'amber.4' : heat > 0.45 ? 'amber.3' : heat > 0.2 ? 'amber.2' : 'amber.1';
        if (rib) s = heat > 0.45 ? 'amber.2' : 'amber.1';
      } else {
        const l = -nx * 0.6 - ny * 0.5 + (1 - d) * 0.6;
        s = l > 0.55 ? 'paper.4' : l > 0.15 ? 'paper.3' : l > -0.25 ? 'paper.2' : 'paper.1';
        if (rib) s = l > 0.15 ? 'paper.2' : 'paper.1';
      }
      c.set(x, y, s);
    });
    // crest: a ring around a dot (vermilion ink on the paper)
    const crest = new Mask(c.w, c.h).addEllipse(cx + 1, cy + 1, 5, 5).subtract(new Mask(c.w, c.h).addEllipse(cx + 1, cy + 1, 3.4, 3.4));
    crest.each((x, y) => { if ((x + y) % 7 !== 0) c.set(x, y, lit ? 'vermilion.3' : 'vermilion.2'); });
    for (const [x, y] of [[14, S + 19], [15, S + 19], [14, S + 20], [15, S + 20]]) c.set(x, y, lit ? 'vermilion.2' : 'vermilion.1');
    // bottom cap + tassel
    for (let y = S + 32; y < S + 35; y++) for (let x = 9; x <= 18; x++) c.set(x, y, x < 12 ? 'wood.2' : 'wood.1');
    for (let y = S + 35; y < S + 43; y++) { c.set(14, y, y > S + 38 ? 'vermilion.2' : 'vermilion.1'); if (y > S + 38) { c.set(13, y, 'vermilion.1'); c.set(15, y, 'vermilion.3'); } }
    outline(c, { mask: new Mask(c.w, c.h).addRect(0, S, c.w, c.h - S) });
  },
});

const POLE_H = 236;
/** Bamboo pole (anchor bottom-centre at x=4) with an arm reaching left to the lantern's hanging point. */
export const POLE_ARM = { dx: -26, dy: -222 } as const;
const pole = sprite({
  id: 'title.pole', w: 36, h: POLE_H, anchor: [30, POLE_H],
  draw(c) {
    const x0 = 28;
    for (let y = 4; y < POLE_H; y++) {
      const node = y % 22 === 0;
      for (let k = 0; k < 4; k++) c.set(x0 + k, y, node ? (k === 0 ? 'bamboo.3' : 'bamboo.1') : k === 0 ? 'bamboo.4' : k === 1 ? 'bamboo.3' : k === 2 ? 'bamboo.2' : 'bamboo.1');
    }
    // arm: a thinner cane angled down-left
    for (let i = 0; i <= 28; i++) {
      const x = x0 + 1 - i, y = 12 + Math.round(i * 0.12);
      c.set(x, y, 'bamboo.3'); c.set(x, y + 1, 'bamboo.1');
    }
    // lashing
    for (let y = 11; y < 15; y++) c.set(x0 + 1, y, 'straw.1');
    outline(c);
  },
});

/** Tiny lamp: 0 lit (amber), 1 unlit. 2 = village lantern head lit, 3 = unlit. */
const lamp = sheet({
  id: 'title.lamp', w: 5, h: 5, frames: 4, anchor: 'c',
  draw(c, f) {
    if (f === 0) { c.set(2, 2, 'amber.4'); c.set(1, 2, 'amber.2'); c.set(3, 2, 'amber.2'); c.set(2, 1, 'amber.3'); c.set(2, 3, 'amber.1'); }
    else if (f === 1) { c.set(2, 2, 'straw.1'); c.set(2, 1, 'straw.0'); }
    else if (f === 2) { for (let y = 1; y < 4; y++) for (let x = 1; x < 4; x++) c.set(x, y, x === 1 ? 'amber.3' : y === 3 ? 'amber.1' : 'amber.2'); c.set(2, 0, 'wood.0'); c.set(2, 4, 'vermilion.1'); }
    else { for (let y = 1; y < 4; y++) for (let x = 1; x < 4; x++) c.set(x, y, x === 1 ? 'paper.3' : 'paper.2'); c.set(2, 0, 'wood.0'); }
  },
});

const firefly = sprite({
  id: 'title.firefly', w: 3, h: 3, anchor: 'c',
  draw(c) { c.set(1, 1, 'firefly.2'); for (const [x, y] of [[0, 1], [2, 1], [1, 0], [1, 2]]) { c.set(x, y, 'firefly.1'); c.setAlpha(x, y, 150); } },
});

/** Foreground grass clumps and a fern (sway). */
const tuft = sheet({
  id: 'title.tuft', w: 18, h: 22, frames: 3, meta: { sway: 1.5 },
  draw(c, f) {
    if (f === 2) {
      // fern: arching fronds
      for (let k = 0; k < 5; k++) {
        const ang = -Math.PI / 2 + (k - 2) * 0.45;
        for (let i = 0; i < 14; i++) {
          const t = i / 13, bend = t * t * 0.9 * Math.sign(k - 2 || 1);
          const x = Math.round(9 + Math.cos(ang + bend) * i), y = Math.round(21 + Math.sin(ang + bend) * i * 1.1);
          c.set(x, y, i < 4 ? 'moss.1' : t > 0.6 ? 'moss.4' : 'moss.3');
          if (i > 2 && i % 2 === 0) { c.set(x - 1, y + 1, 'moss.2'); c.set(x + 1, y + 1, 'moss.2'); }
        }
      }
      return;
    }
    const n = f === 0 ? 9 : 7;
    for (let k = 0; k < n; k++) {
      const bx = 5 + Math.round(h01(k, f, 3) * 8), lean = (h01(k, f, 5) - 0.5) * 1.4, hgt = 10 + Math.round(h01(k, f, 7) * 10);
      for (let i = 0; i < hgt; i++) {
        const t = i / hgt;
        const x = Math.round(bx + lean * t * t * 6), y = 21 - i;
        c.set(x, y, t > 0.75 ? 'grass.5' : t > 0.4 ? 'grass.4' : 'grass.2');
        if (t < 0.3) c.set(x + 1, y, 'grass.1');
      }
    }
  },
});

/** Soft radial halo for UI glow pulses (logo lantern). */
const halo = sprite({
  id: 'title.halo', w: 48, h: 48, anchor: 'c',
  draw(c) {
    for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) {
      const d = Math.hypot(x - 23.5, y - 23.5) / 24;
      if (d >= 1) continue;
      const v = (1 - d) ** 1.8;
      c.set(x, y, v > 0.5 ? 'amber.4' : v > 0.22 ? 'amber.3' : 'amber.2');
      c.setAlpha(x, y, a8(v * (0.9 + (fbm(x, y, { seed: 1, scale: 4 }) - 0.5) * 0.1)));
    }
  },
});

/** A lit window pane (emissive amber) for the distant houses. */
const pane = sprite({
  id: 'title.pane', w: 2, h: 2, anchor: [1, 1],
  draw(c) { c.set(0, 0, 'amber.4'); c.set(1, 0, 'amber.3'); c.set(0, 1, 'amber.3'); c.set(1, 1, 'amber.2'); },
});

/** Chimney smoke puff (soft alpha, lit by the scene). */
const puff = sprite({
  id: 'title.puff', w: 9, h: 9, anchor: 'c',
  draw(c) {
    for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) {
      const d = Math.hypot(x - 4, y - 4) / 4.5;
      if (d >= 1) continue;
      c.set(x, y, d < 0.5 ? 'mist.4' : 'mist.3');
      c.setAlpha(x, y, a8((1 - d) * 0.8));
    }
  },
});

/** Shooting-star streak (unlit), head at the right. */
const streak = sprite({
  id: 'title.streak', w: 18, h: 3, anchor: [17, 1],
  draw(c) {
    for (let x = 0; x < 18; x++) {
      const t = x / 17;
      c.set(x, 1, t > 0.85 ? 'snow.3' : t > 0.5 ? 'snow.1' : 'sky.2');
      c.setAlpha(x, 1, a8(t * t));
    }
    c.set(17, 0, 'snow.1'); c.setAlpha(17, 0, 120); c.set(17, 2, 'snow.1'); c.setAlpha(17, 2, 120);
  },
});

export default [lantern, pole, lamp, firefly, tuft, halo, pane, puff, streak] satisfies SpriteSource[];
