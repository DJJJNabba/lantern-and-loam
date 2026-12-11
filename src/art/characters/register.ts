/**
 * Runtime character baking for player customisation and co-op avatars.
 *   const id = registerPlayerSprite(game, ctxPlayerId, look);   // -> 'char.player.<playerId>'
 *   entity.sprite = id;
 * Bakes the look (~30 ms) and adds it to the live sprite store (`game.sprites.add`), which re-uploads the atlas.
 * Safe to call again when the look changes (replaces the sprite). Cosmetic: call it on every client from the replicated
 * per-player look (e.g. in a look-store onChange), never only on the authority.
 */
import type { BakedSprite, ISpriteStore } from '@/core/art';
import type { CharacterLook } from '@/core/schema/npc';
import { bakeCharacter } from './rig';

/** The store's runtime-add extension (src/engine/sprites/store.ts). Not yet on the ISpriteStore contract. */
export interface RuntimeSpriteStore extends ISpriteStore { add(baked: readonly BakedSprite[]): unknown }

export function canAddSprites(s: ISpriteStore | undefined): s is RuntimeSpriteStore {
  return !!s && typeof (s as Partial<RuntimeSpriteStore>).add === 'function';
}

/** Sprite id for a player: `char.player.<id>` with the id lower-cased and made id-safe. */
export function playerSpriteId(playerId: string): string {
  const safe = playerId.toLowerCase().replace(/[^a-z0-9_]+/g, '_').replace(/^_+|_+$/g, '') || 'p';
  return `char.player.${safe}`;
}

/**
 * Bake `look` and register it as `char.player.<playerId>`. Returns the sprite id. If the store cannot add sprites at
 * runtime, returns 'char.player' (the default farmer) so the game keeps working.
 */
export function registerPlayerSprite(game: { sprites?: ISpriteStore }, playerId: string, look: CharacterLook): string {
  const id = playerSpriteId(playerId);
  if (!canAddSprites(game.sprites)) return 'char.player';
  game.sprites.add([bakeCharacter(look, id)]);
  return id;
}
