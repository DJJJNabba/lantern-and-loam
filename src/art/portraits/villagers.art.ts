/**
 * portrait.<npcId> for the 28 villagers: 48x48, 6 frames, anims neutral/happy/sad/angry/surprised/blush.
 */
import type { SpriteSource } from '@/core/art';
import { CAST } from './cast';
import { portraitSheet } from './rig';

const sprites: SpriteSource[] = Object.entries(CAST).map(([id, look]) => portraitSheet(`portrait.${id}`, look));
export default sprites;
