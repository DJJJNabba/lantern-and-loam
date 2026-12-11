/** Pure schedule helpers: pick the day plan, order stops, find the active stop. */
import type { Condition, NpcDef, ScheduleDef, ScheduleStop } from '@/core/schema';

/** Highest-priority schedule whose `when` holds (first listed wins a tie). Null if the villager has none that apply. */
export function pickSchedule(def: Pick<NpcDef, 'schedules'>, test: (c: Condition | undefined) => boolean): ScheduleDef | null {
  let best: ScheduleDef | null = null;
  let bestP = -Infinity;
  for (const s of def.schedules ?? []) {
    const p = s.priority ?? 0;
    if (p <= bestP) continue;
    let ok = false;
    try { ok = test(s.when); } catch { ok = false; }
    if (ok) { best = s; bestP = p; }
  }
  return best;
}

/** Stops sorted by time (stable), dropping malformed ones. */
export function orderStops(stops: readonly ScheduleStop[]): ScheduleStop[] {
  return stops
    .filter((s) => s && typeof s.time === 'number' && typeof s.map === 'string' && typeof s.spot === 'string')
    .map((s, i) => ({ s, i }))
    .sort((a, b) => a.s.time - b.s.time || a.i - b.i)
    .map(({ s }) => ({ ...s }));
}

/** Index of the last stop whose departure time has passed (-1 = before the first stop: still at home). */
export function activeStop(stops: readonly ScheduleStop[], minutes: number): number {
  let idx = -1;
  for (let i = 0; i < stops.length; i++) if (stops[i]!.time <= minutes) idx = i;
  return idx;
}

/** The stop that covers most of the working day (09:00-18:00): "where they usually are". */
export function usualStop(stops: readonly ScheduleStop[]): ScheduleStop | null {
  let best: ScheduleStop | null = null;
  let bestLen = -1;
  for (let i = 0; i < stops.length; i++) {
    const a = Math.max(stops[i]!.time, 540);
    const b = Math.min(stops[i + 1]?.time ?? 1560, 1080);
    if (b - a > bestLen) { bestLen = b - a; best = stops[i]!; }
  }
  return best;
}

/** "teahouse.garden" -> "teahouse garden"; "square.noodle_stool.3" -> "square noodle stool". */
export function humanSpot(spot: string): string {
  return spot.split('.').filter((p) => !/^\d+$/.test(p)).join(' ').replace(/_/g, ' ');
}
