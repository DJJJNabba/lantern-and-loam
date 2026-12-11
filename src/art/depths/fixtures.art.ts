/**
 * Hollow Stair fixtures (src/content/objects/depths_features.ts): stairs down, ladder up, waypoint lantern, lantern
 * rack, vault lantern, chests, cave pool marker. Hazards live in hazards.art.ts, landmarks in landmarks.art.ts.
 *
 * Frame / anim conventions (worldview object frame rules):
 *   lamps        frame 0 = unlit, frames 1..3 = lit flicker; anims `unlit`, `lit` (picked when lit)
 *   chests       anims `closed`, `open` (lid lifting, plays once), `opened` (state.open true picks `opened`)
 *   stairs_down  anims `idle` (open stairwell), `reveal` (dust settling, once), `sealed` (floor-30 stone seal)
 */
import { Mask, PixelCanvas, hash3, ink, outline, sheet, type Ink } from '@/art/kit';
import type { SpriteSource } from '@/core/art';
import { anims, softBlob, stamp } from './lib';

const lit3 = anims({ unlit: [[0], 1], lit: [[1, 2, 3], 6] });

/** Flame/glow fill for a lantern fire-box: f = 1..3 flicker phase. Hot core, warm rim. */
function glowBox(c: PixelCanvas, x0: number, y0: number, w: number, h: number, f: number): void {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const u = (i + 0.5) / w - 0.5, v = (j + 0.5) / h - 0.5 - (f === 2 ? 0.08 : 0);
    const d = Math.hypot(u * 1.3, v);
    c.set(x0 + i, y0 + j, d < 0.18 + (f === 3 ? 0.05 : 0) ? 'amber.4' : d < 0.34 ? 'amber.3' : d < 0.48 ? 'amber.2' : 'amber.1');
  }
}

// ---------------------------------------------------------------------------------------------- stairs down

function stairs(c: PixelCanvas, f: number): void {
  // carved rim (dressed stone, lit top-left), 14x13 opening into the dark
  const x0 = 1, y0 = 2, w = 14, h = 13;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const edge = i < 2 || i >= w - 2 || j < 2 || j >= h - 1;
    if (!edge) continue;
    // (QD-10, fix-polish) a brighter dressed rim: the lit lip reads against dark floors before you stand on it
    let col: Ink = j < 2 ? (j === 0 ? 'stone.5' : 'stone.4') : i < 2 ? (i === 0 ? 'stone.4' : 'stone.3') : i >= w - 2 ? 'stone.2' : 'stone.5';
    if (j === h - 1 && (i === 0 || i === w - 1)) col = 'stone.2';
    c.set(x0 + i, y0 + j, col);
  }
  // inside: far wall in shadow, then 3 steps descending away from us — each a lit nosing, a tread, a dark riser
  for (let j = 2; j < h - 1; j++) for (let i = 2; i < w - 2; i++) c.set(x0 + i, y0 + j, 'ink.0');
  const treads: Array<[number, Ink, Ink]> = [[5, 'stone.1', 'stone.0'], [8, 'stone.2', 'stone.1'], [11, 'stone.3', 'stone.2']];
  for (const [ty, nose, tread] of treads) for (let i = 2; i < w - 2; i++) {
    const X = x0 + i;
    c.set(X, y0 + ty - 1, nose); c.set(X, y0 + ty, tread);
    if (ty + 1 < h - 1) c.set(X, y0 + ty + 1, i === 2 ? 'ink.0' : 'stone.0');
  }
  for (let j = 2; j < h - 1; j++) c.set(x0 + 2, y0 + j, j < 6 ? 'ink.0' : 'stone.0'); // shaded west wall of the well
  // inward spiral carved on the lip corner (lore: inward = going down)
  stamp(c, x0 + 10, y0 + h - 1, ['d.d'], { d: 'stone.2' });
  // the inward spiral's groove and the two far corners hold a faint spirit glow (emissive): a glint in the dark
  c.set(x0 + 11, y0 + h - 1, 'spirit.1'); c.set(x0 + 1, y0, 'spirit.2'); c.set(x0 + w - 2, y0, 'spirit.2');
  if (f >= 1 && f <= 3) {
    // reveal: dust and grit settling out of the hole (soft alpha puffs)
    // solid dithered dust (no alpha: the stairwell must not turn see-through)
    const r = [7, 5.5, 3.5][f - 1], dens = [0.55, 0.35, 0.18][f - 1];
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const d = Math.hypot((x + 0.5 - 8) / (r + 2), (y + 0.5 - 8) / r);
      if (d < 1 && hash3(x >> 1, y >> 1, f) < dens * (1 - d * 0.6)) c.set(x, y, d < 0.5 ? 'paper.2' : 'paper.1');
    }
    for (let k = 0; k < 6 - f * 2; k++) c.set(3 + ((k * 5) % 11), 4 + ((k * 3) % 8), 'earth.3');
  }
  if (f === 4) {
    // sealed: a fitted stone slab with a badger paw-print (Dolm's seal) until the Stone lantern burns
    for (let j = 2; j < h - 1; j++) for (let i = 2; i < w - 2; i++) c.set(x0 + i, y0 + j, j === 2 ? 'stone.4' : i === 2 ? 'stone.3' : j === h - 2 ? 'stone.1' : 'stone.2');
    stamp(c, 5, 6, ['.k.k.', 'k...k', '.kkk.', 'kkkkk', '.kkk.'], { k: 'stone.0' });
  }
}

// ---------------------------------------------------------------------------------------------- ladder up

/** Bamboo ladder lashed with rope, rising into a shaft of daylight (emissive pale amber, per-pixel alpha). */
function ladder(c: PixelCanvas, f: number): void {
  const H = c.h;
  // light shaft from above: widest at the top, fading towards the floor
  for (let y = 0; y < H - 2; y++) for (let x = 1; x < 15; x++) {
    const t = y / (H - 2), half = 6.5 - t * 1.5, d = Math.abs(x + 0.5 - 8) / half;
    if (d >= 1) continue;
    const a = Math.round((1 - t) * (1 - d * d) * 120);
    if (a < 12) continue;
    c.set(x, y, y < 6 ? 'amber.4' : 'paper.4'); c.setAlpha(x, y, a);
  }
  // pool of light on the floor
  softBlob(c, 8, H - 4, 7.5, 3.2, () => 'paper.4', (d) => 70 * (1 - d));
  // rails
  for (let y = 6; y < H - 1; y++) {
    for (const x of [3, 11]) { c.set(x, y, y % 9 === 0 ? 'bamboo.0' : 'bamboo.2'); c.set(x + 1, y, y % 9 === 0 ? 'bamboo.0' : 'bamboo.1'); c.setAlpha(x, y, 255); c.setAlpha(x + 1, y, 255); }
  }
  // rungs with rope lashing
  for (let y = 9; y < H - 3; y += 5) {
    for (let x = 5; x < 11; x++) { c.set(x, y, 'wood.4'); c.set(x, y + 1, 'wood.2'); c.setAlpha(x, y, 255); c.setAlpha(x, y + 1, 255); }
    for (const x of [3, 4, 11, 12]) { c.set(x, y, 'straw.2'); c.set(x, y + 1, 'straw.1'); }
  }
  // feet in the dirt
  stamp(c, 2, H - 2, ['eaae.....eaae'], { e: 'earth.1', a: 'earth.2' });
  // ladder parts are fully opaque even where they cross the shaft
  const solidInk = new Set(['bamboo.0', 'bamboo.1', 'bamboo.2', 'wood.2', 'wood.4', 'straw.1', 'straw.2', 'earth.1', 'earth.2'].map((n) => ink(n)));
  for (let y = 0; y < H; y++) for (let x = 0; x < 16; x++) if (solidInk.has(c.get(x, y))) c.setAlpha(x, y, 255);
  // drifting motes in the shaft
  const motes = [[6, 10], [9, 18], [7, 26], [10, 6], [5, 30]];
  motes.forEach(([x, y], i) => { const yy = (y + f * 3 + i) % (H - 10) + 2; if (c.get(x, yy) && c.alpha && c.alpha[yy * c.w + x] < 255) { c.set(x, yy, 'amber.4'); c.setAlpha(x, yy, 200); } });
}

// ---------------------------------------------------------------------------------------------- waypoint

/**
 * Lantern waypoint: a small Hollen shrine lantern on a three-step plinth carved with the nine-dot. Lit: the fire-box
 * glows through mistglass panes and the nine dots are inked in with light (filled dot = lit lantern).
 */
function waypoint(c: PixelCanvas, f: number): void {
  const lit = f > 0;
  // plinth steps
  const steps: Array<[number, number, number]> = [[1, 26, 14], [2, 23, 12], [3, 20, 10]];
  for (const [x, y, w] of steps) for (let i = 0; i < w; i++) {
    c.set(x + i, y, i < w / 2 ? 'stone.4' : 'stone.3');
    for (let j = 1; j < 3 + (y === 26 ? 1 : 0); j++) c.set(x + i, y + j, i === 0 ? 'stone.3' : i === w - 1 ? 'stone.1' : 'stone.2');
  }
  // nine-dot on the lowest step front
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) c.set(6 + i * 2, 21 + j * 2 + (j === 2 ? 1 : 0), lit ? 'amber.2' : 'stone.0');
  // stem
  for (let y = 16; y < 20; y++) { c.set(6, y, 'stone.3'); c.set(7, y, 'stone.3'); c.set(8, y, 'stone.2'); c.set(9, y, 'stone.1'); }
  // fire-box frame + panes
  for (let y = 9; y < 16; y++) for (let x = 4; x < 12; x++) c.set(x, y, x === 4 ? 'stone.3' : x === 11 ? 'stone.1' : y === 15 ? 'stone.1' : 'stone.2');
  if (lit) glowBox(c, 5, 10, 6, 5, f);
  else for (let y = 10; y < 15; y++) for (let x = 5; x < 11; x++) c.set(x, y, y === 10 ? 'mist.1' : x < 7 ? 'mist.0' : 'slate.2');
  c.vline(8, 10, 14, 'stone.1'); // pane mullion
  // hat: upturned stone roof
  stamp(c, 1, 4, ['......aa......', '....aaaab.....', '..aaaaabbbb...', 'abbbbbbbbbbbbc', '.cccccccccccc.'], { a: 'stone.4', b: 'stone.3', c: 'stone.1' });
  c.set(7, 3, 'stone.4'); c.set(8, 3, 'stone.3'); c.set(7, 2, 'stone.3');
  outline(c);
  if (lit) { c.set(6, 11, 'amber.4'); } // hot pane glint stays emissive (not outlined)
}

// ---------------------------------------------------------------------------------------------- vault lantern

/** Vault lantern: tall square stone lantern of the keepers' halls. Dead: cold, sooty, cobwebbed. Relit: amber. */
function vaultLantern(c: PixelCanvas, f: number): void {
  const lit = f > 0;
  // foot
  for (let y = 28; y < 32; y++) for (let x = 2; x < 14; x++) c.set(x, y, y === 28 ? (x < 8 ? 'stone.4' : 'stone.3') : x === 2 ? 'stone.3' : x === 13 ? 'stone.1' : 'stone.2');
  // stem with carved spiral
  for (let y = 18; y < 28; y++) for (let x = 5; x < 11; x++) c.set(x, y, x === 5 ? 'stone.4' : x >= 9 ? 'stone.1' : 'stone.2');
  stamp(c, 6, 21, ['dd.', '..d', 'd.d', '.d.'], { d: 'stone.1' });
  // fire-box
  for (let y = 10; y < 18; y++) for (let x = 3; x < 13; x++) c.set(x, y, x === 3 ? 'stone.3' : x === 12 ? 'stone.0' : y === 17 ? 'stone.1' : 'stone.2');
  if (lit) glowBox(c, 5, 11, 6, 6, f);
  else {
    for (let y = 11; y < 17; y++) for (let x = 5; x < 11; x++) c.set(x, y, 'ink.0');
    stamp(c, 5, 11, ['m.m...', '.m..m.', 'm.mm..'], { m: 'mist.0' }); // cobweb
    stamp(c, 6, 15, ['.ss.'], { s: 'stone.1' }); // cold wick ash
  }
  // hat with heavy eaves
  stamp(c, 0, 3, ['......aaaa......', '....aaaaabbb....', '..aaaaaabbbbbb..', 'abbbbbbbbbbbbbbc', 'cccccccccccccccc', '..cccccccccccc..'], { a: 'stone.4', b: 'stone.3', c: 'stone.1' });
  if (!lit) stamp(c, 4, 9, ['kkk.kk'], { k: 'ink.1' }); // soot under the eaves
  outline(c);
}

// ---------------------------------------------------------------------------------------------- lantern rack

/** Delvers' lantern rack (2x1): a cedar beam on two posts, hand lanterns on hooks, tally plaque of lit floors. */
function rack(c: PixelCanvas, f: number): void {
  const lit = f > 0;
  for (const x of [3, 27]) for (let y = 6; y < 29; y++) { c.set(x, y, 'wood.3'); c.set(x + 1, y, 'wood.2'); c.set(x + 2, y, 'wood.1'); }
  for (let x = 1; x < 31; x++) { c.set(x, 5, 'wood.4'); c.set(x, 6, 'wood.3'); c.set(x, 7, 'wood.1'); }
  // 4 hand lanterns on hooks
  [7, 12, 17, 22].forEach((x, i) => {
    c.set(x + 1, 8, 'iron.1'); c.set(x + 1, 9, 'iron.2');
    for (let y = 10; y < 16; y++) for (let k = 0; k < 4; k++) {
      const edge = y === 10 || y === 15;
      if (lit && !edge) c.set(x + k, y, (f + i) % 3 === 0 && k === 1 ? 'amber.4' : k === 0 || k === 3 ? 'amber.2' : 'amber.3');
      else c.set(x + k, y, edge ? 'wood.1' : k === 0 ? 'paper.3' : k === 3 ? 'paper.1' : 'paper.2');
    }
  });
  // tally plaque: notched board with nine-dot
  for (let y = 18; y < 25; y++) for (let x = 9; x < 23; x++) c.set(x, y, y === 18 ? 'wood.4' : x === 22 || y === 24 ? 'wood.1' : 'wood.3');
  for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) c.set(11 + i * 2, 20 + j * 2, lit && (i + j) % 2 === 0 ? 'amber.2' : 'wood.0');
  // base sill
  for (let x = 1; x < 31; x++) { c.set(x, 29, 'stone.3'); c.set(x, 30, 'stone.1'); }
  outline(c);
}

// ---------------------------------------------------------------------------------------------- chests

/** Old Delver's chest (16x16): cedar planks, iron bands, hasp. Frames 0 closed, 1 lid ajar, 2 open, 3 open + glint. */
function chest(c: PixelCanvas, f: number): void {
  // body front
  for (let y = 8; y < 15; y++) for (let x = 2; x < 14; x++) c.set(x, y, x === 2 ? 'wood.4' : x === 13 ? 'wood.1' : y === 14 ? 'wood.1' : (y - 8) % 3 === 2 ? 'wood.2' : 'wood.3');
  for (const x of [4, 11]) for (let y = 8; y < 15; y++) c.set(x, y, 'iron.1');
  if (f === 0) {
    // lid (rounded top seen in ¾)
    for (let y = 3; y < 8; y++) for (let x = 2; x < 14; x++) c.set(x, y, y === 3 ? 'wood.5' : y === 7 ? 'wood.1' : x < 7 ? 'wood.4' : 'wood.3');
    for (const x of [4, 11]) for (let y = 3; y < 8; y++) c.set(x, y, y === 3 ? 'iron.3' : 'iron.2');
    stamp(c, 7, 6, ['hh', 'hk'], { h: 'straw.3', k: 'straw.1' });
  } else {
    const lidTop = f === 1 ? 2 : 0;
    // open lid leaning back (we see its underside)
    for (let y = lidTop; y < 6; y++) for (let x = 2; x < 14; x++) c.set(x, y, y === lidTop ? 'wood.4' : 'wood.1');
    for (const x of [4, 11]) for (let y = lidTop; y < 6; y++) c.set(x, y, 'iron.1');
    // inside: dark with goods
    for (let y = 6; y < 9; y++) for (let x = 3; x < 13; x++) c.set(x, y, y === 6 ? 'wood.0' : 'ink.1');
    if (f >= 2) stamp(c, 5, 7, ['ab.c', 'bbcc'], { a: 'straw.4', b: 'straw.2', c: 'copper.2' });
  }
  outline(c);
  if (f === 3) { c.set(6, 6, 'amber.4'); c.set(6, 5, 'amber.2'); c.set(5, 6, 'amber.2'); }
}

/** Warden-sealed chest (2x1, 32x24): carved stone chest with bronze fittings and a glowing nine-dot seal. */
function bossChest(c: PixelCanvas, f: number): void {
  for (let y = 11; y < 23; y++) for (let x = 2; x < 30; x++) c.set(x, y, x === 2 ? 'stone.4' : x === 29 ? 'stone.1' : y === 22 ? 'stone.1' : y === 11 ? 'stone.4' : 'stone.3');
  for (let x = 3; x < 29; x++) { c.set(x, 13, 'straw.3'); c.set(x, 14, 'straw.1'); c.set(x, 20, 'straw.2'); }
  for (const x of [3, 27]) for (let y = 11; y < 23; y++) { c.set(x, y, 'straw.3'); c.set(x + 1, y, 'straw.1'); }
  if (f === 0) {
    for (let y = 3; y < 11; y++) for (let x = 2; x < 30; x++) c.set(x, y, y === 3 ? 'stone.5' : y === 10 ? 'stone.1' : x < 12 ? 'stone.4' : 'stone.3');
    for (let x = 2; x < 30; x++) c.set(x, 4, x % 6 === 0 ? 'straw.2' : c.get(x, 4));
    // seal disc with nine-dot (spirit glow)
    const seal = new Mask(32, 24).addEllipse(16, 14, 4.5, 4.2);
    seal.each((x, y) => c.set(x, y, 'straw.2'));
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) c.set(14 + i * 2, 12 + j * 2, 'spirit.2');
  } else {
    const lidTop = f === 1 ? 2 : 0;
    for (let y = lidTop; y < 9; y++) for (let x = 2; x < 30; x++) c.set(x, y, y === lidTop ? 'stone.4' : 'stone.1');
    for (let y = 9; y < 13; y++) for (let x = 4; x < 28; x++) c.set(x, y, y === 9 ? 'stone.0' : 'ink.1');
    if (f >= 2) stamp(c, 9, 10, ['.ab..cd..ef.', 'abbbccddeeff'], { a: 'straw.4', b: 'straw.2', c: 'spirit.2', d: 'spirit.1', e: 'vermilion.3', f: 'vermilion.1' });
    const seal = new Mask(32, 24).addEllipse(16, 16, 3.5, 3.2);
    seal.each((x, y) => c.set(x, y, 'straw.1'));
  }
  outline(c);
}

// ---------------------------------------------------------------------------------------------- cave pool marker

/** A flat mooring stone at the pool's edge carved with the open hand (water source); ripples beside it. */
function poolMarker(c: PixelCanvas, f: number): void {
  const s = new Mask(16, 16).addEllipse(8, 11, 6, 3.4);
  s.each((x, y) => c.set(x, y, y < 10 ? (x < 8 ? 'stone.4' : 'stone.3') : y > 12 ? 'stone.1' : 'stone.2'));
  stamp(c, 6, 9, ['d.d.d', 'ddddd', '.ddd.'], { d: 'stone.1' });
  outline(c);
  // tiny ripple rings (animated) on the water side
  const r = [[1, 4], [2, 3], [3, 2]][f % 3];
  for (let i = -r[0]; i <= r[0]; i++) { c.set(12 + i, 3, 'cedar.3'); c.setAlpha(12 + i, 3, 140 - r[0] * 30); }
}

export default [
  sheet({ id: 'obj.depths.stairs_down', w: 16, h: 16, frames: 5, meta: { layer: 'floor' }, anims: anims({ idle: [[0], 1], reveal: [[1, 2, 3, 0], 6, false], sealed: [[4], 1] }), draw: stairs }),
  sheet({ id: 'obj.depths.ladder_up', w: 16, h: 48, frames: 3, meta: { shadow: 'none' }, anims: anims({ idle: [[0, 1, 2], 3], idle_lit: [[0, 1, 2], 3] }), draw: ladder }),
  sheet({ id: 'obj.depths.waypoint', w: 16, h: 30, frames: 4, meta: { shadow: 'cast' }, anims: lit3, draw: waypoint }),
  sheet({ id: 'obj.depths.vault_lantern', w: 16, h: 32, frames: 4, meta: { shadow: 'cast' }, anims: lit3, draw: vaultLantern }),
  sheet({ id: 'obj.depths.lantern_rack', w: 32, h: 32, frames: 4, meta: { shadow: 'cast' }, anims: lit3, draw: rack }),
  sheet({ id: 'obj.depths.chest', w: 16, h: 16, frames: 4, meta: { shadow: 'blob' }, anims: anims({ closed: [[0], 1], open: [[0, 1, 2, 3, 2], 10, false], opened: [[2], 1] }), draw: chest }),
  sheet({ id: 'obj.depths.boss_chest', w: 32, h: 24, frames: 3, meta: { shadow: 'blob' }, anims: anims({ closed: [[0], 1], open: [[0, 1, 2], 8, false], opened: [[2], 1] }), draw: bossChest }),
  sheet({ id: 'obj.depths.cave_pool', w: 16, h: 16, frames: 3, meta: { layer: 'floor' }, anims: anims({ idle: [[0, 1, 2], 2] }), draw: poolMarker }),
] satisfies SpriteSource[];
