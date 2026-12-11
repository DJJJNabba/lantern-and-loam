/**
 * Outdoor resource nodes (src/content/objects/wild_nodes.ts): `obj.<nodeId>`, frames = `variants` (0..n-1).
 * Rocks are ¾ blocks (lit top face over a darker south face); brush/brambles/reeds use seasonal ramps
 * (`leaf`, `moss`, `bamboo`) so the season rows recolour them; extra `@season` sheets keep the same frame count.
 */
import type { SpriteSource } from '@/core/art';
import { Mask, PixelCanvas, hash3, leafCluster, leafShape, outline, rng, shadeBlob, sheet, sprite } from '@/art/kit';
import { BARK, barkInks, limb, snowOnTops, rampMask, trunk } from './parts';
import { bambooClump } from './bamboo';

// ---------------------------------------------------------------------------------------------- rocks

/**
 * A rock in ¾ view from a polygon silhouette: lit top face (left brighter), darker south face, a lit lip where they
 * meet, a facet crack. Returns the mask and the per-column top row.
 */
export function rock(c: PixelCanvas, pts: [number, number][], o: { ramp?: string; face?: number; crack?: number; seed?: number } = {}): { m: Mask; top: number[] } {
  const ramp = o.ramp ?? 'stone';
  const m = new Mask(c.w, c.h).addPolygon(pts);
  const b = m.bounds()!;
  const top: number[] = [], bot: number[] = [];
  for (let x = 0; x < c.w; x++) {
    let y = 0; while (y < c.h && !m.has(x, y)) y++; top[x] = y;
    let z = c.h - 1; while (z >= 0 && !m.has(x, z)) z--; bot[x] = z;
  }
  const face = (x: number): number => top[x] + Math.max(1, Math.floor((bot[x] - top[x] + 1) * (o.face ?? 0.5)));
  m.each((x, y) => {
    const u = (x - b.x) / b.w;
    let s = y < face(x) ? (u < 0.4 ? 4 : u < 0.78 ? 3 : 2) : (u < 0.22 ? 2 : u < 0.8 ? 1 : 0);
    if (y >= bot[x]) s = Math.max(0, s - 1);
    if (y < face(x) && hash3(x, y, o.seed ?? 1) < 0.06) s = Math.max(1, s - 1); // pitting
    c.set(x, y, `${ramp}.${s}`);
  });
  for (let x = b.x + 1; x < b.x + b.w - 1; x++) { const y = face(x) - 1; if (m.has(x, y) && y > top[x]) c.set(x, y, (x - b.x) / b.w < 0.45 ? `${ramp}.5` : `${ramp}.4`); }
  if (o.crack !== undefined) {
    const x = Math.round(b.x + b.w * o.crack);
    for (let y = face(x); y < bot[x]; y++) c.set(x + (y % 3 === 2 ? 1 : 0), y, `${ramp}.0`);
  }
  return { m, top };
}

function mossCap(c: PixelCanvas, m: Mask, top: number[], depth: number, seed: number): void {
  const b = m.bounds()!;
  m.each((x, y) => {
    const d = y - top[x];
    const dep = depth + Math.floor(hash3(x, 0, seed) * 2) - (x < b.x + 2 || x > b.x + b.w - 3 ? 1 : 0);
    const lit = (x - b.x) / b.w < 0.55;
    if (d < dep) c.set(x, y, d === 0 ? (lit ? 'moss.5' : 'moss.4') : d === dep - 1 ? 'moss.2' : lit ? 'moss.4' : 'moss.3');
  });
}

const P = (list: number[]): [number, number][] => { const o: [number, number][] = []; for (let i = 0; i < list.length; i += 2) o.push([list[i], list[i + 1]]); return o; };

const rockSmall = (c: PixelCanvas, v: number): void => {
  const sets = [
    [[2, 11, 2, 8, 4, 6, 8, 6, 9, 9, 8, 11], [9, 11, 9, 8, 11, 7, 14, 8, 14, 11]],
    [[3, 11, 3, 7, 6, 5, 10, 5, 12, 8, 12, 11], [11, 11, 12, 9, 14, 9, 15, 11]],
    [[1, 11, 2, 9, 4, 8, 6, 9, 6, 11], [6, 11, 6, 7, 9, 5, 12, 6, 13, 9, 12, 11], [12, 11, 13, 10, 15, 10, 15, 11]],
  ];
  sets[v].forEach((pts, i) => rock(c, P(pts), { seed: v * 10 + i, face: 0.45 }));
  outline(c, {});
};
const rockLarge = (c: PixelCanvas, v: number): void => {
  rock(c, P(v === 0 ? [1, 13, 1, 8, 4, 4, 9, 2, 13, 3, 15, 7, 15, 13] : [1, 13, 2, 7, 6, 4, 11, 4, 15, 8, 15, 12, 13, 13]), { crack: v ? 0.62 : 0.4, seed: v });
  outline(c, {});
};
const rockMossy = (c: PixelCanvas, v: number): void => {
  const { m, top } = rock(c, P(v === 0 ? [1, 14, 1, 9, 4, 5, 10, 3, 14, 4, 17, 8, 17, 14] : [1, 14, 2, 8, 7, 5, 12, 5, 17, 9, 16, 14]), { crack: 0.6, seed: 5 + v });
  mossCap(c, m, top, 3, v);
  outline(c, {});
};
const boulder = (c: PixelCanvas): void => {
  // two big blocks fused: the terrace-builders' leftovers, mossy in the seams
  const a = rock(c, P([2, 27, 1, 16, 5, 8, 12, 4, 20, 4, 24, 9, 24, 27]), { crack: 0.55, face: 0.42, seed: 3 });
  const b2 = rock(c, P([18, 27, 18, 15, 22, 11, 27, 11, 31, 16, 31, 27]), { crack: 0.5, face: 0.4, seed: 4 });
  mossCap(c, a.m, a.top, 2, 1);
  for (let y = 16; y < 26; y++) if (y % 4 !== 0) c.set(18, y, 'moss.1');
  void b2;
  outline(c, {});
};
const clayDeposit = (c: PixelCanvas, v: number): void => {
  const R = rng(`clay${v}`);
  // low bank of wet clay lumps on a dark earth bed
  for (let x = 1; x < 15; x++) { c.set(x, 11, 'earth.1'); c.set(x, 10, x < 8 ? 'earth.2' : 'earth.1'); }
  const lumps: [number, number, number, number][] = v === 0 ? [[5, 8, 4, 3], [11, 8, 3.5, 2.6], [8, 6, 3, 2.4]] : [[4, 8, 3.5, 2.8], [9, 7, 4.5, 3.5], [13, 9, 2.5, 2]];
  for (const [x, y, rx, ry] of lumps) shadeBlob(c, Mask.ellipse(c.w, c.h, x, y, rx, ry), { ramp: 'clay', ambient: 0.3 });
  for (let i = 0; i < 3; i++) { const x = R.int(3, 12), y = R.int(5, 8); if (c.get(x, y)) c.set(x, y, 'clay.0'); }
  c.set(lumps[1][0] - 1, lumps[1][1] - 1, 'paper.3'); // wet sheen
  outline(c, {});
};

// ---------------------------------------------------------------------------------------------- wood

const twig = (c: PixelCanvas, v: number): void => {
  const R = rng(`twig${v}`);
  const [x0, y0, x1, y1] = [[2, 7, 14, 4], [2, 4, 14, 8], [3, 8, 13, 5]][v];
  limb(c, x0, y0, x1, y1, 1.3, 0.7, BARK.brown);
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  limb(c, mx, my, mx + 2, my + (v === 1 ? -3 : 3), 0.8, 0.5, BARK.brown);
  if (v !== 2) for (let i = 0; i < 2; i++) leafShape(c, x1 - 2 * i, y1, x1 - 2 * i + R.range(-2, 2), y1 - 3, 2.4, { ramp: 'leaf', steps: [1, 2, 3, 4], vein: false });
  outline(c, {});
};

function oldStump(c: PixelCanvas, v: number, charred: boolean): void {
  const cx = c.w / 2, H = c.h, w = 11;
  const bark = charred ? { ramp: 'stone', from: 0, to: 2, style: 'furrow' as const } : BARK.brown;
  const top = H - 10;
  trunk(c, cx, top, H, w, w - 2, bark, 0, 9 + v);
  const inks = barkInks(bark);
  if (v === 1 || charred) {
    // ragged, snapped top
    const jag = [0, -3, -1, -5, -2, -1, -4, -2, 0];
    jag.forEach((d, i) => { for (let y = top + d; y < top; y++) c.set(Math.round(cx - 4 + i), y, inks[i < 4 ? 2 : 1]); });
    for (let x = Math.round(cx - 4); x <= cx + 4; x++) c.set(x, top, charred ? 'ink.1' : 'wood.3');
  } else {
    // old cut face, greyed, with moss cushion
    for (let x = Math.round(cx - w / 2); x < cx + w / 2; x++) { c.set(x, top, x < cx ? 'wood.4' : 'wood.3'); c.set(x, top + 1, 'wood.2'); }
    for (let x = Math.round(cx - w / 2) + 1; x < cx; x++) { c.set(x, top - 1, 'moss.4'); c.set(x, top, x < cx - 2 ? 'moss.5' : 'moss.3'); }
  }
  if (charred) {
    // cracked char with a few pale ash flecks
    for (let y = top + 2; y < H - 1; y += 3) c.set(Math.round(cx + (y % 2 ? -2 : 1)), y, 'stone.3');
    c.set(Math.round(cx - 1), top - 2, 'stone.4');
  } else {
    // a moss sock at the root on the shaded side
    for (let x = Math.round(cx + 1); x < cx + w / 2 + 1; x++) c.set(x, H - 2, 'moss.2');
  }
  outline(c, {});
}

function mossyLog(c: PixelCanvas, v: number, autumn: boolean, winter: boolean): void {
  const W = c.w, H = c.h, r = 5.5, cy = H - 2 - r;
  const inks = barkInks(BARK.brown);
  for (let x = 4; x < W - 2; x++)
    for (let y = Math.ceil(cy - r); y <= Math.floor(cy + r); y++) {
      const t = (y + 0.5 - cy) / r;
      let s = Math.round((0.75 - t * 0.6) * 3);
      if ((x + Math.floor(y * 1.3)) % 6 === 0 && t > -0.5) s = Math.max(0, s - 1);
      c.set(x, y, inks[Math.max(0, Math.min(3, s))]);
    }
  // cut end with rings, a hollow on variant 1
  const m = Mask.ellipse(W, H, 4.5, cy, 3, r);
  m.each((x, y) => { const d = Math.hypot((x + 0.5 - 4.5) / 3, (y + 0.5 - cy) / r); c.set(x, y, d > 0.8 ? 'wood.1' : v === 1 && d < 0.55 ? 'wood.0' : d > 0.5 ? 'wood.4' : 'wood.3'); });
  // moss blanket along the top
  for (let x = 6; x < W - 3; x++) {
    const dep = 2 + Math.floor(hash3(x, 0, v) * 2) + (x > 10 && x < 22 ? 1 : 0);
    const y0 = Math.ceil(cy - r);
    for (let d = 0; d < dep; d++) c.set(x, y0 + d, winter && d === 0 ? (x < W / 2 ? 'snow.3' : 'snow.2') : d === 0 ? (x < W * 0.5 ? 'moss.5' : 'moss.4') : d === dep - 1 ? 'moss.2' : 'moss.3');
    if (hash3(x, 3, v) < 0.25) c.set(x, y0 + dep, 'moss.2');
  }
  // a snapped branch stub
  limb(c, W - 10, cy - r + 1, W - 7, cy - r - 3, 1.2, 0.8, BARK.brown);
  if (autumn) {
    // russet boletes at the foot
    for (const [x, s] of [[12, 1], [16, 0], [23, 1]] as const) {
      const y = H - 3 - s;
      c.set(x, y + 1, 'paper.3'); c.set(x, y + 2, 'paper.2');
      c.set(x - 1, y, 'clay.2'); c.set(x, y, 'clay.3'); c.set(x + 1, y, 'clay.1'); c.set(x, y - 1, 'clay.3'); c.set(x - 1, y - 1, 'clay.3');
    }
  }
  outline(c, {});
}

// ---------------------------------------------------------------------------------------------- brush

/** Weed clumps (leaf ramp: the winter row turns them to dry browns). */
const weeds = (c: PixelCanvas, v: number): void => {
  const R = rng(`weeds${v}`);
  const H = c.h, cx = c.w / 2;
  if (v === 0 || v === 2) {
    // tufty blades
    const n = v === 0 ? 7 : 9;
    for (let i = 0; i < n; i++) {
      const x = cx + (i - n / 2) * 1.4 + R.range(-0.5, 0.5), h = R.range(6, v === 2 ? 12 : 10), lean = (x - cx) * 0.5 + R.range(-1, 1);
      c.line(Math.round(x), H - 1, Math.round(x + lean), Math.round(H - 1 - h), i % 3 === 0 ? 'leaf.4' : i % 3 === 1 ? 'leaf.3' : 'leaf.2');
    }
    if (v === 2) for (const [x, y] of [[cx - 3, H - 11], [cx + 2, H - 12]]) { c.set(x, y, 'straw.4'); c.set(x + 1, y, 'straw.3'); c.set(x, y - 1, 'straw.3'); } // seed heads
  } else {
    // broad-leaved rosette (v1) or a leggy stalk with notched leaves (v3)
    const leaves = v === 1 ? [[-6, -2], [6, -2], [-4, -6], [4, -6], [0, -8]] : [[-5, -4], [5, -5], [-4, -9], [4, -10], [0, -12]];
    if (v === 3) c.line(Math.round(cx), H - 1, Math.round(cx), H - 11, 'leaf.2');
    for (const [dx, dy] of leaves) leafShape(c, cx, H - 2 + (v === 3 ? dy * 0.4 : 0), cx + dx, H - 2 + dy, v === 1 ? 4 : 3, { ramp: 'leaf', steps: [1, 2, 3, 4] });
    if (v === 3) { c.set(Math.round(cx), H - 13, 'straw.4'); c.set(Math.round(cx) - 1, H - 13, 'straw.3'); }
  }
  outline(c, {});
};

/** Thick brush: a twiggy little thicket of leaf clumps. */
const brush = (c: PixelCanvas, v: number): void => {
  const R = rng(`brush${v}`);
  const W = c.w, H = c.h, cx = W / 2;
  for (let i = 0; i < 5; i++) c.line(Math.round(cx), H - 1, Math.round(cx + (i - 2) * 3 + R.range(-1, 1)), Math.round(H - 9 - R.range(0, 4)), 'wood.1');
  const clumps: [number, number, number][] = [[cx - 4, H - 8, 4], [cx + 4, H - 8, 4], [cx, H - 11, 4.5], [cx - 5, H - 4, 3.4], [cx + 5, H - 4, 3.4], [cx, H - 5, 3.6]];
  clumps.forEach(([x, y, r], i) => { if (v === 2 && i === 1) return; leafCluster(c, x + R.range(-1, 1), y, r, { ramp: 'leaf', level: x < cx ? 0.62 : 0.4, seed: v * 13 + i }); });
  // twig tips poking out
  for (const [x, y] of [[cx - 7, H - 12], [cx + 7, H - 13], [cx + 1, H - 15]]) if (R.chance(0.7)) c.line(Math.round(x), Math.round(y), Math.round(x + (x < cx ? 1 : -1) * 2), Math.round(y + 3), 'wood.2');
  outline(c, {});
};

type Season = 'base' | 'summer' | 'autumn' | 'winter';
/** Bramble thicket: arching thorny canes with leaves; summer berries, autumn/winter hips, winter bare + snow. */
export function bramble(c: PixelCanvas, v: number, s: Season): void {
  const R = rng(`bramble${v}`);
  const W = c.w, H = c.h;
  const canes: [number, number, number, number][] = v === 0
    ? [[6, 3, 20, 11], [9, 2, 2, 10], [14, 4, 22, 14], [12, 1, 4, 16]]
    : [[5, 4, 21, 12], [10, 3, 3, 12], [16, 6, 23, 15], [12, 2, 7, 15]];
  const caneMask = new Mask(W, H);
  const cane = (x0: number, h: number, x1: number, y1: number): void => {
    // an arching cane from the ground (x0) up to height ~ H-h*4 then down to (x1, H-y1/...)
    const peakX = (x0 + x1) / 2, peakY = H - 14 - h;
    for (let t = 0; t <= 1.001; t += 0.04) {
      const x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * peakX + t * t * x1;
      const y = (1 - t) * (1 - t) * (H - 1) + 2 * (1 - t) * t * peakY + t * t * (H - 18 + y1);
      c.set(Math.round(x), Math.round(y), s === 'winter' ? (t < 0.5 ? 'plum.1' : 'wood.1') : t < 0.5 ? 'plum.2' : 'plum.1');
      caneMask.set(Math.round(x), Math.round(y));
      if (s === 'winter' && t < 0.45) { c.set(Math.round(x) + 1, Math.round(y), 'plum.0'); caneMask.set(Math.round(x) + 1, Math.round(y)); } // woody base
      if (Math.round(t * 25) % 4 === 0) c.set(Math.round(x), Math.round(y) - 1, s === 'winter' ? 'clay.2' : 'vermilion.1'); // thorns
    }
  };
  for (const [x0, h, x1, y1] of canes) cane(x0, h, x1, y1);
  if (s === 'winter') {
    // winter (fix-polish): a dense dormant tangle, not four bare legs — extra low canes criss-crossing, a few dead
    // leaves still clinging, a snow cap along the top and a drift at the foot
    const more: [number, number, number, number][] = v === 0 ? [[3, 0, 15, 15], [19, 1, 8, 13], [8, -2, 23, 17], [16, -1, 1, 15]] : [[2, 1, 14, 14], [20, 0, 9, 12], [7, -1, 22, 16], [15, -2, 2, 16]];
    for (const [x0, h, x1, y1] of more) cane(x0, h, x1, y1);
    for (const [x, y] of [[8, H - 9], [15, H - 11], [11, H - 6], [18, H - 6]]) if (R.chance(0.8)) { c.set(x, y, 'clay.1'); c.set(x + 1, y, 'earth.2'); c.set(x, y + 1, 'earth.1'); }
  }
  if (s !== 'winter') {
    const pts = [[6, H - 7], [12, H - 10], [18, H - 8], [9, H - 13], [16, H - 13], [4, H - 3], [20, H - 4], [12, H - 5]];
    pts.forEach(([x, y], i) => leafCluster(c, x + R.range(-1, 1), y, 3.2, { ramp: 'leaf', level: x < W / 2 ? 0.6 : 0.4, seed: v * 7 + i }));
  }
  outline(c, {});
  const fruit = s === 'summer' ? ['plum.3', 'plum.2', 'plum.1'] : s === 'autumn' || s === 'winter' ? ['vermilion.3', 'vermilion.2', 'vermilion.1'] : null;
  if (s === 'base') for (const [x, y] of [[7, H - 12], [15, H - 14], [19, H - 9]]) { c.set(x, y, 'blossom.5'); c.set(x + 1, y, 'blossom.4'); c.set(x, y + 1, 'blossom.4'); } // spring flowers
  const spots = s === 'summer' ? [[6, H - 11], [11, H - 14], [17, H - 12], [20, H - 7], [9, H - 6], [14, H - 9]] : [[7, H - 12], [16, H - 13], [19, H - 7]];
  if (fruit) for (const [x, y] of spots) {
    c.set(x, y, fruit[0]); c.set(x + 1, y, fruit[1]); c.set(x, y + 1, fruit[1]); c.set(x + 1, y + 1, fruit[2]);
  }
  if (s === 'winter') {
    // a soft cap: snow only on the top-most pixels of each column (thin canes everywhere else stay dark)
    for (let x = 1; x < W - 1; x++) {
      let top = -1;
      for (let y = 0; y < H - 2; y++) if (c.get(x, y)) { top = y; break; }
      if (top < 0) continue;
      c.set(x, top, 'snow.3');
      if (top + 1 < H - 3 && R.chance(0.55)) c.set(x, top + 1, 'snow.2');
      if (top > 0 && R.chance(0.35)) c.set(x, top - 1, 'snow.2');
    }
    for (let x = 3; x < W - 3; x++) if (!c.get(x, H - 1) && R.chance(0.7)) c.set(x, H - 1, x % 3 ? 'snow.2' : 'snow.1');
  }
}

/** Reed bed: tall blades and plumed heads at the water's edge (bamboo ramp: gold in autumn, grey in winter). */
const reeds = (c: PixelCanvas, v: number, winter = false): void => {
  const R = rng(`reeds${v}`);
  const W = c.w, H = c.h, n = v ? 9 : 8;
  const heads: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const x = 2 + (i / (n - 1)) * (W - 5) + R.range(-0.6, 0.6), h = R.range(14, H - 4), lean = R.range(-3, 3);
    const tx = Math.round(x + lean), ty = Math.round(H - 1 - h);
    c.line(Math.round(x), H - 1, tx, ty, i % 2 ? 'bamboo.2' : 'bamboo.3');
    if (i % 3 !== 1) heads.push([tx, ty]);
    else c.line(Math.round(x), H - 4, Math.round(x + (lean > 0 ? 4 : -4)), Math.round(H - 4 - h * 0.6), 'bamboo.1'); // a bent leaf
  }
  for (const [x, y] of heads) { c.set(x, y - 1, 'earth.4'); c.set(x, y, 'earth.3'); c.set(x, y + 1, 'earth.3'); c.set(x, y + 2, 'earth.2'); c.set(x + 1, y, 'earth.2'); }
  outline(c, {});
  if (winter) for (const [x, y] of heads) c.set(x, y - 2, 'snow.3');
};

// ---------------------------------------------------------------------------------------------- definitions

const node = (id: string, w: number, h: number, frames: number, draw: (c: PixelCanvas, v: number) => void, meta: Record<string, unknown> = {}): SpriteSource =>
  sheet({ id: `obj.node.${id}`, w, h, frames, meta: { variants: frames, ...meta }, draw });

export default [
  node('rock_small', 16, 12, 3, rockSmall, { shadow: 'blob' }),
  node('rock_large', 16, 14, 2, rockLarge, { shadow: 'blob' }),
  node('rock_mossy', 18, 15, 2, rockMossy, { shadow: 'blob', seasonal: true }),
  sprite({ id: 'obj.node.boulder', w: 32, h: 28, meta: { shadow: 'cast' }, draw: boulder }),
  node('clay_deposit', 16, 12, 2, clayDeposit, { shadow: 'none' }),
  node('twig', 16, 10, 3, twig, { shadow: 'none', seasonal: true }),
  node('stump', 16, 18, 2, (c, v) => oldStump(c, v, false), { shadow: 'blob', seasonal: true }),
  node('log', 32, 18, 2, (c, v) => mossyLog(c, v, false, false), { shadow: 'blob', seasonal: true }),
  node('log@autumn', 32, 18, 2, (c, v) => mossyLog(c, v, true, false), { shadow: 'blob', seasonal: true }),
  node('log@winter', 32, 18, 2, (c, v) => mossyLog(c, v, false, true), { shadow: 'blob', seasonal: true }),
  sprite({ id: 'obj.node.charred_stump', w: 16, h: 18, meta: { shadow: 'blob' }, draw: (c) => oldStump(c, 1, true) }),
  node('bamboo_stand', 24, 44, 2, (c, v) => { bambooClump(c, v ? 4 : 3, 0.85, `stand${v}`); outline(c, {}); }, { shadow: 'cast', sway: 1.5, seasonal: true }),
  node('bamboo_stand@winter', 24, 44, 2, (c, v) => { bambooClump(c, v ? 4 : 3, 0.85, `stand${v}`); outline(c, {}); snowOnTops(c, rampMask(c, ['bamboo']), { density: 0.6 }); }, { shadow: 'cast', sway: 1.5, seasonal: true }),
  node('weeds', 16, 14, 4, weeds, { shadow: 'none', sway: 1, seasonal: true }),
  node('brush', 18, 17, 3, brush, { shadow: 'blob', sway: 1, seasonal: true }),
  ...(['base', 'summer', 'autumn', 'winter'] as const).map((s) => node(s === 'base' ? 'bramble' : `bramble@${s}`, 24, 22, 2, (c, v) => bramble(c, v, s), { shadow: 'blob', sway: 0.5, seasonal: true })),
  node('reed_bed', 18, 28, 2, (c, v) => reeds(c, v), { shadow: 'none', sway: 2, seasonal: true }),
  node('reed_bed@winter', 18, 28, 2, (c, v) => reeds(c, v, true), { shadow: 'none', sway: 2, seasonal: true }),
] satisfies SpriteSource[];


