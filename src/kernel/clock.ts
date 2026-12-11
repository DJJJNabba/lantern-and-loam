/**
 * IClock: in-game time in the shared store 'clock' (saved + replicated). The authority advances it from the fixed
 * 60 Hz step; every client derives 'time:tick' / 'time:hour' from store changes, so guests get them too.
 *
 * endDay() pipeline (authority): transition out -> emitAsync 'day:end' -> emitAsync 'day:summary' (UI gate) ->
 * advance date (+ 'season:change', 'weather:change') -> 'day:start' -> autosave -> transition in.
 */
import type { IEventBus } from '@/core/events';
import type { IStateHub, Store, StorePath } from '@/core/net';
import type { IClock } from '@/core/services';
import { DAY_END_MIN, DAY_START_MIN, DAYS_PER_SEASON, DAYS_PER_WEEK, SEASONS, type GameDate, type Season, type Weather } from '@/core/types';

export interface ClockState { minutes: number; year: number; season: Season; day: number; weather: Weather; tomorrow: Weather }

export const REAL_SECONDS_PER_TICK = 7.5;
export const MINUTES_PER_TICK = 10;

export interface ClockHooks {
  /** Visual transition around the night (default: game.fx.fade when present). */
  fadeOut?(): Promise<void> | void;
  fadeIn?(): Promise<void> | void;
  /** Autosave at the start of the new day. */
  autosave?(): Promise<void> | void;
  /** Solo play? (pause only works in solo). */
  isSolo(): boolean;
  isAuthority(): boolean;
  onError?(where: string, err: unknown): void;
}

export const dayIndexOf = (d: GameDate): number => ((d.year - 1) * SEASONS.length + SEASONS.indexOf(d.season)) * DAYS_PER_SEASON + d.day - 1;

export function formatTime(minutes: number): string {
  const m = ((Math.floor(minutes) % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const mm = m % 60;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${mm < 10 ? '0' : ''}${mm} ${h < 12 ? 'am' : 'pm'}`;
}

/**
 * Times before the day starts (00:00-05:59) belong to the END of the current day: 01:50 = 1550 (25:50), so the clock
 * still reaches 02:00 (DAY_END_MIN) and the collapse. Values >= DAY_START_MIN pass through.
 */
export function normalizeMinutes(m: number): number {
  return m >= 0 && m < DAY_START_MIN ? m + 1440 : m;
}

export class Clock implements IClock {
  readonly store: Store<ClockState>;
  speed = 1;
  /** Seconds accumulated towards the next 10-minute tick (local; drives the smooth `hour`). */
  private acc = 0;
  private readonly pauses = new Set<string>();
  private ending: Promise<void> | null = null;
  /** Bumped by resetLocal(): a night pipeline from an ended session stops at its next await. */
  private gen = 0;
  private lastMinutes: number;
  private lastDayIndex: number;

  constructor(hub: IStateHub, private readonly events: IEventBus, readonly hooks: ClockHooks) {
    this.store = hub.shared<ClockState>('clock', () => ({ minutes: DAY_START_MIN, year: 1, season: 'spring', day: 1, weather: 'clear', tomorrow: 'clear' }));
    this.lastMinutes = this.store.value.minutes;
    this.lastDayIndex = dayIndexOf(this.store.value);
    this.store.onChange((v, paths) => this.derive(v, paths));
  }

  // ------------------------------------------------------------------ getters
  get minutes(): number { return this.store.value.minutes; }
  get hour(): number {
    const frac = this.ending ? 0 : Math.min(this.acc / REAL_SECONDS_PER_TICK, 0.999);
    return ((this.minutes + MINUTES_PER_TICK * frac) / 60) % 24;
  }
  get date(): GameDate { const v = this.store.value; return { year: v.year, season: v.season, day: v.day }; }
  get season(): Season { return this.store.value.season; }
  get day(): number { return this.store.value.day; }
  get year(): number { return this.store.value.year; }
  get dayOfWeek(): number { return (this.day - 1) % DAYS_PER_WEEK; }
  get dayIndex(): number { return dayIndexOf(this.store.value); }
  get seasonProgress(): number {
    const dayFrac = Math.min(1, Math.max(0, (this.minutes - DAY_START_MIN) / (DAY_END_MIN - DAY_START_MIN)));
    return Math.min(1, (this.day - 1 + dayFrac) / DAYS_PER_SEASON);
  }
  get weather(): Weather { return this.store.value.weather; }
  get tomorrow(): Weather { return this.store.value.tomorrow; }
  get paused(): boolean { return this.speed === 0 || (this.pauses.size > 0 && this.hooks.isSolo()); }
  /** True while endDay() is running. */
  get endingDay(): boolean { return this.ending !== null; }
  format(minutes = this.minutes): string { return formatTime(minutes); }
  /** Real seconds accumulated towards the next 10-minute tick (saved with the game so a replay is bit-exact, Y-03). */
  get subTick(): number { return this.acc; }
  set subTick(v: number) { this.acc = Number.isFinite(v) ? Math.min(Math.max(0, v), REAL_SECONDS_PER_TICK) : 0; }

  // ------------------------------------------------------------------ control
  pause(reason: string): void { this.pauses.add(reason); }
  resume(reason: string): void { this.pauses.delete(reason); }
  pauseReasons(): string[] { return [...this.pauses]; }
  /** Session teardown: drop pauses, the tick accumulator, a pending night and the debug speed. */
  resetLocal(): void {
    this.pauses.clear();
    this.acc = 0;
    this.ending = null;
    this.gen++;
    this.speed = 1;
    this.lastMinutes = this.store.value.minutes;
    this.lastDayIndex = dayIndexOf(this.store.value);
  }

  /** (authority) Fixed-step advance of real time. */
  step(dt: number): void {
    if (!this.hooks.isAuthority() || this.ending || this.paused) return;
    this.acc += dt * this.speed;
    let guard = 0;
    while (this.acc >= REAL_SECONDS_PER_TICK - 1e-6 && !this.ending && guard++ < 64) {
      this.acc = Math.max(0, this.acc - REAL_SECONDS_PER_TICK);
      this.advance(MINUTES_PER_TICK);
    }
  }

  advance(minutes: number): void {
    if (minutes <= 0) return;
    const next = Math.min(DAY_END_MIN, this.minutes + Math.round(minutes));
    if (next !== this.minutes) this.store.patch(['minutes'], next);
    if (next >= DAY_END_MIN && !this.ending && this.hooks.isAuthority()) {
      this.events.emit('day:collapse', { minutes: next });
      void this.endDay();
    }
  }

  setWeather(today: Weather, tomorrow?: Weather): void {
    const prev = this.weather;
    this.store.update((d) => { d.weather = today; if (tomorrow) d.tomorrow = tomorrow; });
    if (prev !== today) this.events.emit('weather:change', { weather: today, previous: prev });
  }

  set(to: Partial<GameDate> & { minutes?: number }): void {
    const prevSeason = this.season;
    const prevYear = this.year;
    this.store.update((d) => {
      if (to.year !== undefined) d.year = Math.max(1, Math.floor(to.year));
      if (to.season !== undefined && SEASONS.includes(to.season)) d.season = to.season;
      if (to.day !== undefined) d.day = Math.min(DAYS_PER_SEASON, Math.max(1, Math.floor(to.day)));
      if (to.minutes !== undefined) d.minutes = Math.min(DAY_END_MIN - MINUTES_PER_TICK, Math.max(0, Math.floor(normalizeMinutes(to.minutes) / MINUTES_PER_TICK) * MINUTES_PER_TICK));
    });
    this.acc = 0;
    if (this.season !== prevSeason || this.year !== prevYear) this.events.emit('season:change', { season: this.season, year: this.year });
  }

  endDay(): Promise<void> {
    if (!this.hooks.isAuthority()) return Promise.reject(new Error('[clock] endDay() is authority-only'));
    if (this.ending) return this.ending;
    const gen = this.gen;
    const p: Promise<void> = this.runEndDay(gen).finally(() => { if (this.ending === p) { this.ending = null; this.acc = 0; } });
    this.ending = p;
    return p;
  }

  private async runEndDay(gen: number): Promise<void> {
    const stale = () => gen !== this.gen;
    const safe = async (where: string, fn?: () => Promise<void> | void) => {
      if (!fn) return;
      try { await fn(); } catch (e) { (this.hooks.onError ?? ((w, err) => console.error(w, err)))(`clock.${where}`, e); }
    };
    await safe('fadeOut', this.hooks.fadeOut);
    const date = this.date;
    if (stale()) return;
    await this.events.emitAsync('day:end', { date });
    if (stale()) return;
    await this.events.emitAsync('day:summary', { date, dayIndex: this.dayIndex });
    if (stale()) return;

    // Advance the date.
    const v = this.store.value;
    let { day, season, year } = v;
    day++;
    let seasonChanged = false;
    if (day > DAYS_PER_SEASON) {
      day = 1;
      seasonChanged = true;
      const si = SEASONS.indexOf(season) + 1;
      if (si >= SEASONS.length) { season = SEASONS[0]; year++; } else season = SEASONS[si];
    }
    const prevWeather = v.weather;
    const weather = v.tomorrow;
    this.acc = 0;
    this.store.update((d) => { d.day = day; d.season = season; d.year = year; d.minutes = DAY_START_MIN; d.weather = weather; });
    this.lastMinutes = DAY_START_MIN;
    if (seasonChanged) this.events.emit('season:change', { season, year });
    if (weather !== prevWeather) this.events.emit('weather:change', { weather, previous: prevWeather });
    this.events.emit('day:start', { date: this.date, weather, dayIndex: this.dayIndex });
    await safe('autosave', this.hooks.autosave);
    if (stale()) return;
    await safe('fadeIn', this.hooks.fadeIn);
  }

  /** time:tick / time:hour derived from replicated minutes (every client). */
  private derive(v: ClockState, paths: StorePath[]): void {
    const prev = this.lastMinutes;
    this.lastMinutes = v.minutes;
    const prevDay = this.lastDayIndex;
    this.lastDayIndex = dayIndexOf(v);
    if (paths.some((p) => p.length === 0)) return; // load / join: silent
    if (!this.hooks.isAuthority()) {
      this.acc = 0;
      // Guests: derive the morning events from replicated state (the authority emits them in runEndDay).
      if (this.lastDayIndex !== prevDay) {
        if (this.lastDayIndex > prevDay && v.day === 1) this.events.emit('season:change', { season: v.season, year: v.year });
        this.events.emit('day:start', { date: { year: v.year, season: v.season, day: v.day }, weather: v.weather, dayIndex: this.lastDayIndex });
        return;
      }
    }
    if (v.minutes <= prev || this.ending) return;
    this.events.emit('time:tick', { minutes: v.minutes });
    for (let h = Math.floor(prev / 60) + 1; h <= Math.floor(v.minutes / 60); h++) this.events.emit('time:hour', { hour: h % 24 });
  }
}
