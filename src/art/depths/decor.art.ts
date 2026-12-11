/**
 * Set dressing for the depths generator: `decor.depths.*` (non-interactive, bottom-centre anchor). Ground decals carry
 * `meta.layer: 'detail'` (pass `layer: 'detail'` to MapBuilder.decor). Emissive bits (glow-moss, ember roots) light
 * themselves in the dark. Full list + where to scatter them: README.md.
 */
import { Mask, PixelCanvas, hash3, ink, outline, rng, sprite, type Ink } from '@/art/kit';
import type { SpriteSource } from '@/core/art';
import { poly, rockBody, softBlob, stamp } from './lib';

// ---------------------------------------------------------------------------------------------- stalagmites

/** Tapering dripstone cone with growth rings; lit left flank, a pale wet tip. */
function stalagmite(c: PixelCanvas, w: number, h: number, steps: Ink[]): void {
  const cx = c.w / 2, base = c.h - 2;
  const shape = Mask.fromFn(c.w, c.h, (x, y) => {
    if (y > base || y < base - h) return false;
    const t = (base - y) / h; // 0 base .. 1 tip
    const half = (w / 2) * (1 - t) ** 0.85 + 0.6;
    return Math.abs(x + 0.5 - cx) < half;
  });
  shape.each((x, y) => {
    const t = (base - y) / h, u = (x + 0.5 - cx) / (w / 2 * (1 - t) + 0.6);
    let s = u < -0.35 ? 3 : u < 0.2 ? 2 : u < 0.65 ? 1 : 0;
    if ((base - y) % 5 === 3 && u > -0.6) s = Math.max(0, s - 1); // growth ring
    if (t > 0.85) s = 3;
    c.set(x, y, steps[s]);
  });
  // tip highlight
  const tipY = base - h;
  c.set(Math.floor(cx) - 1, tipY + 1, steps[4] ?? steps[3]);
  // foot: flowstone skirt
  for (let x = 1; x < c.w - 1; x++) if (shape.has(x, base) || shape.has(x - 1, base) || shape.has(x + 1, base)) c.set(x, base + 1, steps[0]);
  outline(c);
}

const LIME: Ink[] = ['slate.2', 'slate.3', 'slate.4', 'mist.1', 'mist.3'];
/** Root-cellar dripstone: muddy earth-brown cones streaked with clay (the cellars are packed earth, not limestone). */
const EARTH: Ink[] = ['earth.1', 'earth.2', 'earth.3', 'earth.4', 'earth.5'];
function earthStalagmite(c: PixelCanvas, w: number, h: number): void {
  stalagmite(c, w, h, EARTH);
  // clay-red mineral bands and a couple of embedded pebbles
  for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) {
    const k = c.get(x, y);
    if (!k || k === ink('earth.0')) continue;
    if ((c.h - y) % 6 === 2 && hash3(x, y, 5) < 0.7 && k !== ink('earth.5')) c.set(x, y, k === ink('earth.4') ? 'clay.3' : 'clay.1');
  }
  const b = c.h - 4;
  if (c.get(Math.floor(c.w / 2) - 1, b)) { c.set(Math.floor(c.w / 2) - 1, b, 'stone.3'); c.set(Math.floor(c.w / 2), b, 'stone.1'); }
}

// ---------------------------------------------------------------------------------------------- simple props

function rootTangle(c: PixelCanvas): void {
  // roots surfacing from packed earth: knotted loops, lit tops
  const paths: Array<Array<[number, number]>> = [
    [[1, 9], [4, 7], [7, 8], [10, 6], [14, 7], [17, 5]],
    [[2, 12], [6, 10], [9, 11], [12, 9], [16, 11]],
    [[6, 10], [7, 13], [10, 12]],
  ];
  for (const p of paths) for (let i = 0; i + 1 < p.length; i++) {
    const [x0, y0] = p[i], [x1, y1] = p[i + 1];
    c.line(x0, y0 + 1, x1, y1 + 1, 'wood.1');
    c.line(x0, y0, x1, y1, 'wood.3');
  }
  stamp(c, 8, 4, ['.a', 'a.', 'a.'], { a: 'wood.2' });
  outline(c);
}

function jarBroken(c: PixelCanvas, v: number): void {
  if (v === 0) {
    // jar on its side, split open, spilled grain
    const body = new Mask(c.w, c.h).addEllipse(8, 8, 6, 4);
    body.each((x, y) => c.set(x, y, y < 7 ? 'clay.3' : y > 10 ? 'clay.0' : 'clay.2'));
    for (let y = 5; y < 12; y++) for (let x = 12; x < 15; x++) if (body.has(x, y)) c.set(x, y, 'clay.0');
    stamp(c, 11, 6, ['k.', 'kk', '.k'], { k: 'ink.1' });
    outline(c);
    stamp(c, 14, 9, ['ss.', 'sSss'], { s: 'straw.2', S: 'straw.3' });
  } else {
    // shards in a little heap with the neck still standing
    stamp(c, 5, 3, ['.aab.', 'aaabb', 'aaabb', 'a.abb'], { a: 'clay.3', b: 'clay.1' });
    stamp(c, 1, 9, ['aab.', '.abb'], { a: 'clay.2', b: 'clay.1' });
    stamp(c, 10, 10, ['.ab', 'abb'], { a: 'clay.3', b: 'clay.0' });
    stamp(c, 7, 11, ['ab'], { a: 'clay.2', b: 'clay.1' });
    outline(c);
  }
}

function oldTools(c: PixelCanvas): void {
  // a rusted pick and a wooden shovel leaning together
  c.line(3, 2, 9, 17, 'wood.3'); c.line(4, 2, 10, 17, 'wood.1');
  stamp(c, 0, 1, ['aa......', '.abbbbb.', '..cc..cc'], { a: 'iron.2', b: 'iron.1', c: 'clay.1' });
  c.line(13, 3, 9, 15, 'wood.2'); c.line(14, 3, 10, 15, 'wood.1');
  stamp(c, 6, 14, ['.aab', 'aabb', 'abb.'], { a: 'wood.4', b: 'wood.2' });
  stamp(c, 12, 1, ['bb', 'aa'], { a: 'wood.3', b: 'wood.4' });
  outline(c);
}

function tallyCords(c: PixelCanvas): void {
  // two wooden pegs driven into the wall with knotted tally cords hanging (Hollen harvest counts)
  for (const x of [3, 11]) stamp(c, x, 1, ['ab', 'bk'], { a: 'wood.4', b: 'wood.2', k: 'wood.1' });
  const cords: Array<[number, number, Ink]> = [[3, 11, 'straw.2'], [5, 8, 'vermilion.1'], [11, 12, 'straw.2'], [13, 9, 'cloth.2']];
  for (const [x, len, col] of cords) for (let y = 3; y < 3 + len; y++) {
    c.set(x + ((y >> 2) % 2 ? 1 : 0), y, (y - 3) % 3 === 2 ? 'straw.4' : col); // knots every 3 px
  }
  outline(c);
}

function mushrooms(c: PixelCanvas, v: number): void {
  const caps = v === 0 ? [[3, 9, 3], [8, 7, 4], [12, 10, 2]] : [[4, 8, 4], [10, 9, 3]];
  for (const [x, y, r] of caps) {
    for (let k = y; k < c.h - 2; k++) { c.set(x, k, 'paper.2'); c.set(x + 1, k, 'paper.1'); }
    for (let i = -r; i <= r; i++) { c.set(x + i, y, i < 0 ? 'paper.4' : 'paper.3'); if (Math.abs(i) < r) c.set(x + i, y - 1, i < 0 ? 'snow.3' : 'paper.4'); c.set(x + i, y + 1, 'paper.1'); }
  }
  outline(c);
}

function glowmossPatch(c: PixelCanvas, v: number): void {
  const R = rng(`gmp-${v}`);
  const m = new Mask(c.w, c.h).addEllipse(c.w / 2, c.h / 2, c.w / 2 - 1, c.h / 2 - 1);
  m.each((x, y) => { if (R.chance(0.75)) c.set(x, y, R.chance(0.3) ? 'moss.3' : 'moss.2'); });
  for (let k = 0; k < (v ? 4 : 6); k++) {
    const x = R.int(2, c.w - 3), y = R.int(2, c.h - 3);
    if (!m.has(x, y)) continue;
    c.set(x, y, k % 3 === 0 ? 'spirit.3' : 'spirit.1');
    if (k % 2) c.set(x + 1, y, 'firefly.0');
  }
}

function crystalShards(c: PixelCanvas, v: number, lit: Ink, mid: Ink, dark: Ink, glow: Ink): void {
  const shards = v === 0 ? [[3, 9, 6, -1], [7, 11, 9, 0], [11, 10, 5, 1]] : [[5, 10, 7, 0], [9, 11, 4, 1]];
  for (const [x, yb, h, lean] of shards) for (let k = 0; k < h; k++) {
    const y = yb - k, sx = x + (lean && k > h / 2 ? lean : 0);
    c.set(sx, y, lit); c.set(sx + 1, y, k > h - 2 ? lit : mid); if (k < h - 3) c.set(sx + 2, y, dark);
  }
  stamp(c, 2, 12, ['..dddddddd'], { d: 'stone.1' });
  outline(c);
  c.set(v ? 6 : 8, 7, glow);
}

function basaltColumn(c: PixelCanvas): void {
  // a free-standing basalt column: hexagonal top, faceted shaft
  const x0 = 3, w = 10, top = 4, bot = c.h - 2;
  for (let y = top + 3; y <= bot; y++) for (let i = 0; i < w; i++) {
    const col: Ink = i < 3 ? 'stone.2' : i < 7 ? 'stone.1' : i < 9 ? 'stone.0' : 'ink.1';
    c.set(x0 + i, y, (y - top) % 9 === 0 && i > 0 ? 'ink.1' : col);
  }
  stamp(c, x0, top, ['..aaaaaa..', '.aaaaabbb.', 'abbbbbbbbc', '.ccccccccc'], { a: 'stone.3', b: 'stone.2', c: 'stone.1' });
  c.line(x0 + 5, top + 12, x0 + 6, top + 18, 'ember.1'); // a thread of root glow in a joint
  outline(c);
  c.set(x0 + 5, top + 12, 'ember.2');
}

function carvedPillar(c: PixelCanvas): void {
  // 2 tiles tall: square Hollen pillar with a capital, nine-dot frieze and an inward spiral, worn base
  const x0 = 3, w = 10, top = 5, bot = c.h - 2;
  for (let y = top; y <= bot; y++) for (let i = 0; i < w; i++) c.set(x0 + i, y, i === 0 ? 'stone.4' : i < 4 ? 'stone.3' : i < 8 ? 'stone.2' : 'stone.1');
  stamp(c, x0 - 2, top - 4, ['.aaaaaaaaaaa.', 'abbbbbbbbbbbc', 'ccccccccccccc', '..ddddddddd..'], { a: 'stone.5', b: 'stone.4', c: 'stone.2', d: 'stone.0' });
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) c.set(x0 + 3 + i * 2, top + 3 + j * 2, 'stone.0');
  stamp(c, x0 + 3, top + 13, ['.ddd', 'd...', 'd.dd', 'd..d', '.dd.'], { d: 'stone.1' });
  stamp(c, x0 - 1, bot - 3, ['abbbbbbbbbc', 'bbbbbbbbbbc', 'ccccccccccc'], { a: 'stone.4', b: 'stone.3', c: 'stone.1' });
  outline(c);
}

function fallenLantern(c: PixelCanvas): void {
  // a toppled stone lantern: hat broken off, fire-box on its side, cold
  stamp(c, 1, 6, ['.aaaa.....', 'abbbbbbbc.', 'abkkkkkbc.', 'abkkkkkbcc', 'abbbbbbbcc', '.cccccccc.'], { a: 'stone.4', b: 'stone.2', c: 'stone.1', k: 'ink.0' });
  stamp(c, 11, 8, ['aaaa', 'bbbb', 'cccc'], { a: 'stone.3', b: 'stone.2', c: 'stone.1' });
  stamp(c, 9, 1, ['...aa...', '.aaabbb.', 'abbbbbbc', '.cccccc.'], { a: 'stone.4', b: 'stone.3', c: 'stone.1' });
  stamp(c, 4, 8, ['m.m', '.m.'], { m: 'mist.0' });
  outline(c);
}

function inscriptionSlab(c: PixelCanvas, v: number): void {
  // upright stone slab with rows of Hollen marks (read as you plough: left-right, right-left)
  const x0 = 2, w = 12, top = 2, bot = c.h - 3;
  for (let y = top; y <= bot; y++) for (let i = 0; i < w; i++) c.set(x0 + i, y, y === top ? 'stone.4' : i === 0 ? 'stone.4' : i === w - 1 ? 'stone.1' : 'stone.3');
  if (v === 1) { c.set(x0, top, 0); c.set(x0 + 1, top, 0); c.set(x0 + w - 1, top + 1, 0); c.set(x0 + w - 1, top, 0); }
  const rows = v === 0
    ? ['d.d.d.dd.d', '..........', 'dd.d.d.d.d', '..........', 'd.dd.ddd.d', '..........', '.ddd..d.d.']
    : ['.dd.d.d.d.', '..........', 'd.d.d..dd.', '..........', 'ddd.d.d.d.', '..........', 'd..dd.d.dd'];
  stamp(c, x0 + 1, top + 2, rows, { d: 'stone.1' });
  stamp(c, x0 - 1, bot + 1, ['abbbbbbbbbbbc'], { a: 'stone.2', b: 'stone.1', c: 'stone.0' });
  outline(c);
}

function rubble(c: PixelCanvas, v: number, steps: Ink[]): void {
  const R = rng(`rub-${v}`);
  const n = v ? 4 : 3;
  for (let k = 0; k < n; k++) {
    const x = R.int(1, c.w - 6), y = R.int(3, c.h - 5), s = R.int(3, 5);
    const m = poly(c.w, c.h, [[x, y + s - 1], [x + 1, y], [x + s, y + 0.5], [x + s + 1, y + s - 1]]);
    rockBody(c, m, steps, { topShare: 0.55 });
  }
  outline(c);
}

function stalactiteShadow(c: PixelCanvas, v: number): void {
  // the dark pool cast by ceiling dripstone onto the floor, with the wet drip spot it leaves
  const blobs = v === 0 ? [[8, 6, 6, 3], [14, 7, 3, 2]] : [[9, 5, 7, 3.2], [4, 7, 3, 2], [15, 4, 2.5, 1.6]];
  for (const [x, y, rx, ry] of blobs) softBlob(c, x, y, rx, ry, () => 'ink.0', (d) => 85 * (1 - d * d));
  c.set(v ? 9 : 8, v ? 5 : 6, 'slate.2'); c.set(v ? 10 : 9, v ? 5 : 6, 'slate.3');
}

function puddle(c: PixelCanvas): void {
  softBlob(c, 10, 4, 9, 3.2, (d) => (d < 0.6 ? 'moss.0' : 'slate.1'), (d) => 200 * (1 - d * d * d));
  c.set(6, 3, 'mist.2'); c.set(7, 3, 'mist.1'); c.set(13, 5, 'slate.3');
}

function emberRoots(c: PixelCanvas): void {
  // root-cords of the mountain breaking through the basalt floor, glowing like coals
  const pts: Array<[number, number]> = [[1, 8], [5, 6], [9, 7], [13, 5], [17, 6], [21, 4]];
  for (let i = 0; i + 1 < pts.length; i++) {
    c.line(pts[i][0], pts[i][1] + 1, pts[i + 1][0], pts[i + 1][1] + 1, 'ink.1');
    c.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 'ember.1');
  }
  c.line(9, 7, 11, 10, 'ember.0'); c.set(13, 5, 'ember.3'); c.set(5, 6, 'ember.2');
  stamp(c, 2, 9, ['k.....kk'], { k: 'ink.1' });
}

const DT = { layer: 'detail' } as const;

export default [
  sprite({ id: 'decor.depths.stalagmite.s', w: 8, h: 12, meta: { shadow: 'blob' }, draw: (c) => stalagmite(c, 5, 8, LIME) }),
  sprite({ id: 'decor.depths.stalagmite.m', w: 12, h: 20, meta: { shadow: 'blob' }, draw: (c) => stalagmite(c, 8, 16, LIME) }),
  sprite({ id: 'decor.depths.stalagmite.l', w: 16, h: 30, meta: { shadow: 'cast' }, draw: (c) => stalagmite(c, 12, 26, LIME) }),
  sprite({ id: 'decor.depths.stalagmite_earth.s', w: 8, h: 12, meta: { shadow: 'blob' }, draw: (c) => earthStalagmite(c, 6, 8) }),
  sprite({ id: 'decor.depths.stalagmite_earth.m', w: 12, h: 20, meta: { shadow: 'blob' }, draw: (c) => earthStalagmite(c, 9, 15) }),
  sprite({ id: 'decor.depths.stalactite_shadow.a', w: 18, h: 10, meta: DT, draw: (c) => stalactiteShadow(c, 0) }),
  sprite({ id: 'decor.depths.stalactite_shadow.b', w: 18, h: 10, meta: DT, draw: (c) => stalactiteShadow(c, 1) }),
  sprite({ id: 'decor.depths.root_tangle', w: 19, h: 16, meta: DT, draw: rootTangle }),
  sprite({ id: 'decor.depths.jar_broken.a', w: 18, h: 13, draw: (c) => jarBroken(c, 0) }),
  sprite({ id: 'decor.depths.jar_broken.b', w: 16, h: 13, draw: (c) => jarBroken(c, 1) }),
  sprite({ id: 'decor.depths.old_tools', w: 16, h: 19, draw: oldTools }),
  sprite({ id: 'decor.depths.tally_cords', w: 16, h: 16, meta: { wall: true }, draw: tallyCords }),
  sprite({ id: 'decor.depths.mushrooms_bone.a', w: 16, h: 13, draw: (c) => mushrooms(c, 0) }),
  sprite({ id: 'decor.depths.mushrooms_bone.b', w: 16, h: 12, draw: (c) => mushrooms(c, 1) }),
  sprite({ id: 'decor.depths.glowmoss_patch.a', w: 16, h: 9, meta: DT, draw: (c) => glowmossPatch(c, 0) }),
  sprite({ id: 'decor.depths.glowmoss_patch.b', w: 12, h: 7, meta: DT, draw: (c) => glowmossPatch(c, 1) }),
  sprite({ id: 'decor.depths.crystal_shards.a', w: 16, h: 14, draw: (c) => crystalShards(c, 0, 'snow.2', 'mist.2', 'plum.3', 'moonsteel.3') }),
  sprite({ id: 'decor.depths.crystal_shards.b', w: 14, h: 14, draw: (c) => crystalShards(c, 1, 'plum.4', 'plum.3', 'plum.1', 'spirit.2') }),
  sprite({ id: 'decor.depths.basalt_column', w: 16, h: 30, meta: { shadow: 'cast' }, draw: basaltColumn }),
  sprite({ id: 'decor.depths.carved_pillar', w: 16, h: 40, meta: { shadow: 'cast' }, draw: carvedPillar }),
  sprite({ id: 'decor.depths.fallen_lantern', w: 18, h: 13, draw: fallenLantern }),
  sprite({ id: 'decor.depths.inscription_slab.a', w: 16, h: 22, meta: { shadow: 'blob' }, draw: (c) => inscriptionSlab(c, 0) }),
  sprite({ id: 'decor.depths.inscription_slab.b', w: 16, h: 22, meta: { shadow: 'blob' }, draw: (c) => inscriptionSlab(c, 1) }),
  sprite({ id: 'decor.depths.rubble.a', w: 16, h: 10, draw: (c) => rubble(c, 0, ['stone.0', 'stone.1', 'stone.2', 'stone.3', 'stone.4']) }),
  sprite({ id: 'decor.depths.rubble.b', w: 16, h: 10, draw: (c) => rubble(c, 1, ['ink.1', 'stone.0', 'stone.1', 'stone.2', 'stone.3']) }),
  sprite({ id: 'decor.depths.puddle', w: 20, h: 8, meta: DT, draw: puddle }),
  sprite({ id: 'decor.depths.ember_roots', w: 23, h: 11, meta: DT, draw: emberRoots }),
] satisfies SpriteSource[];

