/**
 * Extra props the map makers asked for (owner: art-direction). Object defs: src/content/objects/props_extra.ts.
 * Bottom-centre anchor (footprint bottom-centre), light from the upper-left, coloured outlines, no baked shadows.
 * Wall pieces (tag `wall`) are drawn to sit in the plaster band of the lower wall-face row, like the scrolls.
 */
import { Mask, PixelCanvas, box3q, connects, glint, hash3, outline, shadeCylinder, sheet, sprite, type Ink } from '@/art/kit';

// ------------------------------------------------------------------------------------------------ small helpers
/** Vertical post, lit left column. */
function post(c: PixelCanvas, x: number, y0: number, y1: number, w = 2, r = 'wood'): void {
  for (let y = y0; y <= y1; y++) for (let i = 0; i < w; i++) c.set(x + i, y, `${r}.${i === 0 ? 3 : w > 2 && i < w - 1 ? 2 : 1}`);
}
/** Hanging cord with a sag from (x0,y0) to (x1,y1); returns the y of the cord at each x. */
function sag(c: PixelCanvas, x0: number, y0: number, x1: number, y1: number, depth: number, ink: Ink): number[] {
  const ys: number[] = [];
  for (let x = x0; x <= x1; x++) {
    const t = (x - x0) / Math.max(1, x1 - x0);
    const y = Math.round(y0 + (y1 - y0) * t + depth * 4 * t * (1 - t));
    ys[x] = y; c.set(x, y, ink);
  }
  return ys;
}
/** A framed paper panel (parchment) with a lacquered wood frame. */
function framedPaper(c: PixelCanvas, x: number, y: number, w: number, h: number): void {
  c.rect(x, y, w, h, 'wood.1');
  c.hline(x, x + w - 1, y, 'wood.3'); c.vline(x, y, y + h - 1, 'wood.2');
  c.rect(x + 1, y + 1, w - 2, h - 2, 'paper.3');
  c.hline(x + 1, x + w - 2, y + 1, 'paper.4'); c.vline(x + 1, y + 1, y + h - 2, 'paper.4');
  c.hline(x + 1, x + w - 2, y + h - 2, 'paper.2'); c.vline(x + w - 2, y + 1, y + h - 2, 'paper.2');
}

// ------------------------------------------------------------------------------------------------ telescope 16x30
/** Brass telescope on a wooden tripod, tube aimed up-right at the sky (Linnet's lamp loft). */
function telescope(c: PixelCanvas): void {
  // tripod legs
  c.line(8, 15, 3, 28, 'wood.2'); c.line(9, 15, 4, 28, 'wood.1');
  c.line(8, 15, 12, 28, 'wood.2'); c.line(9, 15, 13, 28, 'wood.1');
  c.line(8, 16, 8, 27, 'wood.3'); c.vline(9, 16, 27, 'wood.1');
  c.set(3, 29, 'iron.1'); c.set(13, 29, 'iron.1'); c.set(8, 28, 'iron.1');
  c.hline(5, 11, 21, 'wood.1'); // brace
  // mount
  c.rect(7, 13, 3, 3, 'iron.2'); c.set(7, 13, 'iron.3');
  // tube: a thick diagonal from lower-left (eyepiece) to upper-right (objective)
  const m = new Mask(16, 30);
  for (let t = 0; t <= 1; t += 0.02) {
    const x = 3 + t * 10, y = 17 - t * 13, r = 1.2 + t * 0.9;
    m.addEllipse(x, y, r, r);
  }
  m.each((x, y) => {
    const along = (x - y + 14) / 30; // light from upper-left
    const ux = x + y;
    c.set(x, y, ux < 15 + along * 4 ? 'straw.3' : ux < 18 + along * 4 ? 'straw.2' : 'straw.1');
  });
  // bands + lens
  c.set(6, 13, 'copper.1'); c.set(7, 12, 'copper.1'); c.set(5, 14, 'copper.1');
  c.set(11, 7, 'wood.1'); c.set(12, 6, 'wood.1'); c.set(10, 8, 'wood.1');
  c.set(14, 3, 'sky.2'); c.set(13, 3, 'sky.1'); c.set(14, 4, 'sky.1');
  c.set(2, 18, 'ink.1'); c.set(3, 18, 'iron.1');
  glint(c, 8, 9, 'straw.4');
  outline(c);
}

// ------------------------------------------------------------------------------------------------ nets + floats (wall)
/** 32x22 wall piece: a fishing net drooping from two pegs, cork floats along its head rope. */
function wallNets(c: PixelCanvas): void {
  for (const x of [3, 28]) { c.rect(x, 2, 2, 2, 'wood.2'); c.set(x, 2, 'wood.4'); }
  const ys = sag(c, 4, 3, 28, 3, 3, 'straw.2');
  // mesh: an open diamond lattice of tarred twine hanging below the head rope, ragged bottom
  for (let x = 4; x <= 28; x++) {
    const top = ys[x] + 1, len = 11 + Math.round(4 * Math.sin(x * 0.45) + 2 * hash3(x, 1, 9));
    for (let y = top; y < top + len; y++) {
      const a = (x + y) % 4 === 0, b = (x - y + 400) % 4 === 0;
      if (a || b) c.set(x, y, y > top + len - 3 ? 'earth.1' : a ? 'earth.3' : 'earth.2');
    }
  }
  // cork floats on the head rope
  for (const x of [7, 13, 19, 25]) {
    const y = ys[x];
    c.rect(x - 1, y - 1, 3, 3, 'clay.2'); c.set(x - 1, y - 1, 'clay.3'); c.set(x + 1, y + 1, 'clay.0');
  }
  outline(c);
}

/** 16x22 wall piece: a cord of three carved and painted wooden floats (one shaped like a little fish). */
function wallFloats(c: PixelCanvas): void {
  c.rect(7, 1, 2, 2, 'wood.2'); c.set(7, 1, 'wood.4');
  c.vline(8, 3, 19, 'straw.2');
  const float = (y: number, a: string, b: string, fish = false): void => {
    const m = new Mask(16, 22).addEllipse(8, y, fish ? 4.2 : 2.6, fish ? 2.2 : 2.6);
    m.each((x, yy) => c.set(x, yy, x + yy < 8 + y - 1 ? `${a}.3` : x + yy < 8 + y + 2 ? `${a}.2` : `${a}.1`));
    c.hline(5, 11, y, `${b}.2`);
    if (fish) { c.set(12, y - 1, `${a}.2`); c.set(13, y - 2, `${a}.1`); c.set(13, y + 1, `${a}.1`); c.set(5, y - 1, 'ink.1'); }
  };
  float(6, 'vermilion', 'paper');
  float(12, 'water', 'paper', true);
  float(18, 'straw', 'vermilion');
  outline(c);
}

// ------------------------------------------------------------------------------------------------ wall map 32x20
/** Hand-drawn map of the Hollow Stair: a switchback path climbing between cliffs, nine step marks, a red seal. */
function wallMap(c: PixelCanvas): void {
  framedPaper(c, 1, 2, 30, 16);
  c.rect(15, 0, 2, 2, 'wood.2'); c.set(15, 0, 'wood.3'); // hanging peg
  // contour ridges (mist ramp ink washes)
  for (const [x, y, w] of [[3, 5, 6], [21, 4, 7], [4, 12, 5], [22, 13, 6]] as const) { c.hline(x, x + w, y, 'mist.0'); c.hline(x + 1, x + w - 1, y - 1, 'mist.1'); }
  // switchback path
  const pts: Array<[number, number]> = [[6, 16], [24, 14], [9, 11], [23, 8], [12, 5], [18, 3]];
  for (let i = 0; i < pts.length - 1; i++) c.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 'earth.2');
  for (let i = 0; i < 9; i++) { const p = pts[Math.min(pts.length - 1, Math.floor(i / 1.7))]; c.set(p[0] + (i % 2), p[1], 'ink.1'); }
  // river + seal + title strokes
  c.line(27, 16, 29, 5, 'water.3');
  c.rect(4, 3, 2, 2, 'vermilion.2'); c.set(4, 3, 'vermilion.3');
  c.hline(25, 28, 16, 'ink.1');
  outline(c);
}

// ------------------------------------------------------------------------------------------------ rite calendar 16x24
/** The rite calendar: a tall paper sheet, nine lantern boxes (three lit in amber ink), a vermilion cord and tassel. */
function riteCalendar(c: PixelCanvas): void {
  c.rect(7, 0, 2, 2, 'vermilion.2');
  framedPaper(c, 2, 2, 12, 17);
  c.rect(4, 4, 8, 2, 'vermilion.2'); c.hline(4, 11, 4, 'vermilion.3');
  for (let i = 0; i < 9; i++) {
    const x = 4 + (i % 3) * 3, y = 8 + Math.floor(i / 3) * 3;
    c.rect(x, y, 2, 2, i < 3 ? 'straw.3' : 'paper.1');
    if (i < 3) c.set(x, y, 'straw.4');
  }
  c.vline(8, 19, 21, 'vermilion.1'); c.rect(7, 21, 3, 2, 'vermilion.2'); c.set(7, 21, 'vermilion.3');
  outline(c);
}

// ------------------------------------------------------------------------------------------------ weapon rack 32x30
/** Standing rack against the wall: a spear, a quarterstaff, a short blade and a hooked bill on pegs. */
function weaponRack(c: PixelCanvas): void {
  post(c, 2, 4, 28, 2); post(c, 28, 4, 28, 2);
  box3q(c, 1, 3, 30, 2, 2, { ramp: 'wood' });
  box3q(c, 1, 24, 30, 2, 3, { ramp: 'wood' });
  // spear
  c.vline(7, 6, 24, 'wood.3'); c.vline(8, 6, 24, 'wood.1');
  c.set(7, 2, 'iron.3'); c.rect(7, 3, 2, 3, 'iron.2'); c.set(8, 3, 'iron.1'); c.set(7, 6, 'vermilion.2'); c.set(8, 6, 'vermilion.1');
  // staff
  c.vline(12, 5, 24, 'wood.4'); c.vline(13, 5, 24, 'wood.2'); c.rect(12, 9, 2, 1, 'straw.2'); c.rect(12, 19, 2, 1, 'straw.2');
  // short blade in a lacquered scabbard
  c.vline(18, 7, 21, 'indigo.2'); c.vline(19, 7, 21, 'indigo.1'); c.rect(17, 8, 4, 1, 'straw.3'); c.vline(18, 5, 7, 'wood.1'); c.set(18, 4, 'straw.3');
  // hooked bill
  c.vline(24, 8, 24, 'wood.3'); c.vline(25, 8, 24, 'wood.1');
  c.rect(23, 5, 3, 3, 'iron.2'); c.set(23, 5, 'iron.3'); c.set(22, 7, 'iron.2'); c.set(22, 8, 'iron.1');
  for (const x of [6, 11, 17, 23]) c.rect(x, 14, 4, 1, 'wood.0'); // pegs
  glint(c, 7, 3, 'iron.3');
  outline(c);
}

// ------------------------------------------------------------------------------------------------ fish tank 32x26 (4f)
/** Wood-framed glass tank on a low stand: water, weed, pebbles and two fish that drift (4-frame loop). */
function fishTank(c: PixelCanvas, f: number): void {
  // stand
  box3q(c, 2, 19, 28, 2, 4, { ramp: 'wood' });
  c.rect(3, 23, 2, 3, 'wood.1'); c.rect(27, 23, 2, 3, 'wood.0');
  // tank body
  c.rect(3, 5, 26, 14, 'water.2');
  for (let y = 5; y < 19; y++) for (let x = 3; x < 29; x++) {
    const d = y - 5;
    c.set(x, y, d < 2 ? 'water.4' : d < 6 ? 'water.3' : d < 11 ? 'water.2' : 'water.1');
  }
  // surface shimmer (moves per frame)
  for (let x = 4; x < 28; x++) if ((x + f * 2) % 7 === 0) c.set(x, 6, 'water.5');
  // pebbles + weed
  for (let x = 4; x < 28; x++) c.set(x, 17, hash3(x, 2, 5) > 0.5 ? 'stone.3' : 'earth.3');
  for (let x = 4; x < 28; x += 2) c.set(x, 18, 'stone.2');
  const sw = [0, 1, 1, 0][f];
  for (const [bx, h] of [[6, 8], [8, 6], [24, 9]] as const) for (let k = 0; k < h; k++) c.set(bx + ((k + sw) % 3 === 0 ? 1 : 0), 16 - k, k % 2 ? 'moss.3' : 'moss.2');
  // fish
  const fish = (x: number, y: number, dir: number, a: string): void => {
    c.set(x, y, `${a}.3`); c.set(x + dir, y, `${a}.3`); c.set(x + 2 * dir, y, `${a}.2`); c.set(x + dir, y + 1, `${a}.2`);
    c.set(x - dir, y - 1, `${a}.2`); c.set(x - dir, y + 1, `${a}.2`); c.set(x + 2 * dir, y - 1, 'ink.1');
  };
  fish(10 + f * 2, 10 + (f === 2 ? 1 : 0), 1, 'clay');
  fish(22 - f * 2, 13 - (f === 1 ? 1 : 0), -1, 'straw');
  // glass: frame + highlight
  c.hline(2, 29, 4, 'wood.3'); c.hline(2, 29, 5, 'wood.1');
  for (const x of [2, 29]) c.vline(x, 4, 18, x === 2 ? 'wood.3' : 'wood.1');
  c.vline(5, 8, 12, 'sky.3'); c.vline(6, 7, 8, 'sky.3');
  outline(c);
}

// ------------------------------------------------------------------------------------------------ trophy shelf 32x30
/** Shelf with a mounted record fish on a plaque, a brass cup, a ribbon rosette and a carved wooden float. */
function trophyShelf(c: PixelCanvas): void {
  // plaque + fish (upper wall)
  box3q(c, 7, 1, 18, 1, 9, { ramp: 'wood', steps: [4, 3, 3, 2, 1] });
  const m = new Mask(32, 30).addEllipse(15, 6, 6.5, 2.6);
  m.each((x, y) => c.set(x, y, y < 5 ? 'water.4' : y < 7 ? 'water.3' : 'water.2'));
  c.set(22, 4, 'water.3'); c.set(22, 8, 'water.3'); c.set(23, 3, 'water.2'); c.set(23, 9, 'water.2'); c.vline(21, 5, 7, 'water.3');
  c.set(10, 5, 'ink.1'); c.hline(12, 18, 6, 'water.5');
  // shelf boards
  box3q(c, 1, 16, 30, 2, 2, { ramp: 'wood' });
  c.rect(3, 20, 2, 4, 'wood.1'); c.rect(27, 20, 2, 4, 'wood.0');
  box3q(c, 1, 24, 30, 2, 2, { ramp: 'wood' });
  // cup
  shadeCylinder(c, 5, 10, 5, 4, { ramp: 'straw', from: 1, to: 4 });
  c.rect(6, 14, 3, 1, 'straw.2'); c.rect(5, 15, 5, 1, 'straw.1');
  c.set(4, 11, 'straw.2'); c.set(10, 11, 'straw.1');
  // rosette
  c.rect(14, 11, 4, 4, 'vermilion.2'); c.rect(15, 12, 2, 2, 'straw.4'); c.set(14, 11, 'vermilion.3');
  c.set(15, 15, 'vermilion.1'); c.set(16, 15, 'vermilion.1');
  // float
  c.rect(22, 11, 4, 5, 'paper.3'); c.rect(22, 11, 4, 2, 'vermilion.2'); c.set(22, 11, 'vermilion.3'); c.vline(23, 9, 10, 'wood.2');
  // small jar on the lower shelf
  c.rect(8, 21, 4, 3, 'clay.2'); c.set(8, 21, 'clay.3'); c.rect(20, 21, 6, 3, 'paper.2'); c.hline(20, 25, 21, 'paper.3');
  glint(c, 6, 11, 'straw.4');
  outline(c);
}

// ------------------------------------------------------------------------------------------------ cellar stair 32x16
/** Floor piece: an open hatch in the boards with stone steps going down into the dark (2x1, walkable fixture). */
function cellarStair(c: PixelCanvas): void {
  // rim of floor boards around the opening
  c.rect(0, 0, 32, 16, 'wood.2');
  c.hline(0, 31, 0, 'wood.3');
  // opening
  c.rect(3, 2, 26, 13, 'ink.0');
  // steps: lighter near the top, each with a lit tread and a dark riser
  const treads = [[3, 2, 'stone.4', 'stone.2'], [4, 5, 'stone.3', 'stone.1'], [5, 8, 'stone.2', 'stone.0'], [6, 11, 'stone.1', 'ink.1']] as const;
  for (const [inset, y, lit, dark] of treads) {
    c.hline(3 + inset, 28 - inset, y, lit);
    c.hline(3 + inset, 28 - inset, y + 1, dark);
  }
  // hatch frame + lifted door leaning on the left edge
  c.vline(2, 1, 15, 'wood.4'); c.vline(29, 1, 15, 'wood.1'); c.hline(2, 29, 1, 'wood.4'); c.hline(2, 29, 15, 'wood.1');
  c.rect(0, 2, 2, 13, 'wood.3'); c.vline(0, 2, 14, 'wood.4'); c.set(1, 8, 'iron.2');
}

// ------------------------------------------------------------------------------------------------ laundry line 48x30
/** Two posts and a sagging line hung with cloths (indigo, cream, vermilion, a striped towel). Sways in wind. */
function laundryLine(c: PixelCanvas): void {
  post(c, 2, 4, 29, 2); post(c, 44, 4, 29, 2);
  c.set(1, 5, 'wood.2'); c.set(4, 5, 'wood.1'); c.set(43, 5, 'wood.2'); c.set(46, 5, 'wood.1');
  const ys = sag(c, 4, 5, 43, 5, 2.2, 'straw.1');
  const cloth = (x0: number, w: number, h: number, a: string, stripe?: string): void => {
    for (let x = x0; x < x0 + w; x++) {
      const top = ys[x] + 1, hh = h + (x % 3 === 0 ? 1 : 0);
      for (let y = top; y < top + hh; y++) {
        const edge = x === x0 ? 3 : x === x0 + w - 1 ? 1 : (x - x0) % 4 === 3 ? 1 : 2;
        c.set(x, y, stripe && (y - top) % 4 === 2 ? `${stripe}.2` : `${a}.${edge + (y === top ? 1 : 0)}`);
      }
    }
    c.set(x0 + 1, ys[x0 + 1], 'wood.3'); c.set(x0 + w - 2, ys[x0 + w - 2], 'wood.3'); // pegs
  };
  cloth(6, 8, 13, 'indigo');
  cloth(16, 7, 9, 'paper');
  cloth(25, 6, 11, 'vermilion');
  cloth(33, 8, 8, 'paper', 'indigo');
  outline(c);
}

// ------------------------------------------------------------------------------------------------ tea drying rack 32x28
/** Outdoor bamboo rack, three tiers of round flat baskets of withering leaves, a little straw roof. */
function teaRack(c: PixelCanvas): void {
  for (const x of [2, 28]) { c.vline(x, 5, 27, 'bamboo.3'); c.vline(x + 1, 5, 27, 'bamboo.1'); for (let y = 9; y < 27; y += 6) c.set(x, y, 'bamboo.0'); }
  // roof
  for (let j = 0; j < 4; j++) c.hline(1 + j === 0 ? 1 : 0, 31, 2 + j, j === 0 ? 'straw.4' : j < 2 ? 'straw.3' : j === 2 ? 'straw.2' : 'straw.1');
  for (let x = 1; x < 31; x += 3) c.set(x, 5, 'straw.0');
  // trays: shallow woven rounds heaped with withering leaves (dark-to-fresh tea greens, a few rolled tips)
  for (const y of [9, 15, 21]) {
    c.hline(2, 29, y + 3, 'bamboo.1');
    const m = new Mask(32, 28).addEllipse(16, y + 1.5, 12, 2.4);
    m.each((x, yy) => c.set(x, yy, yy <= y ? 'tea.3' : yy === y + 1 ? 'tea.2' : 'straw.1'));
    for (let x = 5; x < 28; x++) {
      const h = hash3(x, y, 3);
      if (h > 0.7) c.set(x, y, 'tea.4'); else if (h < 0.25) c.set(x, y + 1, 'tea.1');
    }
    c.hline(5, 27, y + 3, 'straw.2'); c.set(5, y + 3, 'straw.3');
  }
  outline(c);
}

// ------------------------------------------------------------------------------------------------ firewood (3 variants)
/** Split firewood stacked on two sleepers: low, tall, and a heap with a chopping axe. 16x18. */
function firewood(c: PixelCanvas, v: number): void {
  const rows = v === 0 ? 2 : 3;
  c.hline(1, 14, 16, 'wood.1'); c.hline(1, 14, 17, 'wood.0');
  for (let r = 0; r < rows; r++)
    for (let k = 0; k < 4; k++) {
      const x = 1 + k * 3 + (r % 2 ? 1 : 0), y = 13 - r * 3;
      if (x > 12 || (v === 2 && r === 2 && (k === 0 || k === 3))) continue;
      c.set(x + 1, y, 'wood.4'); c.set(x, y + 1, 'wood.4'); c.set(x + 1, y + 1, 'wood.5');
      c.set(x + 2, y + 1, 'wood.3'); c.set(x + 1, y + 2, 'wood.2'); c.set(x + 2, y + 2, 'wood.1');
      c.set(x, y, 'wood.2'); c.set(x + 2, y, 'wood.3'); c.set(x, y + 2, 'wood.1');
      if (hash3(k, r, v) > 0.55) c.set(x + 1, y + 1, 'wood.4');
    }
  if (v === 2) { c.line(11, 6, 14, 2, 'wood.3'); c.rect(13, 1, 3, 2, 'iron.2'); c.set(13, 1, 'iron.3'); }
  if (v === 1) { c.set(3, 4, 'moss.3'); c.set(4, 4, 'moss.2'); }
  outline(c);
}

// ------------------------------------------------------------------------------------------------ prayer flags 48x34
/** Two bamboo poles and a long sagging cord of small square flags in five dyes. Sways in wind. */
function prayerFlags(c: PixelCanvas): void {
  for (const x of [2, 45]) { c.vline(x, 1, 33, 'bamboo.3'); c.vline(x + 1, 1, 33, 'bamboo.1'); c.set(x, 0, 'bamboo.4'); for (let y = 6; y < 33; y += 7) c.set(x, y, 'bamboo.0'); }
  const ys = sag(c, 4, 3, 44, 3, 4.5, 'straw.1');
  const dyes = ['indigo', 'paper', 'vermilion', 'tea', 'straw'];
  let i = 0;
  for (let x = 6; x <= 41; x += 5) {
    const d = dyes[i++ % dyes.length];
    const top = ys[x + 1] + 1;
    for (let dx = 0; dx < 4; dx++) for (let dy = 0; dy < 5; dy++) {
      const s = dx === 0 ? 3 : dx === 3 ? 1 : 2;
      c.set(x + dx, top + dy + (dx === 3 && dy === 4 ? -1 : 0), `${d}.${Math.min(d === 'paper' ? 4 : 4, s + (dy === 0 ? 1 : 0))}`);
    }
    c.set(x + 1, top + 2, `${d}.1`); // printed mark
  }
  outline(c);
}

// ------------------------------------------------------------------------------------------------ cairn (2 variants)
/** Stacked river stones marking a trail; variant 1 is taller with a moss cap and a red ribbon. 16x20. */
function cairn(c: PixelCanvas, v: number): void {
  const stones: Array<[number, number, number, number]> = v === 0
    ? [[8, 16, 6.5, 3], [8, 11.5, 5, 2.6], [8, 7.5, 3.5, 2.2], [8.5, 4.5, 2, 1.5]]
    : [[8, 16.5, 7, 3], [7.5, 12, 5.5, 2.5], [8.5, 8, 4.5, 2.2], [8, 4.8, 3.2, 1.8], [8, 2.2, 1.8, 1.2]];
  stones.forEach(([cx, cy, rx, ry], k) => {
    const m = new Mask(16, 20).addEllipse(cx, cy, rx, ry);
    const r = k % 2 ? 'slate' : 'stone';
    m.each((x, y) => {
      const l = (x - cx) / rx + (y - cy) / ry;
      c.set(x, y, `${r}.${l < -0.5 ? 4 : l < 0.4 ? 3 : 2}`);
    });
    // dark seam where this stone sits on the one below
    if (k > 0) for (let x = Math.ceil(cx - rx + 1); x < cx + rx - 1; x++) { const y = Math.round(cy + ry * 0.9); if (c.get(x, y + 1)) c.set(x, y + 1, `${k % 2 ? 'stone' : 'slate'}.1`); }
  });
  if (v === 1) { c.hline(5, 9, 10, 'moss.3'); c.set(6, 9, 'moss.4'); c.set(10, 8, 'vermilion.2'); c.set(11, 9, 'vermilion.1'); c.set(11, 10, 'vermilion.2'); }
  outline(c);
}

// ------------------------------------------------------------------------------------------------ ore cart 18x20
/** Iron-banded wooden mine cart heaped with copper ore and a lump of glinting iron. */
function oreCart(c: PixelCanvas): void {
  // ore heap
  const heap = new Mask(18, 20).addEllipse(9, 7, 6.5, 3.5);
  heap.each((x, y) => c.set(x, y, hash3(x, y, 2) > 0.62 ? 'copper.3' : (x + y) % 3 ? 'stone.2' : 'stone.3'));
  c.set(6, 5, 'copper.3'); c.set(7, 5, 'copper.2'); c.set(11, 6, 'iron.3');
  // body
  box3q(c, 2, 7, 14, 2, 7, { ramp: 'wood' });
  c.hline(2, 15, 10, 'iron.1'); c.hline(2, 15, 14, 'iron.1');
  c.vline(2, 7, 15, 'iron.2'); c.vline(15, 7, 15, 'iron.0');
  // wheels
  for (const x of [5, 12]) { c.rect(x - 1, 16, 3, 3, 'iron.1'); c.set(x - 1, 16, 'iron.2'); c.set(x, 17, 'iron.3'); }
  glint(c, 11, 6, 'iron.3');
  outline(c);
}

// ------------------------------------------------------------------------------------------------ rails (connects)
/** Mine rail piece on wooden sleepers: straight N-S / E-W and corners; frame = mask N1 E2 S4 W8. */
function rail(c: PixelCanvas, m: { n: boolean; e: boolean; s: boolean; w: boolean }): void {
  const v = (m.n ? 1 : 0) + (m.s ? 1 : 0), h = (m.e ? 1 : 0) + (m.w ? 1 : 0);
  const straightNS = (): void => {
    for (const y of [1, 6, 11]) { c.hline(2, 13, y, 'wood.3'); c.hline(2, 13, y + 1, 'wood.1'); }
    for (const x of [4, 11]) { c.vline(x, 0, 15, 'iron.3'); c.vline(x + 1, 0, 15, 'iron.1'); }
  };
  const straightEW = (): void => {
    for (const x of [1, 6, 11]) { c.vline(x, 2, 13, 'wood.3'); c.vline(x + 1, 2, 13, 'wood.1'); }
    for (const y of [4, 11]) { c.hline(0, 15, y, 'iron.3'); c.hline(0, 15, y + 1, 'iron.1'); }
  };
  if (v === 1 && h === 1) {
    // a curve: two concentric quarter arcs around the shared corner, sleepers radial
    const cx = m.e ? 16 : 0, cy = m.s ? 16 : 0;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy), a = Math.atan2(y + 0.5 - cy, x + 0.5 - cx);
      if (d > 2.5 && d < 13.5 && Math.abs(Math.sin(a * 6)) < 0.18) c.set(x, y, d < 8 ? 'wood.1' : 'wood.2');
    }
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      for (const r of [4.5, 11.5]) {
        if (Math.abs(d - r) < 0.55) c.set(x, y, 'iron.3');
        else if (Math.abs(d - r - 1) < 0.5) c.set(x, y, 'iron.1');
      }
    }
    return;
  }
  if (h > v) straightEW(); else straightNS();
  if (v >= 1 && h >= 1) straightEW(); // junctions: both straights crossing
}

// ------------------------------------------------------------------------------------------------ export
export default [
  sprite({ id: 'obj.prop.telescope', w: 16, h: 30, meta: { shadow: 'cast' }, draw: telescope }),
  sprite({ id: 'obj.prop.wall_nets', w: 32, h: 22, meta: { shadow: 'none' }, draw: wallNets }),
  sprite({ id: 'obj.prop.wall_floats', w: 16, h: 22, meta: { shadow: 'none' }, draw: wallFloats }),
  sprite({ id: 'obj.prop.wall_map', w: 32, h: 20, meta: { shadow: 'none' }, draw: wallMap }),
  sprite({ id: 'obj.prop.rite_calendar', w: 16, h: 24, meta: { shadow: 'none' }, draw: riteCalendar }),
  sprite({ id: 'obj.prop.weapon_rack', w: 32, h: 30, meta: { shadow: 'blob' }, draw: weaponRack }),
  sheet({ id: 'obj.prop.fish_tank', w: 32, h: 26, frames: 4, anims: { idle: { frames: [0, 1, 2, 3], fps: 3, loop: true } }, meta: { shadow: 'blob' }, draw: fishTank }),
  sprite({ id: 'obj.prop.trophy_shelf', w: 32, h: 30, meta: { shadow: 'blob' }, draw: trophyShelf }),
  sprite({ id: 'obj.prop.cellar_stair', w: 32, h: 16, meta: { shadow: 'none', layer: 'floor' }, draw: cellarStair }),
  sprite({ id: 'obj.prop.laundry_line', w: 48, h: 30, meta: { shadow: 'cast', sway: 1.2 }, draw: laundryLine }),
  sprite({ id: 'obj.prop.tea_rack', w: 32, h: 28, meta: { shadow: 'cast' }, draw: teaRack }),
  sheet({ id: 'obj.prop.firewood', w: 16, h: 18, frames: 3, meta: { shadow: 'blob', variants: 3 }, draw: firewood }),
  sprite({ id: 'obj.prop.prayer_flags', w: 48, h: 34, meta: { shadow: 'cast', sway: 1.4 }, draw: prayerFlags }),
  sheet({ id: 'obj.prop.cairn', w: 16, h: 20, frames: 2, meta: { shadow: 'cast', variants: 2 }, draw: cairn }),
  sprite({ id: 'obj.prop.ore_cart', w: 18, h: 20, meta: { shadow: 'blob' }, draw: oreCart }),
  connects({ id: 'obj.prop.rail', meta: { shadow: 'none', layer: 'detail' }, draw: rail }),
];
