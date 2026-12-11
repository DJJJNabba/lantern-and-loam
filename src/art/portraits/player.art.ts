/**
 * portrait.player — default farmer + 6 creation presets, x 6 emotions (frame = preset*6 + emotion). Anims
 * `neutral`..`blush` show the default; `<presetId>.<emotion>` (terrace, kettle, smith, reed, mist, orchard) the others. A customised player calls `bakePortrait(look)` from ./player.
 */
import type { SpriteSource } from '@/core/art';
import { playerPresetSheet } from './player';

const sprites: SpriteSource[] = [{ id: 'portrait.player', bake: () => playerPresetSheet('portrait.player') }];
export default sprites;
