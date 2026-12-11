/**
 * Festival framework day flow in a headless game with two players: setup → open (festival:start, decor, crowd) →
 * both players join and score → ceremony prizes → end (decor removed, map identical, overrides restored, events).
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { content } from '@/core/content';
import type { Game } from '@/core/game';
import type { DialogueDef, FestivalDef, ItemDef, NpcDef, ObjectDef } from '@/core/schema';
import terrains from '@/content/terrains/base';
import kettlewick from '@/content/maps/kettlewick';
import paddies from '@/content/maps/paddies';
import festivalDefs from '@/content/festivals/festivals';
import { createTestGame, type TestGame } from '@/kernel/testing';
import worldProvider from '@/engine/world/provider';
import playersProvider from '@/engine/players/provider';
import playerBasics from '@/systems/player-basics';
import npcSystem from '@/systems/npc';
import festivals from '../index';
import { defineActivity, defineFestival, h } from './types';

const objMods = import.meta.glob('/src/content/objects/*.ts', { eager: true }) as Record<string, { default?: unknown }>;
const OBJECTS = Object.entries(objMods).filter(([p]) => !p.endsWith('.test.ts')).flatMap(([, m]) => (Array.isArray(m.default) ? (m.default as ObjectDef[]) : []));
const npcMods = import.meta.glob('/src/content/npcs/[!_]*.ts', { eager: true }) as Record<string, { default: NpcDef }>;
const NPCS = Object.values(npcMods).map((m) => m.default).filter((n) => n && n.id);
const dlgMods = import.meta.glob('/src/content/dialogue/[!_]*.ts', { eager: true }) as Record<string, { default: DialogueDef }>;
const DIALOGUE = Object.values(dlgMods).map((m) => m.default).filter((d) => d && d.id);

const ITEMS: ItemDef[] = [{ id: 'test_ribbon', name: 'Test Ribbon', description: '', category: 'misc', price: 1 }];
const FEST: FestivalDef = { id: 'test_fest', name: 'Test Fest', season: 'spring', day: 5, hours: [h(9), h(15)], map: 'kettlewick', description: 'A test.', activities: ['tap_race'] };

/** Score = taps; done after 5 s or 10 taps. */
const tapRace = defineActivity<{ seed: number; taps: number }>({
  id: 'tap_race', title: 'Tap Race', host: 'wren', seconds: 5, rules: ['Tap fast.'],
  rivals: () => [{ npc: 'wren', score: 6 }],
  begin: (ctx) => ({ seed: ctx.rng.int(1, 1000), taps: 0 }),
  input: (_ctx, _p, run, input) => { if (input === 'tap') run.taps++; },
  isDone: (run, t) => run.taps >= 10 || t >= 5,
  score: (run) => run.taps,
  finish: (ctx, player, _run, score) => { if (score >= 8) ctx.reward(player, { items: [{ id: 'test_ribbon', qty: 1 }] }); },
  award: (ctx, rows) => { const w = rows[0]; if (w?.player) ctx.reward(w.id, { items: [{ id: 'test_ribbon', qty: 5 }], flags: ['test.won'] }); },
});

const testModule = defineFestival({
  id: 'test_fest', host: 'wren', notice: 'Bring fingers.',
  setup(ctx) {
    ctx.decor.row('struct.bunting', 46, 52, 44);
    ctx.decor.place('fest.post', 58, 44);
    ctx.decor.spot('test.spot', 60, 45, 'down');
    ctx.crowd.place('wren', 'test.spot');
    ctx.crowd.place('tobin', 'square.center');
  },
  activities: [tapRace],
  talk: { tobin: ['Big day!'] },
});

beforeAll(() => {
  const warn = console.warn; console.warn = () => {};
  try {
    content.terrains.define(terrains);
    content.objects.define(OBJECTS);
    content.maps.define([kettlewick, paddies]);
    content.festivals.define(festivalDefs);
    content.npcs.define(NPCS);
    content.dialogue.define(DIALOGUE);
    content.festivals.define(FEST);
  } finally { console.warn = warn; }
});

async function setup(): Promise<{ t: TestGame; g: Game }> {
  const t = await createTestGame({ providers: [worldProvider, playersProvider], systems: [playerBasics, npcSystem, festivals], items: ITEMS, seed: 7, params: { map: 'kettlewick' } });
  const g = t.game;
  g.systems.get('festivals').register(testModule);
  g.clock.set({ season: 'spring', day: 4, minutes: 600 });
  await t.flush();
  return { t, g };
}

const objectsOf = (g: Game): string => g.world.map('kettlewick').objectsIn({ x: 0, y: 0, w: 104, h: 84 }).map((o) => `${o.type}@${o.tx},${o.ty}`).sort().join('|');

describe('festival framework', () => {
  it('runs a whole day with two players and leaves the venue as it found it', async () => {
    const { t, g } = await setup();
    const p2 = t.addPlayer('p2');
    const fest = g.systems.get('festivals');
    const npc = g.systems.get('npc');
    const before = objectsOf(g);
    const wrenPlan = npc.planOf('wren')?.plan;
    const starts = t.record('festival:start');
    const ends = t.record('festival:end');

    // Festival morning before setup: nothing yet.
    g.clock.set({ season: 'spring', day: 5, minutes: 7 * 60 });
    fest.open('test_fest'); // jumps to opening
    expect(fest.active()?.phase).toBe('open');
    expect(starts).toEqual([{ festival: 'test_fest' }]);
    expect(fest.active()!.decor.length).toBeGreaterThan(3);
    expect(objectsOf(g)).not.toBe(before);
    expect(g.world.map('kettlewick').spot('test.spot')).toBeDefined();
    expect(npc.planOf('wren')?.plan).toBe('override');
    expect(g.conditions.test({ custom: { id: 'festival', args: 'test_fest' } })).toBe(true);

    // Both players play a round.
    await fest.join('tap_race');
    await t.actAs('p2', 'festivals.join', { activity: 'tap_race' });
    t.run(3.2); // countdown
    for (let i = 0; i < 9; i++) await g.net.call('festivals.input', { activity: 'tap_race', input: 'tap', t: 0.1 * i });
    for (let i = 0; i < 4; i++) await t.actAs('p2', 'festivals.input', { activity: 'tap_race', input: 'tap', t: 0.1 * i });
    t.run(8); // p2 times out
    const a = fest.active()!;
    expect(a.runs.tap_race![g.player.id]!.done).toBe(true);
    expect(a.runs.tap_race!.p2!.done).toBe(true);
    const board = fest.board('test_fest', 'tap_race');
    expect(board.map((r) => [r.name, r.score, r.place])).toEqual([[g.player.name, 9, 1], ['Wren', 6, 2], [p2.name, 4, 3]]);
    expect(g.player.inventory.count('test_ribbon')).toBe(1);
    expect(p2.inventory.count('test_ribbon')).toBe(0);
    // A second scored try is refused.
    await expect(fest.join('tap_race')).rejects.toThrow(/turn/);

    // Ceremony then end.
    g.clock.set({ minutes: h(14, 35) });
    t.run(8);
    expect(fest.active()?.phase).toBe('ceremony');
    expect(g.player.inventory.count('test_ribbon')).toBe(6);
    expect(g.flags.has('test.won')).toBe(true);
    g.clock.set({ minutes: h(15) });
    t.run(8);
    await t.flush();
    expect(fest.active()).toBeNull();
    expect(ends).toEqual([{ festival: 'test_fest' }]);
    expect(objectsOf(g)).toBe(before);
    expect(g.world.map('kettlewick').spot('test.spot')).toBeUndefined();
    expect(npc.planOf('wren')?.plan).not.toBe('override');
    void wrenPlan;
    if (g.systems.has('day')) expect(g.clock.minutes).toBeGreaterThanOrEqual(h(18)); // the clock jumps to evening
    expect(t.errors.filter((e) => String(e.message ?? e).includes('festival'))).toEqual([]);
  });

  it('cleans a stale festival left in a save from another day', async () => {
    const { t, g } = await setup();
    const fest = g.systems.get('festivals');
    g.clock.set({ season: 'spring', day: 5, minutes: 600 });
    fest.open('test_fest');
    const before = fest.active()!.decor.length;
    expect(before).toBeGreaterThan(0);
    await t.endDay(); // the night passes without a close (e.g. a crash) → morning cleanup
    expect(fest.active()).toBeNull();
    expect(g.world.map('kettlewick').objectsIn({ x: 0, y: 0, w: 104, h: 84 }).some((o) => o.state.festival === 'test_fest')).toBe(false);
  });
});

describe('the spring and summer festivals on their real venues', () => {
  for (const id of ['first_flush', 'mistblossom_viewing', 'paddy_splash', 'firefly_vigil']) {
    it(`${id}: dresses the venue, gathers the village, speaks, and leaves no trace`, async () => {
      const { t, g } = await setup();
      const fest = g.systems.get('festivals');
      const def = g.content.festivals.get(id);
      const map = (): string => g.world.map(def.map).objectsIn({ x: 0, y: 0, w: 200, h: 200 }).map((o) => `${o.type}@${o.tx},${o.ty}`).sort().join('|');
      const spots = (): number => g.world.map(def.map).spots.length;
      const before = map(), spots0 = spots();
      fest.open(id);
      const a = fest.active()!;
      expect(a.id).toBe(id);
      expect(a.phase).toBe('open');
      expect(a.decor.length).toBeGreaterThan(3);
      expect(a.strings.length).toBeGreaterThan(0);
      expect(a.crowd.length).toBeGreaterThanOrEqual(25);
      expect(g.world.map(def.map).objectsOf('fest_stall').length + g.world.map(def.map).objectsOf('fest.stall').length).toBeGreaterThan(0);
      for (const act of def.activities ?? []) expect(fest.modules().find((m) => m.id === id)!.activities.some((x) => x.id === act), act).toBe(true);
      // Festival talk: every villager has something to say (written here or pulled from their dialogue file).
      const silent = g.content.npcs.all().filter((n) => n.id !== 'sable' && !fest.talkLines(g.player, n.id)).map((n) => n.id);
      expect(silent).toEqual([]);
      fest.close();
      await t.flush();
      expect(fest.active()).toBeNull();
      expect(map()).toBe(before);
      expect(spots()).toBe(spots0);
      for (const n of a.crowd) expect(g.systems.get('npc').planOf(n)?.plan).not.toBe('override');
      expect(t.errors.filter((e) => /festival/i.test(JSON.stringify(e)))).toEqual([]);
    });
  }
});
