import { beforeAll, describe, expect, it } from 'vitest';
import { content } from '@/core/content';
import { defineSystem, type Game, type GameSystem } from '@/core/game';
import type { MapDef, ObjectDef } from '@/core/schema/world';
import type { ScheduleStop } from '@/core/schema';
import { TILE, type Dir } from '@/core/types';
import type { Entity } from '@/core/world';
import terrains from '@/content/terrains/base';
import lanterns from '@/content/objects/lantern_placeable';
import { createTestGame, type TestGame } from '@/kernel/testing';
import worldProvider from '@/engine/world/provider';
import playersProvider from '@/engine/players/provider';
import playerBasics from '@/systems/player-basics';
import worldBasics from '@/systems/world-basics';
import living from './index';
import { HOLD_LEAD, LATE, LATE_SPREAD, REACH, effectiveDusk, holdTime, releaseTime, roundWindow, shouldIgnite, track, type Approach } from './lamps';
import { BY_PLAYER, THANKS_POINTS } from './types';

const LUNE_DEFAULT: ScheduleStop[] = [
  { time: 360, map: 'int.lamp_loft', spot: 'lune.bed', doing: 'sleep' },
  { time: 1080, map: 'int.lamp_loft', spot: 'oil.store', doing: 'fill_oil' },
  { time: 1125, map: 'kettlewick', spot: 'lantern.post.1', doing: 'light_lanterns' },
  { time: 1150, map: 'kettlewick', spot: 'lantern.post.2', doing: 'light_lanterns' },
  { time: 1200, map: 'terrace_road', spot: 'switchback.lantern', doing: 'light_lanterns' },
  { time: 1290, map: 'kettlewick', spot: 'lamp_loft.roof', doing: 'sit' },
];

describe('lamplighter round (pure)', () => {
  it('reads tonight\'s window from her plan; none on festival plans without the round', () => {
    const w = roundWindow(LUNE_DEFAULT)!;
    expect(w).toEqual({ start: 1125, end: 1290, maps: ['kettlewick', 'terrace_road'], late: { kettlewick: 1200, terrace_road: 1290 } });
    expect(roundWindow([{ time: 360, map: 'kettlewick', spot: 'x', doing: 'perform' }])).toBeNull();
    expect(roundWindow(null)).toBeNull();
    // holds just before the earlier of her start / the schedule's dusk; storms never hold
    expect(holdTime(w, 'spring', 'clear')).toBe(Math.min(1125, effectiveDusk('spring', 'clear')!) - HOLD_LEAD);
    expect(holdTime(w, 'spring', 'storm')).toBeNull();
    expect(releaseTime(w, 'spring', 'clear')).toBeGreaterThan(w.end);
  });

  it('the light travels with her: lamps along her walk catch in walking order', () => {
    const late = 1300;
    // lamps every 6 tiles along a street, 4 tiles off her line, plus one far up a side lane
    const lamps = [3, 9, 15, 21, 27, 33].map((x) => ({ x, y: 4 })).concat([{ x: 18, y: 20 }]);
    const lit: (number | null)[] = lamps.map(() => null);
    const ap: (Approach | undefined)[] = lamps.map(() => undefined);
    // she walks 1.75 tiles / game minute (28 px/min) from x=0 to x=36 along y=0
    for (let m = 1100; m <= 1400; m += 0.25) {
      const x = Math.min(36, (m - 1100) * 1.75);
      lamps.forEach((l, i) => {
        if (lit[i] !== null) return;
        const d = Math.hypot(l.x - x, l.y);
        ap[i] = track(ap[i], d, m);
        if (shouldIgnite(ap[i], d, m, late, 0.5)) lit[i] = m;
      });
    }
    const street = lit.slice(0, 6) as number[];
    expect(street.every((t) => t !== null)).toBe(true);
    for (let i = 1; i < street.length; i++) expect(street[i]).toBeGreaterThan(street[i - 1]);
    // each street lamp catches within a few minutes of her passing it (x / 1.75 minutes after she set off)
    street.forEach((t, i) => expect(t - (1100 + lamps[i].x / 1.75)).toBeLessThan(4));
    // the lamp far up a side lane is not reached by the ripple: it catches with the stragglers after her round
    expect(lit[6]!).toBeGreaterThan(street[5]);
    expect(lit[6]!).toBeGreaterThanOrEqual(late);
  });

  it('within reach lights at once; far lamps wait for the end-of-round straggle', () => {
    expect(shouldIgnite(undefined, REACH - 0.1, 1101, 1200, 0)).toBe(true);
    expect(shouldIgnite(undefined, Infinity, 1150, 1200, 0)).toBe(false);
    expect(shouldIgnite({ best: 30, bestAt: 1100 }, 30, 1190, 1200, 0)).toBe(false);     // too far for the ripple
    expect(shouldIgnite(undefined, Infinity, 1200 + LATE + LATE_SPREAD * 0.3, 1200, 0.3)).toBe(true);
  });
});

// ------------------------------------------------------------------------------------------- world integration
const MAP: MapDef = {
  id: 'kettlewick', name: 'Test Kettlewick', kind: 'outdoor', region: 'village', width: 40, height: 14,
  build(m) {
    m.fill('grass');
    for (const x of [5, 12, 20, 30]) m.object('lantern.post', x, 3);
    m.object('lantern.post', 12, 10);
    m.spot('lantern.post.1', 3, 5); m.spot('lantern.post.2', 33, 5); m.spot('lamp_loft.roof', 2, 12); m.spot('default', 2, 6);
  },
};

let where: { map: string; tx: number; ty: number } | null = null;
const friendship: { player: string; npc: string; pts: number }[] = [];
let plan: ScheduleStop[] = LUNE_DEFAULT;
const npcStub = defineSystem({
  id: 'npc',
  init: () => ({
    planOf: (id: string) => (id === 'lune' ? { plan: 'default', stops: plan } : null),
    whereIs: (id: string) => (id === 'lune' ? where : null),
    entity: () => undefined,
    addFriendship: (player: string | { id: string }, npc: string, pts: number) => { friendship.push({ player: typeof player === 'string' ? player : player.id, npc, pts }); },
  }),
});

beforeAll(() => {
  const warn = console.warn; console.warn = () => {};
  try {
    content.terrains.define(terrains);
    content.maps.define([MAP]);
    content.objects.define(lanterns as ObjectDef[]);
  } finally { console.warn = warn; }
});

function place(g: Game, e: Entity, tx: number, ty: number, facing: Dir = 'up'): void {
  g.world.teleport(e, 'kettlewick', tx * TILE + TILE / 2, ty * TILE + TILE - 2, facing);
  e.facing = facing;
}

async function setup(): Promise<{ t: TestGame; g: Game }> {
  friendship.length = 0; where = null; plan = LUNE_DEFAULT;
  const t = await createTestGame({ providers: [worldProvider, playersProvider], systems: [playerBasics, worldBasics, npcStub, living] as GameSystem[], seed: 5 });
  const g = t.game;
  g.clock.set({ season: 'spring', day: 3, minutes: 1000 });
  g.clock.setWeather('clear', 'clear');
  place(g, g.player.entity, 2, 6);
  return { t, g };
}

const lit = (g: Game, tx: number, ty: number): boolean => {
  const o = g.world.map('kettlewick').objectAt(tx, ty)!;
  return g.systems.get('world-basics').isLit('kettlewick', o.uid);
};

describe('lamplighter round (world)', () => {
  it('holds the street dark at dusk, lights lamps as she reaches them, then gives them back to the schedule', async () => {
    const { t, g } = await setup();
    t.run(1);
    expect(lit(g, 5, 3)).toBe(false);
    g.clock.set({ minutes: holdTime(roundWindow(LUNE_DEFAULT)!, 'spring', 'clear')! + 1 });
    t.run(1);
    const m = g.world.map('kettlewick');
    expect(m.objectAt(5, 3)!.state.on).toBe(false);
    // past the scheduled dusk the held lamps stay dark until she comes
    g.clock.set({ minutes: effectiveDusk('spring', 'clear')! + 40 });
    t.run(0.5);
    expect([5, 12, 20, 30].map((x) => lit(g, x, 3))).toEqual([false, false, false, false]);
    where = { map: 'kettlewick', tx: 5, ty: 4 };
    t.run(0.5);
    expect(lit(g, 5, 3)).toBe(true);
    expect(lit(g, 30, 3)).toBe(false);
    where = { map: 'kettlewick', tx: 20, ty: 4 };
    t.run(0.5);
    expect(lit(g, 20, 3)).toBe(true);
    expect(lit(g, 30, 3)).toBe(false);
    // after the round + stragglers every lamp is lit and the overrides are gone
    g.clock.set({ minutes: releaseTime(roundWindow(LUNE_DEFAULT)!, 'spring', 'clear') - 2 });
    t.run(0.5);
    expect([5, 12, 20, 30].every((x) => lit(g, x, 3))).toBe(true);
    g.clock.set({ minutes: releaseTime(roundWindow(LUNE_DEFAULT)!, 'spring', 'clear') + 1 });
    t.run(0.5);
    expect(m.objectsOf('light').every((o) => o.state.on === undefined)).toBe(true);
    expect([5, 12, 20, 30].every((x) => lit(g, x, 3))).toBe(true);
    expect(t.errors).toEqual([]);
  });

  it('a player can light a held lamp for her: thanks once per evening, then it is just lit', async () => {
    const { t, g } = await setup();
    g.clock.set({ minutes: 1130 });
    t.run(1);
    place(g, g.player.entity, 30, 4, 'up');
    await g.net.call('player.interact', { tx: 30, ty: 3 });
    expect(lit(g, 30, 3)).toBe(true);
    expect(g.state.shared('living', () => ({})).value).toMatchObject({ round: { lamps: { [`kettlewick:${g.world.map('kettlewick').objectAt(30, 3)!.uid}`]: BY_PLAYER } } });
    expect(friendship).toEqual([{ player: g.player.id, npc: 'lune', pts: THANKS_POINTS }]);
    place(g, g.player.entity, 12, 11, 'up');
    await g.net.call('player.interact', { tx: 12, ty: 10 });
    expect(lit(g, 12, 10)).toBe(true);
    expect(friendship).toHaveLength(1);
    // a second player gets their own thank-you
    t.addPlayer('p2');
    const p2 = g.players.get('p2')!;
    place(g, p2.entity, 20, 4, 'up');
    await t.actAs('p2', 'player.interact', { tx: 20, ty: 3 });
    expect(friendship.map((f) => f.player)).toEqual([g.player.id, 'p2']);
    expect(t.errors).toEqual([]);
  });

  it('nights she is away (no round in her plan, or a storm) keep the plain dusk schedule', async () => {
    const { t, g } = await setup();
    plan = [{ time: 360, map: 'kettlewick', spot: 'default', doing: 'perform' }];
    g.clock.set({ minutes: 1124 });
    t.run(1);
    expect(g.world.map('kettlewick').objectsOf('light').every((o) => o.state.on === undefined)).toBe(true);
    plan = LUNE_DEFAULT;
    g.clock.setWeather('storm', 'clear');
    g.clock.set({ minutes: 1124 });
    t.run(1);
    expect(g.world.map('kettlewick').objectsOf('light').every((o) => o.state.on === undefined)).toBe(true);
    expect(lit(g, 5, 3)).toBe(true);           // storms: lit all day by the schedule
  });
});
