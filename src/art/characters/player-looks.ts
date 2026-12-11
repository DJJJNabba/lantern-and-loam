/**
 * The default player farmer and six preset looks offered by character creation. Pure data (no drawing): the player
 * system may import PLAYER_LOOK / PLAYER_PRESETS and pass a (possibly edited) look to registerPlayerSprite().
 */
import type { CharacterLook } from '@/core/schema/npc';

/** `char.player`: a pleasant default farmer. */
export const PLAYER_LOOK: CharacterLook = {
  body: 'average', skin: 'skin2',
  hair: { style: 'crop', color: 'chestnut' },
  face: ['rosy'],
  outfit: { top: 'wrap_jacket', bottom: 'trousers', colors: ['cloth', 'vermilion', 'slate'], shoes: 'boots' },
  accessories: [],
};

export interface PlayerPreset { id: string; name: string; look: CharacterLook }

/** Six ready-made looks for character creation (sprites `char.preset.<id>`). */
export const PLAYER_PRESETS: readonly PlayerPreset[] = [
  { id: 'terrace', name: 'Terrace Hand', look: { body: 'average', skin: 'skin3', hair: { style: 'ponytail', color: 'black' }, face: ['rosy'], outfit: { top: 'tunic', bottom: 'trousers', colors: ['moss', 'straw', 'earth'], shoes: 'boots' }, hat: 'sunhat:straw:moss' } },
  { id: 'kettle', name: 'Kettle Keeper', look: { body: 'slim', skin: 'skin1', hair: { style: 'bob', color: 'auburn' }, face: ['freckles'], outfit: { top: 'shirt', bottom: 'skirt_long', colors: ['paper', 'paper', 'plum'], shoes: 'clogs' }, accessories: ['apron:tea'] } },
  { id: 'smith', name: 'Hearth Smith', look: { body: 'broad', skin: 'skin4', hair: { style: 'curls_short', color: 'brown' }, face: ['beard_short', 'brows_thick'], outfit: { top: 'sleeveless', bottom: 'trousers', colors: ['clay', 'clay', 'charcoal'], shoes: 'boots' }, accessories: ['apron_leather', 'belt'] } },
  { id: 'reed', name: 'Reed Walker', look: { body: 'average', skin: 'skin5', hair: { style: 'locs', color: 'black' }, face: [], outfit: { top: 'vest_padded', bottom: 'trousers_rolled', colors: ['water', 'paper', 'indigo'], shoes: 'sandals' }, hat: 'headband:straw' } },
  { id: 'mist', name: 'Mist Wanderer', look: { body: 'slim', skin: 'skin2', hair: { style: 'long', color: 'silver' }, face: ['eyes_sleepy'], outfit: { top: 'coat_long', bottom: 'leggings', colors: ['indigo', 'paper', 'charcoal'], shoes: 'felt_boots' }, accessories: ['scarf:plum'] } },
  { id: 'orchard', name: 'Orchard Kid-at-heart', look: { body: 'round', skin: 'skin3', hair: { style: 'spiky', color: 'blonde' }, face: ['grin', 'rosy'], outfit: { top: 'smock', bottom: 'shorts', colors: ['autumn', 'paper', 'earth'], shoes: 'boots' }, accessories: ['satchel'] } },
];
