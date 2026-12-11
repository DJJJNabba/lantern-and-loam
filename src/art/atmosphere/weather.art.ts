/**
 * Weather and ambient-life particles drawn by the atmosphere director (`src/engine/atmosphere/particles.ts`).
 * Tiny, palette-indexed, centre-anchored (splash: bottom-centre). Alpha is baked where a particle should be soft.
 * Fireflies use the emissive `firefly` ramp (they ignore darkness and feed bloom); everything else is lit normally.
 */
import { hash3, sheet, type PixelCanvas } from '@/art/kit';

const px = (c: PixelCanvas, x: number, y: number, ink: string, a = 255): void => {
  if (x < 0 || y < 0 || x >= c.w || y >= c.h) return;
  c.set(x, y, ink);
  if (a < 255) c.setAlpha(x, y, a);
};

/** Rain streak 5x9: frame 0 straight, 1 slanted, 2 driven (flipX for wind from the other side). Head bright, tail faint. */
const rain = sheet({
  id: 'fx.weather.rain', w: 5, h: 9, frames: 3, anchor: 'c',
  draw(c, f) {
    const len = 7;
    for (let k = 0; k < len; k++) {
      const x = 2 + Math.round((f === 0 ? 0 : f === 1 ? 0.25 : 0.5) * (k - len / 2));
      const y = 1 + k;
      const a = Math.round(60 + 170 * (k / (len - 1)));
      px(c, x, y, k >= len - 2 ? 'snow.2' : 'mist.2', a);
    }
  },
});

/** Ground splash 7x4, 3 frames (crown -> droplets -> fade). Bottom-centre anchor. */
const splash = sheet({
  id: 'fx.weather.splash', w: 7, h: 4, frames: 3,
  draw(c, f) {
    if (f === 0) { px(c, 2, 3, 'mist.3', 220); px(c, 3, 2, 'snow.2', 230); px(c, 4, 3, 'mist.3', 220); px(c, 3, 3, 'mist.1', 160); }
    else if (f === 1) { px(c, 1, 2, 'mist.3', 200); px(c, 5, 2, 'mist.3', 200); px(c, 0, 1, 'snow.2', 160); px(c, 6, 1, 'snow.2', 160); px(c, 3, 3, 'mist.1', 120); }
    else { px(c, 0, 3, 'mist.2', 120); px(c, 6, 3, 'mist.2', 120); }
  },
});

/** Puddle ring 11x5, 4 frames expanding and fading. */
const ring = sheet({
  id: 'fx.weather.ring', w: 11, h: 5, frames: 4, anchor: 'c',
  draw(c, f) {
    const rx = 1.5 + f * 1.2, ry = 0.7 + f * 0.5, a = [210, 170, 120, 70][f];
    const n = 28;
    for (let k = 0; k < n; k++) {
      const t = (k / n) * Math.PI * 2;
      const x = Math.round(5 + Math.cos(t) * rx), y = Math.round(2 + Math.sin(t) * ry);
      px(c, x, y, y <= 2 ? 'mist.3' : 'mist.1', a);
    }
  },
});

/** Snowflakes 3x3: 0 single, 1 small cluster, 2 soft star. */
const snow = sheet({
  id: 'fx.weather.snow', w: 3, h: 3, frames: 3, anchor: 'c',
  draw(c, f) {
    if (f === 0) px(c, 1, 1, 'snow.3');
    else if (f === 1) { px(c, 1, 1, 'snow.3'); px(c, 2, 1, 'snow.2', 200); px(c, 1, 2, 'snow.1', 180); }
    else { px(c, 1, 1, 'snow.3'); px(c, 0, 1, 'snow.2', 130); px(c, 2, 1, 'snow.2', 130); px(c, 1, 0, 'snow.2', 130); px(c, 1, 2, 'snow.1', 130); }
  },
});

/** Mist wisp 48x14 (2 variants): soft lobed band, alpha dithered towards the edges. */
const mist = sheet({
  id: 'fx.weather.mist', w: 48, h: 14, frames: 2, anchor: 'c',
  draw(c, f) {
    for (let y = 0; y < c.h; y++)
      for (let x = 0; x < c.w; x++) {
        const nx = (x - 23.5) / 23.5, ny = (y - 6.5) / 6.5;
        const lobe = 0.18 * Math.sin(nx * 5 + f * 2.1) + 0.12 * Math.sin(nx * 11 + f);
        const d = nx * nx + (ny - lobe) * (ny - lobe) * 1.15;
        if (d >= 1) continue;
        const soft = 1 - d;
        const n = hash3(x, y, 17 + f);
        const a = Math.round(255 * Math.min(1, soft * soft * 0.9 + (n - 0.5) * 0.12));
        if (a < 12) continue;
        px(c, x, y, ny < lobe - 0.25 ? 'mist.4' : soft > 0.5 ? 'mist.3' : 'mist.2', Math.min(255, a));
      }
  },
});

/** Wind streak 18x1 (frames: long, short): bright middle, fading ends. */
const streak = sheet({
  id: 'fx.weather.streak', w: 18, h: 1, frames: 2, anchor: 'c',
  draw(c, f) {
    const len = f === 0 ? 18 : 11, x0 = Math.floor((18 - len) / 2);
    for (let k = 0; k < len; k++) {
      const t = k / (len - 1), a = Math.round(220 * Math.sin(Math.PI * t) ** 1.5);
      if (a > 10) px(c, x0 + k, 0, t > 0.3 && t < 0.7 ? 'mist.4' : 'mist.3', a);
    }
  },
});

/** Blossom petal 3x3, 3 tumble frames. */
const petal = sheet({
  id: 'fx.weather.petal', w: 3, h: 3, frames: 3, anchor: 'c',
  draw(c, f) {
    if (f === 0) { px(c, 0, 1, 'blossom.4'); px(c, 1, 1, 'blossom.3'); px(c, 1, 0, 'blossom.4'); px(c, 2, 2, 'blossom.2'); }
    else if (f === 1) { px(c, 0, 1, 'blossom.4'); px(c, 1, 1, 'blossom.3'); px(c, 2, 1, 'blossom.2'); }
    else { px(c, 1, 0, 'blossom.4'); px(c, 1, 1, 'blossom.3'); px(c, 1, 2, 'blossom.2'); }
  },
});

/** Falling leaf 5x4: frames 0-1 amber, 2-3 red, 4-5 gold; even = flat, odd = edge-on (tumble). */
const LEAF_INKS: [string, string, string][] = [['autumn.4', 'autumn.3', 'autumn.2'], ['autumn.2', 'autumn.1', 'autumn.0'], ['autumn.5', 'autumn.4', 'autumn.3']];
const leaf = sheet({
  id: 'fx.weather.leaf', w: 5, h: 4, frames: 6, anchor: 'c',
  draw(c, f) {
    const [hi, mid, lo] = LEAF_INKS[Math.floor(f / 2)];
    if (f % 2 === 0) {
      px(c, 1, 1, hi); px(c, 2, 1, hi); px(c, 3, 1, mid); px(c, 0, 2, mid); px(c, 1, 2, mid); px(c, 2, 2, mid); px(c, 3, 2, lo);
      px(c, 2, 0, hi); px(c, 4, 3, 'wood.2');
    } else {
      px(c, 0, 2, mid); px(c, 1, 2, hi); px(c, 2, 2, mid); px(c, 3, 2, lo); px(c, 4, 1, 'wood.2');
    }
  },
});

/** Pollen / dust mote 2x2: 0 single bright, 1 soft pair. */
const pollen = sheet({
  id: 'fx.weather.pollen', w: 2, h: 2, frames: 2, anchor: 'c',
  draw(c, f) {
    if (f === 0) px(c, 0, 0, 'straw.4', 230);
    else { px(c, 0, 0, 'paper.4', 200); px(c, 1, 1, 'straw.3', 120); }
  },
});

/** Firefly 3x3: 0 lit (emissive core + soft cross), 1 dim. */
const firefly = sheet({
  id: 'fx.weather.firefly', w: 3, h: 3, frames: 2, anchor: 'c',
  draw(c, f) {
    if (f === 0) { px(c, 1, 1, 'firefly.2'); px(c, 0, 1, 'firefly.1', 150); px(c, 2, 1, 'firefly.1', 150); px(c, 1, 0, 'firefly.1', 150); px(c, 1, 2, 'firefly.0', 150); }
    else px(c, 1, 1, 'firefly.0', 200);
  },
});

/** Soft emissive halo 9x9 (draw on the additive 'glow' layer behind fireflies). */
const glow = sheet({
  id: 'fx.weather.glow', w: 9, h: 9, frames: 1, anchor: 'c',
  draw(c) {
    for (let y = 0; y < 9; y++)
      for (let x = 0; x < 9; x++) {
        const d = Math.hypot(x - 4, y - 4) / 4.5;
        if (d >= 1) continue;
        const a = Math.round(255 * (1 - d) ** 2);
        if (a > 8) px(c, x, y, d < 0.35 ? 'firefly.1' : 'firefly.0', a);
      }
  },
});

/** Butterfly 7x5: three colourways (pale, sulphur, sky) x (wings open, wings up). */
const BUTTERFLY: [string, string][] = [['blossom.5', 'blossom.3'], ['straw.4', 'straw.2'], ['sky.3', 'sky.1']];
const butterfly = sheet({
  id: 'fx.weather.butterfly', w: 7, h: 5, frames: 6, anchor: 'c',
  draw(c, f) {
    const [hi, lo] = BUTTERFLY[Math.floor(f / 2)];
    const open = f % 2 === 0;
    px(c, 3, 1, 'ink.1'); px(c, 3, 2, 'ink.1'); px(c, 3, 3, 'ink.2');
    if (open) {
      for (const s of [-1, 1]) {
        px(c, 3 + s, 1, hi); px(c, 3 + 2 * s, 1, hi); px(c, 3 + 3 * s, 1, lo); px(c, 3 + s, 2, hi); px(c, 3 + 2 * s, 2, lo);
        px(c, 3 + s, 3, lo); px(c, 3 + 2 * s, 3, lo);
      }
    } else {
      for (const s of [-1, 1]) { px(c, 3 + s, 0, hi); px(c, 3 + s, 1, hi); px(c, 3 + s, 2, lo); }
    }
  },
});

/** Moth 5x3, 2 flap frames, pale paper wings (lit by the lantern it circles). */
const moth = sheet({
  id: 'fx.weather.moth', w: 5, h: 3, frames: 2, anchor: 'c',
  draw(c, f) {
    px(c, 2, 1, 'wood.2'); px(c, 2, 2, 'wood.1');
    if (f === 0) { px(c, 1, 1, 'paper.3'); px(c, 0, 1, 'paper.2'); px(c, 3, 1, 'paper.3'); px(c, 4, 1, 'paper.2'); px(c, 1, 2, 'paper.1'); px(c, 3, 2, 'paper.1'); }
    else { px(c, 1, 0, 'paper.3'); px(c, 3, 0, 'paper.3'); px(c, 1, 1, 'paper.2'); px(c, 3, 1, 'paper.2'); }
  },
});

export default [rain, splash, ring, snow, mist, streak, petal, leaf, pollen, firefly, glow, butterfly, moth];
