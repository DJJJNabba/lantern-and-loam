/** Store shapes and tuning constants of the `living` system. */
import type { PlayerId } from '@/core/types';

/** Lamp codes in `LivingShared.round.lamps`: held dark for the lamplighter / lit by her / lit by a player. */
export const HELD = 0;
export const BY_LUNE = 1;
export const BY_PLAYER = 2;
export type LampCode = typeof HELD | typeof BY_LUNE | typeof BY_PLAYER;

/** Shared store `living` (saved + replicated). */
export interface LivingShared {
  /** Tonight's lamplighter round. Lamps are keyed `${mapId}:${uid}`. */
  round: { day: number; lamps: Record<string, LampCode> };
  /** dayIndex on which each player last got Lune's thank-you for lighting a lamp. */
  thanked: Record<PlayerId, number>;
  /** pet id -> player id -> dayIndex of their last fuss (once per day per animal per player). */
  petted: Record<string, Record<PlayerId, number>>;
  /** The stray dog that starts visiting the farm (quest hook only). */
  dog: { petDays: number; lastPetDay: number };
}

export const newShared = (): LivingShared => ({ round: { day: -1, lamps: {} }, thanked: {}, petted: {}, dog: { petDays: 0, lastPetDay: -1 } });

/** The lamplighter's villager id. */
export const LAMPLIGHTER = 'lune';
/** Friendship points for lighting a lamp for her (once per evening per player). */
export const THANKS_POINTS = 15;
/** Fuss once a day: friendship-like "mood" is cosmetic; the dog counts distinct days. */
export const DOG_ADOPT_DAYS = 5;
export const DOG_FLAG = 'living.dog.adoptable';
