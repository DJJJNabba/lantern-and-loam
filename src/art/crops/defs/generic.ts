/** Generic fallback plant for crop rows that have no dedicated drawing yet (and a reference for new crops). */
import { CX, GY, fruit, leafAt } from '../lib/draw';
import { dicot } from '../lib/seedlings';
import type { CropArt } from '../lib/sheet';

const B = GY - 1;

export function genericCrop(id: string): CropArt {
  return {
    id,
    draw({ plant: c }, g) {
      if (g.k === 1) return dicot(c, 'leaf');
      const L = 3 + g.t * 5;
      for (const a of [-160, -20, -125, -55, -90]) leafAt(c, [CX + 0.5, B], (a * Math.PI) / 180, a === -90 ? L + 1 : L, 3, { ramp: 'leaf' });
      if (g.stage === 'ripe') fruit(c, CX + 0.5, B - L - 1, 2, 2, { ramp: 'autumn', from: 1, to: 5 });
    },
  };
}
