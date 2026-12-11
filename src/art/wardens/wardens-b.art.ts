/**
 * The Wardens, part 2 (lore.md §4.2): Dolm the Delving Badger, Tuft the Cliff Serow, Vesper the Lantern Moth,
 * Hush the Snow Owl; plus `fx.cutscene.dots` (the "…" bubble shown over a co-op player who is watching a scene).
 * Same conventions as wardens-a: 4 idle frames, bottom-centre anchor, facing LEFT (Vesper and Hush face the viewer).
 */
import { Mask, PixelCanvas, ascii, hash3, sheet, sprite } from '@/art/kit';
import type { SpriteSource } from '@/core/art';
import { breath, capsule, curve, dab, ell, eye, glow, line, mist, motes, poly, px } from './spirit';

const IDLE = { idle: { frames: [0, 1, 2, 3], fps: 3 } };
const meta = (light: [number, number, number], dy: number) => ({ shadow: 'none' as const, warden: true, light: { radius: 110, color: light, dy, flicker: 0.05 } });

// ------------------------------------------------------------------------------------------------ 6 Dolm
function dolm(c: PixelCanvas, f: number): void {
  const W = 88, H = 56, b = breath(f);
  const body = new Mask(W, H);
  ell(body, 52, 34 - b, 33, 14 + b);                    // heavy low body
  poly(body, [[5, 36], [20, 22 - b], [34, 24 - b], [36, 44], [14, 44]]);   // wedge head
  ell(body, 26, 34 - b, 10, 10);
  ell(body, 22, 47, 7, 6); ell(body, 38, 48, 7, 5);     // stout forelegs
  ell(body, 66, 47, 8, 6); ell(body, 80, 45, 6, 6);     // hind legs
  const m = body.intersect(Mask.rect(W, H, 0, 0, W, 54));
  // deep slate-teal, fur like layered rock strata
  glow(c, m, { ramp: ['spirit.0', 'spirit.0', 'spirit.1', 'spirit.2'], depth: 8, light: 0.4, seed: 61 });
  const strata = Mask.fromFn(W, H, (x, y) => m.has(x, y) && x > 34 && ((y + Math.round(Math.sin(x * 0.18) * 1.5) + b) % 5 === 0));
  dab(c, strata, 'water.3', 170);
  // the striped face: bright silver-white blaze between dark bands (accent)
  const blaze = new Mask(W, H);
  capsule(blaze, 8, 36, 30, 25 - b, 1.6, 2.6);
  capsule(blaze, 30, 25 - b, 40, 24 - b, 2.6, 2);
  glow(c, blaze.intersect(m), { ramp: ['moonsteel.2', 'moonsteel.3', 'white'], depth: 2, light: 0.4, alpha: 245, edgeAlpha: 220, noise: 0 });
  const band = new Mask(W, H);
  capsule(band, 12, 39, 30, 31 - b, 1.2, 2);
  dab(c, band.intersect(m).subtract(blaze), 'ink.1', 230);
  // small, sharp, kind eyes (inside the dark band)
  if (f !== 3) eye(c, 21, 33 - b, 1, 1, 'white', 'spirit.2'); else px(c, 21, 34 - b, 'spirit.1');
  px(c, 6, 36, 'ink.0'); px(c, 7, 36, 'ink.0');        // nose
  // claws of clear quartz
  for (const [x, y] of [[17, 53], [20, 54], [23, 54], [34, 53], [37, 54], [40, 53]] as const) { px(c, x, y, 'white'); px(c, x, y - 1, 'moonsteel.3', 220); }
  motes(c, m, f, 4, 14, 12);
  mist(c, m, f, { seed: 9, reach: 2, density: 0.25 });
  // a trickle of grit from its flank on some frames
  if (f === 1) { px(c, 70, 50, 'stone.4', 200); px(c, 71, 53, 'stone.3', 160); }
}

// ------------------------------------------------------------------------------------------------ 7 Tuft
function tuft(c: PixelCanvas, f: number): void {
  const W = 64, H = 80, b = breath(f) - 4; // the whole body sits 4 px lower: shorter, sturdier legs
  // a serow is a stocky goat-antelope: barrel body, thick short legs, a big head held up, ears wide, horns short
  const body = new Mask(W, H);
  ell(body, 38, 50 - b, 18, 12);                         // barrel body
  ell(body, 23, 49 - b, 10, 13);                         // deep chest
  ell(body, 55, 45 - b, 3, 2.5);                         // stub tail
  capsule(body, 21, 42 - b, 15, 29 - b, 7, 5.5);         // thick neck
  ell(body, 12, 24 - b, 7, 7.5);                         // head
  poly(body, [[7, 24 - b], [2, 32 - b], [5, 35 - b], [12, 33 - b], [14, 27 - b]]);   // long muzzle
  for (const [x0, x1] of [[19, 18], [28, 28], [45, 46], [52, 54]] as const) capsule(body, x0, 58, x1, 76, 3.3, 2.5);
  glow(c, body, { depth: 7, light: 0.42, seed: 71 });
  // legs: far pair darker so the four read as two pairs
  for (const [x0, x1] of [[28, 28], [52, 54]] as const) {
    const leg = new Mask(W, H); capsule(leg, x0, 62, x1, 76, 2.6, 2);
    glow(c, leg, { depth: 2, light: 0.2, bias: -0.18, alpha: 230, edgeAlpha: 170, seed: 72 });
  }
  // broad ears held out sideways
  const ears = new Mask(W, H);
  capsule(ears, 16, 21 - b, 25, 17 - b, 2.8, 1.3);
  capsule(ears, 9, 20 - b, 4, 15 - b, 2.2, 1.1);
  glow(c, ears, { depth: 2, light: 0.5, alpha: 235, edgeAlpha: 180 });
  // the mane: a ridge of cloud along the neck and withers, like mist caught on a crag (accent pale cloud white)
  const mane = new Mask(W, H);
  const sw = f === 2 ? 1 : 0;
  for (const [x, y, r] of [[17, 20, 3.5], [20, 24, 4.5], [23, 29, 5], [26, 34, 5], [30, 38, 4.5], [34, 40, 3.5]] as const) ell(mane, x + 2 + sw, y - 1 - b, r, r * 0.8);
  for (const [x, y] of [[21, 18], [26, 23], [31, 29], [35, 34]] as const) curve(mane, [x, y - b], [x + 3 + sw, y - 3 - b], [x + 5 + sw * 2, y - 2 - b], 1.6, 0.6, 8);
  glow(c, mane, { ramp: ['snow.0', 'snow.1', 'snow.2', 'white'], depth: 3, light: 0.65, alpha: 235, edgeAlpha: 150, seed: 3 });
  // short back-curved horns (indigo)
  const horns = new Mask(W, H);
  curve(horns, [14, 18 - b], [15, 11 - b], [20, 9 - b], 1.7, 0.8, 10);
  curve(horns, [11, 18 - b], [11, 12 - b], [14, 8 - b], 1.4, 0.7, 10);
  dab(c, horns, 'indigo.4', 240);
  px(c, 20, 9 - b, 'moonsteel.3');
  // face: a dark muzzle tip, a pale brow over the eye
  px(c, 2, 32 - b, 'indigo.2'); px(c, 3, 33 - b, 'indigo.2'); px(c, 3, 32 - b, 'indigo.3');
  line(c, [[7, 22 - b], [11, 21 - b]], 'water.5', 230);
  if (f !== 3) eye(c, 8, 24 - b, 2, 1, 'white', 'spirit.3'); else line(c, [[8, 25 - b], [9, 25 - b]], 'spirit.1');
  // glowing hooves and the fading prints they leave
  for (const x of [18, 28, 46, 54]) { px(c, x - 1, 77, 'white'); px(c, x, 77, 'white'); px(c, x - 1, 78, 'indigo.4', 200); px(c, x, 78, 'indigo.4', 200); }
  for (let i = 0; i < 3; i++) { const x = 58 - i * 2, y = 79 - ((f + i) % 4); px(c, x, y, 'spirit.3', 120 - i * 30); }
  motes(c, body, f, 4, 12, 14);
  mist(c, body.union(mane), f, { seed: 10, reach: 2, density: 0.22, ink: 'snow.1' });
}

// ------------------------------------------------------------------------------------------------ 8 Vesper
function vesper(c: PixelCanvas, f: number): void {
  const W = 96, H = 72;
  const lift = [0, 1, 2, 1][f];
  const half = new Mask(W, H);
  // forewing (left half), hindwing; mirrored for the right
  poly(half, [[46, 24], [26, 10 - lift], [6, 8 - lift * 2], [2, 16 - lift], [12, 34], [44, 38]]);
  poly(half, [[46, 36], [20, 40], [12, 52 + lift], [20, 60 + lift], [34, 58], [46, 46]]);
  const wings = half.union(half.flipX());
  // lantern paper: warm panels between darker ribs, lit from inside (accent amber + plum)
  glow(c, wings, { ramp: ['amber.0', 'amber.1', 'amber.2', 'amber.3'], depth: 9, light: 0.25, alpha: 215, edgeAlpha: 110, seed: 81, bias: -0.08 });
  const ribs = Mask.fromFn(W, H, (x, y) => {
    if (!wings.has(x, y)) return false;
    const dx = Math.abs(x + 0.5 - W / 2);
    const ang = Math.atan2(y - 30, dx);
    return Math.abs(Math.sin(ang * 3.2)) < 0.09 || Math.abs(((dx + y * 0.25) % 13) - 6.5) < 0.5;
  });
  dab(c, ribs, 'plum.2', 200);
  const rim = wings.subtract(wings.shrink(1));
  dab(c, rim, 'plum.3', 170);
  // two great eye-spots, glowing like lit windows at dusk
  for (const sx of [24, 71]) {
    const ring = Mask.ellipse(W, H, sx + 0.5, 24 - lift * 0.5, 7, 6).subtract(Mask.ellipse(W, H, sx + 0.5, 24 - lift * 0.5, 4.5, 4));
    dab(c, ring, 'plum.3', 235);
    const win = Mask.rect(W, H, sx - 3, 21 - Math.round(lift * 0.5), 7, 6);
    glow(c, win, { ramp: ['amber.3', 'amber.4', 'white'], depth: 2, light: 0.3, alpha: 250, edgeAlpha: 240, noise: 0 });
    line(c, [[sx, 21 - Math.round(lift * 0.5)], [sx, 26 - Math.round(lift * 0.5)]], 'amber.1');
  }
  // brushstrokes (one left unfinished, the moth's own stroke)
  line(c, [[12, 30], [18, 28], [24, 31]], 'plum.1', 200); line(c, [[72, 31], [78, 28], [82, 30]], 'plum.1', 200);
  line(c, [[26, 48], [32, 50]], 'plum.1', 180);
  // furry body, feathered antennae
  const body = new Mask(W, H);
  ell(body, 48, 23, 4, 4); ell(body, 48, 33, 5, 7); ell(body, 48, 48, 4, 10);
  glow(c, body, { ramp: ['spirit.1', 'spirit.2', 'straw.3', 'straw.4'], depth: 3, light: 0.5, seed: 8 });
  for (const s of [-1, 1]) {
    const tip: [number, number] = [48 + s * 15, 4 - lift];
    const ant = new Mask(W, H); curve(ant, [48 + s * 2, 20], [48 + s * 6, 8], tip, 0.6, 0.6, 12);
    dab(c, ant, 'straw.4', 220);
    for (let k = 0; k < 5; k++) { const x = 48 + s * (5 + k * 2), y = 13 - k * 2 - lift; px(c, x + s, y + 1, 'straw.3', 150); px(c, x - s, y - 1, 'straw.3', 120); }
  }
  eye(c, 46, 22, 1, 1, 'white', 'spirit.3'); eye(c, 50, 22, 1, 1, 'white', 'spirit.3');
  // gold dust falling from the body
  for (let i = 0; i < 6; i++) { const x = 44 + Math.round(hash3(i, 1, 4) * 8), y = 60 + ((i * 3 + f * 3) % 12); if (y < H) px(c, x, y, 'amber.4', 210 - ((f + i) % 4) * 40); }
  motes(c, wings, f, 4, 14, 15);
}

// ------------------------------------------------------------------------------------------------ 9 Hush
function hush(c: PixelCanvas, f: number): void {
  const W = 96, H = 96, b = breath(f);
  const body = new Mask(W, H);
  ell(body, 48, 60 - b, 33, 34 + b);           // a body like a snowbank
  ell(body, 48, 30 - b, 28, 21);               // broad head
  poly(body, [[26, 16 - b], [22, 6 - b], [33, 12 - b]]);   // faint ear tufts
  poly(body, [[70, 16 - b], [74, 6 - b], [63, 12 - b]]);
  const m = body.intersect(Mask.rect(W, H, 0, 0, W, 94));
  glow(c, m, { ramp: ['spirit.1', 'moonsteel.2', 'snow.2', 'snow.3'], depth: 14, light: 0.4, seed: 91 });
  // folded wings: grey barring like snow-shadow
  for (const s of [-1, 1]) {
    const wing = new Mask(W, H);
    ell(wing, 48 + s * 26, 62 - b, 10, 27);
    const w2 = wing.intersect(m);
    glow(c, w2, { ramp: ['moonsteel.1', 'moonsteel.2', 'snow.1', 'snow.2'], depth: 4, light: 0.5, alpha: 235, seed: 3 + s });
    for (let y = 46; y < 86; y += 6) line(c, [[48 + s * 20, y - b], [48 + s * 30, y + 2 - b]], 'snow.0', 200);
  }
  // chest barring
  for (let y = 54; y < 86; y += 7) for (let x = 34; x < 62; x += 5) if (m.has(x, y - b) && hash3(x, y, 2) > 0.3) { px(c, x, y - b, 'snow.0', 210); px(c, x + 1, y + 1 - b, 'snow.0', 160); }
  // a face like a full moon
  const disc = new Mask(W, H);
  ell(disc, 37, 31 - b, 12, 11); ell(disc, 59, 31 - b, 12, 11);
  glow(c, disc.intersect(m), { ramp: ['snow.2', 'snow.3', 'white'], depth: 5, light: 0.3, alpha: 245, edgeAlpha: 200, noise: 0.02 });
  dab(c, disc.subtract(disc.shrink(1)).intersect(m), 'moonsteel.2', 220);
  // eyes of pale moonlight with no pupil (slowly closing on the last frame)
  for (const ex of [37, 59]) {
    if (f === 3) { line(c, [[ex - 4, 31 - b], [ex + 4, 31 - b]], 'moonsteel.2'); continue; }
    const e = Mask.ellipse(W, H, ex + 0.5, 31.5 - b, 4.5, 4.5);
    glow(c, e, { ramp: ['moonsteel.3', 'white'], depth: 2, light: 0.2, alpha: 255, edgeAlpha: 255, noise: 0 });
  }
  const beak = new Mask(W, H); poly(beak, [[45, 38 - b], [51, 38 - b], [48, 45 - b]]);
  dab(c, beak, 'moonsteel.1');
  px(c, 47, 39 - b, 'moonsteel.3');
  // talons just showing under the belly
  for (const x of [38, 41, 55, 58]) px(c, x, 93, 'moonsteel.3');
  motes(c, m, f, 4, 26, 16);
  mist(c, m, f, { seed: 12, reach: 3, density: 0.35, ink: 'snow.1' });
}

const DOTS = `
  ..oooooooooo..
  .owwwwwwwwwwo.
  owwwwwwwwwwwwo
  owkwwkwwkwwwwo
  owwwwwwwwwwwwo
  .owwwwwwwwwwo.
  ..oooowwoooo..
  ......owo.....
  .......o......
`;

export default [
  sheet({ id: 'warden.dolm', w: 88, h: 56, frames: 4, anims: IDLE, meta: meta([0.75, 0.9, 1], -24), draw: dolm }),
  sheet({ id: 'warden.tuft', w: 64, h: 80, frames: 4, anims: IDLE, meta: meta([0.8, 0.85, 1], -40), draw: tuft }),
  sheet({ id: 'warden.vesper', w: 96, h: 72, frames: 4, anims: IDLE, meta: meta([1, 0.72, 0.45], -40), draw: vesper }),
  sheet({ id: 'warden.hush', w: 96, h: 96, frames: 4, anims: IDLE, meta: meta([0.82, 0.9, 1], -50), draw: hush }),
  sprite({ id: 'fx.cutscene.dots', w: 14, h: 9, anchor: [7, 9], draw: (c) => c.blit(ascii(DOTS, { o: 'ink.1', w: 'paper.4', k: 'ink.0' }), 0, 0) }),
] satisfies SpriteSource[];
