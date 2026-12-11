/** Store shapes, declaration merging and the extended QuestsApi of the quests system. */
import type { IPlayer } from '@/core/player';
import type { MailDef, QuestDef } from '@/core/schema/story';
import type { PlayerId } from '@/core/types';

export type QuestState = 'not_started' | 'active' | 'done';

/** One started quest (shared by the whole farm). */
export interface QuestEntry {
  state: 'active' | 'done';
  /** Per-objective progress, same order as QuestDef.objectives. */
  progress: number[];
  /** dayIndex started / finished. */
  started: number;
  done?: number;
  /** dayIndex on whose morning a timed quest lapses. */
  expires?: number;
  /** Contributions per player (who finished it gets the item rewards). */
  by?: Record<PlayerId, number>;
  /** Last contributing player. */
  last?: PlayerId;
  /** Start order (journal sorting). */
  seq: number;
}

/** Shared store `quests`. */
export interface QuestsState {
  q: Record<string, QuestEntry>;
  /** Quest definitions generated at runtime (notice-board requests). */
  dyn: Record<string, QuestDef>;
  /** Timed quests that lapsed: id -> dayIndex. */
  expired: Record<string, number>;
  /** Villagers anybody on the farm has spoken to (drives the 'npc:met' event). */
  met: Record<string, true>;
  /** Deepest Hollow Stair floor any player reached. */
  deepest: number;
  seq: number;
}

/** A paper note on the notice board. */
export interface BoardNote {
  id: string;
  giver: string;
  kind: 'bring' | 'slay' | 'catch';
  /** What the request is about ('crop' | 'forage' | 'fish' | 'ore' | 'dish' for bring). */
  source?: string;
  title: string;
  text: string;
  item?: string;
  monster?: string;
  qty: number;
  reward: number;
  friendship: number;
  /** Player who accepted it, and the quest id it became. */
  taken?: PlayerId;
  quest?: string;
}

/** Shared store `board`. */
export interface BoardState { day: number; notes: BoardNote[]; n: number }

export interface MailEntry {
  /** Unique per inbox. */
  key: string;
  /** MailDef id (or 'custom'). */
  id: string;
  day: number;
  read: boolean;
  /** Indexes of attachments already taken. */
  taken: number[];
  /** Inline definition for code-made letters (reward overflow). */
  custom?: MailDef;
}

/** Per-player store `mail`. */
export interface MailState { inbox: MailEntry[]; got: Record<string, true>; seq: number }

/** Shared store `mailPost`: letters sent to everyone (late joiners still get them). */
export interface MailPostState { sent: { id: string; day: number }[] }

/** Per-player store `questsUi`: journal preferences. '' = explicitly untracked. */
export interface QuestsUiState { tracked: string | null }

declare module '@/core/events' {
  interface GameEvents {
    /** First time anybody on the farm talks to a villager (authority). */
    'npc:met': { player: PlayerId; npc: string };
    /** A player opened a letter for the first time (authority). */
    'mail:read': { player: PlayerId; mail: string };
    /** A quest objective advanced (every client, derived from the store). */
    'quest:progress': { quest: string; objective: number; value: number; total: number };
    /** A timed request lapsed (authority). */
    'quest:expired': { quest: string };
  }
}

declare module '@/core/apis' {
  interface QuestsApi {
    /** Quest definition from content or a generated request. */
    def(quest: string): QuestDef | undefined;
    /** Active quest ids, main story first. */
    active(): string[];
    /** Per-objective { value, total } for a started quest. */
    progress(quest: string): { value: number; total: number }[];
    /** True if a villager is waiting for this item from a deliver objective right now. */
    wantsItem(npc: string, item: string): boolean;
    /**
     * (authority) Hand the player's held stack to a villager for a deliver objective. Returns true if consumed (the npc
     * system should then skip gifting). Called automatically for entities of kind 'npc'.
     */
    tryDeliver(player: IPlayer, npc: string): boolean;
    /** (authority) Put a code-made letter into one player's mailbox now. */
    mailTo(player: PlayerId, def: MailDef): void;
    /** (authority) Force-complete (debug, cutscenes). */
    complete(quest: string, by?: IPlayer): void;
    /** Open the journal / letters (optionally on one inbox key) / notice board for the local player. */
    openJournal(quest?: string): void;
    openMail(letter?: string): void;
    openBoard(): void;
    /** Unread letters of the local player. */
    unread(): number;
  }
}
