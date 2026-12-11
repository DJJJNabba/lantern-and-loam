/** Pure helpers: total a shipment into summary lines, roll the 28-day ledger, almanac wisdom and weather words. */
import type { GameDate, ItemStack, Season, Weather } from '@/core/types';
import type { LoreDef } from '@/core/schema/story';
import { CATEGORIES, type LedgerDay, type LedgerState, type ShipCategory, type ShipEntry, type SummaryLine } from './types';

export const LEDGER_DAYS = 28;
/** Max item stacks listed per summary line (totals stay exact). */
export const LINE_ITEMS = 24;

export interface Totalled { lines: SummaryLine[]; total: number; perStack: { stack: ItemStack; value: number }[] }

/** Group a shipment by category (merging equal id+quality+meta), in CATEGORIES order. */
export function totalShipment(
  entries: readonly ShipEntry[],
  valueOf: (e: ShipEntry) => number,
  categoryOf: (id: string) => ShipCategory,
): Totalled {
  const byCat = new Map<ShipCategory, SummaryLine>();
  const perStack: Totalled['perStack'] = [];
  let total = 0;
  for (const e of entries) {
    const value = valueOf(e);
    if (value <= 0 || e.stack.qty <= 0) continue;
    perStack.push({ stack: e.stack, value });
    total += value;
    const cat = categoryOf(e.stack.id);
    let line = byCat.get(cat);
    if (!line) { line = { cat, total: 0, items: [] }; byCat.set(cat, line); }
    line.total += value;
    const key = stackKey(e.stack);
    const same = line.items.find((i) => stackKey(i) === key);
    if (same) { same.qty += e.stack.qty; same.value += value; }
    else line.items.push({ id: e.stack.id, qty: e.stack.qty, quality: e.stack.quality ?? 0, value, ...(e.stack.meta ? { meta: e.stack.meta } : {}) });
  }
  const lines = CATEGORIES.map((c) => byCat.get(c)).filter((l): l is SummaryLine => !!l);
  for (const l of lines) { l.items.sort((a, b) => b.value - a.value); if (l.items.length > LINE_ITEMS) l.items.length = LINE_ITEMS; }
  return { lines, total, perStack };
}

export function stackKey(s: { id: string; quality?: number; meta?: unknown }): string {
  return `${s.id}|${s.quality ?? 0}|${s.meta ? JSON.stringify(s.meta) : ''}`;
}

/** Mutates a ledger draft: append tonight (keeping the last 28 nights) and add lifetime totals. */
export function recordNight(d: LedgerState, dayIndex: number, date: GameDate, t: Totalled): void {
  const cats = Object.fromEntries(CATEGORIES.map((c) => [c, 0])) as Record<ShipCategory, number>;
  for (const l of t.lines) cats[l.cat] = l.total;
  const day: LedgerDay = { dayIndex, date: { ...date }, total: t.total, cats };
  const days = [...d.days.filter((x) => x.dayIndex !== dayIndex), day].slice(-LEDGER_DAYS);
  d.days = days;
  for (const p of t.perStack) {
    const cur = d.lifetime[p.stack.id];
    d.lifetime[p.stack.id] = { qty: (cur?.qty ?? 0) + p.stack.qty, value: (cur?.value ?? 0) + p.value };
  }
  d.total += t.total;
  d.lastSold = dayIndex;
}

/** One line of almanac wisdom from LoreDefs of kind 'almanac' (deterministic for a given `r` in 0..1). */
export function pickWisdom(lore: readonly LoreDef[], r: number): string | null {
  const pages = lore.filter((l) => l.kind === 'almanac');
  const lines: string[] = [];
  for (const p of pages) {
    for (const raw of p.text.split('\n')) {
      const s = raw.trim();
      if (s.length < 12 || s.length > 86 || s.startsWith('(') || s.endsWith(':')) continue;
      lines.push(s);
    }
  }
  if (!lines.length) return null;
  return lines[Math.min(lines.length - 1, Math.floor(r * lines.length))];
}

export const SEASON_NAME: Record<Season, string> = { spring: 'Mistbloom', summer: 'Highsun', autumn: 'Lanternfall', winter: 'Stillsnow' };
export const SEASON_LINE: Record<Season, string> = {
  spring: 'The mist lifts off the terraces and the first green shoots find the light.',
  summer: 'Long days, loud cicadas, and water worth more than chimes.',
  autumn: 'The hills turn to ember and the lanterns come out early.',
  winter: 'The valley holds its breath under the snow. Rest, mend and plan.',
};
export const WEEKDAY_NAME = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;

export const WEATHER_WORD: Record<Weather, string> = {
  clear: 'Clear', cloudy: 'Cloudy', mist: 'Mist', rain: 'Rain', storm: 'Storm', snow: 'Snow', wind: 'Windy',
};
export const FORECAST_LINE: Record<Weather, string> = {
  clear: 'Clear skies and a long sun.',
  cloudy: 'A grey, quiet sky.',
  mist: 'Mist on the terraces. Good for tea.',
  rain: 'Rain. The crops will drink.',
  storm: 'Storms. Keep off the ridges.',
  snow: 'Snow, soft and steady.',
  wind: 'Wind in the cedars, petals on the move.',
};

/** The villager who plausibly carried a collapsed farmer home, by the map they fell on. */
export function rescuerFor(mapId: string): string {
  const m = mapId.toLowerCase();
  if (m.startsWith('depths') || m.startsWith('mine') || m === 'hollow_stair') return 'garrick';
  if (m === 'cedarhush' || m === 'whisperstalk' || m === 'spirit_glade') return 'hollis';
  if (m === 'mirror_tarn' || m === 'paddies') return 'kesh';
  return 'posy';
}

/** Where they found you, for the note. */
export function placePhrase(mapId: string): string {
  const m = mapId.toLowerCase();
  if (m.startsWith('depths') || m.startsWith('mine') || m === 'hollow_stair') return 'in the Depths';
  if (m === 'cedarhush' || m === 'whisperstalk' || m === 'spirit_glade') return 'among the cedars';
  if (m === 'mirror_tarn' || m === 'paddies') return 'by the water';
  if (m === 'farm' || m.startsWith('int.farm')) return 'out in the fields';
  return 'on the road';
}
