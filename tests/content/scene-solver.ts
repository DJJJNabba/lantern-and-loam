/**
 * Scene trigger solver (owner: fix-story): turn a cutscene `when` into ONE concrete plausible game state that should
 * satisfy it (date, weather, time, map + where to stand, flags, bonds, courtship status, quest states, items, custom
 * predicates). Pure; the sweep (tests/content/scene_triggers.test.ts) applies the plan to a real headless game and
 * lets the real cutscenes system decide. `any` takes the first branch that does not contradict the plan so far.
 */
import type { Condition } from '@/core/schema';
import type { Season, Weather } from '@/core/types';

export const ROMANCEABLE = ['wren', 'tobin', 'sorrel', 'ilka', 'kesh', 'maribel', 'dorian', 'lune'];
const SEASONS: Season[] = ['spring', 'summer', 'autumn', 'winter'];
const WEATHERS: Weather[] = ['clear', 'cloudy', 'rain', 'storm', 'mist', 'snow', 'wind'];

export interface Plan {
  seasons: Season[] | null;
  days: number[] | null;
  dows: number[] | null;
  year: number | null;
  weathers: Weather[] | null;
  notWeathers: Set<Weather>;
  notDates: { season?: Season | Season[]; day?: number | [number, number] }[];
  flags: Set<string>;
  notFlags: Set<string>;
  hearts: Map<string, { min: number; max: number }>;
  status: Map<string, string>;
  notStatus: Map<string, Set<string>>;
  quests: Map<string, string>;
  items: Map<string, number>;
  near: { spot: string; r: number } | null;
  customs: Set<string>;
  /** Literals the solver could not express (the sweep reports them). */
  unknown: string[];
  time: [number, number] | null;
}

export function emptyPlan(): Plan {
  return {
    seasons: null, days: null, dows: null, year: null, weathers: null, notWeathers: new Set(), notDates: [], flags: new Set(),
    notFlags: new Set(), hearts: new Map(), status: new Map(), notStatus: new Map(), quests: new Map(), items: new Map(),
    near: null, customs: new Set(), unknown: [], time: null,
  };
}

const list = <T>(v: T | T[] | undefined): T[] => (v === undefined ? [] : Array.isArray(v) ? v : [v]);
const range = (d: number | [number, number]): number[] => (Array.isArray(d) ? Array.from({ length: d[1] - d[0] + 1 }, (_, i) => d[0] + i) : [d]);
const meet = <T>(a: T[] | null, b: T[]): T[] => (a === null ? b : a.filter((x) => b.includes(x)));

function clone(p: Plan): Plan {
  return {
    ...p, seasons: p.seasons && [...p.seasons], days: p.days && [...p.days], dows: p.dows && [...p.dows],
    weathers: p.weathers && [...p.weathers], notWeathers: new Set(p.notWeathers), notDates: [...p.notDates], flags: new Set(p.flags),
    notFlags: new Set(p.notFlags), hearts: new Map(p.hearts), status: new Map(p.status),
    notStatus: new Map([...p.notStatus].map(([k, v]) => [k, new Set(v)])), quests: new Map(p.quests), items: new Map(p.items),
    customs: new Set(p.customs), unknown: [...p.unknown], time: p.time && [...p.time] as [number, number],
  };
}

/** Is the plan still consistent (cheap checks only)? */
function ok(p: Plan): boolean {
  if (p.seasons && !p.seasons.length) return false;
  if (p.days && !p.days.length) return false;
  if (p.dows && !p.dows.length) return false;
  if (p.weathers && !p.weathers.filter((w) => !p.notWeathers.has(w)).length) return false;
  for (const f of p.flags) if (p.notFlags.has(f)) return false;
  for (const [n, h] of p.hearts) if (h.min > h.max) return false;
  for (const [n, s] of p.status) if (p.notStatus.get(n)?.has(s)) return false;
  // one partner per player
  if ([...p.status.values()].filter((s) => s === 'partner').length > 1) return false;
  return true;
}

function negate(c: Condition, p: Plan): void {
  // not { weather } / not { flag } / not { any: [...] } / not { season, day } / not taken (any status partner)
  if (c.any) { for (const x of c.any) negate(x, p); return; }
  if (c.all && c.all.length === 1) { negate(c.all[0]!, p); return; }
  const keys = Object.keys(c).filter((k) => (c as Record<string, unknown>)[k] !== undefined);
  if (keys.length === 1 && c.weather) { for (const w of list(c.weather)) p.notWeathers.add(w); return; }
  if (keys.length === 1 && c.flag) { for (const f of list(c.flag)) p.notFlags.add(f); return; }
  if (keys.length === 1 && c.dayOfWeek !== undefined) { const no = list(c.dayOfWeek); p.dows = meet(p.dows, [0, 1, 2, 3, 4, 5, 6].filter((d) => !no.includes(d))); return; }
  if (keys.every((k) => k === 'season' || k === 'day')) { p.notDates.push({ season: c.season, day: c.day }); return; }
  if (keys.length === 1 && c.custom?.id === 'npc.status') {
    const a = c.custom.args as { npc: string; status: string | string[] };
    const s = p.notStatus.get(a.npc) ?? new Set<string>();
    for (const x of list(a.status)) s.add(x);
    p.notStatus.set(a.npc, s);
    return;
  }
  if (keys.length === 1 && c.quest) { if (!p.quests.has(c.quest.id)) p.quests.set(c.quest.id, c.quest.state === 'active' ? 'not_started' : 'active'); return; }
  if (keys.length === 1 && c.hasItem) return; // the player carries nothing by default
  p.unknown.push(`not ${JSON.stringify(c)}`);
}

export function solve(c: Condition | undefined, p: Plan = emptyPlan()): Plan {
  if (!c) return p;
  if (c.season !== undefined) p.seasons = meet(p.seasons, list(c.season));
  if (c.day !== undefined) p.days = meet(p.days, range(c.day));
  if (c.dayOfWeek !== undefined) p.dows = meet(p.dows, list(c.dayOfWeek));
  if (c.year !== undefined) p.year = Array.isArray(c.year) ? c.year[0] : c.year;
  if (c.time) p.time = c.time;
  if (c.weather !== undefined) p.weathers = meet(p.weathers, list(c.weather));
  for (const f of list(c.flag)) p.flags.add(f);
  for (const f of list(c.notFlag)) p.notFlags.add(f);
  if (c.hearts) {
    const h = p.hearts.get(c.hearts.npc) ?? { min: 0, max: 10 };
    p.hearts.set(c.hearts.npc, { min: Math.max(h.min, c.hearts.min ?? 0), max: Math.min(h.max, c.hearts.max ?? 10) });
  }
  if (c.quest) p.quests.set(c.quest.id, c.quest.state);
  if (c.hasItem) p.items.set(c.hasItem.id, Math.max(p.items.get(c.hasItem.id) ?? 0, c.hasItem.qty ?? 1));
  if (c.chance !== undefined) p.unknown.push('chance');
  if (c.map !== undefined) p.unknown.push('map in cond');
  if (c.custom) {
    const a = (c.custom.args ?? {}) as Record<string, unknown>;
    switch (c.custom.id) {
      case 'npc.status': for (const s of list(a.status as string | string[])) { p.status.set(String(a.npc), s); break; } break;
      case 'scenes.near': case 'story.near': p.near = { spot: String(a.spot), r: typeof a.r === 'number' ? a.r : c.custom.id === 'story.near' ? 4 : 6 }; break;
      default: p.customs.add(c.custom.id);
    }
  }
  for (const x of c.all ?? []) solve(x, p);
  if (c.any?.length) {
    let chosen: Plan | null = null;
    for (const x of c.any) { const q = solve(x, clone(p)); if (ok(q)) { chosen = q; break; } }
    Object.assign(p, chosen ?? solve(c.any[0], clone(p)));
  }
  if (c.not) negate(c.not, p);
  return p;
}

const FESTIVAL_DAYS: [Season, number][] = [
  ['spring', 13], ['spring', 26], ['summer', 11], ['summer', 27], ['autumn', 14], ['autumn', 28], ['winter', 12], ['winter', 28],
];

/** Concrete date/weather for a plan (null = unsatisfiable). Day 1 of a season is a Monday. */
export function concretize(p: Plan): { season: Season; day: number; year: number; weather: Weather } | null {
  const seasons = p.seasons ?? SEASONS;
  const weathers = (p.weathers ?? WEATHERS).filter((w) => !p.notWeathers.has(w));
  const pickW = (s: Season): Weather | undefined => {
    const fit = weathers.filter((w) => (w === 'snow' ? s === 'winter' : true));
    return fit.includes('clear') ? 'clear' : fit[0];
  };
  for (const season of seasons) {
    const weather = pickW(season);
    if (!weather) continue;
    for (const day of p.days ?? Array.from({ length: 28 }, (_, i) => i + 1)) {
      if (p.dows && !p.dows.includes((day - 1) % 7)) continue;
      const blocked = p.notDates.some((d) => (d.season === undefined || list(d.season).includes(season)) && (d.day === undefined || range(d.day).includes(day)));
      if (blocked) continue;
      // prefer non-festival days unless the scene names one
      if (!p.days && FESTIVAL_DAYS.some(([s, d]) => s === season && d === day)) continue;
      return { season, day, year: p.year ?? 1, weather };
    }
  }
  return null;
}
