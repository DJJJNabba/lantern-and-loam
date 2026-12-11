/**
 * Decorative yard props: flower box (seasonal), bird bath, kennel, trellis arch, bench, picnic mat, campfire,
 * stone basin, wind chime, bee skep. Owner: art-farmobjects.
 */
import { Mask, PixelCanvas, box3q, glint, outline, seasonId, shadeBlob, sheet, sprite, type Ink } from '@/art/kit';
import { bambooV, ellipseFace, postV } from './_lib';

// ---------------------------------------------------------------------------------------------- flower box (seasonal)

type Season = 'base' | 'autumn' | 'winter';

function flowerBox(c: PixelCanvas, season: Season): void {
  // planter
  box3q(c, 1, 7, 14, 2, 5, { ramp: 'wood', steps: [4, 3, 3, 2, 1] });
  c.hline(2, 13, 7, 'earth.1'); c.hline(2, 13, 8, 'earth.2');
  c.vline(5, 9, 13, 'wood.1'); c.vline(10, 9, 13, 'wood.1');
  if (season === 'winter') {
    // snow mound with a few evergreen sprigs
    c.hline(2, 13, 7, 'snow.2'); c.hline(3, 12, 6, 'snow.3'); c.hline(5, 9, 5, 'snow.3');
    c.set(4, 5, 'cedar.3'); c.set(4, 4, 'cedar.2'); c.set(11, 5, 'cedar.2'); c.set(11, 4, 'cedar.3'); c.set(12, 5, 'cedar.1');
    c.set(8, 4, 'vermilion.3');
    return;
  }
  // foliage clumps (leaf ramp recolours with the season row)
  const leaves = new Mask(c.w, c.h).addEllipse(4, 5, 2.6, 2.2).addEllipse(8, 4.4, 2.8, 2.6).addEllipse(12, 5, 2.6, 2.2);
  shadeBlob(c, leaves, { ramp: 'leaf', from: 1, to: 4 });
  const blooms: Array<[number, number]> = [[3, 3], [7, 2], [10, 3], [12, 4], [5, 5], [9, 5]];
  const ramps: string[] = season === 'autumn' ? ['autumn', 'straw', 'autumn'] : ['blossom', 'straw', 'indigo'];
  blooms.forEach(([x, y], i) => {
    const r = ramps[i % 3];
    const hi = r === 'blossom' ? 4 : r === 'indigo' ? 4 : r === 'straw' ? 4 : 4;
    c.set(x, y, `${r}.${hi}`); c.set(x + 1, y, `${r}.${hi - 1}`); c.set(x, y + 1, `${r}.${hi - 2}`);
  });
}

// ---------------------------------------------------------------------------------------------- bird bath

function birdBath(c: PixelCanvas, f: number): void {
  box3q(c, 4, 13, 8, 1, 3, { ramp: 'stone', steps: [4, 3, 3, 2, 1] });
  c.rect(6, 8, 4, 5, 'stone.3'); c.vline(6, 8, 12, 'stone.4'); c.vline(9, 8, 12, 'stone.1');
  ellipseFace(c, 8, 6, 6.6, 2.6, ['stone.2', 'stone.3', 'stone.4']);
  c.hline(2, 13, 7, 'stone.1'); c.hline(3, 12, 8, 'stone.2');
  const water = Mask.ellipse(c.w, c.h, 8, 5.8, 4.8, 1.5);
  water.each((x, y) => c.set(x, y, 'water.3'));
  c.set(5 + f, 5, 'water.5'); c.set(6 + f, 5, 'water.4');
  c.set(3, 5, 'moss.3'); c.set(12, 7, 'moss.2');
}

// ---------------------------------------------------------------------------------------------- kennel

function kennel(c: PixelCanvas): void {
  box3q(c, 2, 9, 12, 0, 9, { ramp: 'wood', steps: [3, 3, 3, 2, 1] });
  for (let x = 4; x < 14; x += 3) c.vline(x, 9, 17, 'wood.1');
  // arched door
  c.rect(6, 12, 4, 6, 'ink.0'); c.set(6, 12, 'wood.2'); c.set(9, 12, 'wood.1');
  c.hline(6, 9, 11, 'wood.4');
  // slate roof with an upturned ridge
  for (let y = 2; y <= 9; y++) {
    const half = 2 + (y - 2) * 0.95;
    for (let x = Math.round(8 - half); x < Math.round(8 + half); x++) {
      const row = (y - 2) % 3 === 2;
      c.set(x, y, y === 9 ? 'slate.0' : row ? 'slate.1' : x < 7 ? 'slate.4' : x < 10 ? 'slate.3' : 'slate.2');
    }
  }
  c.set(7, 1, 'slate.3'); c.set(8, 1, 'slate.2');
  // food bowl
  c.hline(11, 14, 17, 'clay.2'); c.hline(12, 13, 16, 'clay.3');
  // name plaque
  c.rect(7, 10, 2, 1, 'paper.3');
}

// ---------------------------------------------------------------------------------------------- trellis arch (2x1)

function trellisArch(c: PixelCanvas, season: Season): void {
  bambooV(c, 2, 8, 38, 6);
  bambooV(c, 28, 8, 38, 6);
  // arched top: two bamboo curves
  for (let x = 2; x <= 29; x++) {
    const u = (x - 15.5) / 14;
    const y = Math.round(9 - (1 - u * u) * 7);
    c.set(x, y, 'bamboo.3'); c.set(x, y + 1, 'bamboo.1');
  }
  // lattice cross-ties on the posts
  for (let y = 14; y < 36; y += 6) { c.hline(1, 4, y, 'straw.2'); c.hline(27, 30, y, 'straw.2'); }
  if (season === 'winter') {
    for (const [x, y] of [[8, 4], [9, 4], [20, 3], [21, 3], [15, 2], [16, 2]] as const) c.set(x, y, 'snow.3');
    for (const [x, y] of [[3, 16], [4, 22], [29, 20], [28, 27]] as const) c.set(x, y, 'wood.2');
    return;
  }
  // climbing vine clumps (leaf ramp → season row), flowers
  const vine = new Mask(c.w, c.h);
  for (let x = 3; x <= 28; x += 3) {
    const u = (x - 15.5) / 14;
    vine.addEllipse(x, 9 - (1 - u * u) * 7 + 1, 2.2, 1.8);
  }
  for (let y = 12; y <= 34; y += 4) { vine.addEllipse(3 + (y % 8 ? 1 : 0), y, 2, 1.8); vine.addEllipse(29 - (y % 8 ? 1 : 0), y + 2, 2, 1.8); }
  shadeBlob(c, vine, { ramp: 'leaf', from: 1, to: 4 });
  const fl: Ink = season === 'autumn' ? 'autumn.4' : 'blossom.4';
  const fl2: Ink = season === 'autumn' ? 'autumn.3' : 'blossom.3';
  for (const [x, y] of [[6, 5], [12, 2], [19, 2], [25, 5], [3, 18], [29, 24], [4, 30], [28, 13]] as const) { c.set(x, y, fl); c.set(x + 1, y + 1, fl2); }
}

// ---------------------------------------------------------------------------------------------- bench (2x1)

function bench(c: PixelCanvas): void {
  postV(c, 4, 9, 14, 'wood', 2, 0); postV(c, 26, 9, 14, 'wood', 1, 0);
  // seat: three slats (top) and a front edge
  box3q(c, 1, 4, 30, 5, 2, { ramp: 'wood', steps: [5, 4, 3, 2, 1] });
  c.hline(1, 30, 5, 'wood.2'); c.hline(1, 30, 7, 'wood.2');
  for (const x of [3, 28]) c.set(x, 4, 'wood.3');
}

// ---------------------------------------------------------------------------------------------- picnic mat (2x2, floor)

function picnicMat(c: PixelCanvas): void {
  // woven mat: indigo border, cream/indigo checks
  for (let y = 4; y <= 29; y++)
    for (let x = 2; x <= 29; x++) {
      const border = x < 4 || x > 27 || y < 6 || y > 27;
      const check = ((x >> 2) + (y >> 2)) & 1;
      c.set(x, y, border ? (y > 27 ? 'indigo.1' : 'indigo.2') : check ? 'cloth.4' : 'cloth.3');
      if (!border && (x & 3) === 0 && check) c.set(x, y, 'indigo.3');
    }
  // tassels
  for (let x = 3; x < 29; x += 3) { c.set(x, 30, 'indigo.3'); }
  // a lacquered tray with a teapot and two cups
  box3q(c, 10, 12, 12, 7, 2, { ramp: 'vermilion', steps: [2, 2, 1, 1, 0] });
  shadeBlob(c, Mask.ellipse(c.w, c.h, 14, 14.5, 2.6, 2.2), { ramp: 'slate', from: 1, to: 4 });
  c.set(12, 14, 'slate.2'); c.set(17, 13, 'slate.1');
  for (const x of [18, 20]) { c.rect(x, 16, 2, 2, 'paper.4'); c.set(x + 1, 17, 'paper.2'); c.set(x, 16, 'tea.3'); }
}

// ---------------------------------------------------------------------------------------------- campfire

/** Frames: 0 unlit (ash, charred logs) · 1-3 lit. */
function campfire(c: PixelCanvas, f: number): void {
  // stone ring
  const stones: Array<[number, number]> = [[2, 13], [5, 15], [9, 15], [12, 13], [3, 10], [12, 10], [7, 9]];
  for (const [x, y] of stones) shadeBlob(c, Mask.ellipse(c.w, c.h, x + 1, y + 1, 1.8, 1.4), { ramp: 'stone', from: 1, to: 4 });
  // ash bed
  c.rect(5, 12, 6, 2, f === 0 ? 'stone.2' : 'ember.0');
  // crossed logs
  c.line(4, 14, 11, 10, 'wood.2'); c.line(4, 13, 11, 9, 'wood.3');
  c.line(11, 14, 5, 10, 'wood.1'); c.line(11, 13, 5, 9, 'wood.2');
  if (f === 0) { c.set(7, 11, 'stone.0'); c.set(8, 12, 'stone.1'); return; }
  // flames: emissive amber core, ember edges, 3-frame flicker
  const ph = f - 1;
  const tongues: Array<[number, number, number]> = [[6, 7 + (ph === 1 ? 1 : 0), 4], [8, 3 + ph, 8 - ph], [10, 6 - (ph === 2 ? 1 : 0), 5]];
  for (const [x, top, hgt] of tongues) {
    for (let y = top; y < top + hgt && y < 13; y++) {
      const k = (y - top) / hgt;
      c.set(x, y, k < 0.25 ? 'ember.2' : k < 0.6 ? 'amber.3' : 'amber.4');
      if (k > 0.3) c.set(x - 1, y, k < 0.6 ? 'ember.2' : 'amber.2');
      if (k > 0.5) c.set(x + 1, y, 'ember.1');
    }
  }
  c.set(8, 10, 'amber.4'); c.set(7, 11, 'amber.4');
}

// ---------------------------------------------------------------------------------------------- stone basin

function stoneBasin(c: PixelCanvas): void {
  box3q(c, 2, 6, 12, 2, 5, { ramp: 'stone', steps: [4, 3, 3, 2, 1] });
  c.rect(3, 6, 10, 2, 'water.2'); c.hline(3, 12, 6, 'water.1'); c.set(5, 7, 'water.4'); c.set(6, 7, 'water.5');
  // carved rim spiral (terrace-builder motif) on the front
  c.set(7, 9, 'stone.1'); c.set(8, 9, 'stone.1'); c.set(8, 10, 'stone.1'); c.set(7, 10, 'stone.4');
  // bamboo dipper resting across
  c.line(1, 4, 9, 6, 'bamboo.3'); c.rect(9, 5, 3, 2, 'bamboo.2'); c.set(9, 5, 'bamboo.4');
  c.set(2, 11, 'moss.3'); c.set(3, 11, 'moss.2'); c.set(13, 7, 'moss.3');
}

// ---------------------------------------------------------------------------------------------- wind chime

function windChime(c: PixelCanvas, f: number): void {
  bambooV(c, 2, 2, 26, 6);
  // curved arm from the post
  c.hline(3, 11, 3, 'wood.3'); c.hline(4, 11, 4, 'wood.1'); c.set(12, 4, 'wood.2');
  c.vline(11, 5, 6, 'straw.1');
  const sw = [0, -1, 1][f];
  // little bronze bell cap
  const bell = new Mask(c.w, c.h).addRect(10, 7, 3, 2).addRect(9, 9, 5, 2);
  shadeBlob(c, bell, { ramp: 'copper', from: 1, to: 3 });
  // clapper string + paper wind strip that sways
  c.vline(11 + sw, 11, 12, 'straw.1');
  for (let y = 13; y <= 19; y++) { const x = 11 + sw + Math.round(((y - 13) / 6) * sw); c.set(x, y, 'paper.4'); c.set(x + 1, y, 'paper.2'); }
  c.set(11 + sw * 2, 16, 'vermilion.2');
  c.set(1, 26, 'earth.2');
}

// ---------------------------------------------------------------------------------------------- bee skep (decor)

function beeSkep(c: PixelCanvas): void {
  box3q(c, 1, 13, 14, 2, 2, { ramp: 'wood', steps: [4, 3, 3, 2, 1] });
  const dome = new Mask(c.w, c.h).addEllipse(8, 9, 5.6, 6.5).subtract(Mask.rect(c.w, c.h, 0, 13, 16, 6));
  shadeBlob(c, dome, { ramp: 'straw', from: 0, to: 4, ambient: 0.3 });
  dome.each((x, y) => { if ((y + 1) % 3 === 0) c.set(x, y, 'straw.1'); });
  c.rect(7, 11, 2, 2, 'ink.0');
  c.set(5, 4, 'straw.4'); c.set(6, 3, 'straw.4');
}

export default [
  sprite({ id: 'obj.yard.flower_box', w: 16, h: 14, meta: { shadow: 'blob', seasonal: true, sway: 0.5 }, draw: (c) => { flowerBox(c, 'base'); outline(c, {}); } }),
  sprite({ id: seasonId('obj.yard.flower_box', 'autumn'), w: 16, h: 14, meta: { shadow: 'blob', seasonal: true, sway: 0.5 }, draw: (c) => { flowerBox(c, 'autumn'); outline(c, {}); } }),
  sprite({ id: seasonId('obj.yard.flower_box', 'winter'), w: 16, h: 14, meta: { shadow: 'blob', seasonal: true }, draw: (c) => { flowerBox(c, 'winter'); outline(c, {}); } }),
  sheet({ id: 'obj.yard.bird_bath', w: 16, h: 18, frames: 2, anims: { idle: { frames: [0, 1], fps: 2 } }, meta: { shadow: 'blob' },
    draw: (c, f) => { birdBath(c, f); outline(c, {}); } }),
  sprite({ id: 'obj.yard.kennel', w: 16, h: 20, meta: { shadow: 'blob' }, draw: (c) => { kennel(c); outline(c, {}); } }),
  sprite({ id: 'obj.yard.trellis_arch', w: 32, h: 40, meta: { shadow: 'blob', seasonal: true, sway: 0.5 }, draw: (c) => { trellisArch(c, 'base'); outline(c, {}); } }),
  sprite({ id: seasonId('obj.yard.trellis_arch', 'autumn'), w: 32, h: 40, meta: { shadow: 'blob', seasonal: true, sway: 0.5 }, draw: (c) => { trellisArch(c, 'autumn'); outline(c, {}); } }),
  sprite({ id: seasonId('obj.yard.trellis_arch', 'winter'), w: 32, h: 40, meta: { shadow: 'blob', seasonal: true }, draw: (c) => { trellisArch(c, 'winter'); outline(c, {}); } }),
  sprite({ id: 'obj.yard.bench', w: 32, h: 16, meta: { shadow: 'blob' }, draw: (c) => { bench(c); outline(c, {}); } }),
  sprite({ id: 'obj.yard.picnic_mat', w: 32, h: 32, meta: { shadow: 'none' }, draw: (c) => { picnicMat(c); outline(c, {}); } }),
  sheet({ id: 'obj.yard.campfire', w: 16, h: 18, frames: 4,
    anims: { idle: { frames: [0], fps: 1 }, unlit: { frames: [0], fps: 1 }, lit: { frames: [1, 2, 3], fps: 6 } },
    meta: { shadow: 'none', light: { radius: 56, color: [1, 0.6, 0.28], flicker: 0.5 } },
    draw: (c, f) => { campfire(c, f); outline(c, f ? { mask: Mask.rect(16, 18, 0, 9, 16, 9) } : {}); } }),
  sprite({ id: 'obj.yard.stone_basin', w: 16, h: 13, meta: { shadow: 'blob' }, draw: (c) => { stoneBasin(c); outline(c, {}); glint(c, 6, 7, 'water.5'); } }),
  sheet({ id: 'obj.yard.wind_chime', w: 16, h: 28, frames: 3, anims: { idle: { frames: [0], fps: 1 }, ring: { frames: [0, 1, 0, 2], fps: 5 } },
    meta: { shadow: 'blob', sway: 1 }, draw: (c, f) => { windChime(c, f); outline(c, {}); glint(c, 10, 9, 'straw.4'); } }),
  sprite({ id: 'obj.yard.bee_skep_decor', w: 16, h: 18, meta: { shadow: 'blob' }, draw: (c) => { beeSkep(c); outline(c, {}); } }),
];

