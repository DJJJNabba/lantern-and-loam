/**
 * `animal.koi` — top-down koi under water, 16x16, centre anchor (they sit ON the water layer, no shadow).
 * Morphs: base white-red (paper + vermilion), `.v2` gold (straw), `.v3` black-gold (slate + straw). `animal.koi.baby` fry.
 * Frames: swim.right 0-3 · swim.left 4-7 · swim.up 8-11 · swim.down 12-15 · rise 16-17 (mouth at the surface).
 * Anims: `swim.<dir>` (4 f, 6 fps), `idle` (= swim.right at 3 fps), `rise`. Ripple ring: `animal.koi.ripple` (4 f).
 * The outline is `water.1` (a submerged edge), so the fish read as under the surface on any water tile.
 */
import { PixelCanvas, remap, sheet, type Ink } from '@/art/kit';
import type { AnimDef, SpriteSource } from '@/core/art';

type Pat = (u: number, v: number) => 'white' | 'red' | 'dark';

/** Draw a fish heading +x into a 16x16 canvas via a coordinate map (for rotations). */
function fish(c: PixelCanvas, phase: number, size: number, pat: Pat, map: (x: number, y: number) => [number, number], rise = false): void {
  const L = 12 * size, x0 = 8 - L / 2;
  const body = new Map<string, Ink>();
  for (let i = 0; i <= Math.ceil(L) + 2; i++) {
    const x = x0 + i;
    const u = i / L; // 0 tail .. 1 head
    const amp = 1.3 * (1 - u) * size;
    const cy = 8 + Math.sin(phase * Math.PI / 2 - u * 3.2) * amp;
    // width profile: slim tail, thick shoulders, round head
    let hw = u < 0.18 ? 0.8 * size + 0.2 : u > 0.92 ? 1.6 * size * Math.sqrt(Math.max(0, (1.04 - u) / 0.12)) : (0.6 + 1.9 * Math.sin(Math.min(1, (u - 0.1) / 0.7) * Math.PI * 0.6)) * size;
    if (u > 1.04) hw = 0;
    for (let y = Math.floor(cy - hw - 0.5); y <= Math.ceil(cy + hw + 0.5); y++) {
      const d = (y + 0.5 - cy) / Math.max(0.5, hw);
      if (Math.abs(d) > 1) continue;
      const v = d;
      const tone = pat(u, v);
      const lit = v < -0.2 ? 1 : v > 0.5 ? -1 : 0;
      const k: Ink = tone === 'red' ? `vermilion.${2 + lit + 1}` : tone === 'dark' ? `ink.${Math.max(0, 1 + lit)}` : `paper.${3 + lit}`;
      body.set(`${Math.round(x)},${y}`, k);
    }
    // tail fan
    if (u < 0.12) {
      const spread = 1.6 * size + (phase % 2) * 0.4;
      for (let s = -1; s <= 1; s += 2) for (let j = 1; j <= Math.round(spread); j++) body.set(`${Math.round(x - j * 0.6)},${Math.round(cy + s * j)}`, j > 1 ? 'water.5' : 'mist.3');
    }
    // pectoral fins
    if (Math.abs(u - 0.68) < 0.05) for (const s of [-1, 1]) body.set(`${Math.round(x)},${Math.round(cy + s * (hw + 1))}`, 'water.5');
  }
  for (const [key, k] of body) {
    const [x, y] = key.split(',').map(Number);
    const [X, Y] = map(x, y);
    if (X >= 1 && Y >= 1 && X < 15 && Y < 15) c.set(X, Y, k);
  }
  // eyes / mouth
  const hx = Math.round(x0 + L * 0.95), cy = 8;
  if (rise) { const [X, Y] = map(hx + 1, cy); c.set(X, Y, 'ink.1'); }
  for (const s of [-1, 1]) { const [X, Y] = map(hx - 1, cy + s); if (c.get(X, Y)) c.set(X, Y, 'ink.0'); }
}

function outlineWater(c: PixelCanvas): void {
  const src = c.clone();
  for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) {
    if (src.get(x, y)) continue;
    if (src.get(x - 1, y) || src.get(x + 1, y) || src.get(x, y - 1) || src.get(x, y + 1)) c.set(x, y, 'water.1');
  }
}

const KOHAKU: Pat = (u, v) => ((u > 0.72 && u < 0.95 && v < 0.6) || (u > 0.32 && u < 0.58 && Math.abs(v + 0.15) < 0.7) ? 'red' : 'white');
const MAPS: Array<(x: number, y: number) => [number, number]> = [
  (x, y) => [x, y], // right
  (x, y) => [15 - x, y], // left
  (x, y) => [y, 15 - x], // up (head to the top)
  (x, y) => [15 - y, x], // down
];

function koiSheet(id: string, size: number, pat: Pat, coat?: Record<string, string>): SpriteSource {
  const anims: Record<string, AnimDef> = {};
  ['right', 'left', 'up', 'down'].forEach((d, i) => { anims[`swim.${d}`] = { frames: [i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 3], fps: 6 }; });
  anims.swim = anims['swim.right'];
  anims.idle = { frames: [0, 1, 2, 3], fps: 3 };
  anims.rise = { frames: [16, 17], fps: 3 };
  return sheet({
    id, w: 16, h: 16, frames: 18, anchor: 'c', anims, meta: { shadow: 'none', layer: 'water' },
    draw: (c, f) => {
      const dir = f < 16 ? Math.floor(f / 4) : 0;
      fish(c, f < 16 ? f % 4 : f - 16, size, pat, MAPS[dir], f >= 16);
      if (coat) remap(c, coat);
      outlineWater(c);
    },
  });
}

function ripple(): SpriteSource {
  return sheet({
    id: 'animal.koi.ripple', w: 16, h: 10, frames: 4, anchor: 'c', meta: { shadow: 'none', layer: 'water' },
    anims: { idle: { frames: [0, 1, 2, 3], fps: 6, loop: false } },
    draw: (c, f) => {
      const rx = 2 + f * 1.8, ry = 1 + f * 0.9;
      for (let a = 0; a < Math.PI * 2; a += 0.05) {
        const x = Math.round(8 + Math.cos(a) * rx - 0.5), y = Math.round(5 + Math.sin(a) * ry - 0.5);
        if (f === 3 && Math.sin(a * 3) > 0.3) continue; // breaking up as it fades
        c.set(x, y, Math.sin(a) < 0 ? 'water.5' : 'water.4');
      }
      if (f === 0) c.set(8, 5, 'water.5');
    },
  });
}

export default [
  koiSheet('animal.koi', 1, KOHAKU),
  koiSheet('animal.koi.v2', 1, () => 'white', { paper: 'straw' }),
  koiSheet('animal.koi.v3', 1, (u, v) => (Math.abs(v) < 0.55 && u > 0.2 && u < 0.9 ? 'dark' : 'white'), { paper: 'straw' }),
  koiSheet('animal.koi.baby', 0.6, KOHAKU),
  ripple(),
];
