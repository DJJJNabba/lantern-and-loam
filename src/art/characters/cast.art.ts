/** `char.<npcId>` for all 28 villagers, baked by the rig from CAST_LOOKS. */
import type { SpriteSource } from '@/core/art';
import { characterSource } from './rig';
import { CAST_LOOKS } from './cast-looks';

export default Object.entries(CAST_LOOKS).map(([id, look]) => characterSource(`char.${id}`, look)) satisfies SpriteSource[];
