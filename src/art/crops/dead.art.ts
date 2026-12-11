/** `crop._dead`: a crop that died (missed watering, frost, wrong season). Two variants (frames 0-1); pick by tile hash. */
import { PixelCanvas, outline, sheet } from '@/art/kit';
import type { SpriteSource } from '@/core/art';
import { CX, GY, curve, moundBase, stamp } from './lib/draw';

const B = GY - 1;

function wilted(c: PixelCanvas): void {
  // a bent, straw-brown stalk with curled papery leaves hanging limp
  curve(c, [CX, B], [CX - 1, B - 8], [CX + 4, B - 7], 'straw.1');
  stamp(c, CX - 4, B - 6, ['.ab..', 'abbc.', '..bcc', '...c.'], { a: 'straw.3', b: 'straw.2', c: 'wood.3' });
  stamp(c, CX + 1, B - 4, ['.ab.', 'abbc', '.bcc'], { a: 'straw.3', b: 'straw.2', c: 'wood.3' });
  stamp(c, CX + 3, B - 8, ['ab', 'bc', '.c'], { a: 'straw.1', b: 'wood.2', c: 'wood.1' });
  c.set(CX + 5, B - 6, 'wood.1');
}

function collapsed(c: PixelCanvas): void {
  // the plant has slumped flat: a heap of grey-brown dry leaves and a snapped stalk
  stamp(c, CX - 5, B - 4, ['....ab......', '..abbcc.ab..', '.abbccdabbc.', 'abccddccbcdd', '.dd..dddd...'],
    { a: 'straw.3', b: 'straw.2', c: 'wood.3', d: 'wood.2' });
  c.set(CX + 1, B - 6, 'wood.2'); c.set(CX + 1, B - 5, 'wood.2'); c.set(CX + 2, B - 7, 'straw.1');
}

export default [
  sheet({
    id: 'crop._dead', w: 16, h: 32, frames: 2, meta: { sway: 0.2, crop: { dead: true } },
    draw: (c, f) => {
      moundBase(c, CX + 0.5, GY, 2);
      const plant = new PixelCanvas(16, 32);
      if (f === 0) wilted(plant); else collapsed(plant);
      outline(plant, {});
      c.blit(plant, 0, 0);
    },
  }),
] satisfies SpriteSource[];
