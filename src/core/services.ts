/**
 * Contracts of the smaller engine services: clock, input, audio, fx, save, flags, conditions, settings, debug.
 * Owner: orchestrator. Implementing agents may ADD optional members, never rename/remove.
 */
import type { GameDate, Json, PlayerId, RGB, RGBA, Season, Unsub, Vec2, Weather } from './types';
import type { Condition } from './schema/common';
import type { IPlayer } from './player';

// ---------------------------------------------------------------- clock

/**
 * In-game time. Authoritative on the host and replicated; all getters work on every client.
 * 10 game minutes pass every `realSecondsPerTick` real seconds (default 7.5 -> a 20h day lasts 15 minutes).
 */
export interface IClock {
  /** Minutes since midnight, 360 (06:00) .. 1560 (02:00 next day). */
  readonly minutes: number;
  /** Fractional hour of day 0..24 (wraps after midnight), for smooth lighting. */
  readonly hour: number;
  readonly date: GameDate;
  readonly season: Season;
  /** 1..28 */
  readonly day: number;
  readonly year: number;
  /** 0 = Mon .. 6 = Sun. */
  readonly dayOfWeek: number;
  /** Days elapsed since the start of the save (0-based). */
  readonly dayIndex: number;
  /** Progress through the season 0..1 (for seasonal blends). */
  readonly seasonProgress: number;
  readonly weather: Weather;
  readonly tomorrow: Weather;
  readonly paused: boolean;
  /** "9:40 am" */
  format(minutes?: number): string;

  /**
   * Request a pause while a menu/cutscene is open. Ref-counted by reason. Only actually pauses in SOLO play -
   * in multiplayer time keeps flowing, so no system may rely on time standing still.
   */
  pause(reason: string): void;
  resume(reason: string): void;
  /** (authority) */
  advance(minutes: number): void;
  /** (authority) Set today's/tomorrow's weather (weather system). */
  setWeather(today: Weather, tomorrow?: Weather): void;
  /**
   * (authority) End the day now: fade, 'day:end', day summary, advance the date, 'day:start', autosave.
   * Resolves when the new morning is playable.
   */
  endDay(): Promise<void>;
  /** (authority, debug) Jump to a date/time. */
  set(to: Partial<GameDate> & { minutes?: number }): void;
}

// ---------------------------------------------------------------- input

/**
 * Logical actions, fed by keyboard+mouse, gamepad and the touch overlay alike.
 *   use      - primary: swing tool / use held item / confirm        (LMB, C, pad X, touch A button or tap on a tile)
 *   interact - secondary: talk / open / pick up / check             (RMB, E, pad A, touch B button or tap on a thing)
 *   menu     - inventory & tabs (Tab, I, pad Y)      cancel - close/back (Esc, pad B)
 *   pause    - pause menu (Esc when nothing is open, pad Start)
 */
export type InputAction =
  | 'up' | 'down' | 'left' | 'right' | 'use' | 'interact' | 'menu' | 'cancel' | 'pause'
  | 'journal' | 'map' | 'hotbar_next' | 'hotbar_prev' | 'tab_next' | 'tab_prev' | 'chat' | 'emote' | 'debug' | 'dodge';

export interface Pointer {
  /** Position in UI virtual px and in world px. */
  ui: Vec2;
  world: Vec2;
  /** Primary button / finger is down; pressed/released are true for one frame. */
  down: boolean;
  pressed: boolean;
  released: boolean;
  /** Secondary (right) button or long-press. */
  altDown: boolean;
  altPressed: boolean;
  /** Wheel / two-finger scroll steps this frame. */
  wheel: number;
  /** False on touch devices while no finger is down (there is no hover on touch). */
  present: boolean;
}

export interface IInput {
  /** What the player last used; UI adapts prompts and layout. */
  readonly mode: 'kbm' | 'gamepad' | 'touch';
  readonly isTouch: boolean;
  down(a: InputAction): boolean;
  pressed(a: InputAction): boolean;
  released(a: InputAction): boolean;
  /** Seconds the action has been held. */
  held(a: InputAction): number;
  /** Movement vector, length 0..1 (keys, stick or virtual joystick). */
  move(): Vec2;
  readonly pointer: Pointer;
  /** Hotbar slot chosen this frame via number keys (0..11) or -1. */
  hotbarPick(): number;
  /** Mark an action/pointer press as handled so later consumers this frame ignore it (UI before gameplay). */
  consume(a: InputAction | 'pointer'): void;
  /** Touch overlay / gamepad feed: set a virtual action state. */
  setVirtual(a: InputAction, down: boolean): void;
  setVirtualMove(v: Vec2 | null): void;
  /** Rebinding. */
  bindings(): Record<InputAction, string[]>;
  rebind(a: InputAction, codes: string[]): void;
  /** Text typed this frame (name entry, chat). */
  text(): string;
  vibrate(ms: number): void;
  /** Two-finger pinch scale delta this frame (1 = none). */
  readonly pinch?: number;
  onModeChange(fn: (mode: IInput['mode']) => void): Unsub;
}

// ---------------------------------------------------------------- audio

export interface SfxOpts {
  volume?: number;
  /** Playback rate multiplier; `vary` adds +- random spread. */
  pitch?: number;
  vary?: number;
  /** World position: pans/attenuates relative to the listener and is mirrored to other clients on the map. */
  x?: number;
  y?: number;
  mapId?: string;
  /** Ignore repeats of the same id within this many ms. */
  throttle?: number;
  /** true = never mirrored to other clients even if positioned (purely local feedback). */
  local?: boolean;
}

/** Fully synthesised audio (WebAudio). Unknown ids are a silent no-op logged once. */
export interface IAudio {
  /** Play a one-shot by SfxDef id. */
  sfx(id: string, opts?: SfxOpts): void;
  /** Cross-fade to a MusicDef id, or null for silence. */
  music(id: string | null, opts?: { fade?: number }): void;
  /** Set ambience layer gains (AmbienceDef ids -> 0..1); unspecified layers fade out. */
  ambience(layers: Record<string, number>, opts?: { fade?: number }): void;
  /** Listener position for positional sfx (the local player). */
  listener(x: number, y: number, mapId: string): void;
  volume(bus: 'master' | 'music' | 'sfx' | 'ambience', value?: number): number;
  /** Resume the AudioContext after the first user gesture (required on mobile). */
  unlock(): void;
  readonly unlocked: boolean;
  readonly currentMusic: string | null;
  /** Set dynamic music layer levels (e.g. { night: 1, rain: 0.5, lanterns_lit: 1 }). */
  layers?(levels: Record<string, number>, opts?: { fade?: number }): void;
  /**
   * (audio-wiring) Play a short cue OVER the current music: a MusicDef (`sting.*`, `boss.victory`) or an SfxDef id.
   * The music ducks by `duck` (0..1, default 0.8 for music cues, 0.55 for sfx) for the cue's length, then restores.
   */
  sting?(id: string, opts?: { duck?: number }): void;
}

// ---------------------------------------------------------------- fx (juice)

export interface EmitOpts {
  count?: number;
  /** Direction in radians and spread. */
  angle?: number;
  spread?: number;
  speed?: number;
  /** Override palette colour name ('amber.3') or tint. */
  color?: string;
  tint?: RGB;
  /** Sprite id to use for item/leaf-style particles. */
  sprite?: string;
  mapId?: string;
  scale?: number;
  /** (fx addition) Start height above the ground in px (e.g. a tree canopy). */
  z?: number;
  /** (fx addition) true = never mirrored to other clients (purely local feedback). */
  local?: boolean;
}

/** Particles, screen shake, floating text, tweens. World-positioned calls made on the authority are mirrored to clients on that map. */
export interface IFx {
  /** Emit a particle preset at a world position. Presets are registered by id ('dirt', 'water', 'leaves', 'sparkle', 'woodchips', 'stone', 'dust', 'splash', 'smoke', 'hearts', 'petals' ...). */
  emit(preset: string, x: number, y: number, opts?: EmitOpts): void;
  definePreset(id: string, preset: Record<string, unknown>): void;
  /** Floating world text ("+12", item names). */
  text(text: string, x: number, y: number, opts?: { color?: RGBA; icon?: string; rise?: number; mapId?: string; /** (fx) font id, default 'body' */ font?: string; /** (fx) seconds, default 1.1 */ life?: number; /** (fx) never mirrored */ local?: boolean }): void;
  /** An item icon that pops out of (x,y) and flies into the given player (purely cosmetic). */
  itemFly(itemId: string, x: number, y: number, to: PlayerId, opts?: { mapId?: string; delay?: number; /** (fx) never mirrored */ local?: boolean }): void;
  /** Local camera shake (respects the reduce-motion setting). */
  shake(intensity: number, seconds?: number): void;
  /** Local freeze-frame for impact (ms). */
  hitstop(ms: number): void;
  /** Local full-screen flash / fade. */
  flash(color: RGBA, seconds: number): void;
  fade(to: 'black' | 'clear', seconds: number): Promise<void>;
  /** Generic tween on any numeric fields. */
  tween<T extends object>(target: T, to: Partial<Record<keyof T, number>>, seconds: number, ease?: string): Promise<void>;

  // --- optional additions by the fx agent (see src/engine/fx/README.md)
  /** Kick a squash-and-stretch on any key (object, crop tile, slot); amount 1 = solid hit. */
  pop?(key: string | number, amount?: number, seconds?: number): Readonly<{ sx: number; sy: number }>;
  /** Current squash scale for a key ({ sx: 1, sy: 1 } when idle). Multiply your sprite's scaleX/scaleY by it. */
  popScale?(key: string | number): Readonly<{ sx: number; sy: number }>;
}

// ---------------------------------------------------------------- save, flags, conditions, settings, debug

export interface SaveMeta { slot: string; name: string; farm: string; date: GameDate; money: number; playtime: number; savedAt: number; version: number }

export interface ISave {
  list(): Promise<SaveMeta[]>;
  /** (authority) Write all persistent stores + world to a slot. */
  save(slot?: string): Promise<void>;
  /** Load a slot and start the session (solo). */
  load(slot: string): Promise<void>;
  delete(slot: string): Promise<void>;
  /** Start a fresh game in a new slot. */
  newGame(opts: { name: string; farm: string; look?: Json; seed?: number }): Promise<void>;
  /** Extra non-store data to persist (the world model registers itself here). */
  registerSlice(id: string, slice: { save(): Json; load(data: Json | undefined): void }): void;
  exportSlot(slot: string): Promise<string>;
  importSlot(json: string): Promise<SaveMeta>;
  readonly currentSlot: string | null;
}

/** Shared boolean flags (story progress, unlocks). Backed by a shared store. */
export interface IFlags {
  has(flag: string): boolean;
  /** (authority) */
  set(flag: string, value?: boolean): void;
  all(): string[];
}

export interface IConditions {
  /** Evaluate a condition for a player (default: local player). Undefined condition = true. */
  test(cond: Condition | undefined, player?: IPlayer): boolean;
  /** Register a custom predicate usable as { custom: { id, args } }. */
  register(id: string, fn: (args: Json | undefined, player: IPlayer) => boolean): void;
}

/** Local device settings (never replicated). */
export interface ISettings {
  get<T = Json>(key: string, fallback: T): T;
  set(key: string, value: Json): void;
  onChange(fn: (key: string) => void): Unsub;
}

/** Debug/dev hooks. URL params are parsed into `params` (see tools/shot.ts and ARCHITECTURE "Debug params"). */
export interface IDebug {
  readonly enabled: boolean;
  readonly params: Readonly<Record<string, string>>;
  /** Register a console/cheat command: `game.debug.run('give tea_leaf 5')`. */
  command(name: string, help: string, fn: (args: string[]) => unknown): void;
  run(line: string): unknown;
  log(channel: string, ...args: unknown[]): void;
}

/** Seeded random streams. Use `game.rng` on the authority for anything gameplay-relevant; use `Math.random` only for cosmetics. */
export interface IRng {
  next(): number;
  int(min: number, max: number): number;
  range(min: number, max: number): number;
  chance(p: number): boolean;
  pick<T>(a: readonly T[]): T;
  weighted<T>(items: readonly T[], weight: (t: T) => number): T | undefined;
  shuffle<T>(a: T[]): T[];
  /** Independent deterministic sub-stream, e.g. rng.stream(`forage:${mapId}:${dayIndex}`). */
  stream(key: string): IRng;
}
