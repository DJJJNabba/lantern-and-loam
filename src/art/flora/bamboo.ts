/** Bamboo drawing helpers shared by tree.bamboo and obj.node.bamboo_stand. */
import { PixelCanvas, leafShape, rng } from '@/art/kit';

/** One jointed cane: lit left edge, shaded right edge, a dark ring + pale lip at every node. */
export function culm(c: PixelCanvas, x0: number, base: number, h: number, lean: number, w: number, back: boolean, seed: number): [number, number] {
  const top = base - h;
  const gap = 7 + (seed % 3);
  let tx = x0, ty = top;
  for (let y = base - 1; y >= top; y--) {
    const t = (base - 1 - y) / h;
    const x = Math.round(x0 + lean * t * t);
    const node = (base - y) % gap === 0, lip = (base - y) % gap === 1;
    for (let i = 0; i < w; i++) {
      let s = i === 0 ? 3 : i === w - 1 ? 1 : 2;
      if (back) s -= 1;
      if (node) s = back ? 0 : 1;
      else if (lip && i < w - 1) s = Math.min(4, s + 1);
      c.set(x + i, y, `bamboo.${Math.max(0, s)}`);
    }
    tx = x; ty = y;
  }
  return [tx + (w >> 1), ty];
}

/** Feathery spray of drooping narrow leaves fanning out from (x,y). */
export function spray(c: PixelCanvas, x: number, y: number, side: number, size: number, R: ReturnType<typeof rng>, back: boolean): void {
  const n = Math.round(2 + size * 0.6);
  for (let i = 0; i < n; i++) {
    // narrow lance leaves fanning from up-and-out to hanging down-and-out
    const a = side * (0.7 + (i / Math.max(1, n - 1)) * 1.6 + R.range(-0.12, 0.12));
    const len = size * R.range(1.1, 1.6) + 3;
    leafShape(c, x, y, x + Math.sin(a) * len, y - Math.cos(a) * len, 2.2, { ramp: 'bamboo', steps: back ? [0, 0, 1, 1] : [0, 1, 2, 2], vein: false });
  }
}

export function bambooClump(c: PixelCanvas, culms: number, scale: number, seed: string): void {
  const W = c.w, H = c.h, cx = W / 2;
  const R = rng(seed);
  const list: [number, number, number, number, boolean][] = [];
  for (let i = 0; i < culms; i++) {
    const f = culms === 1 ? 0 : i / (culms - 1) - 0.5;
    const back = i % 2 === 1;
    list.push([cx + f * Math.min(W - 18, 14 * scale) - 1 + R.range(-1, 1), (H - 4) * scale * R.range(back ? 0.72 : 0.8, back ? 0.88 : 1), f * 16 * scale + R.range(-2, 2), back || scale < 0.5 ? 2 : 3, back]);
  }
  list.sort((a, b) => Number(b[4]) - Number(a[4]));
  for (const [x, h, lean, w, back] of list) {
    const [tx, ty] = culm(c, Math.round(x), H, Math.round(h), lean, w, back, R.int(0, 9));
    const side = lean >= 0 ? 1 : -1;
    // sprays along the top third, alternating sides, the tip spray largest
    for (let k = 0; k < 4; k++) {
      const t = 0.5 + k * 0.14;
      const sy = Math.round(H - h * t), sxp = Math.round(x + lean * t * t) + (w >> 1);
      spray(c, sxp, sy, k % 2 ? -side : side, (2 + k) * Math.max(0.6, scale), R, back);
    }
    spray(c, tx, ty, side, 4 * Math.max(0.6, scale), R, back);
  }
  // sheath litter at the foot
  for (let x = Math.round(cx - 8 * scale); x <= cx + 8 * scale; x += 3) { c.set(x, H - 1, 'earth.2'); c.set(x + 1, H - 1, 'straw.1'); }
}

