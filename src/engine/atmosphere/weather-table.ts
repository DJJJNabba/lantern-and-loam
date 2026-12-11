/**
 * Weather as gameplay: season-weighted tables for tomorrow's weather. Pure and deterministic given the rng.
 * Mist is common in spring/autumn, storms belong to summer, snow to winter; festival days are forced clear and the
 * very first day of a save is clear (the clock store starts that way).
 */
import { DAYS_PER_SEASON, SEASONS, type GameDate, type Season, type Weather } from '@/core/types';
import { WEATHERS } from './weather';

export type WeatherTable = Readonly<Record<Weather, number>>;

/** Relative weights per season (they need not sum to 100). */
export const WEATHER_TABLES: Readonly<Record<Season, WeatherTable>> = {
  spring: { clear: 34, cloudy: 16, mist: 22, rain: 20, storm: 2, snow: 0, wind: 6 },
  summer: { clear: 46, cloudy: 12, mist: 6, rain: 12, storm: 14, snow: 0, wind: 10 },
  autumn: { clear: 32, cloudy: 18, mist: 22, rain: 16, storm: 2, snow: 0, wind: 10 },
  winter: { clear: 34, cloudy: 20, mist: 10, rain: 0, storm: 0, snow: 30, wind: 6 },
};

/** Weather tends to linger: today's weather gets this weight multiplier for tomorrow (storms never repeat). */
export const PERSISTENCE = 1.4;

/** Fallback festival days (GDD §11) used when no FestivalDef content is registered. */
export const DEFAULT_FESTIVAL_DAYS: readonly { season: Season; day: number }[] = [
  { season: 'spring', day: 13 }, { season: 'spring', day: 26 }, { season: 'summer', day: 11 }, { season: 'summer', day: 27 },
  { season: 'autumn', day: 14 }, { season: 'autumn', day: 28 }, { season: 'winter', day: 12 }, { season: 'winter', day: 28 },
];

export interface RngLike { next(): number }

export interface PickOpts {
  /** Today's weather (adds persistence). */
  today?: Weather;
  /** The date being picked is a festival: forced clear. */
  festival?: boolean;
  /** Override tables (tests, mods). */
  tables?: Readonly<Record<Season, WeatherTable>>;
  persistence?: number;
}

/** Pick the weather of a day in `season`. */
export function pickWeather(rng: RngLike, season: Season, opts: PickOpts = {}): Weather {
  if (opts.festival) return 'clear';
  const table = (opts.tables ?? WEATHER_TABLES)[season] ?? WEATHER_TABLES.spring;
  const persist = opts.persistence ?? PERSISTENCE;
  let total = 0;
  const w: number[] = [];
  for (const k of WEATHERS) {
    let v = Math.max(0, table[k] ?? 0);
    if (opts.today === k && k !== 'storm' && v > 0) v *= persist;
    w.push(v); total += v;
  }
  if (total <= 0) return 'clear';
  let r = rng.next() * total;
  for (let i = 0; i < WEATHERS.length; i++) { r -= w[i]; if (r < 0) return WEATHERS[i]; }
  return 'clear';
}

/** The date `days` after `d`. */
export function addDays(d: GameDate, days: number): GameDate {
  let { year, day } = d;
  let si = SEASONS.indexOf(d.season);
  day += days;
  while (day > DAYS_PER_SEASON) { day -= DAYS_PER_SEASON; si++; if (si >= SEASONS.length) { si = 0; year++; } }
  return { year, season: SEASONS[si], day };
}

export const isFestivalDay = (d: GameDate, festivals: readonly { season: Season; day: number }[]): boolean =>
  festivals.some((f) => f.season === d.season && f.day === d.day);

/** Share of each weather over `days` picks (for tests and tuning). */
export function weatherDistribution(rng: RngLike, season: Season, days: number, chain = false): Record<Weather, number> {
  const count = Object.fromEntries(WEATHERS.map((k) => [k, 0])) as Record<Weather, number>;
  let today: Weather = 'clear';
  for (let i = 0; i < days; i++) {
    today = pickWeather(rng, season, chain ? { today } : {});
    count[today]++;
  }
  for (const k of WEATHERS) count[k] /= days;
  return count;
}
