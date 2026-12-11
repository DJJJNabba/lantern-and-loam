/** `char.player` (default farmer) and `char.preset.<id>` (six character-creation presets). */
import type { SpriteSource } from '@/core/art';
import { characterSource } from './rig';
import { PLAYER_LOOK, PLAYER_PRESETS } from './player-looks';

export default [
  characterSource('char.player', PLAYER_LOOK),
  ...PLAYER_PRESETS.map((p) => characterSource(`char.preset.${p.id}`, p.look)),
] satisfies SpriteSource[];
