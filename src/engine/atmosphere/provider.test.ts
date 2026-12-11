import { describe, expect, it } from 'vitest';
import { createTestGame } from '@/kernel/testing';
import provider, { atmosphere } from './provider';
import { WEATHER_STORE, type WeatherMemory } from './weather-authority';

const forecast = async (seed: number, days: number) => {
  const t = await createTestGame({ providers: [provider], seed });
  const out: string[] = [t.game.clock.weather];
  for (let d = 0; d < days; d++) { await t.endDay(); out.push(t.game.clock.weather); }
  return { t, out };
};

describe('atmosphere provider (headless)', () => {
  it('starts clear, forecasts tomorrow, and is deterministic per seed', async () => {
    const a = await forecast(11, 30), b = await forecast(11, 30), c = await forecast(12, 30);
    expect(a.out[0]).toBe('clear');
    expect(a.out).toEqual(b.out);
    expect(a.out).not.toEqual(c.out);
    expect(a.t.errors).toEqual([]);
    // the forecast shown during a day is what the next day brings
    const tomorrow = a.t.game.clock.tomorrow;
    await a.t.endDay();
    expect(a.t.game.clock.weather).toBe(tomorrow);
  });

  it('remembers yesterday and answers the custom conditions', async () => {
    const t = await createTestGame({ providers: [provider], seed: 5 });
    t.game.clock.setWeather('rain', 'mist');
    await t.endDay();
    const mem = t.game.state.shared<WeatherMemory>(WEATHER_STORE, () => ({ yesterday: 'clear', recent: [] })).value;
    expect(mem.yesterday).toBe('rain');
    expect(t.game.clock.weather).toBe('mist');
    expect(t.game.conditions.test({ custom: { id: 'rained_yesterday' } })).toBe(true);
    expect(t.game.conditions.test({ custom: { id: 'misty' } })).toBe(true);
    await t.endDay();
    expect(t.game.conditions.test({ custom: { id: 'rained_yesterday' } })).toBe(false);
  });

  it('forces festival days clear', async () => {
    const t = await createTestGame({ providers: [provider], seed: 9 });
    t.game.clock.set({ season: 'spring', day: 12 });
    for (let k = 0; k < 5; k++) { t.game.clock.setWeather('rain'); t.game.events.emit('day:start', { date: t.game.clock.date, weather: 'rain', dayIndex: t.game.clock.dayIndex }); expect(t.game.clock.tomorrow).toBe('clear'); }
  });

  it('debug command sets the weather and the helpers work', async () => {
    const t = await createTestGame({ providers: [provider], seed: 3 });
    expect(String(t.game.debug.run('weather storm now'))).toContain('storm');
    expect(t.game.clock.weather).toBe('storm');
    t.run(0.2);
    atmosphere.override({ fogDensity: 0.9 });
    expect(typeof atmosphere.darkness).toBe('number');
    atmosphere.override(null);
    expect(t.errors).toEqual([]);
  });
});
