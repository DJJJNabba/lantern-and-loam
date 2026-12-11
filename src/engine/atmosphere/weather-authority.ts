/**
 * Weather as gameplay (authority): picks tomorrow's weather every morning from the season tables (so the forecast is
 * known all day), remembers yesterday's weather in a shared store, registers the `rained_yesterday` / `misty`
 * conditions and the `weather` debug command.
 */
import type { Game } from '@/core/game';
import type { Store } from '@/core/net';
import type { Json, Weather } from '@/core/types';
import { WEATHERS } from './weather';
import { DEFAULT_FESTIVAL_DAYS, addDays, isFestivalDay, pickWeather } from './weather-table';

export interface WeatherMemory { yesterday: Weather; /** Most recent first, up to 7 days. */ recent: Weather[] }

export const WEATHER_STORE = 'atmosphere.weather';

export interface WeatherAuthorityHooks {
  /** Snap the visual weather blend (debug `weather <id> now`). */
  snap(): void;
  /** True while this morning's ground mist is visible (for `misty` with `{ morning: true }`). */
  morningMist(): boolean;
}

const isWeather = (s: string | undefined): s is Weather => !!s && (WEATHERS as readonly string[]).includes(s);

export function festivalsOf(game: Game): readonly { season: Game['clock']['season']; day: number }[] {
  try {
    const all = game.content.festivals?.all?.() ?? [];
    if (all.length) return all.map((f) => ({ season: f.season, day: f.day }));
  } catch { /* registry missing */ }
  return DEFAULT_FESTIVAL_DAYS;
}

/** Deterministic pick of the weather for the day after today (authority rng, reseeded per day by the kernel). */
export function pickTomorrow(game: Game): Weather {
  const date = addDays(game.clock.date, 1);
  const rng = game.rng.stream(`atmosphere.weather:${game.clock.dayIndex + 1}`);
  return pickWeather(rng, date.season, { today: game.clock.weather, festival: isFestivalDay(date, festivalsOf(game)) });
}

export function installWeatherAuthority(game: Game, hooks: WeatherAuthorityHooks): Store<WeatherMemory> {
  const store = game.state.shared<WeatherMemory>(WEATHER_STORE, () => ({ yesterday: 'clear', recent: [] }));

  game.events.onAuthority('day:end', () => {
    const today = game.clock.weather;
    store.update((d) => {
      d.yesterday = today;
      d.recent.unshift(today);
      if (d.recent.length > 7) d.recent.length = 7;
    });
  });
  // The kernel reseeds the rng at priority 1000 on day:start; pick after that so the forecast is deterministic.
  game.events.onAuthority('day:start', () => { game.clock.setWeather(game.clock.weather, pickTomorrow(game)); }, 100);
  game.events.on('game:ready', (e) => {
    if (e.isNew && game.net.isAuthority) game.clock.setWeather(game.clock.weather, pickTomorrow(game));
  }, { authority: true });

  const wet = (w: Weather) => w === 'rain' || w === 'storm';
  game.conditions.register('rained_yesterday', () => wet(store.value.yesterday));
  game.conditions.register('misty', (args: Json | undefined) => {
    if (game.clock.weather === 'mist') return true;
    const morning = args === 'morning' || (typeof args === 'object' && args !== null && !Array.isArray(args) && args.morning === true);
    return morning && hooks.morningMist();
  });

  game.debug.command('weather', `weather <${WEATHERS.join('|')}> [tomorrow] [now] - set the weather ("now" skips the 20 s blend); no args shows it`, (args) => {
    const now = args.includes('now');
    const [w, t] = args.filter((a) => a !== 'now');
    if (!w) return `weather ${game.clock.weather}, tomorrow ${game.clock.tomorrow}, yesterday ${store.value.yesterday}`;
    if (!isWeather(w)) return `unknown weather "${w}"`;
    game.clock.setWeather(w, isWeather(t) ? t : undefined);
    if (now) hooks.snap();
    return `weather ${game.clock.weather}, tomorrow ${game.clock.tomorrow}`;
  });
  return store;
}
