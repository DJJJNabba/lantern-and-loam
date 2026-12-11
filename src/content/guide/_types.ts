/**
 * Schema of the `guide` content registry (owner: onboarding). Files in src/content/guide/*.ts default-export arrays of
 * these; the `guide` system (src/systems/guide) reads them with `game.content.registry('guide')`.
 * '_'-prefixed files are not loaded as content.
 *
 * Ids are prefixed by kind so they never collide in the one registry: `hint.*`, `page.*`, `target.*`.
 */
import type { Season, Weather } from '@/core/types';

export type InputMode = 'kbm' | 'gamepad' | 'touch';

/** Handbook chapters. Every hint belongs to one; pages are the chapters' covers. */
export type GuideTopic =
  | 'controls' | 'farm' | 'water' | 'tea' | 'seasons' | 'village' | 'lanterns' | 'fishing' | 'depths' | 'animals'
  | 'crafting' | 'together';

/**
 * A trigger condition, evaluated on the LOCAL client from replicated state (so it works for guests too).
 * Every field present must hold (AND). Lists inside one field are OR. Use `all/any/not` for more.
 * Item selectors (held/has): an item id, `tool:<kind>`, `tag:<t>`, `category:<c>`, `seed`, `edible`, `placeable`,
 * `machine` (places a machine), `any`, `none`. Prompt/use texts: exact verb, or a prefix ending in `*` ('Add *').
 */
export interface HintCond {
  all?: HintCond[];
  any?: HintCond[];
  not?: HintCond;
  /** Held hotbar item. */
  held?: string | string[];
  /** Held tool tier at least (0 worn .. 4 moonsteel). */
  heldTier?: number;
  /** What the held item would do on the aim tile ('Till', 'Water', 'Plant', 'Fill' ...). */
  use?: string | string[];
  /** Whether the held item can act on the aim tile. */
  useOk?: boolean;
  /** The interaction prompt currently offered ('Talk', 'Open', 'Add *' ...). */
  prompt?: string | string[];
  /**
   * Thing at the aim tile: object type, `behavior:<id>`, `npc`, `animal`, `tillable`, `soil`, `dry_soil`, `water`,
   * `ripe` (a ripe crop), `crop`.
   */
  aim?: string | string[];
  /** Within `radius` tiles (default 3) of: object type / `behavior:<id>` / `npc` / `animal` / `monster` / `water` / `player`. */
  near?: string | string[];
  radius?: number;
  /** Current map id; `prefix*` patterns ('depths:*'); `kind:outdoor|indoor|cave`. */
  map?: string | string[];
  /** In the local player's bag (any quality). */
  has?: string | string[];
  /** Fractions 0..1. */
  energyBelow?: number;
  healthBelow?: number;
  /** Clock minutes since midnight (360 = 06:00 .. 1560 = 02:00). */
  after?: number;
  before?: number;
  weather?: Weather | Weather[];
  season?: Season | Season[];
  /** Days since the save began (0 = first day). */
  dayAtLeast?: number;
  flag?: string | string[];
  noFlag?: string | string[];
  /** Quest is active (string) or in a given state. */
  quest?: string | { id: string; state: 'not_started' | 'active' | 'done' };
  /** A local GameEvents event fired at least `count` (default 1) times this session. */
  event?: string;
  count?: number;
  /** Another hint was already shown to this player. */
  seen?: string | string[];
  /** Other players are connected. */
  coop?: boolean;
  mode?: InputMode | InputMode[];
  /** Local fishing line phase ('wait' | 'bite' | 'fight' ...). */
  fishing?: string | string[];
  /** Soil on the current map: any tilled / dry tilled / tilled with nothing planted / planted / ripe crops. */
  soil?: 'tilled' | 'dry' | 'empty' | 'planted' | 'ripe';
  /** Seconds since this session began. */
  playedAtLeast?: number;
  /** A named predicate registered by the guide system (see src/systems/guide/predicates.ts). */
  custom?: string;
}

export interface HintText {
  any?: string;
  kbm?: string;
  gamepad?: string;
  touch?: string;
}

/**
 * A just-in-time hint. Text is at most two short lines. Glyph tokens are drawn for the current input mode:
 * [use] [interact] [menu] [move] [map] [journal] [cancel] [hotbar] [emote] [tap] [hold] [drag] [pinch] [swipe].
 */
export interface HintDef {
  kind: 'hint';
  /** `hint.<name>` */
  id: string;
  topic: GuideTopic;
  /** Short title for the handbook ("Tilling"). */
  title: string;
  text: string | HintText;
  when: HintCond;
  /** The condition must hold this many seconds before the hint shows (default 0.6). */
  hold?: number;
  /** Dismiss as soon as this holds (after a short minimum), e.g. the player did the thing. */
  done?: HintCond;
  /** ...or when one of these local events fires. */
  doneEvent?: string | string[];
  /** Where the paper tag hangs. Default 'player'. */
  anchor?: 'player' | 'target' | 'edge' | 'hotbar' | 'energy' | 'clock';
  /** Higher shows first when several are ready. Default 0. Controls basics use 50+. */
  priority?: number;
  /** Only in these input modes (the hint is skipped, not marked seen, in others). */
  modes?: InputMode[];
  /** Seconds on screen before it fades on its own (default 9). */
  ttl?: number;
  /** Shown even while the fishing line is out (fishing hints). */
  duringFishing?: boolean;
  /** 12×12 icon for the handbook (`ui.icon.*`, `item.*`). */
  icon?: string;
}

/** A handbook page (topic cover): short paragraphs + an illustration composed from existing sprites. */
export interface GuidePageDef {
  kind: 'page';
  /** `page.<topic>` */
  id: string;
  topic: GuideTopic;
  title: string;
  order: number;
  icon: string;
  /** 1–3 short paragraphs (rich text markup allowed). */
  body: string[];
  /** Sprite ids drawn left-to-right as the illustration strip ('>' draws an arrow between). */
  art?: string[];
  /** Readable from the start (otherwise it opens when one of its hints was seen, or `unlock` holds). */
  always?: boolean;
  unlock?: HintCond;
}

/**
 * Where an objective "lives" when the quest data has no map/npc in it (events and flags). Used by the where-next
 * marker and the Map tab. Matching: objective type + event name (+ shallow `match`) or flag.
 */
export interface GuideTargetDef {
  kind: 'target';
  /** `target.<name>` */
  id: string;
  event?: string;
  match?: Record<string, string | number | boolean>;
  flag?: string;
  /** Objective type ('ship', 'catch' ...) when no event/flag applies. */
  objective?: string;
  map: string;
  spot?: string;
  /** Object type on that map to point at (first instance). */
  object?: string;
}

export type GuideDef = HintDef | GuidePageDef | GuideTargetDef;
