/** Pure logic: schedules, friendship maths, gift tastes, dialogue selection. */
import { describe, expect, it } from 'vitest';
import type { Condition, ItemDef, NpcDef } from '@/core/schema';
import { SEASONS, type Season, type Weather } from '@/core/types';
import { createTestGame } from '@/kernel/testing';
import { FALLBACK } from '@/content/dialogue/_fallback';
import { activeStop, humanSpot, orderStops, pickSchedule, usualStop } from './schedule';
import { addPoints, bondsOf, capOf, decay, giftAllowed, giftPoints, newMilestones, recordGift, statusOf } from './friendship';
import { isGiftable, resolveTaste, tasteFrom } from './tastes';
import { lineKey, pickLine } from './dialogue';
import { newFriend, MILESTONES } from './types';

const npcMods = import.meta.glob('../../content/npcs/[!_]*.ts', { eager: true }) as Record<string, { default: NpcDef }>;
const NPCS = Object.values(npcMods).map((m) => m.default);
const WEATHERS: Weather[] = ['clear', 'cloudy', 'mist', 'rain', 'storm', 'snow', 'wind'];

describe('schedules', () => {
  it('picks the highest priority schedule whose condition holds', () => {
    const def = { schedules: [
      { id: 'base', stops: [] },
      { id: 'rain', priority: 30, when: { weather: 'rain' } as Condition, stops: [] },
      { id: 'mon', priority: 20, when: { dayOfWeek: 0 } as Condition, stops: [] },
    ] };
    const env = (w: string, d: number) => (c: Condition | undefined) => !c || ((c.weather === undefined || c.weather === w) && (c.dayOfWeek === undefined || c.dayOfWeek === d));
    expect(pickSchedule(def, env('clear', 3))?.id).toBe('base');
    expect(pickSchedule(def, env('clear', 0))?.id).toBe('mon');
    expect(pickSchedule(def, env('rain', 0))?.id).toBe('rain');
    expect(pickSchedule({ schedules: [] }, () => true)).toBeNull();
  });

  it('orders stops and finds the active one', () => {
    const stops = orderStops([{ time: 600, map: 'a', spot: 'x' }, { time: 360, map: 'a', spot: 'y' }, { time: 900, map: 'b', spot: 'z' }]);
    expect(stops.map((s) => s.spot)).toEqual(['y', 'x', 'z']);
    expect(activeStop(stops, 300)).toBe(-1);
    expect(activeStop(stops, 360)).toBe(0);
    expect(activeStop(stops, 899)).toBe(1);
    expect(activeStop(stops, 1500)).toBe(2);
    expect(usualStop(stops)?.spot).toBe('x');
    expect(humanSpot('square.noodle_stool.3')).toBe('square noodle stool');
  });

  it('all 28 real villagers resolve a plan on every weekday x weather x season without throwing', async () => {
    expect(NPCS.length).toBe(28);
    const t = await createTestGame({ seed: 1 });
    const g = t.game;
    let combos = 0;
    for (const season of SEASONS as readonly Season[]) {
      for (let day = 1; day <= 7; day++) {
        for (const w of WEATHERS) {
          g.clock.set({ season, day });
          g.clock.setWeather(w);
          for (const npc of NPCS) {
            const s = pickSchedule(npc, (c) => g.conditions.test(c));
            expect(s, `${npc.id} ${season} ${day} ${w}`).not.toBeNull();
            const stops = orderStops(s!.stops);
            expect(stops.length).toBeGreaterThan(0);
            for (let i = 1; i < stops.length; i++) expect(stops[i]!.time).toBeGreaterThanOrEqual(stops[i - 1]!.time);
            combos++;
          }
        }
      }
    }
    expect(combos).toBe(4 * 7 * 7 * 28);
  });

  it('fen is offstage outside his cart days and sable outside mist', async () => {
    const t = await createTestGame({ seed: 1 });
    const g = t.game;
    const fen = NPCS.find((n) => n.id === 'fen')!;
    const sable = NPCS.find((n) => n.id === 'sable')!;
    g.clock.set({ season: 'spring', day: 3 }); g.clock.setWeather('clear'); // Wednesday
    expect(pickSchedule(fen, (c) => g.conditions.test(c))!.stops[0]!.map).toBe('offstage');
    expect(pickSchedule(sable, (c) => g.conditions.test(c))!.stops[0]!.map).toBe('offstage');
    g.clock.set({ season: 'spring', day: 2 }); // Tuesday
    expect(pickSchedule(fen, (c) => g.conditions.test(c))!.stops[0]!.map).not.toBe('offstage');
    g.clock.setWeather('mist');
    expect(pickSchedule(sable, (c) => g.conditions.test(c))!.stops[0]!.map).not.toBe('offstage');
  });
});

describe('friendship maths', () => {
  it('250 points a bond, 0..10, romance cap 8 until courting', () => {
    const f = newFriend();
    expect(bondsOf(249)).toBe(0);
    expect(bondsOf(250)).toBe(1);
    expect(bondsOf(99999)).toBe(10);
    expect(addPoints(f, 3000, true)).toEqual({ before: 0, after: 8 });
    expect(f.pts).toBe(2000);
    f.status = 'courting';
    expect(capOf(f, true)).toBe(2500);
    addPoints(f, 3000, true);
    expect(f.pts).toBe(2500);
    const g = newFriend();
    addPoints(g, 3000, false);
    expect(g.pts).toBe(2500);
    addPoints(g, -9999, false);
    expect(g.pts).toBe(0);
  });

  it('status ladder', () => {
    const f = newFriend();
    expect(statusOf(undefined)).toBe('stranger');
    expect(statusOf(f)).toBe('stranger');
    f.met = true;
    expect(statusOf(f)).toBe('acquainted');
    f.pts = 500;
    expect(statusOf(f)).toBe('friend');
    f.status = 'courting';
    expect(statusOf(f)).toBe('courting');
  });

  it('gift limits: one a day, two a week, birthdays skip the weekly limit', () => {
    const f = newFriend();
    expect(giftAllowed(f, 0, false).ok).toBe(true);
    recordGift(f, 0, false);
    expect(giftAllowed(f, 0, false)).toEqual({ ok: false, reason: 'today' });
    recordGift(f, 1, false);
    expect(giftAllowed(f, 2, false)).toEqual({ ok: false, reason: 'week' });
    expect(giftAllowed(f, 2, true).ok).toBe(true);
    expect(giftAllowed(f, 7, false).ok).toBe(true); // new week
  });

  it('gift points: taste, quality, birthday x8', () => {
    expect(giftPoints('love', 0, false)).toBe(80);
    expect(giftPoints('like', 3, false)).toBe(Math.round(45 * 1.5));
    expect(giftPoints('neutral', 0, true)).toBe(160);
    expect(giftPoints('hate', 2, false)).toBe(-40);
    expect(giftPoints('dislike', 0, true)).toBe(-40);
  });

  it('decays only after a week of silence, gently, never for partners', () => {
    const f = { ...newFriend(), met: true, pts: 600, lastDay: 10 };
    expect(decay(f, 17)).toBe(0);
    expect(decay(f, 18)).toBe(2);
    expect(f.pts).toBe(598);
    f.status = 'partner';
    expect(decay(f, 30)).toBe(0);
  });

  it('milestones fire once', () => {
    const f = newFriend();
    expect(newMilestones(f, 4, MILESTONES)).toEqual([2, 4]);
    expect(newMilestones(f, 5, MILESTONES)).toEqual([]);
    expect(newMilestones(f, 6, MILESTONES)).toEqual([6]);
  });
});

describe('gift tastes', () => {
  const item = (id: string, category: ItemDef['category'], tags: string[] = []): ItemDef => ({ id, name: id, description: '', category, price: 10, tags });
  it('ids beat tags beat categories; love beats hate within a kind', () => {
    const table = { love: ['category:fish', 'tag:sweet'], hate: ['tag:fried', 'trout'], like: ['plum'] };
    expect(tasteFrom(table, item('trout', 'fish'))).toBe('hate');
    expect(tasteFrom(table, item('carp', 'fish'))).toBe('love');
    expect(tasteFrom(table, item('fritter', 'cooked', ['sweet', 'fried']))).toBe('love');
    expect(tasteFrom(table, item('plum', 'crop', ['fried']))).toBe('like');
    expect(tasteFrom(table, item('stone', 'resource'))).toBeNull();
  });
  it('own data wins, else provisional + universal rules', () => {
    expect(resolveTaste('wren', undefined, item('fish1', 'fish', ['fish']))).toBe('dislike');
    expect(resolveTaste('wren', undefined, item('ruby', 'gem'))).toBe('love'); // universal
    expect(resolveTaste('wren', { love: ['fish1'] }, item('fish1', 'fish'))).toBe('love');
    expect(resolveTaste('nobody', undefined, item('rock', 'resource'))).toBe('dislike');
    expect(resolveTaste('nobody', undefined, item('egg', 'animal_product'))).toBe('neutral');
  });
  it('tools and keys are not giftable', () => {
    expect(isGiftable(item('hoe', 'tool'))).toBe(false);
    expect(isGiftable(item('key', 'key'))).toBe(false);
    expect(isGiftable(item('plum', 'crop'))).toBe(true);
    expect(isGiftable(undefined)).toBe(false);
  });
});

describe('dialogue selection', () => {
  const ctx = (over: Partial<Parameters<typeof pickLine>[2]> = {}) => ({ test: () => true, seen: [], recent: [], random: () => 0, ...over });
  it('priority first, conditions filter, once lines skipped once seen, recent avoided', () => {
    const lines = [
      { text: ['a'] }, { text: ['b'], priority: 2, when: { weather: 'rain' } as Condition }, { text: ['c'], priority: 1, once: true },
    ];
    expect(pickLine('x', lines, ctx())?.text[0]).toBe('b');
    expect(pickLine('x', lines, ctx({ test: (c) => !c }))?.text[0]).toBe('c');
    expect(pickLine('x', lines, ctx({ test: (c) => !c, seen: [lineKey('x', lines[2]!)] }))?.text[0]).toBe('a');
    expect(pickLine('x', lines, ctx({ test: (c) => !c, recent: [lineKey('x', lines[2]!)] }))?.text[0]).toBe('a');
    expect(pickLine('x', [], ctx())).toBeNull();
  });
  it('every villager has a fallback voice of 8+ lines, an intro and again-lines', () => {
    for (const n of NPCS) {
      const v = FALLBACK[n.id];
      expect(v, n.id).toBeDefined();
      expect(v!.lines.length, n.id).toBeGreaterThanOrEqual(8);
      expect(v!.intro.length).toBeGreaterThan(0);
      expect(v!.again.length).toBeGreaterThan(0);
      expect(v!.lines.some((l) => l.choices?.length)).toBe(true);
    }
  });
});
