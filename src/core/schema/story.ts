/** Quests, mail, festivals, lantern rites and lore. Owner: orchestrator; owning system agents may extend additively. */
import type { Season } from '../types';
import type { Condition, Ingredient, Reward } from './common';

export type Objective =
  | { type: 'deliver'; item: string; qty: number; to: string; text?: string }
  | { type: 'ship'; item?: string; tag?: string; qty: number; text?: string }
  | { type: 'collect'; item?: string; tag?: string; qty: number; text?: string }
  | { type: 'talk'; npc: string; text?: string }
  | { type: 'reach'; map: string; spot?: string; text?: string }
  | { type: 'slay'; monster?: string; qty: number; text?: string }
  | { type: 'craft'; recipe?: string; item?: string; qty: number; text?: string }
  | { type: 'catch'; fish?: string; qty: number; text?: string }
  | { type: 'flag'; flag: string; text: string }
  /** Counts occurrences of a GameEvents event name (optionally filtered by shallow-equal fields). */
  | { type: 'event'; event: string; match?: Record<string, string | number | boolean>; qty: number; text: string };

export interface QuestDef {
  id: string;
  title: string;
  kind: 'main' | 'side' | 'request';
  giver?: string;
  description: string;
  /** Auto-start condition; omit for quests started by code/mail/dialogue. */
  start?: Condition;
  objectives: Objective[];
  rewards: Reward[];
  /** Quest ids started on completion. */
  next?: string[];
  /** Days allowed (requests). */
  days?: number;
}

export interface MailDef {
  id: string;
  /** NPC id or free text sender. */
  from: string;
  subject: string;
  body: string;
  /** Delivered the first morning this holds. Omit for mail sent by code/rewards. */
  when?: Condition;
  attachments?: Reward[];
}

export interface FestivalDef {
  id: string;
  name: string;
  season: Season;
  day: number;
  /** Minutes since midnight [start, end]. */
  hours: [number, number];
  /** Map id of the festival version of the venue. */
  map: string;
  description: string;
  /** Activity ids implemented by the festival system ('tea_tasting','lantern_float','firefly_count', ...). */
  activities?: string[];
  /** Temporary shop id. */
  shop?: string;
}

/**
 * One of the Nine Lanterns (the main progression). Each lantern has offering sets; completing all sets relights it,
 * awakens its Warden and grants a boon.
 */
export interface RiteDef {
  id: string;
  /** "Lantern of Loam". */
  name: string;
  /** Warden spirit name + animal. */
  warden: string;
  /** Where the lantern stands. */
  location: { map: string; spot: string };
  description: string;
  offerings: OfferingDef[];
  /** Rewards on relighting. */
  rewards: Reward[];
  /** Player-facing description of what relighting restores. */
  boon: string;
  /** Flag set when relit (`rite.<id>`), unlocking areas/features. */
  flag?: string;
  /** Lanterns that must be lit first. */
  requires?: string[];
}

export interface OfferingDef {
  id: string;
  name: string;
  items: (Ingredient & { quality?: 0 | 1 | 2 | 3 })[];
  /** If set, only this many of the listed items are needed. */
  need?: number;
  reward?: Reward;
}

export interface LoreDef {
  id: string;
  title: string;
  kind: 'book' | 'inscription' | 'legend' | 'letter' | 'note' | 'song' | 'almanac';
  author?: string;
  text: string;
  /** Hint where it is found. */
  found?: string;
}
