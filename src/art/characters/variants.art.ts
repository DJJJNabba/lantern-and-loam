/**
 * Story variants of villager sheets (fix-polish): `char.sable.unmasked` — Sable's look with the carved mask taken off
 * (Corra's own face, hood still up), for her final scenes. Same rig, frames and anims as `char.sable`.
 */
import type { SpriteSource } from '@/core/art';
import { characterSource } from './rig';
import { CAST_LOOKS } from './cast-looks';

const sable = CAST_LOOKS.sable!;

export default [
  characterSource('char.sable.unmasked', { ...sable, face: ['brows_thin'] }),
] satisfies SpriteSource[];
