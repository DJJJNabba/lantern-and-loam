/**
 * Seedling archetypes (frame 1, sometimes 2). Each crop picks the one that matches its real habit so the field never
 * looks like rows of the same generic sprout:
 *   dicot    two round seed-leaves on a short stalk (roots, brassicas, melons)
 *   blade    1-3 thin grass blades (onions, grains, rice)
 *   hook     arched bean hook unfolding two leaves (peas, beans)
 *   feather  forked feathery threads (carrot)
 *   spear    one rolled spear leaf (corn, ginger, taro, lotus)
 *   rosette  4 narrow leaves radiating flat (flowers, crocus)
 *   trefoil  three round leaflets (soy, red bean)
 *   cutting  a woody cutting with two leaves (bushes)
 *   pins     pale mushroom primordia (logs; drawn by the log crops)
 * All draw onto the plant layer with the stem base at (CX, GY-1).
 */
import type { PixelCanvas } from '@/art/kit';
import { CX, GY, blade, curve, leafAt, pad } from './draw';

const B = GY - 1;

export function dicot(c: PixelCanvas, ramp = 'leaf', big = false): void {
  // two seed-leaves held up in a V on a short pale stalk
  const h = big ? 3 : 2;
  for (let y = B; y > B - h; y--) c.set(CX, y, `${ramp}.3`);
  c.set(CX + 1, B, `${ramp}.1`);
  const y = B - h, L = big ? 4.5 : 3.6, W = big ? 3.2 : 2.6;
  leafAt(c, [CX + 0.5, y + 0.5], -Math.PI * 0.86, L, W, { ramp, steps: [2, 3, 4, 4] });
  leafAt(c, [CX + 0.5, y + 0.5], -Math.PI * 0.14, L, W, { ramp, steps: [1, 2, 3, 3] });
}

export function bladeSprout(c: PixelCanvas, ramp = 'grass', n = 2, len = 5): void {
  const leans = n === 1 ? [0] : n === 2 ? [-1, 2] : [-2, 0, 2];
  leans.forEach((l, i) => blade(c, CX + (i === leans.length - 1 && n > 1 ? 1 : 0), B, len - (i === 0 ? 0 : 1), l, `${ramp}.2`, `${ramp}.3`, `${ramp}.4`));
}

export function hook(c: PixelCanvas, ramp = 'leaf', open = 0.5): void {
  // stalk arching over, two folded leaves at the end
  const top = B - 5;
  curve(c, [CX, B], [CX - 1, top - 1], [CX + 1, top], `${ramp}.2`);
  c.set(CX + 1, B, `${ramp}.1`);
  if (open > 0.3) {
    pad(c, CX - 0.5, top - 1, 1.6, 1, ramp, 2);
    pad(c, CX + 3, top, 1.6, 1.1, ramp, 1);
  } else {
    c.set(CX + 2, top + 1, `${ramp}.3`); c.set(CX + 2, top + 2, `${ramp}.2`);
  }
}

export function feather(c: PixelCanvas, ramp = 'leaf', size = 1): void {
  const tips: [number, number][] = size > 1 ? [[-3, -6], [0, -8], [3, -6], [-1, -5]] : [[-2, -5], [2, -5], [0, -6]];
  for (const [dx, dy] of tips) {
    const pts = curve(c, [CX, B], [CX + dx * 0.3, B + dy * 0.6], [CX + dx, B + dy], `${ramp}.2`);
    // leaflet pixels along the thread
    pts.forEach(([x, y], i) => { if (i > 1 && i % 2 === 0) c.set(Math.round(x) + (dx < 0 ? -1 : 1), Math.round(y), `${ramp}.3`); });
    c.set(CX + dx, B + dy - 1, `${ramp}.4`);
  }
}

export function spear(c: PixelCanvas, ramp = 'leaf', len = 6, lean = 1): void {
  for (let i = 0; i < len; i++) {
    const t = i / (len - 1), x = Math.round(CX + lean * t * t), y = B - i;
    c.set(x, y, `${ramp}.${t > 0.7 ? 4 : 3}`);
    if (t < 0.7) c.set(x + 1, y, `${ramp}.2`);
  }
}

export function rosette(c: PixelCanvas, ramp = 'leaf', len = 3): void {
  // four narrow leaves lying open from the crown
  for (const a of [-165, -15, -120, -60]) leafAt(c, [CX + 0.5, B], (a * Math.PI) / 180, a === -120 || a === -60 ? len + 0.5 : len, 2, { ramp, steps: [1, 2, 3, 4] });
}

export function trefoil(c: PixelCanvas, ramp = 'leaf'): void {
  for (let y = B; y > B - 4; y--) c.set(CX, y, `${ramp}.2`);
  pad(c, CX - 1.5, B - 4, 1.5, 1.2, ramp, 2);
  pad(c, CX + 2.5, B - 4, 1.5, 1.2, ramp, 1);
  pad(c, CX + 0.5, B - 6, 1.4, 1.2, ramp, 2);
}

export function cutting(c: PixelCanvas, ramp = 'tea'): void {
  for (let y = B; y > B - 6; y--) c.set(CX + (y < B - 3 ? 1 : 0), y, y < B - 3 ? 'wood.3' : 'wood.2');
  pad(c, CX - 1, B - 6, 1.8, 1.1, ramp, 2);
  pad(c, CX + 3, B - 5, 1.8, 1.1, ramp, 1);
  c.set(CX + 1, B - 7, `${ramp}.4`);
}
