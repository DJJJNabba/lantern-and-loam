/**
 * Wild decorative shrubs (no ObjectDef: map makers place them as decor) and the forage objects.
 *   decor.shrub.round [2]       24x20  leaf ramp (seasonal), @winter bare twigs + snow
 *   decor.shrub.flowering [2]   24x22  summer: pale blue flower heads; @spring pink; @autumn red berries; @winter bare
 *   decor.shrub.berry [2]       24x22  low berry bramble (same art as obj.node.bramble, + @summer/@autumn/@winter)
 *   decor.fern [2]              18x14  moss ramp fronds (seasonal: olive in autumn, blue-grey in winter)
 *   decor.bamboo_shoots         16x14  pointed shoots and one young cane
 *   obj.forage.pickup           16x8   small leaf rosette under the item icon (the game draws the icon on top)
 *   obj.forage.dig_spot [2]     16x10  wriggling soil mound (+ @winter snow); seasonal
 *   obj.forage.glow [4]         16x16  emissive mote ring, anim idle (4 fps) around the item icon
 */
import type { SpriteSource } from '@/core/art';
import { Mask, PixelCanvas, canopy, leafCluster, outline, rng, sheet } from '@/art/kit';
import { BARK, bareCrown, snowOnTops, sprinkle } from './parts';
import { bramble } from './nodes.art';

type V = 'base' | 'spring' | 'summer' | 'autumn' | 'winter';

function shrubShape(W: number, H: number, v: number): Mask {
  return new Mask(W, H).addEllipse(W / 2, H - 8, W / 2 - 1.5, 7).addEllipse(W / 2 - 4 + v, H - 12, 7, 6).addEllipse(W / 2 + 5 - v, H - 11, 6, 6);
}

function shrub(c: PixelCanvas, v: number, s: V, flowering: boolean): void {
  const W = c.w, H = c.h;
  const shape = shrubShape(W, H, v);
  if (s === 'winter') {
    const thick = bareCrown(c, {
      bark: BARK.brown, seed: `shrub${v}`, depth: 3, spread: 0.8, shrink: 0.7, bounds: shape,
      roots: [[W / 2, H - 1, -Math.PI / 2 - 0.7, 6, 0.9], [W / 2, H - 1, -Math.PI / 2 + 0.7, 6, 0.9], [W / 2, H - 1, -Math.PI / 2, 7, 0.9]],
    });
    outline(c, { mask: thick.grow(1) });
    snowOnTops(c, thick, { above: true, density: 0.5 });
    if (flowering) for (const [x, y] of [[6, H - 10], [W - 7, H - 12], [W / 2, H - 15]]) { c.set(x, y, 'vermilion.3'); c.set(x + 1, y, 'vermilion.2'); }
    return;
  }
  c.paintMask(shape.shrink(1), 'leaf.0');
  const all = canopy(c, shape, { ramp: 'leaf', clump: 3.6, spacing: 1.0, seed: 20 + v });
  for (let x = 0; x < W; x++) { if (c.get(x, H - 2)) c.set(x, H - 2, 'leaf.1'); if (c.get(x, H - 1)) c.set(x, H - 1, 'leaf.0'); }
  outline(c, {});
  if (!flowering) return;
  const inks: Record<string, [string, string, string]> = {
    spring: ['blossom.5', 'blossom.4', 'blossom.2'], base: ['sky.3', 'sky.2', 'indigo.4'], summer: ['sky.3', 'sky.2', 'indigo.4'], autumn: ['vermilion.4', 'vermilion.3', 'vermilion.1'],
  };
  sprinkle(c, all.shrink(1), s === 'autumn' ? 7 : 10, [...inks[s], inks[s][0]], { seed: `fl${v}${s}`, size: s === 'autumn' ? 2 : 3 });
}

function fern(c: PixelCanvas, v: number, winter: boolean): void {
  const W = c.w, H = c.h, cx = W / 2;
  const R = rng(`fern${v}`);
  const fronds = v ? [-2.2, -1.4, -0.5, 0.4, 1.3, 2.1] : [-2, -1.1, -0.2, 0.8, 1.8];
  for (const a of fronds) {
    // an arching frond: midrib plus alternating leaflets, tip curling down
    const len = R.range(10, 13);
    let px = cx, py = H - 1;
    for (let t = 1; t <= len; t++) {
      const k = t / len;
      const x = cx + Math.sin(a * 0.62) * t * 0.85, y = H - 1 - Math.cos(a * 0.62) * t * 1.1 + k * k * k * 6;
      c.line(Math.round(px), Math.round(py), Math.round(x), Math.round(y), 'moss.2');
      if (t > 1 && t < len) {
        const side = t % 2 ? 1 : -1, lit = side < 0 || a < 0;
        c.set(Math.round(x) + side, Math.round(y) - (a * side > 0 ? 0 : 1), lit ? 'moss.4' : 'moss.3');
        if (t < len - 2) c.set(Math.round(x) + side * 2, Math.round(y) - (a * side > 0 ? 0 : 1) + 1, lit ? 'moss.3' : 'moss.2');
      }
      px = x; py = y;
    }
  }
  outline(c, {});
  if (winter) snowOnTops(c, c.mask(), { density: 0.4, minDepth: 1 });
}

function shoots(c: PixelCanvas): void {
  const H = c.h;
  const shoot = (x: number, h: number): void => {
    for (let j = 0; j < h; j++) {
      const hw = Math.floor(((h - j) / h) * 2.2);
      for (let i = -hw; i <= hw; i++) c.set(x + i, H - 1 - j, i < 0 ? 'straw.2' : i === 0 ? (j % 3 === 0 ? 'earth.2' : 'straw.1') : 'earth.2');
    }
    c.set(x, H - 1 - h, 'bamboo.3');
  };
  shoot(4, 6); shoot(9, 9); shoot(13, 4);
  for (let y = H - 13; y < H; y++) c.set(11, y, (H - y) % 5 === 0 ? 'bamboo.1' : 'bamboo.3');
  c.set(12, H - 13, 'bamboo.4'); c.set(13, H - 14, 'bamboo.3'); c.set(10, H - 12, 'bamboo.2');
  for (let x = 2; x < 15; x += 2) c.set(x, H - 1, 'earth.1');
  outline(c, {});
}

// ---------------------------------------------------------------------------------------------- forage

function rosette(c: PixelCanvas): void {
  // a flat whorl of leaves pressed to the ground: marks the spot without competing with the item icon
  const cx = 8, cy = 5;
  for (const [dx, dy] of [[-5, 0], [5, 0], [-3, 2], [3, 2], [0, 2], [-3, -1], [3, -1]]) {
    leafCluster(c, cx + dx, cy + dy, 1.8, { ramp: 'leaf', level: dx < 0 ? 0.35 : 0.2, seed: dx * 3 + dy, notch: false });
  }
  for (let x = 4; x < 13; x++) if (c.get(x, 7)) c.set(x, 7, 'leaf.0');
}

function digSpot(c: PixelCanvas, v: number, winter: boolean): void {
  const W = c.w, H = c.h;
  const m = new Mask(W, H).addEllipse(W / 2, H - 4, 6, 3);
  m.each((x, y) => {
    const t = y - (H - 7);
    c.set(x, y, t <= 0 ? (x < W / 2 ? 'earth.4' : 'earth.3') : t <= 2 ? (x < W / 2 ? 'earth.3' : 'earth.2') : 'earth.1');
  });
  // loosened clods and cracks
  for (const [x, y] of [[5, H - 6], [10, H - 5], [7, H - 3]]) c.set(x, y, 'earth.1');
  c.set(4, H - 7, 'earth.5'); c.set(11, H - 6, 'earth.4');
  // something wriggling: a worm loop poking out
  const worm: [number, number][] = v ? [[8, H - 8], [8, H - 9], [9, H - 9], [9, H - 8]] : [[6, H - 7], [6, H - 8], [7, H - 9], [8, H - 8]];
  worm.forEach(([x, y], i) => c.set(x, y, i % 2 ? 'blossom.2' : 'blossom.3'));
  if (winter) {
    // snow all round, the soil showing through where it was disturbed
    m.each((x, y) => { if (y < H - 5 && (x < 6 || x > 10)) c.set(x, y, x < W / 2 ? 'snow.3' : 'snow.2'); });
  }
  outline(c, {});
}

function glow(c: PixelCanvas, f: number): void {
  const cx = 8, cy = 9;
  // faint glowing moss cushion under the item
  for (const [x, y, col] of [[6, 13, 'spirit.0'], [7, 13, 'spirit.1'], [8, 13, 'spirit.1'], [9, 13, 'spirit.0'], [7, 14, 'spirit.0'], [8, 14, 'spirit.0']] as const) c.set(x, y, col);
  // a ring of motes orbiting slowly; each frame shifts them one step and twinkles one
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + f * (Math.PI / 10);
    const x = Math.round(cx + Math.cos(a) * 6.5), y = Math.round(cy + Math.sin(a) * 4.5);
    const bright = (i + f) % 4 === 0;
    c.set(x, y, bright ? 'spirit.3' : i % 2 ? 'firefly.1' : 'spirit.2');
    if (bright) { c.set(x + 1, y, 'spirit.1'); c.set(x, y - 1, 'spirit.1'); }
  }
}

// ---------------------------------------------------------------------------------------------- definitions

const seasonal = (id: string, w: number, h: number, frames: number, seasons: V[], draw: (c: PixelCanvas, v: number, s: V) => void, meta: Record<string, unknown>): SpriteSource[] =>
  seasons.map((s) => sheet({ id: s === 'base' ? id : `${id}@${s}`, w, h, frames, meta: { seasonal: true, variants: frames, ...meta }, draw: (c, v) => draw(c, v, s) }));

export default [
  ...seasonal('decor.shrub.round', 24, 20, 2, ['base', 'winter'], (c, v, s) => shrub(c, v, s, false), { sway: 0.5, shadow: 'blob' }),
  ...seasonal('decor.shrub.flowering', 24, 22, 2, ['base', 'spring', 'autumn', 'winter'], (c, v, s) => shrub(c, v, s, true), { sway: 0.5, shadow: 'blob' }),
  ...seasonal('decor.shrub.berry', 24, 22, 2, ['base', 'summer', 'autumn', 'winter'], (c, v, s) => bramble(c, v, s === 'spring' ? 'base' : s), { sway: 0.5, shadow: 'blob' }),
  ...seasonal('decor.fern', 20, 16, 2, ['base', 'winter'], (c, v, s) => fern(c, v, s === 'winter'), { sway: 0.8, shadow: 'none' }),
  sheet({ id: 'decor.bamboo_shoots', w: 16, h: 14, frames: 1, meta: { seasonal: true, shadow: 'none' }, draw: shoots }),
  sheet({ id: 'obj.forage.pickup', w: 16, h: 8, frames: 1, meta: { seasonal: true, shadow: 'none', itemOffset: [0, -3] }, draw: rosette }),
  ...seasonal('obj.forage.dig_spot', 16, 10, 2, ['base', 'winter'], (c, v, s) => digSpot(c, v, s === 'winter'), { shadow: 'none' }),
  sheet({ id: 'obj.forage.glow', w: 16, h: 16, frames: 4, anims: { idle: { frames: [0, 1, 2, 3], fps: 4 } }, meta: { shadow: 'none', emissive: true }, draw: glow }),
] satisfies SpriteSource[];
