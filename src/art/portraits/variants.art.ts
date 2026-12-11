/**
 * Story portrait variants (fix-polish): `portrait.sable.unmasked` — Sable without the carved mask (Corra's face: the
 * same almond plum eyes and thin brows, hood still up), with real expressions for her final scenes. 48x48, the six
 * standard frames/anims like every `portrait.<npcId>`.
 */
import type { SpriteSource } from '@/core/art';
import { CAST } from './cast';
import { portraitSheet } from './rig';

const { tune: _mask, ...sable } = CAST.sable!;
void _mask;

export default [
  portraitSheet('portrait.sable.unmasked', {
    ...sable,
    marks: [{ kind: 'dark_circles' }],
    expr: {
      neutral: { mouth: 'flat', lid: 1 },
      happy: { headDY: -1, closed: 'smile', mouth: 'soft' },
      sad: { headDY: 1, gazeY: 1, lid: 1, mouth: 'flat', browTilt: 1 },
      angry: { mouth: 'flat', browTilt: -1, lid: 1 },
      surprised: { headDY: -1, mouth: 'o', browUp: 1 },
      blush: { headDY: 1, gazeY: 1, lid: 1, blush: 2, mouth: 'soft' },
    },
  }),
] satisfies SpriteSource[];
