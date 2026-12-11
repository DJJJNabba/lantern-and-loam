/** Store shapes, facts interface and the public API of the `guide` system (owner: onboarding). */
import type { GuidePageDef, GuideTargetDef, HintDef, InputMode } from '@/content/guide/_types';

export type { GuideDef, GuidePageDef, GuideTargetDef, HintCond, HintDef, InputMode, GuideTopic } from '@/content/guide/_types';

/** Per-player store `guide` (private, saved). */
export interface GuideState {
  /** Hint id -> dayIndex it was first shown. */
  seen: Record<string, number>;
  /** Outdoor map ids this player has set foot on (the Map tab clears their fog). */
  visited: Record<string, true>;
}

/** What a held / bagged item is, for item selectors. */
export interface ItemInfo {
  id: string;
  category: string;
  tags: readonly string[];
  tool: string | null;
  tier: number;
  plants: boolean;
  places: string | null;
  edible: boolean;
}

/**
 * A read-only snapshot of the local player's situation, rebuilt a few times a second by `facts.ts` (or faked in tests).
 * Everything is derived from replicated state, so hints work the same for hosts and guests.
 */
export interface Facts {
  mode: InputMode;
  coop: boolean;
  /** Seconds since the session began. */
  played: number;
  map: string;
  mapKind: 'outdoor' | 'indoor' | 'cave';
  held: ItemInfo | null;
  use: { text: string; ok: boolean } | null;
  prompt: string | null;
  energy: number;
  health: number;
  minutes: number;
  weather: string;
  season: string;
  dayIndex: number;
  fishing: string | null;
  /** True if the aim tile carries this key (object type, behavior:x, npc, tillable, soil, dry_soil, water, ripe, crop). */
  aim(key: string): boolean;
  /** Something matching `key` within `radius` tiles of the player. */
  near(key: string, radius: number): boolean;
  /** The local bag holds an item matching the selector. */
  has(selector: string): boolean;
  flag(flag: string): boolean;
  quest(id: string): 'not_started' | 'active' | 'done';
  /** Local event count this session. */
  events(name: string): number;
  seen(hint: string): boolean;
  soil(kind: 'tilled' | 'dry' | 'empty' | 'planted' | 'ripe'): boolean;
  custom(id: string): boolean;
}

/** The hint currently on screen. */
export interface ActiveHint {
  def: HintDef;
  /** Seconds shown (paused while play is blocked). */
  age: number;
  /** Event counts when it appeared (doneEvent detection). */
  base: Record<string, number>;
  /** Set when it is leaving: why. */
  ending: null | 'done' | 'timeout' | 'dismissed' | 'disabled';
  out: number;
}

export interface GuideApi {
  /** Hints are enabled on this device (Settings → Hints). */
  hintsOn(): boolean;
  setHintsOn(on: boolean): void;
  /** Where-next lantern enabled (Settings). */
  markerOn(): boolean;
  setMarkerOn(on: boolean): void;
  /** The hint on screen now, if any. */
  active(): HintDef | null;
  /** Dismiss the current hint (it stays seen). */
  dismiss(): void;
  /** Hint ids this (local) player has seen. */
  seen(): string[];
  /** Show a hint now if it is unseen and nothing else is up (other systems may call this for their own moments). */
  nudge(hintId: string): boolean;
  /** Forget seen hints for the local player (Settings → "Show hints again"). */
  reset(): Promise<void>;
  /** Open the Guide tab (or the Map tab) of the menu. */
  openGuide(page?: string): void;
  openMap(): void;
  /** All definitions, by kind. */
  hints(): readonly HintDef[];
  pages(): readonly GuidePageDef[];
  targets(): readonly GuideTargetDef[];
  /** Current where-next goal (for tests / other HUD): the tracked quest's target and the next exit towards it. */
  goal(): { quest: string; map: string; x: number; y: number; via: string | null; npc: string | null } | null;
}

declare module '@/core/game' {
  interface SystemApis { guide: GuideApi }
}
