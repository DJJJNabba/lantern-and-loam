/**
 * Opening hours. `ShopDef.hours` / `ShopDef.closed` are the base; `ShopExtras` (this file's table, extendable with
 * `shops.registerHours`) adds what the schema cannot say: lunch breaks, per-weekday and per-season hours, substitute
 * keepers, where the counters are, an open condition (night market), an open sound and an eat-here counter.
 * Pure functions; unit-tested.
 */
import type { Condition } from '@/core/schema/common';
import type { ShopDef } from '@/core/schema/craft';
import { DAY_END_MIN, DAY_START_MIN, WEEKDAYS, type Season } from '@/core/types';

export type Span = [number, number];
/** Where a shop's counter is: keeper presence is checked with `npc.isAt(keeper, map, spot)`. */
export interface CounterRef { map: string; spot: string }

export interface ShopExtras {
  /** Other villagers who may serve (Maribel at the Pantry, Wren at the Kettle & Crane). */
  substitutes?: string[];
  /** Closed spans inside the opening hours (lunch). */
  breaks?: Span[];
  /** Weekday (0 = Mon) -> replacement opening spans for that day. */
  days?: Partial<Record<number, Span[]>>;
  /** Season -> replacement opening span. */
  seasons?: Partial<Record<Season, Span>>;
  /** Known counter positions (first is the main one). Used by `isOpenNow` / `offerFor` for keeper presence. */
  counters?: CounterRef[];
  /** Extra condition for the shop to exist at all today (e.g. the night market needs the Craft lantern). */
  openWhen?: Condition;
  /** Sfx played when the shop screen opens (Fen's bell). */
  openSfx?: string;
  /** Edible stock can be eaten on the spot (the inn). */
  eatHere?: boolean;
}

const C = (map: string, spot = 'counter'): CounterRef => ({ map, spot });

/**
 * Built-in extras derived from docs/design/cast.md "Shop hours", aligned with the keepers' real schedules in
 * src/content/npcs (integration pass, wave 4: Sunday hours at the forge, teahouse and lodge, Garrick's porch lunch,
 * Fen's lunch, Odessa's post counter). Other errands show a "Back at" note from the keeper's plan (core.keeperBack).
 */
export const SHOP_EXTRAS: Record<string, ShopExtras> = {
  pantry: { substitutes: ['maribel'], counters: [C('int.pantry'), C('int.pantry', 'post.counter')] },
  forge: { breaks: [[720, 765]], days: { 6: [[540, 780], [900, 1020]] }, counters: [C('int.smithy')] },
  carpentry: { counters: [C('int.carpenter')], days: { 1: [[540, 780]], 3: [[540, 780]], 5: [[540, 780], [960, 1080]] } },
  teahouse: { substitutes: ['wren'], days: { 6: [[540, 720], [900, 1080]] }, counters: [C('int.teahouse'), C('int.teahouse', 'counter.2')] },
  fishmonger: { breaks: [[750, 780]], counters: [C('kettlewick', 'fishmonger.stall'), C('int.fishmonger')] },
  apothecary: { seasons: { autumn: [540, 900] }, counters: [C('int.apothecary')] },
  pasture: { counters: [C('int.pasture_hut')] },
  lodge: { breaks: [[720, 840]], days: { 1: [[480, 660], [780, 1050]], 6: [[540, 780]] }, counters: [C('int.lodge')] },
  inn: { counters: [C('int.inn')], eatHere: true },
  fen_cart: { breaks: [[780, 930]], counters: [C('terrace_road', 'fen.cart'), C('terrace_road', 'ropeway.station.cart')], openSfx: 'chime.gust' },
  night_market: { openWhen: { flag: 'lantern.craft' }, openSfx: 'chime.gust' },
};

/** Opening spans for a given weekday/season (empty = closed all day). */
export function spansFor(def: Pick<ShopDef, 'hours' | 'closed'>, ex: ShopExtras | undefined, dow: number, season: Season): Span[] {
  if (def.closed?.includes(dow)) return [];
  let spans: Span[] = [def.hours ? [def.hours[0], def.hours[1]] : [DAY_START_MIN, DAY_END_MIN]];
  const day = ex?.days?.[dow];
  if (day) spans = day.map((s) => [s[0], s[1]] as Span);
  else if (ex?.seasons?.[season]) spans = [[...ex.seasons[season]!] as Span];
  for (const b of ex?.breaks ?? []) {
    const out: Span[] = [];
    for (const [a, z] of spans) {
      if (b[1] <= a || b[0] >= z) { out.push([a, z]); continue; }
      if (b[0] > a) out.push([a, b[0]]);
      if (b[1] < z) out.push([b[1], z]);
    }
    spans = out;
  }
  return spans;
}

export type TimeReason = 'open' | 'closed_day' | 'before' | 'break' | 'after';
export interface TimeStatus { open: boolean; reason: TimeReason; /** Next opening minute today, if any. */ opens?: number; /** End of the current span when open. */ closes?: number }

export function timeStatus(def: Pick<ShopDef, 'hours' | 'closed'>, ex: ShopExtras | undefined, minutes: number, dow: number, season: Season): TimeStatus {
  const spans = spansFor(def, ex, dow, season);
  if (!spans.length) return { open: false, reason: 'closed_day' };
  for (const [a, z] of spans) if (minutes >= a && minutes < z) return { open: true, reason: 'open', closes: z };
  const next = spans.find(([a]) => a > minutes);
  if (!next) return { open: false, reason: 'after' };
  return { open: false, reason: minutes < spans[0]![0] ? 'before' : 'break', opens: next[0] };
}

/** "8:00 am" style formatter used when no clock is available (tests). */
export function fmtTime(min: number): string {
  const m = ((min % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60), mm = m % 60;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(mm).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
}

const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** Human summary: "8:00 am – 5:00 pm, closed Fridays" / "Tuesdays and Saturdays, 7:30 am – 6:30 pm". */
export function describeHours(def: Pick<ShopDef, 'hours' | 'closed'>, ex: ShopExtras | undefined, season: Season, fmt: (m: number) => string = fmtTime): string {
  const [a, z] = def.hours ?? [DAY_START_MIN, DAY_END_MIN];
  const span = ex?.seasons?.[season] ?? [a, z];
  const time = `${fmt(span[0])} – ${fmt(span[1])}`;
  const closed = def.closed ?? [];
  if (closed.length === 0) return time;
  if (closed.length >= 4) {
    const open = [0, 1, 2, 3, 4, 5, 6].filter((d) => !closed.includes(d)).map((d) => `${DAY_NAMES[d]}s`);
    return `${open.length > 1 ? `${open.slice(0, -1).join(', ')} and ${open[open.length - 1]}` : open[0] ?? 'never'}, ${time}`;
  }
  return `${time}, closed ${closed.map((d) => `${DAY_NAMES[d]}s`).join(' and ')}`;
}

export const weekdayShort = (d: number): string => WEEKDAYS[d] ?? '?';
