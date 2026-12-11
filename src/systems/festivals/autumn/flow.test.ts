/**
 * Autumn festivals with the real framework, two players, on the real Kettlewick map: Harvest Table (potluck +
 * judging + Village Book + feast, table setting, chestnut roast) and Lanternfall (lantern making, the bell, whose
 * lantern). Each ends with the venue exactly as it was.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { content } from '@/core/content';
import type { Game } from '@/core/game';
import type { CropDef, FestivalDef, ItemDef, NpcDef, ObjectDef, RecipeDef } from '@/core/schema';
import terrains from '@/content/terrains/base';
import kettlewick from '@/content/maps/kettlewick';
import festivalDefs from '@/content/festivals/festivals';
import { createTestGame, type TestGame } from '@/kernel/testing';
import worldProvider from '@/engine/world/provider';
import playersProvider from '@/engine/players/provider';
import playerBasics from '@/systems/player-basics';
import npcSystem from '@/systems/npc';
import festivals from '../index';
import { h } from '../core/types';
import { createChestnutRoast, pullNut, stepChestnutRoast, replayChestnut, REPLAY_DT } from './harvest_table/chestnut-roast';
import { createTableSetting, pickDish, serveGuest, skipToServe } from './harvest_table/table-setting';
import { stampBits } from './lanternfall/design';
import { whoseSet } from './lanternfall/ledger';

const glob = <T>(mods: Record<string, { default?: unknown }>): T[] =>
  Object.entries(mods).filter(([p]) => !p.endsWith('.test.ts')).flatMap(([, m]) => (Array.isArray(m.default) ? (m.default as T[]) : m.default ? [m.default as T] : []));
const OBJECTS = glob<ObjectDef>(import.meta.glob('/src/content/objects/*.ts', { eager: true }));
const NPCS = glob<NpcDef>(import.meta.glob('/src/content/npcs/[!_]*.ts', { eager: true })).filter((n) => n?.id);
const ITEMS = glob<ItemDef>(import.meta.glob('/src/content/items/*.ts', { eager: true }));
const RECIPES = glob<RecipeDef>(import.meta.glob('/src/content/recipes/*.ts', { eager: true }));
const CROPS = glob<CropDef>(import.meta.glob('/src/content/crops/*.ts', { eager: true }));

beforeAll(() => {
  const warn = console.warn; console.warn = () => {};
  try {
    content.terrains.define(terrains); content.objects.define(OBJECTS); content.maps.define(kettlewick);
    content.npcs.define(NPCS); content.festivals.define(festivalDefs as FestivalDef[]);
    content.recipes.define(RECIPES); content.crops.define(CROPS);
  } finally { console.warn = warn; }
});

async function setup(): Promise<{ t: TestGame; g: Game }> {
  const t = await createTestGame({ providers: [worldProvider, playersProvider], systems: [playerBasics, npcSystem, festivals], items: ITEMS, seed: 11, params: { map: 'kettlewick' } });
  const g = t.game;
  g.clock.set({ season: 'autumn', day: 10, minutes: 600 });
  await t.flush();
  return { t, g };
}

const snapshot = (g: Game): string => g.world.map('kettlewick').objectsIn({ x: 0, y: 0, w: 104, h: 84 })
  .map((o) => `${o.type}@${o.tx},${o.ty}:${JSON.stringify(o.state)}`).sort().join('|');

/** Advance real time so the authority's round clock reaches `secs`. */
function runTo(t: TestGame, from: number, secs: number): number { if (secs > from) t.run(secs - from); return Math.max(from, secs); }

describe('Harvest Table', () => {
  it('potluck, judging, the Village Book, the feast, table setting and the roast — two players, clean venue', async () => {
    const { t, g } = await setup();
    t.addPlayer('p2'); const p2 = g.players.get('p2')!;
    const fest = g.systems.get('festivals');
    const before = snapshot(g);
    g.clock.set({ season: 'autumn', day: 14, minutes: h(10) });
    fest.open('harvest_table');
    expect(fest.active()?.id).toBe('harvest_table');
    expect(fest.active()!.crowd.length).toBeGreaterThan(20);

    // potluck: Oben's pot (autumn, festival dish) vs porridge
    g.player.give('obens_pot', 1); p2.give('ninth_furrow_porridge', 1);
    const slotOf = (p: typeof p2, id: string) => p.inventory.slots.findIndex((s) => s?.id === id);
    await fest.join('potluck');
    await t.actAs('p2', 'festivals.join', { activity: 'potluck' });
    t.run(3.2);
    await g.net.call('festivals.input', { activity: 'potluck', input: { slot: slotOf(g.player, 'obens_pot') }, t: 0.5 });
    await t.actAs('p2', 'festivals.input', { activity: 'potluck', input: { slot: slotOf(p2, 'ninth_furrow_porridge') }, t: 0.5 });
    expect(g.player.inventory.count('obens_pot')).toBe(0);
    const pot = fest.active()!.data.potluck as Record<string, { book: number }>;
    expect(pot[g.player.id]!.book).toBe(510);
    expect(Object.keys(pot)).toHaveLength(2);

    // 13:00 judging, 14:00 the Book and the feast
    g.clock.set({ minutes: h(13) }); t.run(1);
    const js = fest.active()!.data.judgements as Record<string, { remarks: { judge: string }[] }>;
    expect(js.p2!.remarks.map((r) => r.judge)).toEqual(['berto', 'posy', 'oriel']);
    g.clock.set({ minutes: h(14) }); t.run(1);
    expect(fest.active()!.data.book).toBe(g.player.id);
    expect(g.player.inventory.count('village_book_page')).toBe(1);
    expect(p2.buffs.some((b) => b.stat === 'maxEnergy')).toBe(true);

    // table setting, perfectly (p1)
    await fest.join('table_setting'); t.run(3.2);
    const run = fest.active()!.runs.table_setting![g.player.id]!.r as unknown as { seed: number; guests: { npc: string; name: string }[]; dishes: { id: string; name: string }[] };
    const st = createTableSetting(run.seed, run.guests.map((x) => ({ ...x })), run.dishes.map((x) => ({ ...x })));
    for (let k = 0; k < 14; k++) {
      skipToServe(st);
      const o = st.orders.find((x) => !x.served)!;
      pickDish(st, o.dish); serveGuest(st, o.guest);
      await g.net.call('festivals.input', { activity: 'table_setting', input: { dish: o.dish, guest: o.guest }, t: 1 + k });
    }
    expect(fest.active()!.runs.table_setting![g.player.id]!.score).toBe(14);

    // chestnut roast (p2): pull every nut 0.3 s after its pop
    g.clock.set({ minutes: h(15) }); t.run(1);
    await t.actAs('p2', 'festivals.join', { activity: 'chestnut_roast' });
    t.run(3.0);
    const seed = (fest.active()!.runs.chestnut_roast!.p2!.r as unknown as { seed: number }).seed;
    const sim = createChestnutRoast(seed);
    const pulls: { i: number; t: number }[] = [];
    while (!sim.done) {
      sim.nuts.forEach((n, i) => { if (n.state === 'roasting' && n.t - n.popAt >= 0.3) { pulls.push({ i, t: sim.t }); pullNut(sim, i); } });
      stepChestnutRoast(sim, REPLAY_DT);
    }
    let now = 0;
    for (const p of pulls.slice(0, 40)) { now = runTo(t, now, p.t); await t.actAs('p2', 'festivals.input', { activity: 'chestnut_roast', input: p, t: p.t }); }
    t.run(45);
    const meta = fest.active()!.runs.chestnut_roast!.p2!;
    expect(meta.done).toBe(true);
    expect(meta.score).toBe(replayChestnut(seed, pulls.slice(0, 40)).score);
    expect(meta.score).toBeGreaterThan(30);

    // ceremony + end: prizes, then the square exactly as before
    g.clock.set({ minutes: h(16, 35) }); t.run(3);
    expect(g.player.inventory.count('maple_ribbon')).toBe(1);
    expect(p2.inventory.count('candied_chestnuts')).toBe(3);
    g.clock.set({ minutes: h(17) }); t.run(3); await t.flush();
    expect(fest.active()).toBeNull();
    expect(snapshot(g)).toBe(before);
    expect(t.errors.filter((e) => /festival/i.test(String(e.message ?? e)))).toEqual([]);
  }, 60000);
});

describe('Lanternfall', () => {
  it('making, the bell releases everyone, whose lantern — two players, clean venue', async () => {
    const { t, g } = await setup();
    t.addPlayer('p2'); const p2 = g.players.get('p2')!;
    const fest = g.systems.get('festivals');
    const before = snapshot(g);
    g.flags.set('rite.loam', true); g.flags.set('rite.stream', true);
    g.clock.set({ season: 'autumn', day: 28, minutes: h(15) });
    fest.open('lanternfall');
    await fest.join('lantern_making'); t.run(3.2);
    await g.net.call('festivals.input', { activity: 'lantern_making', input: { design: { paper: 'blue', frame: 'tall', ink: 'indigo', bits: stampBits('moth'), letGo: 2, hope: 1 } }, t: 1 });
    const ds = fest.active()!.data.designs as Record<string, { paper: string; frame: string }>;
    expect(ds[g.player.id]!.frame).toBe('tall');
    expect(ds[g.player.id]!.paper).toBe('amber'); // blue paper is not known yet: sanitised
    expect(p2).toBeTruthy();

    g.clock.set({ minutes: h(19) }); t.run(1);
    expect((fest.active()!.data.ledger as { text: string }[]).filter((l) => /burning/.test(l.text))).toHaveLength(2);
    g.clock.set({ minutes: h(20) }); t.run(1);
    const rel = fest.active()!.data.released as Record<string, number>;
    expect(Object.keys(rel).sort()).toEqual([g.player.id, 'p2'].sort());
    expect((fest.active()!.data.float as { lit: number }).lit).toBe(2);

    g.clock.set({ minutes: h(20, 35) }); t.run(1);
    await t.actAs('p2', 'festivals.join', { activity: 'whose_lantern' }); t.run(3.2);
    const seed = (fest.active()!.runs.whose_lantern!.p2!.r as unknown as { seed: number }).seed;
    const set = whoseSet(seed);
    for (let i = 0; i < 3; i++) await t.actAs('p2', 'festivals.input', { activity: 'whose_lantern', input: { i, painter: set.lanterns[i]!.painter }, t: 1 + i });
    expect(fest.active()!.runs.whose_lantern!.p2!.score).toBe(3);

    g.clock.set({ minutes: h(22, 35) }); t.run(3);
    expect(p2.inventory.count('painted_lantern_charm')).toBe(1);
    g.clock.set({ minutes: h(23) }); t.run(3); await t.flush();
    expect(fest.active()).toBeNull();
    expect(snapshot(g)).toBe(before);
  }, 60000);
});
