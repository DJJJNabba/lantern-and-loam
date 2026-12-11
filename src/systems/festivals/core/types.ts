/**
 * Festival framework contract (owner: festivals-a). Festival modules (spring/summer/autumn/winter) code against these
 * types only. See ../README.md for the day flow and examples.
 */
import type { Game } from '@/core/game';
import type { IPlayer } from '@/core/player';
import type { BuffSpec, FestivalDef, ScheduleStop } from '@/core/schema';
import type { Dir, Json, PlayerId, Rect } from '@/core/types';
import type { UiFrame } from '@/core/ui';
import type { IMap } from '@/core/world';
import type { IRng } from '@/core/services';

/** Things handed out by `ctx.reward` (authority). Items that do not exist are skipped (logged). */
export interface FestivalReward {
  items?: { id: string; qty?: number; quality?: 0 | 1 | 2 | 3 }[];
  /** npc id -> friendship points (250 = one bond). */
  friendship?: Record<string, number>;
  /** Shared flags set true. */
  flags?: string[];
  buff?: BuffSpec;
  /** Toast shown to that player (defaults to a list of what they got). */
  note?: string;
}

/** One row of a scoreboard (players and villager rivals together). */
export interface BoardRow { id: string; name: string; score: number; player: boolean; place: number; text: string }

/** Decorations: everything placed through this is tracked in the festival store and removed at the end. */
export interface DecorApi {
  /** (authority) Place a world object on the venue (or `opts.map`). Returns its uid, or null if blocked. */
  place(type: string, tx: number, ty: number, state?: Record<string, Json>, opts?: { map?: string; force?: boolean }): number | null;
  /** (authority) A run of connectable objects (bunting, lantern strings) from x0..x1 on row y (skips blocked tiles). */
  row(type: string, x0: number, x1: number, y: number, state?: Record<string, Json>, opts?: { map?: string }): number;
  /** (authority) Remove one tracked object now. */
  remove(uid: number, map?: string): void;
  /**
   * Make sure a named spot exists on the venue (adds a festival-only spot if the map lacks it; removed at the end).
   * Use it to give villagers places to stand.
   */
  spot(name: string, tx: number, ty: number, facing?: Dir, map?: string): void;
  /**
   * A cosmetic hanging string between two tiles (bunting, lantern strings, tea-leaf garlands, blossom lanterns,
   * hooded lanterns): drawn overhead `h` px above the ground on every client, never solid, never saved as an object.
   */
  string(from: [number, number], to: [number, number], style: 'bunting' | 'lanterns' | 'leaves' | 'blossom' | 'hooded', opts?: { sag?: number; h?: number; map?: string }): void;
  /** First free tile near (tx, ty) within r tiles (spiral), or null. */
  free(tx: number, ty: number, r?: number, map?: string): { tx: number; ty: number } | null;
}

/** Gathering villagers (npc.overrideSchedule for today; restored at the end). */
export interface CrowdApi {
  /**
   * (authority) Send a villager to a spot on the venue for the festival. They leave home `lead` minutes (default 60)
   * before opening and stay until the festival ends, then go home on their normal schedule.
   */
  place(npc: string, spot: string, opts?: { doing?: string; facing?: Dir; map?: string; from?: number }): void;
  /** (authority) Full custom stops for today (e.g. moving between activity spots). */
  plan(npc: string, stops: ScheduleStop[]): void;
  /** (authority) Drop the override now (they resume their normal day). */
  release(npc: string): void;
  /** Villagers currently gathered. */
  readonly ids: readonly string[];
}

export interface FestivalCtx {
  readonly game: Game;
  readonly def: FestivalDef;
  readonly id: string;
  /** Venue map instance (authority; null if the map does not exist). */
  readonly map: IMap | null;
  /** Deterministic stream for this festival today (authority). */
  readonly rng: IRng;
  readonly decor: DecorApi;
  readonly crowd: CrowdApi;
  /** Module scratch JSON (replicated, cleared at the end). Read with `data`, write with `update`. */
  readonly data: Readonly<Record<string, Json>>;
  update(fn: (d: Record<string, Json>) => void): void;
  /** Banner line to every player on the venue (speaker = npc id for a name + portrait chip). */
  announce(text: string, opts?: { speaker?: string; sfx?: string; ms?: number }): void;
  /** Speech bubble over a villager for players on the venue. */
  bark(npc: string, text: string): void;
  /** (authority) Give a player things (items, friendship, flags, buff) with a toast. */
  reward(player: IPlayer | PlayerId, r: FestivalReward): void;
  /** Players currently on the venue map. */
  players(): IPlayer[];
  /** Everyone in the session. */
  allPlayers(): IPlayer[];
  /** Sorted scoreboard of an activity (players' best scores + rivals). */
  board(activity: string): BoardRow[];
  /** Start the local cutscene for one player (signal; cutscenes system local theatre). */
  scene(player: IPlayer | PlayerId, sceneId: string, vars?: Record<string, Json>): void;
}

/** What the client minigame sees. */
export interface PlayView<R> {
  readonly game: Game;
  readonly player: IPlayer;
  readonly festival: FestivalDef;
  readonly activity: ActivityDef<R>;
  /** The replicated run (authoritative score etc.); null after it is cleared. */
  run(): Readonly<R> | null;
  /** Seconds since the round started (after the 3-2-1 countdown). Negative during the countdown. */
  elapsed(): number;
  /** Send a decision to the authority (`activity.input`). Rejections are toasted. */
  send(input: Json): Promise<unknown>;
  /** End the round now (the authority scores it). */
  finish(): void;
  /** Close the screen (after the result card). */
  close(): void;
  readonly touch: boolean;
}

/** A local, screen-space minigame instance (one per open round). */
export interface Minigame {
  /** Per frame (real seconds). */
  update?(dt: number): void;
  /** Draw inside `area` (the play field, below the header). Use widgets (f.hit/f.button) for input. */
  draw(f: UiFrame, area: Rect): void;
  /** One-line control hint shown under the field ("Tap the glowing shoots"). */
  hint?(): string;
  /** Extra header text (e.g. "Flags 12"). Default: the score from `activity.score(run)`. */
  status?(): string;
  onClose?(): void;
}

export interface ActivityClient<R> {
  /** Open a screen minigame for this round. */
  create?(view: PlayView<R>): Minigame;
  /** OR drive the round with dialogue/choices (ui.ask, cutscenes) instead of a screen; resolve when done. */
  run?(view: PlayView<R>): Promise<void>;
}

/** An activity (contest, game, ritual) inside a festival. `R` = the per-player run JSON. */
export interface ActivityDef<R = Record<string, Json>> {
  id: string;
  title: string;
  /** Villager who runs it: talking to them offers "Join"; also the judge in announcements. */
  host: string;
  /** Short rules (1-4 lines) shown before joining. */
  rules: string[];
  /** Game minutes when it can be joined [from, to). Default: festival hours (minus the closing ceremony). */
  window?: [number, number];
  /** Round length in real seconds (the default `isDone` ends the round after this). 0 = no timer. */
  seconds?: number;
  /** Scored tries per player (default 1). Extra joins are practice (not on the board) when `practice` is true. */
  tries?: number;
  practice?: boolean;
  /** Lower score is better (races). */
  lowerWins?: boolean;
  /** Not ranked on the board (personal rituals). */
  unranked?: boolean;
  format?(score: number): string;
  /** (authority, at opening) Villager rivals' scores for the board. */
  rivals?(ctx: FestivalCtx): { npc: string; score: number }[];
  /** (authority) A player joins: return the run JSON (include a `seed` from ctx.rng for local simulation). */
  begin(ctx: FestivalCtx, player: IPlayer): R;
  /** (authority) A player decision. `run` is a writable draft. Throw ActionError to refuse. */
  input?(ctx: FestivalCtx, player: IPlayer, run: R, input: Json, elapsed: number): void;
  /** (authority) Whether the round is over (checked after inputs and every second). Default: elapsed >= seconds. */
  isDone?(run: Readonly<R>, elapsed: number): boolean;
  /** Pure: the score of a run (also used live in the header). */
  score(run: Readonly<R>): number;
  /** (authority) Round over: per-round rewards (thresholds), flags, barks. */
  finish?(ctx: FestivalCtx, player: IPlayer, run: Readonly<R>, score: number): void;
  /** (authority, closing ceremony) Ranking prizes. `rows` is the final board. */
  award?(ctx: FestivalCtx, rows: BoardRow[]): void;
  client?: ActivityClient<R>;
}

/** A timed beat of the festival day (speech, judging, silence). Fired once when the clock passes `at`. */
export interface TimelineBeat { at: number; id: string; run(ctx: FestivalCtx): void }

/** Festival-only talk: npc id -> lines (one page each, or pages). `{player}` / `{name}` tokens work. */
export type FestivalTalk = Record<string, (string | string[])[]>;

export interface FestivalModule {
  /** FestivalDef id (src/content/festivals). */
  id: string;
  /** Default host villager (for the venue sign/table and announcements). */
  host: string;
  /** "What to bring" notice text (mail two days before). */
  notice?: string;
  /** Music while on the venue (default 'festival'); a function may return null for silence (e.g. a quiet minute). */
  music?: string | ((game: Game) => string | null);
  /** (authority) Dress the venue, gather villagers. Called at opening (also after a load mid-festival). */
  setup(ctx: FestivalCtx): void;
  /** (authority) Extra cleanup. Tracked decor, spots and crowd overrides are removed automatically after this. */
  teardown?(ctx: FestivalCtx): void;
  activities: ActivityDef<any>[];
  timeline?: TimelineBeat[];
  /** Priority talk per villager while the festival is open (spoken once per player per festival, then normal talk). */
  talk?: FestivalTalk;
  /** (every client, once at system init) Register cutscenes, event listeners (guard authority work yourself). */
  init?(game: Game): void;
  /** (authority) Every 10 game minutes while open. */
  tick?(ctx: FestivalCtx, minutes: number): void;
  /** (every client) World-space cosmetics while open and the local player is on the venue (petals, fireflies). */
  drawWorld?(game: Game, t: number): void;
  /** (every client) The local player left the venue or the festival ended: undo local cosmetics (HUD, overrides). */
  reset?(game: Game): void;
  /** (every client) Per-frame local update while on the venue. */
  update?(game: Game, dt: number): void;
}

/** Identity helpers that keep generic inference. */
export const defineFestival = (m: FestivalModule): FestivalModule => m;
export const defineActivity = <R>(a: ActivityDef<R>): ActivityDef<R> => a;

/** Minutes helper: h(13, 30) = 810. */
export const h = (hh: number, mm = 0): number => hh * 60 + mm;
