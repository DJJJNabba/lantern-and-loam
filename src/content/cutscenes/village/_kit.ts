/**
 * Staging kit for the village scenes (owner: scenes-b). Not content itself ('_' files are skipped by the loader):
 * small builders that keep every scene file readable as a screenplay. Everything returns plain step objects for the
 * cutscenes system (src/systems/cutscenes/README.md) — nothing here runs at play time.
 *
 * Conventions used by every village scene
 *  - Actor ids are the villager id (`posy`), `me` for the player's clone, and plain names for props (`hob`, `cup`).
 *  - Scenes open with a cut (`open`): fade to black, place everyone on their marks, frame the shot, fade in. They end
 *    with `close`: a beat, then fade to black (the cutscenes system restores the screen and the real world).
 *  - Outdoor scenes fire when the player is near the staging spot (`near`); interiors fire on entering the room.
 */
import type { CutsceneStep } from '@/core/apis';
import type { Condition } from '@/core/schema';
import type { AtmosphereState } from '@/core/render';
import type { SceneDef, Target } from '@/systems/cutscenes';

export type Step = CutsceneStep;
export type Dir = 'up' | 'down' | 'left' | 'right';
export type Emo = 'neutral' | 'happy' | 'sad' | 'angry' | 'surprised' | 'blush';
export type Emote = 'happy' | 'sad' | 'angry' | 'love' | 'question' | 'exclaim' | 'sleep' | 'music' | 'idea';
export type { SceneDef, Target };

// ------------------------------------------------------------------ targets
/** A named spot with optional pixel offsets. */
export const S = (spot: string, dx = 0, dy = 0): Target => (dx || dy ? { spot, dx, dy } : { spot });
/** A tile (centre). */
export const T = (tx: number, ty: number, dx = 0, dy = 0): Target => (dx || dy ? { tx, ty, dx, dy } : { tx, ty });
/** Next to an actor. */
export const by = (actor: string, dx = 0, dy = 0): Target => ({ actor, dx, dy });

// ------------------------------------------------------------------ voices (match the npc system's blips)
const ELDERS = ['oriel', 'posy', 'garrick', 'stellan', 'ysolde'];
const CHILDREN = ['pim', 'juno'];
const WARM = ['tobin', 'maribel', 'berto', 'bram'];
export function voiceOf(npc: string): string {
  if (npc === 'sable') return 'voice.mysterious';
  if (CHILDREN.includes(npc)) return 'voice.high';
  if (ELDERS.includes(npc)) return 'voice.low';
  if (WARM.includes(npc)) return 'voice.warm';
  if (npc === 'hale' || npc === 'hollis') return 'voice.gruff';
  return 'voice.soft';
}

// ------------------------------------------------------------------ actors
/** The player's clone (at a mark, or where the player stands). */
export const me = (at?: Target, facing?: Dir, extra: Record<string, unknown> = {}): Step =>
  ({ do: 'actor', id: 'me', player: true, ...(at ? { at } : {}), ...(facing ? { facing } : {}), ...extra });
/** A villager clone (actor id = npc id unless `id` is given in extra). */
export const cast = (npc: string, at: Target, facing: Dir = 'down', extra: Record<string, unknown> = {}): Step =>
  ({ do: 'actor', id: npc, npc, at: extra.anim === 'sit' ? seated(at) : at, facing, ...extra });
/**
 * Seated clones sit 3 px lower than the seat's feet line so they sort in front of the chair / bench sprite they sit on
 * (a clone exactly on the seat's foot line draws behind its back rail).
 */
const SEAT_DY = 3;
const seated = (t: Target): Target => (typeof t === 'string' ? { spot: t.replace(/^spot:/, ''), dy: SEAT_DY } : { ...t, dy: (t.dy ?? 0) + SEAT_DY });
/** A sprite prop or animal (a local sheet: `wild.cat`, `animal.duck`, `item.bell_mould` …). */
export const prop = (id: string, sheet: string, at: Target, extra: Record<string, unknown> = {}): Step =>
  ({ do: 'actor', id, sheet, at, ...extra });
/** Fade an actor out (and keep it gone). */
export const leave = (id: string, s = 0.6): Step => ({ do: 'actor', id, alpha: 0, s });
/** Fade an actor in (spawned with alpha 0 by `cast(…, { alpha: 0 })`). */
export const appear = (id: string, s = 0.6): Step => ({ do: 'actor', id, alpha: 1, s });
/** Change an actor's anim (sit, cheer, use, hold, sleep …); with `s` it holds then returns to idle. */
export const pose = (actor: string, anim: string, s?: number): Step =>
  (anim === 'sit' && s === undefined ? { do: 'actor', id: actor, anim: 'sit', at: { actor, dy: SEAT_DY } }
    : s === undefined ? { do: 'anim', actor, anim } : { do: 'anim', actor, anim, s });
export const face = (actor: string, dirOrTarget: Dir | Target): Step =>
  (typeof dirOrTarget === 'string' && ['up', 'down', 'left', 'right'].includes(dirOrTarget)
    ? { do: 'face', actor, dir: dirOrTarget } : { do: 'face', actor, toward: dirOrTarget });
/** Walk through one or more waypoints. */
export const walk = (actor: string, to: Target | Target[], pace: 'slow' | 'walk' | 'brisk' | 'run' | number = 'walk', extra: Record<string, unknown> = {}): Step =>
  ({ do: 'move', actor, path: Array.isArray(to) ? to : [to], pace, ...extra });
/** Same as walk but does not wait (runs on in the background). */
export const stroll = (actor: string, to: Target | Target[], pace: 'slow' | 'walk' | 'brisk' | 'run' | number = 'walk', extra: Record<string, unknown> = {}): Step =>
  walk(actor, to, pace, { ...extra, wait: false });
export const emote = (actor: string, e: Emote, s = 1.4, wait = true): Step => ({ do: 'emote', actor, emote: e, s, wait });

// ------------------------------------------------------------------ words
/** A villager speaks: one or more pages. Inline `{e:happy}` switches the portrait mid-page. */
export const say = (npc: string, emotion: Emo, ...pages: string[]): Step =>
  ({ do: 'say', npc, emotion, voice: voiceOf(npc), text: pages.length === 1 ? pages[0] : pages });
/** A spirit / far voice (no box). */
export const whisper = (...pages: string[]): Step => ({ do: 'whisper', text: pages });
export const card = (title: string, text: string, s = 3.5): Step => ({ do: 'card', title, text, s });

/**
 * A choice the player makes in the villager's box, then the matching branch. `branches[i]` plays for option i;
 * the default (skip) is option `def`. Every branch is an inline list, so every path terminates.
 */
export function choose(npc: string, emotion: Emo, prompt: string, options: string[], branches: Step[][], def = 0, v = 'pick'): Step[] {
  const nest = (i: number): Step[] => (i >= branches.length - 1 ? branches[branches.length - 1] : [{ do: 'branch', var: v, eq: i, then: branches[i], else: nest(i + 1) }]);
  return [
    { do: 'say', npc, emotion, voice: voiceOf(npc), text: prompt, choices: options, set: v, default: def },
    ...nest(0),
  ];
}

// ------------------------------------------------------------------ time, camera, look, sound
export const wait = (s: number): Step => ({ do: 'wait', s });
export const together = (...steps: (Step | Step[])[]): Step => ({ do: 'together', steps });
export const pan = (to: Target, s = 1.2, extra: Record<string, unknown> = {}): Step => ({ do: 'camera', pan: to, s, ...extra });
export const follow = (actor: string | null): Step => ({ do: 'camera', follow: actor });
export const zoom = (z: number | 'reset'): Step => ({ do: 'camera', zoom: z });
export const shake = (n: number, s = 0.4): Step => ({ do: 'camera', shake: n, s });
export const look = (preset: string | null, s = 2, set?: Partial<AtmosphereState>): Step =>
  (preset === null ? { do: 'atmosphere', clear: true, s } : { do: 'atmosphere', preset, s, ...(set ? { set } : {}) });
export const sfx = (id: string | string[], at?: Target, volume = 1, pitch = 1): Step =>
  ({ do: 'sfx', id, ...(at ? { at } : {}), volume, pitch });
export const music = (id: string | null, fade = 2): Step => ({ do: 'music', id, fade });
export const fx = (preset: string, at: Target, extra: Record<string, unknown> = {}): Step => ({ do: 'fx', preset, at, ...extra });
export const light = (id: string, at: Target, radius: number, color: [number, number, number], extra: Record<string, unknown> = {}): Step =>
  ({ do: 'light', id, at, radius, color, intensity: 1, s: 0.8, ...extra });
export const lightOff = (id: string, s = 0.8): Step => ({ do: 'light', id, off: true, s });

// ------------------------------------------------------------------ outcomes (queued; committed by the system)
export const flag = (f: string): Step => ({ do: 'flag', flag: f });
export const bond = (npc: string, points: number): Step => ({ do: 'friendship', npc, points });
export const give = (item: string, qty = 1): Step => ({ do: 'give', item, qty });

// ------------------------------------------------------------------ framing
/** Open on a cut: black, marks, camera, look, then fade in. */
export function open(o: { cam: Target; actors: Step[]; look?: string; set?: Partial<AtmosphereState>; music?: string | null; zoom?: number }): Step[] {
  return [
    { do: 'fade', to: 'black', s: 0.5 },
    ...o.actors,
    { do: 'camera', pan: o.cam, s: 0 },
    ...(o.zoom ? [zoom(o.zoom)] : []),
    ...(o.look || o.set ? [{ do: 'atmosphere', ...(o.look ? { preset: o.look } : {}), ...(o.set ? { set: o.set } : {}), s: 0.01 }] : []),
    ...(o.music !== undefined ? [music(o.music, 2.5)] : []),
    { do: 'fade', to: 'clear', s: 0.9 },
  ];
}
/** End on a held beat and a fade to black (the system restores the screen and the real villagers). */
export const close = (beat = 0.8): Step[] => [wait(beat), { do: 'fade', to: 'black', s: 0.9 }, wait(0.2)];

// ------------------------------------------------------------------ triggers
/** Local player within r tiles of a spot (system `scenes`). */
export const near = (spot: string, r = 7): Condition => ({ custom: { id: 'scenes.near', args: { spot, r } } });
/** Scene not seen in the last `days` days (system `scenes`), for repeatable vignettes. */
export const rested = (id: string, days = 7): Condition => ({ custom: { id: 'scenes.rest', args: { id, days } } });
export const hearts = (npc: string, min: number): Condition => ({ hearts: { npc, min } });
export const all = (...c: Condition[]): Condition => ({ all: c });
export const anyOf = (...c: Condition[]): Condition => ({ any: c });
export const quest = (id: string, state: 'not_started' | 'active' | 'done' = 'active'): Condition => ({ quest: { id, state } });
export const h = (hh: number, mm = 0): number => hh * 60 + mm;
/** Weekdays: 0 = Mon … 6 = Sun. */
export const DOW = { mon: 0, tue: 1, wed: 2, thu: 3, fri: 4, sat: 5, sun: 6 } as const;
export const WET: Condition = { weather: ['rain', 'storm'] };
export const MIST: Condition = { weather: 'mist' };
export const DRY: Condition = { not: { weather: ['rain', 'storm', 'snow'] } };

/** Metadata the test and the screenplay printer read (kept beside the def, never used at play time). */
export interface VillageScene extends SceneDef {
  /** 'bond' (friendship), 'story' (storyline set-piece) or 'ambient' (repeatable vignette). */
  kind: 'bond' | 'story' | 'ambient';
  /** Villager and bond level for friendship scenes. */
  npc?: string;
  bonds?: number;
  /** Short premise, for the index. */
  title: string;
  /** Quest step this scene serves ("school_letter: Hear Juno out"). */
  serves?: string;
  /** Villagers this scene IS the conversation with: their quest `talk` objectives complete when it commits
   *  (committer `npc.talked`, system `scenes`). The call steps are queued first, so a skip still counts. */
  talks?: string[];
}
export const scene = (d: VillageScene): VillageScene =>
  (d.talks?.length ? { ...d, steps: [...d.talks.map((npc): Step => ({ do: 'call', id: 'npc.talked', args: { npc } })), ...d.steps] } : d);
