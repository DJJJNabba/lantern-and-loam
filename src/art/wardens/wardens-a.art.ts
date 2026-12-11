/**
 * The Wardens, part 1 (lore.md §4.2): Brumble the Loam Toad, Pekoe the Tea Macaque, Sill the Grey Heron,
 * Russet the Cedar Fox, Oben the Honey Bear. Sheets `warden.<key>`: 4 idle frames (anim `idle`, 3 fps), bottom-centre
 * anchor, facing LEFT (flip for right), drawn in the emissive `spirit` ramp with soft per-pixel alpha + one accent.
 */
import { Mask, PixelCanvas, hash3, sheet, worley } from '@/art/kit';
import type { SpriteSource } from '@/core/art';
import { SPIRIT, breath, capsule, curve, dab, ell, eye, glow, line, mist, motes, poly, px } from './spirit';

const IDLE = { idle: { frames: [0, 1, 2, 3], fps: 3 } };
const meta = (light: [number, number, number], dy: number) => ({ shadow: 'none' as const, warden: true, light: { radius: 110, color: light, dy, flicker: 0.05 } });

// ------------------------------------------------------------------------------------------------ 1 Brumble
/**
 * The Loam Toad, sitting up in three-quarter view, facing left-down (toward the farmer): a squat round body, a wide
 * head with two big eye-domes on top, a long gentle mouth, a pale speckled throat, stubby front legs with toes planted,
 * the folded hind leg bulging at the side, and a saddle of loam on the back with warts, sprouts and tiny mushrooms.
 * Idle: the throat pulses (frames 1-2), the eyes close on frame 3, the sprouts sway.
 */
function brumble(c: PixelCanvas, f: number): void {
  const W = 96, H = 64, b = breath(f), sw = [0, 1, 0, -1][f];
  const ground = Mask.rect(W, H, 0, 0, W, 63);
  // --- silhouette
  const body = new Mask(W, H);
  ell(body, 55, 43 - b * 0.5, 31, 19 + b * 0.5);   // round sitting body
  ell(body, 76, 49, 15, 12);                       // folded hind leg (near side)
  ell(body, 84, 60, 10, 3.5);                      // its long foot
  const head = new Mask(W, H);
  ell(head, 34, 33, 25, 14);                       // wide head
  ell(head, 30, 40, 22, 10);                       // jowls / lower jaw
  const domes = new Mask(W, H);
  ell(domes, 21, 21, 8, 7);                        // eye-domes on top of the head
  ell(domes, 43, 20, 8, 7);
  const legs = new Mask(W, H);
  capsule(legs, 21, 48, 16, 59, 6.5, 4.5);         // stubby front legs, planted
  capsule(legs, 45, 50, 47, 59, 6.5, 4.5);
  for (const [x, y] of [[9, 61], [13, 62], [17, 62], [21, 61], [42, 62], [47, 62], [52, 61]] as const) ell(legs, x, y, 2.2, 1.6); // toes
  const all = body.union(head).union(domes).union(legs).intersect(ground);
  // --- volume: the body and haunch darker (they sit back), head brighter, legs in front
  glow(c, body.intersect(ground), { depth: 11, light: 0.45, seed: 11, alpha: 250, edgeAlpha: 205 });
  glow(c, head, { depth: 9, light: 0.5, seed: 12, bias: 0.06, alpha: 252, edgeAlpha: 215 });
  glow(c, domes, { depth: 5, light: 0.55, seed: 13, bias: 0.12, alpha: 252, edgeAlpha: 220 });
  glow(c, legs.intersect(ground), { depth: 3, light: 0.4, seed: 14, bias: 0.02, alpha: 250, edgeAlpha: 220 });
  // pale speckled throat and belly
  const throat = Mask.ellipse(W, H, 32, 46 + b * 0.5, 13 + (f === 1 || f === 2 ? 2 : 0), 7 + (f === 1 || f === 2 ? 1.5 : 0)).intersect(all).subtract(legs);
  glow(c, throat, { ramp: ['water.4', 'water.5', 'mist.3', 'mist.4'], depth: 4, light: 0.2, alpha: 250, edgeAlpha: 230, seed: 6, noise: 0 });
  throat.each((x, y) => { if (hash3(x, y, 17) > 0.86) px(c, x, y, 'water.3'); });
  // the saddle of loam on the back: earth with warts, sprouts and mushrooms
  const saddle = Mask.fromFn(W, H, (x, y) => {
    const dx = (x - 60) / 24, dy = (y - (31 - b * 0.5)) / 10;
    return dx * dx + dy * dy < 1 + 0.18 * Math.sin(x * 0.7) && body.has(x, y) && !head.has(x, y) && !domes.has(x, y);
  });
  glow(c, saddle, { ramp: ['earth.1', 'earth.2', 'earth.3', 'earth.4'], depth: 4, light: 0.55, alpha: 250, edgeAlpha: 200, seed: 21, noise: 0.15 });
  saddle.each((x, y) => { const h = hash3(x, y, 23); if (h > 0.93) { px(c, x, y, 'earth.5'); px(c, x + 1, y + 1, 'earth.1'); } else if (h < 0.05) px(c, x, y, 'amber.2', 230); });
  // warts on the flank and haunch
  for (let i = 0; i < 14; i++) {
    const x = 34 + Math.floor(hash3(i, 1, 31) * 54), y = 36 + Math.floor(hash3(i, 2, 31) * 20);
    if (!body.has(x, y) || head.has(x, y) || saddle.has(x, y) || legs.has(x, y)) continue;
    px(c, x, y, 'water.5', 240); px(c, x + 1, y + 1, 'water.1', 220);
  }
  // sprouts and tiny mushrooms on the saddle (sway with the frame)
  for (const [x, y, k] of [[46, 23, 0], [55, 21, 1], [63, 21, 0], [71, 24, 1], [78, 29, 0]] as const) {
    const yy = y - Math.round(b * 0.5), s = k ? sw : -sw;
    px(c, x, yy, 'leaf.2'); px(c, x, yy - 1, 'leaf.3'); px(c, x + s, yy - 2, 'firefly.1');
    px(c, x - 1 + s, yy - 3, 'firefly.2'); px(c, x + 1 + s, yy - 3, 'firefly.2');
  }
  for (const [x, y] of [[51, 24], [68, 22], [75, 27]] as const) {
    const yy = y - Math.round(b * 0.5);
    px(c, x, yy, 'paper.3'); px(c, x, yy - 1, 'paper.3');
    px(c, x - 1, yy - 2, 'vermilion.3'); px(c, x, yy - 2, 'vermilion.4'); px(c, x + 1, yy - 2, 'vermilion.3'); px(c, x, yy - 3, 'vermilion.4');
    px(c, x, yy - 2, 'white');
  }
  // the long gentle mouth across the front of the head, with a soft upper lip
  line(c, [[9, 39], [15, 42], [26, 44], [38, 43], [48, 40], [52, 37]], 'water.0', 250);
  line(c, [[11, 38], [24, 42], [40, 41]], 'water.5', 150);
  px(c, 18, 34, 'water.1'); px(c, 22, 34, 'water.1');   // nostrils
  // eyes: big gold domes with dark horizontal pupils and a glint; a slow blink on frame 3
  const blink = f === 3;
  for (const [ex, ey] of [[21, 20], [43, 19]] as const) {
    if (blink) { line(c, [[ex - 5, ey + 1], [ex + 5, ey + 1]], 'water.0'); line(c, [[ex - 4, ey], [ex + 4, ey]], 'water.4'); continue; }
    const iris = Mask.ellipse(W, H, ex, ey, 5, 4);
    dab(c, iris, 'amber.3');
    Mask.ellipse(W, H, ex - 1, ey - 1, 3, 2).each((x, y) => px(c, x, y, 'amber.4'));
    line(c, [[ex - 3, ey + 1], [ex + 3, ey + 1]], 'ink.0');
    px(c, ex - 2, ey - 1, 'white'); px(c, ex - 3, ey - 1, 'white'); px(c, ex - 2, ey - 2, 'white');
    line(c, [[ex - 6, ey - 5], [ex + 5, ey - 5]], 'water.5', 230);            // lid rim catching the light
  }
  // toes picked out, a dark outline on the shadow side (right/bottom) and a bright rim on the lit side (top/left)
  for (const x of [9, 13, 17, 21, 42, 47, 52]) px(c, x, 62, 'water.0', 230);
  const e = all.edge();
  e.each((x, y) => {
    const shade = !all.has(x + 1, y) || !all.has(x, y + 1);
    const lit = !all.has(x - 1, y) || !all.has(x, y - 1);
    if (shade && !lit) px(c, x, y, 'water.0', 235);
    else if (lit && y < 46 && !saddle.has(x, y)) px(c, x, y, (x + y) % 3 ? 'water.5' : 'spirit.3', 235);
  });
  // the front legs stand out from the throat: a shadow line on their inner/right edges
  legs.edge().each((x, y) => { if (y > 47 && all.has(x + 1, y) && !legs.has(x + 1, y)) px(c, x + 1, y, 'water.1', 220); });
  // a crease between head and body, and under the hind leg
  line(c, [[56, 24], [58, 32], [57, 40], [53, 47]], 'water.1', 170);
  line(c, [[64, 54], [72, 58], [82, 57]], 'water.1', 190);
  motes(c, body.subtract(saddle), f, 4, 8, 5);
  mist(c, all, f, { seed: 3, reach: 2, density: 0.18 });
}

// ------------------------------------------------------------------------------------------------ 2 Pekoe
function pekoe(c: PixelCanvas, f: number): void {
  const W = 72, H = 80, b = breath(f);
  const body = new Mask(W, H);
  ell(body, 40, 52 - b, 15, 19 + b);                 // torso, sitting
  ell(body, 29, 26 - b, 13, 12);                     // head
  capsule(body, 31, 40, 21, 62, 4.5, 3.5);           // long arm
  ell(body, 20, 64, 4, 3);                           // hand on the knee
  ell(body, 46, 66, 12, 9);                          // haunch
  capsule(body, 40, 70, 28, 74, 4, 3.5);             // foot
  curve(body, [54, 64], [68, 60], [64, 46], 3.2, 2.2);  // curled tail
  curve(body, [64, 46], [60, 40], [56, 46], 2.2, 1.6, 10);
  // fur streaming like steam from shoulders and crown
  const fur = new Mask(W, H);
  const sway = [0, 1, 2, 1][f];
  // a ruff of long fur round the face and down the back, its ends lifting like steam
  ell(fur, 37, 25 - b, 12, 13);
  ell(fur, 46, 44 - b, 13, 14);
  for (const [x0, y0, dx, len] of [[44, 36, 7, 16], [49, 46, 9, 18], [39, 16, 4, 12], [53, 56, 10, 14], [31, 14, -2, 9]] as const) {
    curve(fur, [x0, y0], [x0 + dx + sway, y0 - len * 0.55], [x0 + dx * 0.5 + sway * 2, y0 - len], 2.2, 0.5, 14);
  }
  const m = body.union(fur);
  const wisps = fur.subtract(body);
  glow(c, m, { depth: 8, light: 0.35, seed: 21 });
  glow(c, wisps, { ramp: ['spirit.1', 'spirit.2', 'mist.4', 'straw.4'], depth: 2, light: 0.6, alpha: 190, edgeAlpha: 80, seed: 22 });
  const near = body.grow(3);
  wisps.each((x, y) => { if (!near.has(x, y) && hash3(x, y, f) > 0.5) c.setAlpha(x, y, 80); });
  // silver-gold fur glints along the back
  for (let i = 0; i < 9; i++) { const y = 36 + i * 3 - b, x = 52 - Math.floor(i / 3); if (m.has(x, y)) px(c, x, y, 'straw.4', 220); }
  // the face, red of a fired tea leaf (accent red-gold): a macaque's heart-shaped mask — wide brow over the eyes,
  // a narrower muzzle jutting left — set into the crown fur, with small round ears behind it
  const fy = 25 - b;
  const ears = new Mask(W, H);
  ell(ears, 17, fy - 3, 2.5, 3);   // the near ear; the far one is lost in the crown fur
  glow(c, ears, { ramp: ['ember.0', 'ember.1', 'ember.2', 'ember.3'], depth: 2, light: 0.4, alpha: 235, edgeAlpha: 190, bias: -0.25, seed: 6 });
  const face = new Mask(W, H);
  ell(face, 26, fy, 7.5, 5.5);           // brow + eyes
  ell(face, 23, fy + 5, 5.5, 4.5);       // muzzle
  glow(c, face, { ramp: ['ember.0', 'ember.1', 'ember.2', 'ember.3'], depth: 4, light: 0.45, alpha: 250, edgeAlpha: 225, seed: 5, bias: -0.12, coreSteps: 0 });
  line(c, [[19, fy - 2], [22, fy - 3], [25, fy - 2]], 'vermilion.0', 235);   // heavy brow
  line(c, [[27, fy - 2], [31, fy - 3]], 'vermilion.0', 235);
  if (f === 2) { line(c, [[21, fy], [23, fy]], 'vermilion.0'); line(c, [[27, fy], [29, fy]], 'vermilion.0'); }
  else { eye(c, 21, fy - 1, 2, 1, 'amber.4', 'autumn.4'); eye(c, 27, fy - 1, 2, 1, 'amber.4', 'autumn.4'); px(c, 21, fy - 1, 'white'); px(c, 27, fy - 1, 'white'); }
  px(c, 20, fy + 4, 'vermilion.0'); px(c, 22, fy + 4, 'vermilion.0');          // nostrils
  line(c, [[19, fy + 7], [22, fy + 8], [25, fy + 7]], 'vermilion.0');         // a considering mouth
  // small luminous tea leaves drifting off the shoulders
  for (let i = 0; i < 4; i++) {
    const t = (f + i * 1.7) % 4;
    const x = 50 + i * 4 + Math.round(t * 2), y = 30 - i * 5 - Math.round(t * 3);
    px(c, x, y, 'firefly.1', 230); px(c, x + 1, y, 'firefly.2', 230); px(c, x + 1, y - 1, 'tea.5', 200);
  }
  motes(c, body, f, 4, 18, 6);
  mist(c, body, f, { seed: 4, reach: 2, density: 0.25 });
}

// ------------------------------------------------------------------------------------------------ 3 Sill
function sill(c: PixelCanvas, f: number): void {
  const W = 56, H = 96, b = breath(f);
  const body = new Mask(W, H);
  ell(body, 31, 52 - b, 13, 10);                                  // body
  curve(body, [26, 46 - b], [16, 34], [22, 20], 4, 3);            // S-neck
  ell(body, 21, 17, 6, 5);                                        // head
  capsule(body, 38, 56, 48, 64, 5, 1.5);                          // tail feathers
  const legs = new Mask(W, H);
  capsule(legs, 28, 60, 27, 95, 1.3, 1);
  capsule(legs, 34, 60, 36, 95, 1.3, 1);
  capsule(legs, 27, 95, 22, 95, 0.8, 0.8);                       // toes
  capsule(legs, 36, 95, 41, 95, 0.8, 0.8);
  glow(c, body, { depth: 6, light: 0.4, seed: 31, ramp: ['spirit.0', 'spirit.1', 'mist.2', 'mist.4'] });
  glow(c, legs, { depth: 1, light: 0, alpha: 150, edgeAlpha: 120, ramp: ['spirit.1', 'spirit.2'] });
  // folded wing: cold silver feather lines (accent)
  const wing = Mask.ellipse(W, H, 34, 52 - b, 10, 7);
  glow(c, wing.intersect(body), { ramp: ['moonsteel.1', 'moonsteel.2', 'silver.2', 'silver.3'], depth: 3, light: 0.55, alpha: 235, seed: 9, noise: 0 });
  for (let i = 0; i < 3; i++) line(c, [[26 + i * 2, 53 + i * 2 - b], [33 + i * 3, 56 + i * 2 - b], [43, 55 + i - b]], 'moonsteel.1', 210);
  // the dagger beak, glinting silver
  const beak = new Mask(W, H);
  poly(beak, [[16, 15], [16, 19], [2, 18]]);
  dab(c, beak, 'silver.3');
  line(c, [[3, 18], [15, 18]], 'silver.1');
  px(c, 4, 17, 'white');
  // black crest trailing like ink in water
  const flow = [0, 1, 2, 1][f];
  const crest = new Mask(W, H);
  curve(crest, [24, 13], [34, 8 + flow], [46, 10 + flow * 2], 1.6, 0.6);
  crest.each((x, y) => px(c, x, y, x > 38 ? 'ink.1' : 'ink.0', x > 40 ? 150 : 230));
  if (f !== 3) eye(c, 19, 15, 1, 1, 'white', 'spirit.3'); else px(c, 19, 16, 'spirit.0');
  motes(c, body, f, 4, 12, 7);
  mist(c, body.union(legs), f, { seed: 8, reach: 1, density: 0.2 });
  // the single still ring where it stands
  for (let x = 16; x < 48; x++) if (hash3(x, f, 2) > 0.45) px(c, x, 95, 'spirit.2', 70);
}

// ------------------------------------------------------------------------------------------------ 4 Russet
function russet(c: PixelCanvas, f: number): void {
  const W = 96, H = 64, b = breath(f);
  const body = new Mask(W, H);
  ell(body, 46, 40 - b, 19, 10);                         // lean body
  ell(body, 29, 38 - b, 10, 11);                         // chest
  ell(body, 20, 25 - b, 9, 8);                           // head
  poly(body, [[13, 22 - b], [3, 30 - b], [14, 31 - b]]);  // narrow clever snout
  poly(body, [[13, 21 - b], [15, 9 - b], [20, 19 - b]]);  // ears
  poly(body, [[21, 19 - b], [26, 8 - b], [27, 21 - b]]);
  for (const [x0, x1] of [[26, 25], [33, 33], [55, 57], [62, 64]] as const) capsule(body, x0, 44, x1, 61, 2.4, 1.6);
  const tail = new Mask(W, H);
  const sw = [0, 1, 2, 1][f];
  curve(tail, [62, 38 - b], [86, 40], [90 - sw, 12 + sw], 5, 9, 30);
  curve(tail, [90 - sw, 12 + sw], [92, 6], [84 - sw, 4 + sw], 8, 3, 10);
  glow(c, body, { depth: 6, light: 0.4, seed: 41 });
  // the enormous brush, a torch of autumn leaves (accent rust)
  glow(c, tail.subtract(body), { ramp: ['ember.0', 'ember.1', 'ember.2', 'ember.3', 'amber.4'], depth: 6, light: 0.45, alpha: 240, edgeAlpha: 120, seed: 4 });
  for (let i = 0; i < 6; i++) { const x = 70 + Math.round(hash3(i, 1, 9) * 20), y = 18 + Math.round(hash3(i, 2, 9) * 22); if (tail.has(x, y)) px(c, x, y, 'amber.4'); }
  // chest blaze and snout tip
  const blaze = Mask.ellipse(W, H, 27, 40 - b, 5, 7).intersect(body);
  glow(c, blaze, { ramp: ['spirit.2', 'spirit.3', 'white'], depth: 3, light: 0.2, alpha: 240, edgeAlpha: 200 });
  px(c, 3, 30 - b, 'spirit.0'); px(c, 4, 30 - b, 'spirit.0');
  line(c, [[16, 15 - b], [16, 18 - b]], 'ember.2', 220); line(c, [[24, 13 - b], [24, 17 - b]], 'ember.2', 220);
  if (f !== 3) eye(c, 13, 24 - b, 2, 1, 'amber.4', 'spirit.3'); else line(c, [[13, 25 - b], [15, 25 - b]], 'spirit.0');
  // shedding points of light like falling needles
  for (let i = 0; i < 5; i++) {
    const t = (f + i) % 4;
    const x = 66 + i * 5 + (t % 2), y = 30 + t * 6 + i * 2;
    if (y < H && !c.opaque(x, y)) px(c, x, y, i % 2 ? 'ember.3' : 'amber.3', 200 - t * 40);
  }
  motes(c, body, f, 4, 16, 8);
  mist(c, body, f, { seed: 5, reach: 2, density: 0.22 });
}

// ------------------------------------------------------------------------------------------------ 5 Oben
function oben(c: PixelCanvas, f: number): void {
  const W = 88, H = 80, b = breath(f);
  const body = new Mask(W, H);
  ell(body, 48, 54 - b, 33, 24 + b);      // vast soft body
  ell(body, 30, 28 - b, 18, 15);          // head
  ell(body, 17, 15 - b, 5, 5);            // ears
  ell(body, 41, 14 - b, 5, 5);
  ell(body, 18, 35 - b, 9, 6.5);          // muzzle
  ell(body, 26, 75, 11, 5);               // paws
  ell(body, 60, 76, 12, 4);
  const m = body.intersect(Mask.rect(W, H, 0, 0, W, 79));
  // honey-amber core, spirit edges: the warmest Warden
  glow(c, m, { ramp: ['spirit.0', 'spirit.1', 'amber.2', 'amber.3', 'amber.4'], depth: 12, light: 0.3, seed: 51 });
  const muz = Mask.ellipse(W, H, 18, 35 - b, 8, 5.5);
  glow(c, muz, { ramp: ['amber.3', 'amber.4', 'white'], depth: 3, light: 0.5, alpha: 245, edgeAlpha: 210 });
  dab(c, Mask.ellipse(W, H, 11, 33 - b, 2.2, 1.6), 'earth.1');     // nose
  line(c, [[12, 38 - b], [17, 40 - b], [22, 39 - b]], 'amber.1', 220);
  // pale crescent on the chest
  const cres = Mask.ellipse(W, H, 34, 50 - b, 11, 6).subtract(Mask.ellipse(W, H, 34, 47 - b, 10, 5));
  dab(c, cres.intersect(m), 'white', 240);
  // sleepy eyes
  if (f === 3) { line(c, [[22, 26 - b], [25, 26 - b]], 'amber.1'); line(c, [[33, 25 - b], [36, 25 - b]], 'amber.1'); }
  else { eye(c, 22, 25 - b, 2, 1, 'white', 'spirit.3'); eye(c, 33, 24 - b, 2, 1, 'white', 'spirit.3'); }
  dab(c, Mask.ellipse(W, H, 17, 15 - b, 2, 2), 'amber.2');
  dab(c, Mask.ellipse(W, H, 41, 14 - b, 2, 2), 'amber.2');
  // claws
  for (const x of [19, 23, 27, 31]) px(c, x, 78, 'amber.4');
  // little bees of light circling the head
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + f * (Math.PI / 6);
    const x = Math.round(30 + Math.cos(a) * 22), y = Math.round(10 + Math.sin(a) * 6);
    px(c, x, y, 'firefly.2'); px(c, x + 1, y, 'amber.3', 200); px(c, x, y - 1, 'white', 160);
  }
  motes(c, m, f, 4, 22, 9);
  mist(c, m, f, { seed: 6, reach: 2, density: 0.28, ink: 'amber.1' });
}

export default [
  sheet({ id: 'warden.brumble', w: 96, h: 64, frames: 4, anims: IDLE, meta: meta([1, 0.8, 0.45], -24), draw: brumble }),
  sheet({ id: 'warden.pekoe', w: 72, h: 80, frames: 4, anims: IDLE, meta: meta([0.85, 1, 0.55], -40), draw: pekoe }),
  sheet({ id: 'warden.sill', w: 56, h: 96, frames: 4, anims: IDLE, meta: meta([0.6, 0.85, 1], -50), draw: sill }),
  sheet({ id: 'warden.russet', w: 96, h: 64, frames: 4, anims: IDLE, meta: meta([1, 0.55, 0.3], -28), draw: russet }),
  sheet({ id: 'warden.oben', w: 88, h: 80, frames: 4, anims: IDLE, meta: meta([1, 0.7, 0.35], -40), draw: oben }),
] satisfies SpriteSource[];

export { SPIRIT };
