/**
 * Helpers for villager data files. The leading underscore keeps the content loader from registering this file.
 * Owner: cast (character designer).
 */
import type { Condition, ScheduleDef, ScheduleStop } from '@/core/schema';
import type { Dir } from '@/core/types';

/** 'H:MM' -> minutes since midnight. Hours run 6..26 ('25:30' = 01:30 the next morning, the clock's own range). */
export function at(hm: string): number {
  const [h, m] = hm.split(':').map(Number);
  return h * 60 + (m || 0);
}

/** One schedule stop: leave at `time` for `spot` on `map`, then face `facing` and do `doing`. */
export function s(time: string, map: string, spot: string, facing?: Dir, doing?: string): ScheduleStop {
  const stop: ScheduleStop = { time: at(time), map, spot };
  if (facing) stop.facing = facing;
  if (doing) stop.doing = doing;
  return stop;
}

/** A schedule; `when` omitted = default plan. */
export function plan(id: string, when: Condition | undefined, priority: number, stops: ScheduleStop[]): ScheduleDef {
  const d: ScheduleDef = { id, priority, stops };
  if (when) d.when = when;
  return d;
}

// Weekdays: 0 = Mon .. 6 = Sun.
export const MON = 0, TUE = 1, WED = 2, THU = 3, FRI = 4, SAT = 5, SUN = 6;
export const SCHOOL_DAYS = [MON, TUE, WED, THU, FRI];
export const WEEKEND = [SAT, SUN];
/** Every weekday except the given ones (for "rainy, but not on my day off"). */
export function except(...days: number[]): number[] {
  return [0, 1, 2, 3, 4, 5, 6].filter((d) => !days.includes(d));
}

// Weather groups.
export const WET: Condition = { weather: ['rain', 'storm'] };
export const MIST: Condition = { weather: 'mist' };
export const SNOW: Condition = { weather: 'snow' };

/**
 * Priority ladder used by every villager file (higher wins):
 *  0 default · 10 season · 20 weekday · 25 season+weekday · 30 weather · 35 weather+season/weekday · 40 special
 *  (Sable's mist days, Fen's cart days, closed-shop days that override weather).
 */
export const P = { base: 0, season: 10, day: 20, seasonDay: 25, weather: 30, weatherDay: 35, special: 40 } as const;

/** Map id used for "not in the valley today" (Fen between visits, Sable on clear days). See README. */
export const OFFSTAGE = 'offstage';
