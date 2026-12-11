/**
 * Breakable nodes of the Hollow Stair: `obj.depths.<id>` for every def in src/content/objects/depths_nodes.ts.
 * Frames: 0..n-1 = variants (`def.variants`), and for staged nodes n..2n-1 = the same variants CRACKED (shown by the
 * node behaviour once a node has taken damage: `meta.cracked` = frame offset of the cracked set).
 * Size 16x16 (bottom-centre, footprint 1 tile); jars 16x18, crates 16x16. Coloured outlines, light from the upper-left.
 */
import { Mask, PixelCanvas, hash3, outline, rng, sheet, type Ink } from '@/art/kit';
import type { SpriteSource } from '@/core/art';
import { poly, rockBody, stamp } from './lib';

const W = 16, H = 16;

/** Per-variant boulder silhouette (seeded), bottom on row H-2 so the outline sits on H-1. */
function rockShape(seed: string, v: number, small = 0): Mask {
  const R = rng(`${seed}-${v}`);
  const top = H - 14 + small + R.int(0, 2);
  const pts: Array<[number, number]> = [
    [1.5, H - 2], [1 + R.range(0, 1.5), H - 6 - R.range(0, 2)], [3 + R.range(0, 2), top + 3 + R.range(0, 1)],
    [6 + R.range(-1, 1), top + R.range(0, 1)], [10 + R.range(-1, 1), top - 0.5 + R.range(0, 1.5)],
    [13.5 + R.range(-0.5, 0.5), top + 3 + R.range(0, 2)], [W - 1.5, H - 5 - R.range(0, 2)], [W - 2, H - 2], [W - 5, H - 1.5], [4, H - 1.5],
  ];
  return poly(W, H, pts);
}

/** Crack lines (cracked state): a forked dark fissure across the top + south face, and a chipped corner. */
function crack(c: PixelCanvas, shape: Mask, dark: Ink, v: number): void {
  const b = shape.bounds();
  if (!b) return;
  const R = rng(`crack-${v}`);
  let x = b.x + Math.floor(b.w * (0.35 + R.next() * 0.3)), y = b.y + 1;
  const end = b.y + b.h - 2;
  while (y < end) {
    if (shape.has(x, y)) c.set(x, y, dark);
    y++;
    x += R.int(-1, 1);
    if (y === b.y + 4) { let fx = x; for (let k = 0; k < 3; k++) { fx += 1; if (shape.has(fx, y + k)) c.set(fx, y + k, dark); } }
  }
  // chipped top-right corner
  const cx = b.x + b.w - 3, cy = b.y + 2;
  for (const [dx, dy] of [[0, 0], [1, 0], [1, 1], [2, 1]]) if (shape.has(cx + dx, cy + dy)) c.set(cx + dx, cy + dy, 0);
}

interface NodeLook {
  steps: Ink[];
  brow?: Ink;
  small?: number;
  /** Extra detail on the shaded body: (canvas, shape, faceY, topY, variant). */
  detail?(c: PixelCanvas, shape: Mask, faceY: (x: number) => number, topY: (x: number) => number, v: number): void;
  shape?(v: number): Mask;
  crackInk?: Ink;
  /** Painted after the outline (glints etc. that must not get outlined). */
  late?(c: PixelCanvas, v: number): void;
}

function drawNode(c: PixelCanvas, id: string, v: number, cracked: boolean, L: NodeLook): void {
  const shape = L.shape ? L.shape(v) : rockShape(id, v, L.small ?? 0);
  const { faceY, topY } = rockBody(c, shape, L.steps, { brow: L.brow });
  L.detail?.(c, shape, faceY, topY, v);
  if (cracked) crack(c, shape, L.crackInk ?? L.steps[0], v);
  outline(c);
  L.late?.(c, v);
}

function nodeSheet(id: string, variants: number, L: NodeLook, staged = true, h = H): SpriteSource {
  const frames = staged ? variants * 2 : variants;
  return sheet({
    id: `obj.depths.${id}`, w: W, h, frames, meta: { variants, ...(staged ? { cracked: variants } : {}), shadow: 'blob' },
    draw: (c, f) => drawNode(c, id, f % variants, staged && f >= variants, L),
  });
}

/** Ore glints: 2x2 clusters on the rock (hi / mid / dark) at seeded spots on the lit side. */
function ore(cols: [Ink, Ink, Ink], extra?: Ink, n = 3) {
  return (c: PixelCanvas, shape: Mask, faceY: (x: number) => number, topY: (x: number) => number, v: number): void => {
    const R = rng(`ore-${cols[0]}-${v}`);
    let placed = 0;
    for (let t = 0; t < 40 && placed < n; t++) {
      const x = R.int(3, 11), y = R.int(topY(x) + 1, H - 4);
      if (![[0, 0], [1, 0], [0, 1], [1, 1]].every(([dx, dy]) => shape.has(x + dx, y + dy) && shape.has(x + dx + 1, y + dy) && shape.has(x + dx, y + dy + 1))) continue;
      stamp(c, x, y, ['ab', 'bd'], { a: cols[0], b: cols[1], d: cols[2] });
      placed++;
      if (extra && R.chance(0.6)) c.set(x + 2, y + 1, extra);
    }
  };
}

const grey: Ink[] = ['stone.0', 'stone.1', 'stone.2', 'stone.3', 'stone.4'];

// ---------------------------------------------------------------------------------------------- plain rocks

const cellarRock: NodeLook = {
  steps: ['earth.0', 'earth.1', 'earth.2', 'earth.3', 'earth.4'], brow: 'earth.5',
  detail: (c, s, f, t, v) => {
    const R = rng(`cr-${v}`);
    for (let k = 0; k < 2; k++) { const x = R.int(3, 11), y = R.int(f(x), H - 4); if (s.has(x, y) && s.has(x + 1, y + 1)) stamp(c, x, y, ['ab', '.d'], { a: 'stone.4', b: 'stone.3', d: 'stone.1' }); }
    if (v % 2 === 0) { const x = R.int(4, 10); for (let k = 0; k < 4; k++) if (s.has(x, t(x) + 1 + k)) c.set(x + (k > 1 ? 1 : 0), t(x) + 1 + k, k === 0 ? 'wood.2' : 'wood.1'); } // root dangling over the rock
  },
};
const dripRock: NodeLook = {
  steps: ['slate.1', 'slate.2', 'slate.3', 'slate.4', 'mist.1'], brow: 'mist.2',
  detail: (c, s, f, t, v) => {
    // flowstone bands on the south face and a moss cushion on top
    for (let x = 0; x < W; x++) for (const dy of [2, 4]) { const y = f(x) + dy; if (s.has(x, y) && s.has(x, y + 1) && hash3(x >> 1, dy, v) < 0.8) c.set(x, y, 'mist.0'); }
    for (let x = 3; x < 12; x++) { const y = t(x); if (s.has(x, y + 1) && hash3(x, 1, v + 9) < 0.75) { c.set(x, y, x < 8 ? 'moss.4' : 'moss.3'); c.set(x, y + 1, 'moss.2'); } }
  },
};
const seamRock: NodeLook = {
  steps: ['plum.1', 'plum.2', 'stone.2', 'stone.3', 'stone.4'], brow: 'mist.2',
  detail: (c, s, _f, t, v) => {
    const R = rng(`sr-${v}`);
    for (let k = 0; k < 2; k++) {
      const x = R.int(3, 11), y = t(x);
      stamp(c, x, y - 3, ['.a.', 'ab.', 'abd', 'abd'], { a: 'snow.2', b: 'mist.2', d: 'plum.3' });
    }
  },
  late: (c, v) => { const x = 5 + (v * 3) % 6; if (c.get(x, 9)) c.set(x, 9, 'moonsteel.2'); },
};
const emberRock: NodeLook = {
  steps: ['ink.1', 'stone.0', 'stone.1', 'stone.2', 'stone.3'], brow: 'stone.4',
  detail: (c, s, f, _t, v) => {
    // clinker: porous, with gas pits (dark pit + lit lower lip)
    const R = rng(`er-${v}`);
    for (let k = 0; k < 5; k++) { const x = R.int(2, 13), y = R.int(5, 13); if (s.has(x, y) && s.has(x, y + 1) && s.has(x + 1, y)) { c.set(x, y, 'ink.0'); c.set(x, y + 1, 'stone.3'); } }
    if (v % 2 === 1) { const x = R.int(9, 12), y = f(x) + 1; if (s.has(x, y + 2)) { c.set(x, y, 'ember.0'); c.set(x, y + 1, 'ember.1'); c.set(x - 1, y + 2, 'ember.0'); } }
  },
};
const deepRock: NodeLook = {
  steps: ['indigo.3', 'mist.0', 'mist.1', 'mist.2', 'mist.3'], brow: 'mist.4',
  shape: (v) => {
    const R = rng(`dm-${v}`);
    const m = new Mask(W, H).addEllipse(8 + R.range(-1, 1), 10.5, 6.2 + R.range(-0.5, 0.5), 4.6);
    m.addEllipse(6 + R.range(-1, 1), 8.5, 3.6, 3.2).addEllipse(10 + R.range(-1, 1), 9, 3.4, 3.4);
    return m.intersect(new Mask(W, H).addRect(1, 1, W - 2, H - 3));
  },
  detail: (c, s, _f, t, v) => { for (let x = 4; x < 11; x += 3) { const y = t(x) + 2 + (v % 2); if (s.has(x, y)) { c.set(x, y, 'snow.3'); } } },
};

/** Fallen masonry: a dressed block (or two) lying on its side, a carved fragment on its face. */
function masonry(c: PixelCanvas, v: number, cracked: boolean): void {
  const R = rng(`mas-${v}`);
  const shape = new Mask(W, H);
  const blocks: Array<[number, number, number, number]> = v === 0 ? [[2, 5, 12, 9]] : v === 1 ? [[1, 7, 9, 7], [8, 4, 7, 6]] : v === 2 ? [[3, 4, 10, 10]] : [[1, 6, 14, 8]];
  for (const [x, y, w, h] of blocks) {
    shape.addRect(x, y, w, h);
    const topH = Math.max(3, Math.floor(h * 0.4));
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      let col: Ink = j < topH ? (i < w * 0.5 ? 'stone.4' : 'stone.3') : i < 2 ? 'stone.3' : 'stone.2';
      if (j === topH) col = 'stone.5';
      if (j === h - 1) col = 'stone.1';
      if (i === w - 1 && j >= topH) col = 'stone.1';
      c.set(x + i, y + j, col);
    }
    // carved fragment on the front face
    const fy = y + topH + 2;
    if (v === 0 || v === 3) stamp(c, x + 3, fy, ['d.d.d', '.....', 'd.d.d'].slice(0, Math.max(1, h - topH - 3)), { d: 'stone.1' });
    else stamp(c, x + 2, fy, ['.dd.', 'd.dd'].slice(0, Math.max(1, h - topH - 3)), { d: 'stone.1' });
  }
  // knocked-off chips
  for (let k = 0; k < 2; k++) { const x = R.int(2, 12), y = 4; for (let yy = y; yy < y + 4; yy++) if (shape.has(x, yy)) { c.set(x, yy, 0); shape.set(x, yy, false); break; } }
  if (cracked) crack(c, shape, 'stone.0', v);
  outline(c);
}

// ---------------------------------------------------------------------------------------------- special nodes

/** Jade-shot pillar base: a broken round pillar stump with green jade veins and an amber bead. */
function jadePillar(c: PixelCanvas, v: number, cracked: boolean): void {
  const shape = new Mask(W, H).addRect(3, 4, 10, 10).addEllipse(8, 4.5, 5, 2.2).addEllipse(8, 13.5, 5.2, 1.8);
  shape.each((x, y) => {
    const u = (x - 3) / 10;
    let col: Ink = u < 0.25 ? 'stone.4' : u < 0.6 ? 'stone.3' : u < 0.85 ? 'stone.2' : 'stone.1';
    if (y <= 5) col = x < 8 ? 'stone.5' : 'stone.4';
    c.set(x, y, col);
  });
  // broken top: jagged
  for (const [x, y] of [[9, 3], [10, 3], [11, 4], [5, 3]]) { c.set(x, y, 0); shape.set(x, y, false); }
  // jade veins (green) and a lamp-amber bead
  const veins = v === 0 ? [[4, 7], [5, 8], [6, 8], [7, 9], [8, 10], [9, 10], [10, 11]] : [[11, 6], [10, 7], [9, 8], [9, 9], [8, 10], [7, 11], [6, 11]];
  veins.forEach(([x, y], i) => c.set(x, y, i % 3 === 0 ? 'cedar.4' : 'moss.4'));
  stamp(c, v === 0 ? 9 : 4, 7, ['ab', 'bd'], { a: 'straw.4', b: 'straw.3', d: 'clay.1' });
  // carved band
  for (let x = 4; x < 12; x++) if (shape.has(x, 12)) c.set(x, 12, 'stone.1');
  if (cracked) crack(c, shape, 'stone.0', v);
  outline(c);
}

/** Crystal cluster of upright prisms over a rock base. */
function crystalCluster(c: PixelCanvas, v: number, cracked: boolean, o: { rock: Ink[]; lit: Ink; mid: Ink; dark: Ink; tip: Ink; glow?: Ink; heights: number[] }): void {
  const base = new Mask(W, H).addEllipse(8, 12.5, 6.5, 2.8);
  rockBody(c, base, o.rock, { topShare: 0.5 });
  const xs = v === 0 ? [3, 6, 9, 12] : [4, 7, 10];
  xs.forEach((x0, i) => {
    const h = o.heights[(i + v) % o.heights.length], w = i === 1 ? 3 : 2;
    const lean = i === 0 ? -1 : i === xs.length - 1 ? 1 : 0;
    for (let k = 0; k < h; k++) {
      const y = 12 - k, sx = x0 + (lean && k > h / 2 ? lean : 0);
      for (let j = 0; j < w; j++) c.set(sx + j, y, j === 0 ? o.lit : j === w - 1 && w > 2 ? o.dark : o.mid);
      if (k === h - 1) c.set(sx, y, o.tip);
    }
    if (o.glow && i === 1) { c.set(x0 + 1, 12 - Math.floor(h / 2), o.glow); }
  });
  if (cracked) crack(c, c.mask(), o.dark, v);
  outline(c);
}

/** Split geode in a basalt shell: dark rind, pale banded lining, red garnet points inside. */
function garnetGeode(c: PixelCanvas, v: number, cracked: boolean): void {
  const shape = new Mask(W, H).addEllipse(8, 9, 6.6, 5.6);
  rockBody(c, shape, ['ink.1', 'ink.2', 'stone.0', 'stone.1', 'stone.2'], {});
  const cav = new Mask(W, H).addEllipse(8 + (v ? 0.5 : 0), 9.5, 3.8, 3.2);
  cav.each((x, y) => c.set(x, y, 'vermilion.0'));
  cav.edge().each((x, y) => c.set(x, y, y < 9 ? 'stone.3' : 'paper.1'));
  const pts = v === 0 ? [[6, 9], [8, 8], [10, 10], [7, 11]] : [[7, 8], [9, 9], [6, 10], [10, 11]];
  for (const [x, y] of pts) stamp(c, x, y, ['a', 'b'], { a: 'vermilion.4', b: 'vermilion.2' });
  if (cracked) crack(c, shape, 'ink.0', v);
  outline(c);
}

/** Large rock split by a seam: lilac host + milky mistglass pane vein (faint emissive). */
function mistglassSeam(c: PixelCanvas, v: number, cracked: boolean): void {
  const shape = rockShape('mgs', v + 7, -1);
  const { topY } = rockBody(c, shape, ['plum.1', 'plum.2', 'stone.2', 'stone.3', 'stone.4'], { brow: 'plum.4' });
  // diagonal vein of mistglass panes
  for (let k = 0; k < 11; k++) {
    const x = (v ? 12 : 3) + (v ? -k : k) * 0.8, y = topY(Math.round(x)) + 1 + k;
    const X = Math.round(x);
    for (let j = 0; j < 3; j++) if (shape.has(X + j, y)) c.set(X + j, y, j === 0 ? 'mist.4' : j === 1 ? 'mist.3' : 'mist.1');
  }
  if (cracked) crack(c, shape, 'plum.0', v);
  outline(c);
  // glow on top of the outline (emissive panes catch the light)
  const gx = v ? 9 : 6;
  for (const [x, y] of [[gx, 8], [gx + 1, 8], [gx + 1, 9]]) if (c.get(x, y)) c.set(x, y, y === 8 ? 'moonsteel.3' : 'moonsteel.2');
}

/** Embershard root: basalt lump with a glowing root of the mountain coiled through it and shards sticking out. */
function emberRoot(c: PixelCanvas, v: number, cracked: boolean): void {
  const shape = rockShape('esr', v + 3, 0);
  const { topY } = rockBody(c, shape, ['ink.1', 'ink.2', 'stone.0', 'stone.1', 'stone.2'], { brow: 'stone.3' });
  if (cracked) crack(c, shape, 'ink.0', v);
  outline(c);
  // glowing root (drawn over the outline so it reads as breaking out of the rock)
  for (let x = 1; x < 15; x++) {
    const y = 10 + Math.round(Math.sin(x * 0.7 + v * 2) * 1.6);
    if (!shape.has(x, y) && !shape.has(x, y - 1)) continue;
    c.set(x, y, 'ember.2'); c.set(x, y + 1, 'ember.0');
    if (x % 4 === 1) c.set(x, y, 'ember.3');
  }
  // shards
  const sx = v ? 10 : 5, sy = topY(sx);
  stamp(c, sx, sy - 3, ['.a', 'ab', 'ab', 'bk'], { a: 'ember.3', b: 'ember.2', k: 'ember.0' });
}

/** Glow-moss clump: a hummock of moss whose frond tips glow spirit-blue. */
function glowmoss(c: PixelCanvas, v: number): void {
  const shape = new Mask(W, H).addEllipse(8, 11.5, 6, 3.5).addEllipse(6, 9, 3.4, 3).addEllipse(10.5, 9.5, 3, 2.8);
  rockBody(c, shape, ['moss.0', 'moss.1', 'moss.2', 'moss.3', 'moss.4'], { topShare: 0.6 });
  const R = rng(`gm-${v}`);
  for (let k = 0; k < 7; k++) {
    const x = R.int(3, 12);
    let y = 0; while (y < H && !shape.has(x, y)) y++;
    c.set(x, y - 1, 'moss.3'); c.set(x, y - 2, k % 2 ? 'spirit.2' : 'spirit.1');
  }
  outline(c);
  for (let k = 0; k < 4; k++) { const x = R.int(4, 11), y = R.int(8, 11); if (c.get(x, y)) c.set(x, y, k === 0 ? 'spirit.3' : 'spirit.1'); }
}

/** Storage jar: big Hollen clay jar (3 kinds), 16x18. */
function jar(c: PixelCanvas, v: number): void {
  const Hh = c.h;
  const body = v === 2 ? new Mask(W, Hh).addEllipse(8, 11, 4.6, 5.6) : new Mask(W, Hh).addEllipse(8, 11, 6.2, 6);
  body.addRect(v === 2 ? 6 : 5, 3, v === 2 ? 4 : 6, 3);
  body.each((x, y) => {
    const u = (x - 2) / 12, t = (y - 4) / 13;
    let s = u < 0.3 ? 3 : u < 0.6 ? 2 : u < 0.85 ? 1 : 0;
    if (t > 0.85) s = Math.max(0, s - 1);
    c.set(x, y, `clay.${s}`);
  });
  // rim / neck
  for (let x = 4; x < 12; x++) if (body.has(x, 4)) { c.set(x, 3, x < 8 ? 'clay.3' : 'clay.2'); c.set(x, 4, 'clay.0'); }
  if (v === 0) { // wooden lid tied with cord
    for (let x = 4; x < 12; x++) { c.set(x, 2, 'wood.3'); c.set(x, 3, 'wood.2'); }
    c.set(4, 2, 'wood.4'); stamp(c, 3, 5, ['cvvvvvvvvc'], { c: 'straw.1', v: 'straw.2' });
  } else if (v === 1) { // cloth cover
    stamp(c, 3, 1, ['.pppppppp.', 'pPPPPPPppp', '.p.....p..'], { p: 'paper.1', P: 'paper.2' });
  }
  // glaze drip band and a step-mark label
  for (let x = 3; x < 14; x++) if (body.has(x, 8) && hash3(x, 8, v) < 0.8) c.set(x, 8, 'clay.1');
  stamp(c, 6, 10, v === 2 ? ['pp', 'pp'] : ['ppp', 'pkp', 'ppp'], { p: 'paper.2', k: 'ink.1' });
  c.set(4, 6 + v, 'clay.3');
  outline(c);
}

/** Delver's crate: plank box with corner battens, rope and a guild pick mark. */
function crate(c: PixelCanvas, v: number): void {
  const x0 = 2, y0 = 3, w = 12, top = 4, front = 8;
  for (let j = 0; j < top; j++) for (let i = 0; i < w; i++) c.set(x0 + i, y0 + j, j === 0 ? 'wood.5' : i % 4 === 3 ? 'wood.2' : 'wood.4');
  for (let j = 0; j < front; j++) for (let i = 0; i < w; i++) {
    let col: Ink = j % 3 === 2 ? 'wood.1' : 'wood.3';
    if (i === 0 || i === w - 1) col = i === 0 ? 'wood.4' : 'wood.1';
    c.set(x0 + i, y0 + top + j, col);
  }
  for (let j = 0; j < front; j++) { c.set(x0 + 1, y0 + top + j, 'wood.2'); c.set(x0 + w - 2, y0 + top + j, 'wood.2'); }
  // guild mark: crossed pick, painted
  if (v === 0) stamp(c, 6, 8, ['k...k', '.k.k.', '..k..', '.k.k.'], { k: 'paper.1' });
  else { stamp(c, 4, 7, ['rrrrrrrr'], { r: 'straw.2' }); stamp(c, 4, 8, ['.r....r.'], { r: 'straw.1' }); stamp(c, 7, 9, ['ddd'], { d: 'vermilion.1' }); }
  outline(c);
}

export default [
  nodeSheet('rock_cellar', 4, cellarRock),
  nodeSheet('rock_drip', 4, dripRock),
  sheet({ id: 'obj.depths.rock_vault', w: W, h: H, frames: 8, meta: { variants: 4, cracked: 4, shadow: 'blob' }, draw: (c, f) => masonry(c, f % 4, f >= 4) }),
  nodeSheet('rock_seam', 4, seamRock),
  nodeSheet('rock_ember', 4, emberRock),
  nodeSheet('rock_deep', 4, deepRock),
  nodeSheet('vein_copper', 2, { steps: grey, brow: 'stone.5', detail: ore(['copper.3', 'copper.2', 'copper.1'], 'moss.4') }),
  nodeSheet('vein_iron', 2, { steps: grey, brow: 'stone.5', detail: ore(['iron.3', 'iron.2', 'clay.1'], 'clay.2') }),
  nodeSheet('vein_silver', 2, { steps: ['slate.0', 'slate.1', 'stone.2', 'stone.3', 'stone.4'], brow: 'stone.5', detail: ore(['silver.3', 'silver.2', 'silver.1'], 'silver.3', 4) }),
  nodeSheet('vein_gold', 2, { steps: ['ink.2', 'stone.0', 'stone.1', 'stone.2', 'stone.3'], brow: 'stone.4', detail: ore(['straw.4', 'straw.3', 'straw.1'], 'straw.4') }),
  nodeSheet('vein_moonsteel', 2, { steps: ['indigo.1', 'indigo.2', 'indigo.3', 'slate.3', 'slate.4'], brow: 'mist.1', detail: ore(['moonsteel.3', 'moonsteel.2', 'moonsteel.1'], 'moonsteel.3', 4) }),
  nodeSheet('seam_coal', 2, { steps: grey, brow: 'stone.5', detail: ore(['stone.4', 'ink.2', 'ink.0'], 'ink.1', 4) }),
  nodeSheet('gem_cellar', 2, {
    steps: ['earth.0', 'earth.1', 'earth.2', 'earth.3', 'earth.4'], brow: 'earth.5',
    detail: (c, s, _f, t, v) => { const x = v ? 8 : 5; stamp(c, x, t(x) - 2, ['.a..a', 'ab.ab', 'abdab', '.bdd.'], { a: 'snow.3', b: 'mist.2', d: 'mist.0' }); stamp(c, v ? 4 : 10, 10, ['oO', 'oo'], { o: 'straw.1', O: 'straw.3' }); },
  }),
  nodeSheet('gem_drip', 2, {
    steps: ['slate.1', 'slate.2', 'slate.3', 'slate.4', 'mist.1'], brow: 'mist.2',
    detail: (c, _s, _f, t, v) => {
      const x = v ? 7 : 4; stamp(c, x, t(x) - 1, ['.p.p.', 'ppPpp', '.pPp.', '..p..'], { p: 'paper.3', P: 'paper.4' });
      stamp(c, v ? 3 : 10, 9, ['wW', 'ww'], { w: 'snow.1', W: 'snow.3' });
    },
  }),
  sheet({ id: 'obj.depths.gem_vault', w: W, h: H, frames: 4, meta: { variants: 2, cracked: 2, shadow: 'blob' }, draw: (c, f) => jadePillar(c, f % 2, f >= 2) }),
  sheet({
    id: 'obj.depths.gem_seam', w: W, h: H, frames: 4, meta: { variants: 2, cracked: 2, shadow: 'blob' },
    draw: (c, f) => crystalCluster(c, f % 2, f >= 2, { rock: ['plum.1', 'plum.2', 'stone.2', 'stone.3', 'stone.4'], lit: 'snow.3', mid: 'mist.2', dark: 'plum.3', tip: 'snow.2', glow: 'moonsteel.3', heights: [7, 10, 6, 8] }),
  }),
  sheet({ id: 'obj.depths.gem_ember', w: W, h: H, frames: 4, meta: { variants: 2, cracked: 2, shadow: 'blob' }, draw: (c, f) => garnetGeode(c, f % 2, f >= 2) }),
  sheet({
    id: 'obj.depths.gem_deep', w: W, h: H, frames: 4, meta: { variants: 2, cracked: 2, shadow: 'blob' },
    draw: (c, f) => crystalCluster(c, f % 2, f >= 2, { rock: ['indigo.1', 'indigo.2', 'mist.0', 'mist.1', 'mist.2'], lit: 'plum.4', mid: 'plum.3', dark: 'plum.1', tip: 'spirit.3', glow: 'spirit.2', heights: [8, 11, 6, 9] }),
  }),
  sheet({ id: 'obj.depths.seam_mistglass', w: W, h: H, frames: 4, meta: { variants: 2, cracked: 2, shadow: 'blob' }, draw: (c, f) => mistglassSeam(c, f % 2, f >= 2) }),
  sheet({ id: 'obj.depths.seam_ember', w: W, h: H, frames: 4, meta: { variants: 2, cracked: 2, shadow: 'blob' }, draw: (c, f) => emberRoot(c, f % 2, f >= 2) }),
  sheet({ id: 'obj.depths.glowmoss_clump', w: W, h: H, frames: 2, meta: { variants: 2, sway: 0.5 }, draw: (c, f) => glowmoss(c, f) }),
  sheet({ id: 'obj.depths.storage_jar', w: W, h: 18, frames: 3, meta: { variants: 3, shadow: 'blob' }, draw: (c, f) => jar(c, f) }),
  sheet({ id: 'obj.depths.supply_crate', w: W, h: H, frames: 2, meta: { variants: 2, shadow: 'blob' }, draw: (c, f) => crate(c, f) }),
] satisfies SpriteSource[];
