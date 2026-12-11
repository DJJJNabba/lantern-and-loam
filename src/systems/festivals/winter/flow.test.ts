/**
 * Winter festivals with the real framework and two players: Steam & Snow Fair on Steamrest (sculpture, the scales
 * fed by `fish:caught`, foot bath, egg race, snowball war) and Long Night Kindling on Kettlewick (posts dark at
 * opening, players + Lune light them, "Light kept", reflections). Both leave their venue exactly as they found it.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { content } from '@/core/content';
import type { Game } from '@/core/game';
import type { FestivalDef, ItemDef, LoreDef, NpcDef, ObjectDef } from '@/core/schema';
import terrains from '@/content/terrains/base';
import kettlewick from '@/content/maps/kettlewick';
import steamrest from '@/content/maps/steamrest';
import festivalDefs from '@/content/festivals/festivals';
import songs from '@/content/lore/songs';
import { createTestGame, type TestGame } from '@/kernel/testing';
import worldProvider from '@/engine/world/provider';
import playersProvider from '@/engine/players/provider';
import playerBasics from '@/systems/player-basics';
import npcSystem from '@/systems/npc';
import festivals from '../index';
import { h } from '../core/types';
import { cardGrid } from './steam_snow_fair/sculpture';

const glob = <T>(mods: Record<string, { default?: unknown }>): T[] =>
  Object.entries(mods).filter(([p]) => !p.endsWith('.test.ts')).flatMap(([, m]) => (Array.isArray(m.default) ? (m.default as T[]) : m.default ? [m.default as T] : []));
const OBJECTS = glob<ObjectDef>(import.meta.glob('/src/content/objects/*.ts', { eager: true }));
const NPCS = glob<NpcDef>(import.meta.glob('/src/content/npcs/[!_]*.ts', { eager: true })).filter((n) => n?.id);
const ITEMS = glob<ItemDef>(import.meta.glob('/src/content/items/*.ts', { eager: true }));

beforeAll(() => {
  const warn = console.warn; console.warn = () => {};
  try {
    content.terrains.define(terrains); content.objects.define(OBJECTS); content.maps.define(kettlewick); content.maps.define(steamrest);
    content.npcs.define(NPCS); content.festivals.define(festivalDefs as FestivalDef[]); content.lore.define(songs as LoreDef[]);
  } finally { console.warn = warn; }
});

async function setup(map: string): Promise<{ t: TestGame; g: Game }> {
  const t = await createTestGame({ providers: [worldProvider, playersProvider], systems: [playerBasics, npcSystem, festivals], items: ITEMS, seed: 5, params: { map } });
  const g = t.game;
  g.clock.set({ season: 'winter', day: 5, minutes: 600 });
  await t.flush();
  return { t, g };
}

const snapshot = (g: Game, map: string): string => { const m = g.world.map(map); return m.objectsIn({ x: 0, y: 0, w: m.width, h: m.height })
  .map((o) => `${o.type}@${o.tx},${o.ty}:${JSON.stringify(o.state)}`).sort().join('|'); };

function tapsFor(card: number[]): number[] { const out: number[] = []; card.forEach((c, i) => { for (let k = 0; k < c; k++) out.push(i); }); return out; }

describe('Steam & Snow Fair', () => {
  it('sculpture, the scales, a soak, eggs and snowballs — two players, clean springs', async () => {
    const { t, g } = await setup('steamrest');
    t.addPlayer('p2'); const p2 = g.players.get('p2')!;
    const fest = g.systems.get('festivals');
    const before = snapshot(g, 'steamrest');
    g.clock.set({ season: 'winter', day: 12, minutes: h(9) });
    fest.open('steam_snow_fair');
    expect(fest.active()?.id).toBe('steam_snow_fair');
    expect(fest.active()!.data.hot).toBe(false);

    // the sculpture: copy the card exactly
    await fest.join('snow_sculpture'); t.run(3.2);
    const card = (fest.active()!.runs.snow_sculpture![g.player.id]!.r as unknown as { card: string }).card;
    let k = 0;
    for (const cell of tapsFor(cardGrid(card))) await g.net.call('festivals.input', { activity: 'snow_sculpture', input: { cell }, t: 1 + 0.05 * k++ });
    t.run(80);
    const sc = fest.active()!.runs.snow_sculpture![g.player.id]!;
    expect(sc.done).toBe(true);
    expect(sc.score).toBeGreaterThanOrEqual(80);

    // the scales: catches between 11 and 1 on the venue count; p2's bigger fish wins
    g.clock.set({ minutes: h(11, 30) }); t.run(1);
    g.events.emit('fish:caught', { player: g.player.id, fish: 'glassback_whitefish', size: 24, quality: 0, mapId: 'steamrest', legendary: false });
    g.events.emit('fish:caught', { player: 'p2', fish: 'frostlip_gudgeon', size: 41, quality: 0, mapId: 'mirror_tarn', legendary: false });
    g.events.emit('fish:caught', { player: 'p2', fish: 'frostlip_gudgeon', size: 12, quality: 0, mapId: 'farm', legendary: false });
    await t.flush();
    await t.actAs('p2', 'festivals.join', { activity: 'ice_fishing' }); t.run(4);
    expect(fest.active()!.runs.ice_fishing!.p2!.score).toBe(41);

    // a foot bath restores energy and warms; the hot-iron stall; the egg race; the snowball war
    g.player.useEnergy(100);
    const e0 = g.player.energy;
    await fest.join('spring_soak'); t.run(4);
    expect(g.player.energy).toBeGreaterThan(e0);
    expect(g.player.buffs.some((b) => b.stat === 'warmth')).toBe(true);
    await t.actAs('p2', 'festivals.join', { activity: 'sweet_potato' }); t.run(4);
    expect(p2.inventory.count('ember_roast_sweet_potato')).toBe(1);
    g.clock.set({ minutes: h(14) }); t.run(1);
    await t.actAs('p2', 'festivals.join', { activity: 'snowball_war' }); t.run(4);

    g.clock.set({ minutes: h(15, 35) }); t.run(3);
    expect(p2.inventory.count('red_cord_knot')).toBe(1);
    expect(g.player.inventory.count('snow_warden_figure')).toBe(1);
    g.clock.set({ minutes: h(16) }); t.run(3); await t.flush();
    expect(fest.active()).toBeNull();
    expect(snapshot(g, 'steamrest')).toBe(before);
    expect(t.errors.filter((e) => /festival/i.test(String(e.message ?? e)))).toEqual([]);
  }, 60000);
});

describe('Long Night Kindling', () => {
  it('posts go dark, players and Lune light them all, reflections — two players, lamps restored', async () => {
    const { t, g } = await setup('kettlewick');
    t.addPlayer('p2');
    const fest = g.systems.get('festivals');
    const before = snapshot(g, 'kettlewick');
    g.clock.set({ season: 'winter', day: 28, minutes: h(16, 30) });
    fest.open('long_night_kindling');
    const posts = fest.active()!.data.posts as { uid: number; tx: number; ty: number }[];
    expect(posts.length).toBeGreaterThan(8);
    const m = g.world.map('kettlewick');
    expect(posts.every((p) => m.object(p.uid)?.state.on === false)).toBe(true);
    expect(fest.active()!.data.brazier).toBe(true);

    // the player takes a flame and lights the first post (must stand by it)
    g.clock.set({ minutes: h(17, 25) }); t.run(1);
    await fest.join('kindling_round'); t.run(3.2);
    const first = posts[0]!;
    await expect(g.net.call('festivals.input', { activity: 'kindling_round', input: { post: first.uid }, t: 1 })).rejects.toThrow();
    g.world.teleport(g.player.entity, 'kettlewick', first.tx * 16 + 8, first.ty * 16 + 24, 'up');
    await g.net.call('festivals.input', { activity: 'kindling_round', input: { post: first.uid }, t: 2 });
    expect(m.object(first.uid)?.state.on).toBe(true);
    expect((fest.active()!.data.lit as number[])).toContain(first.uid);

    // Lune lights the rest, one every ten minutes
    for (let k = 0; k < posts.length + 2; k++) { g.clock.set({ minutes: Math.min(h(23), h(17, 30) + (k + 1) * 10) }); t.run(0.5); await t.flush(); }
    expect((fest.active()!.data.lit as number[]).length).toBe(posts.length);
    expect(fest.active()!.data.done).toBe(true);
    expect(g.flags.has('festival.long_night.kept')).toBe(true);

    // reflections (p2)
    g.clock.set({ minutes: h(22, 5) }); t.run(1);
    await t.actAs('p2', 'festivals.join', { activity: 'reflections' }); t.run(3.2);
    const rr = fest.active()!.runs.reflections!.p2!.r as unknown as { stats: { year: number }; neighbours: { npc: string }[] };
    expect(rr.stats.year).toBe(1);
    await t.actAs('p2', 'festivals.input', { activity: 'reflections', input: { npc: rr.neighbours[0]!.npc, answer: 1 }, t: 1 });
    expect(fest.active()!.runs.reflections!.p2!.done).toBe(true);

    g.clock.set({ minutes: h(23, 59) }); t.run(2);
    g.clock.set({ minutes: h(24) - 1 }); t.run(2);
    fest.close(); await t.flush();
    expect(fest.active()).toBeNull();
    expect(snapshot(g, 'kettlewick')).toBe(before);
  }, 60000);
});
