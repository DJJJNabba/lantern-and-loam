/** Shared types and tuning constants of the npc system. */
import type { ScheduleStop } from '@/core/schema';
import type { Dir } from '@/core/types';

export type Taste = 'love' | 'like' | 'neutral' | 'dislike' | 'hate';
export type Status = 'stranger' | 'acquainted' | 'friend' | 'courting' | 'partner';

/** Logical villager position + today's plan. Shared store `npc`, one entry per villager. */
export interface AgentState {
  /** Map id, or 'offstage' when the villager is not in the valley (or nowhere to stand yet). */
  map: string;
  tx: number;
  ty: number;
  facing: Dir;
  /** Index of the stop the villager is heading to / standing at (-1 = still at home before the first stop). */
  stop: number;
  /** Standing at the current stop (finished walking). */
  arrived: boolean;
  /** Activity at the current stop (`ScheduleStop.doing`). */
  doing?: string;
  /** Schedule id chosen this morning ('override' for festival plans). */
  plan: string;
  stops: ScheduleStop[];
}

export interface NpcShared {
  /** dayIndex the plans were made for. */
  day: number;
  agents: Record<string, AgentState>;
  /** Festival/cutscene plan overrides for one day: stops, or null = stay home/absent. */
  overrides: Record<string, { day: number; stops: ScheduleStop[] | null }>;
}

/** Per-player friendship record with one villager. */
export interface Friend {
  pts: number;
  met: boolean;
  status?: 'courting' | 'partner';
  /** dayIndex of the last chat / gift (-1 never). */
  talkDay: number;
  giftDay: number;
  /** Week index (floor(dayIndex / 7)) and gifts given that week. */
  giftWeek: number;
  giftsInWeek: number;
  /** Last day the player talked or gifted (decay only starts after a week of silence). */
  lastDay: number;
  /** Keys of `once` lines already heard. */
  once: string[];
  /** Last few line keys (avoid repeats). */
  recent: string[];
  /** Discovered tastes: item id -> taste. */
  tastes: Record<string, Taste>;
  /** Heart milestones already announced (2, 4, 6, 8, 10). */
  miles: number[];
}

export interface FriendStore { npcs: Record<string, Friend> }

export const newFriend = (): Friend => ({
  pts: 0, met: false, talkDay: -1, giftDay: -1, giftWeek: -1, giftsInWeek: 0, lastDay: -1, once: [], recent: [], tastes: {}, miles: [],
});

// ---------------------------------------------------------------- tuning
export const PTS_PER_BOND = 250;
export const MAX_BONDS = 10;
/** Romanceable villagers stop at this many bonds until courting. */
export const ROMANCE_CAP_BONDS = 8;
export const TALK_POINTS = 20;
export const GIFT_POINTS: Record<Taste, number> = { love: 80, like: 45, neutral: 20, dislike: -20, hate: -40 };
export const BIRTHDAY_MULT = 8;
export const GIFTS_PER_WEEK = 2;
/** Days without contact before friendship starts to fade, and points lost per further day. */
export const DECAY_AFTER_DAYS = 7;
export const DECAY_PER_DAY = 2;
export const MILESTONES = [2, 4, 6, 8, 10];
/** Bonds needed to count as a friend (status). */
export const FRIEND_BONDS = 2;

/** Walking pace in world px per game minute (~37 px/s at normal clock speed). */
export const WALK_PX_PER_MIN = 28;
/**
 * Pace multiplier on maps with no player (nobody sees them walk). The valley is ~330 tiles from Kettlewick to
 * Cedarhush; at the visible stroll that is ~3 game hours, longer than most gaps between schedule stops.
 */
export const UNSEEN_PACE = 4;
/** Game minutes of real-time flow per real second at clock speed 1 (10 minutes per 7.5 s). */
export const MIN_PER_SEC = 10 / 7.5;
export const OFFSTAGE = 'offstage';
/** Item ids that drive courtship (used only if they exist in content.items). */
export const BOUQUET = 'bouquet';
export const KEEPSAKE = 'keepsake';
