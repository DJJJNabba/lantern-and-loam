/**
 * Shorthand for the romance scene files (owner: scenes-a). The leading underscore keeps the content loader from
 * registering this file. Every helper returns a plain step / condition object of the cutscene vocabulary
 * (src/systems/cutscenes/README.md) — nothing here runs code at play time.
 */
import type { CutsceneStep } from '@/core/apis';
import type { Condition } from '@/core/schema/common';
import type { Dir, RGB, Season } from '@/core/types';
import type { CutsceneWhen, SceneDef, Target } from '@/systems/cutscenes/types';

export type Step = CutsceneStep;
export type { SceneDef, Target };

export const ROMANCEABLE = ['wren', 'tobin', 'sorrel', 'ilka', 'kesh', 'maribel', 'dorian', 'lune'] as const;
export type Courtable = (typeof ROMANCEABLE)[number];

// ------------------------------------------------------------------------------------------------ conditions
/** 'H:MM' (hours 6..26) -> minutes since midnight. */
export const hm = (s: string): number => { const [h, m] = s.split(':').map(Number); return h * 60 + (m || 0); };
export const span = (a: string, b: string): [number, number] => [hm(a), hm(b)];
export const MON = 0, TUE = 1, WED = 2, THU = 3, FRI = 4, SAT = 5, SUN = 6;

export const status = (npc: string, s: 'courting' | 'partner' | ('courting' | 'partner')[]): Condition =>
  ({ custom: { id: 'npc.status', args: { npc, status: s } } });
/** The player is partnered with a courtable villager other than `npc`. */
export const taken = (npc: string): Condition => ({ any: ROMANCEABLE.filter((n) => n !== npc).map((n) => status(n, 'partner')) });
export const free = (npc: string): Condition => ({ not: taken(npc) });
export const bonds = (npc: string, min: number): Condition => ({ hearts: { npc, min } });

const FESTIVAL_DAYS: [Season, number][] = [
  ['spring', 13], ['spring', 26], ['summer', 11], ['summer', 27], ['autumn', 14], ['autumn', 28], ['winter', 12], ['winter', 28],
];
/** Scenes never fire on a festival day (festivals stage the village themselves). */
export const NO_FESTIVAL: Condition = { not: { any: FESTIVAL_DAYS.map(([season, day]) => ({ season, day })) } };

/** Shared flags set by these scenes (README: Flags). */
export const F = {
  heart: (npc: string, n: number) => `romance.${npc}.h${n}`,
  courting: (npc: string) => `romance.${npc}.courting`,
  date: (npc: string, n: number) => `romance.${npc}.date${n}`,
  partnered: (npc: string) => `romance.${npc}.partnered`,
  home: (npc: string) => `romance.${npc}.home`,
};

interface Where { map?: string | string[]; zone?: string; time?: [number, number]; cond?: Condition[] }

/** Friendship milestone trigger: N bonds, the previous milestone scene seen (flag), no festival, lower first. */
export function friendWhen(npc: string, n: number, w: Where): CutsceneWhen {
  const prev = n > 2 ? [{ flag: F.heart(npc, n - 2) }] : [];
  return {
    map: w.map, ...(w.zone ? { zone: w.zone } : {}), ...(w.time ? { time: w.time } : {}),
    priority: 30 - n, delay: 0.6,
    cond: { all: [bonds(npc, n), NO_FESTIVAL, ...prev, ...(w.cond ?? [])] },
  };
}

/**
 * Courtship trigger: courting (or partner) status plus extra conditions; higher priority than friendship.
 * Order is enforced here (fix-story): the bouquet scene (courting, priority 60) waits for the 8-bond scene, the dates
 * (courting, default priority) for the bouquet scene, the confession (partner, priority 70) for the 10-bond scene.
 */
export function courtWhen(npc: string, w: Where & { status: 'courting' | 'partner'; priority?: number }): CutsceneWhen {
  const prio = w.priority ?? 40;
  const after: Condition[] =
    w.status === 'courting' && prio === 60 ? [{ flag: F.heart(npc, 8) }]
      : w.status === 'courting' ? [{ flag: F.courting(npc) }]
        : w.status === 'partner' && prio === 70 ? [{ flag: F.heart(npc, 10) }]
          : [];
  return {
    ...(w.map ? { map: w.map } : {}), ...(w.zone ? { zone: w.zone } : {}), ...(w.time ? { time: w.time } : {}),
    priority: prio, delay: 0.8,
    cond: { all: [status(npc, w.status), NO_FESTIVAL, ...after, ...(w.cond ?? [])] },
  };
}

// ------------------------------------------------------------------------------------------------ cast & props
export const me = (at?: Target, facing?: Dir, extra: Record<string, unknown> = {}): Step =>
  ({ do: 'actor', id: 'me', player: true, ...(at !== undefined ? { at } : {}), ...(facing ? { facing } : {}), ...extra });
/** Spawn a villager clone (hides the real one locally). `id` defaults to the npc id. */
export const cast = (npc: string, at: Target, facing: Dir = 'down', extra: Record<string, unknown> = {}): Step =>
  ({ do: 'actor', id: npc, npc, at, facing, ...extra });
/** A local prop sprite (item icons for things in hands, furniture, a boat). */
export const prop = (id: string, sheet: string, at: Target, extra: Record<string, unknown> = {}): Step =>
  ({ do: 'object', id, sheet, at, shadow: 'none', ...extra });
/** Move / fade / lift an existing actor or prop. */
export const set = (id: string, fields: Record<string, unknown>): Step => ({ do: 'actor', id, ...fields });
export const gone = (id: string): Step => ({ do: 'actor', id, remove: true });
export const fadeOut = (id: string, s = 0.8): Step => ({ do: 'actor', id, alpha: 0, s });

// ------------------------------------------------------------------------------------------------ blocking
interface MoveOpts { pace?: 'slow' | 'walk' | 'brisk' | 'run' | number; facing?: Dir; wait?: boolean; find?: boolean; then?: string; anim?: string }
export const walk = (actor: string, to: Target | Target[], o: MoveOpts = {}): Step =>
  ({ do: 'move', actor, ...(Array.isArray(to) ? { path: to } : { to }), ...o });
const DIRS = ['up', 'down', 'left', 'right'];
export const face = (actor: string, d: Dir | Target): Step =>
  (typeof d === 'string' && DIRS.includes(d) ? { do: 'face', actor, dir: d } : { do: 'face', actor, toward: d });
export const anim = (actor: string, a: string, s?: number, then?: string | null): Step =>
  ({ do: 'anim', actor, anim: a, ...(s !== undefined ? { s } : {}), ...(then !== undefined ? { then } : {}) });
export const emote = (actor: string, e: string, wait = true, s = 1.4): Step => ({ do: 'emote', actor, emote: e, s, wait });
export const wait = (s: number): Step => ({ do: 'wait', s });
export const together = (...steps: (Step | Step[])[]): Step => ({ do: 'together', steps });

// ------------------------------------------------------------------------------------------------ talk
/** A line (or pages) from a villager; `emotion` = portrait frame (neutral happy sad angry surprised blush). */
export const say = (npc: string, text: string | string[], emotion?: string): Step =>
  ({ do: 'say', npc, text, ...(emotion ? { emotion } : {}) });
/** A narrator / non-portrait line (the player's own thought, a sign). */
export const note = (text: string | string[], speaker?: string): Step => ({ do: 'say', text, ...(speaker ? { speaker } : {}) });
/** The scene's choice: the answer index goes to var `pick` (default 0 when skipped). */
export const ask = (npc: string, text: string | string[], choices: string[], emotion?: string): Step =>
  ({ do: 'say', npc, text, choices, set: 'pick', default: 0, ...(emotion ? { emotion } : {}) });
/** One branch per answer of the last `ask`. */
export const pick = (...opts: Step[][]): Step[] => opts.map((then, i) => ({ do: 'branch', var: 'pick', eq: i, then }));
export const when = (cond: Condition, then: Step[], otherwise?: Step[]): Step =>
  ({ do: 'branch', cond, then, ...(otherwise ? { else: otherwise } : {}) });

// ------------------------------------------------------------------------------------------------ camera, light, sound
export const pan = (target: Target, s = 1.2, extra: Record<string, unknown> = {}): Step => ({ do: 'camera', pan: target, s, ...extra });
export const follow = (actor: string | null): Step => ({ do: 'camera', follow: actor });
export const zoom = (z: number | 'reset'): Step => ({ do: 'camera', zoom: z });
export const shake = (n: number, s = 0.4): Step => ({ do: 'camera', shake: n, s });
export const fade = (to: 'black' | 'clear' | 'white', s = 0.6): Step => ({ do: 'fade', to, s });
export const sfx = (id: string | string[], at?: Target, volume?: number): Step =>
  ({ do: 'sfx', id, ...(at !== undefined ? { at } : {}), ...(volume !== undefined ? { volume } : {}) });
export const music = (id: string | null, fadeS = 2): Step => ({ do: 'music', id, fade: fadeS });
export const ambience = (layers: Record<string, number>, fadeS = 2): Step => ({ do: 'ambience', layers, fade: fadeS });
export const atmo = (preset: string | null, s = 2, extra: Record<string, unknown> = {}): Step =>
  (preset === null ? { do: 'atmosphere', clear: true, s } : { do: 'atmosphere', preset, s, ...extra });
export const look = (setv: Record<string, unknown>, s = 2): Step => ({ do: 'atmosphere', set: setv, s });
export const fx = (preset: string, at: Target, extra: Record<string, unknown> = {}): Step => ({ do: 'fx', preset, at, ...extra });
export const light = (id: string, at: Target, radius: number, color: RGB, intensity = 1, s = 0.8, extra: Record<string, unknown> = {}): Step =>
  ({ do: 'light', id, at, radius, color, intensity, s, ...extra });
export const lightOff = (id: string, s = 0.8): Step => ({ do: 'light', id, off: true, s });
export const AMBER: RGB = [1, 0.78, 0.45];
export const WARM: RGB = [1, 0.66, 0.36];
export const MOON: RGB = [0.62, 0.74, 1];

// ------------------------------------------------------------------------------------------------ outcomes
export const friendship = (npc: string, points: number): Step => ({ do: 'friendship', npc, points });
export const flag = (f: string): Step => ({ do: 'flag', flag: f });
export const give = (item: string, qty = 1): Step => ({ do: 'give', item, qty });

// ------------------------------------------------------------------------------------------------ openings & endings
/**
 * Cut in from black: everything in `setup` is placed while the screen is dark, the camera jumps to `camAt`, then
 * the picture fades up. Used when the trigger may fire while the player is far from the staging spot.
 */
export function cutIn(camAt: Target, setup: Step[], s = 1): Step[] {
  return [fade('black', 0.5), ...setup, pan(camAt, 0), wait(0.2), fade('clear', s)];
}
/** End on black (the stage restores the picture and the camera after the scene). */
export const fin = (s = 1): Step => fade('black', s);
