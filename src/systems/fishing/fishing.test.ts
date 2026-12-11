import { beforeAll, describe, expect, it } from 'vitest';
import { content } from '@/core/content';
import type { Game } from '@/core/game';
import type { ItemDef } from '@/core/schema/item';
import type { MapDef, ObjectDef } from '@/core/schema/world';
import { TILE, type Dir } from '@/core/types';
import terrains from '@/content/terrains/base';
import deepTerrains from '@/content/terrains/depths';
import fishDefs from '@/content/fish/roster';
import fishItems from '@/content/items/wild_fish';
import gearItems from '@/content/items/wild_fishing';
import tools from '@/content/items/tools';
import craftItems from '@/content/items/craft_equipment';
import craftObjects from '@/content/objects/craft_placeables';
import { createTestGame, type TestGame } from '@/kernel/testing';
import worldProvider from '@/engine/world/provider';
import playersProvider from '@/engine/players/provider';
import playerBasics from '@/systems/player-basics';
import type { Player } from '@/engine/players/player';
import fishing from './index';
import { playFight, anglerBot } from './bot';
import type { LineState } from './state';

const MAP: MapDef = {
  id: 'test.pond', name: 'Pond', kind: 'outdoor', region: 'farm', width: 30, height: 20,
  build(m) { m.fill('grass'); m.rect('water_pond', 10, 2, 10, 8); m.spot('default', 14, 12, 'up'); },
};

beforeAll(() => {
  const warn = console.warn; console.warn = () => {};
  try {
    content.terrains.define([...terrains, ...deepTerrains]);
    content.fish.define(fishDefs);
    content.items.define([...fishItems, ...gearItems, ...(tools as ItemDef[]), ...craftItems]);
    content.objects.define(craftObjects as ObjectDef[]);
    content.maps.define([MAP]);
  } finally { console.warn = warn; }
});

async function setup(): Promise<{ t: TestGame; g: Game; me: Player }> {
  const t = await createTestGame({ providers: [worldProvider, playersProvider], systems: [playerBasics, fishing], seed: 9, params: { map: 'test.pond' } });
  const g = t.game;
  const me = g.player as Player;
  if (me.mapId !== 'test.pond') g.world.teleport(me.entity, 'test.pond', 14 * TILE + 8, 11 * TILE + 14);
  g.clock.set({ season: 'spring', minutes: 600 });
  t.frames(2);
  return { t, g, me };
}

function stand(g: Game, p: Player, tx: number, ty: number, facing: Dir): void {
  g.world.teleport(p.entity, 'test.pond', tx * TILE + TILE / 2, ty * TILE + TILE - 2, facing);
  p.entity.facing = facing;
}
const line = (g: Game, p: Player | string): Readonly<LineState> => g.state.perPlayer<LineState>('fishing.line', () => ({}) as LineState).of(p).value;
const holdRod = (p: Player, meta?: Record<string, unknown>) => p.inventory.set(0, { id: 'fishing_rod_copper', qty: 1, ...(meta ? { meta: meta as never } : {}) });

async function castAs(t: TestGame, g: Game, who: Player, charge = 1): Promise<void> {
  const e = who.entity;
  const tx = Math.floor(e.x / TILE), ty = Math.floor((e.y - 1) / TILE) - 1;
  if (who.id === g.net.localId) await g.net.call('player.use', { tx, ty, charge, facing: 'up' });
  else await t.actAs(who.id, 'player.use', { tx, ty, charge, facing: 'up' });
  await t.flush();
}

/** Force the bite now and the catch to a given fish (debug hooks the scenarios use too). */
function forceBite(g: Game, p: Player, fish?: string): void {
  const s = g.state.perPlayer<LineState>('fishing.line', () => ({}) as LineState).of(p);
  s.update((d) => { if (fish) { d.catchId = fish; d.kind = content.fish.has(fish) ? 'fish' : 'junk'; } d.t.biteAt = g.now; d.t.nibbles = []; });
}

describe('fishing: cast → bite → fight → catch', () => {
  it('casts onto the water, uses bait from the rod, bites, hooks and lands the fish through the authority replay', async () => {
    const { t, g, me } = await setup();
    stand(g, me, 14, 11, 'up');
    holdRod(me, { bait: { id: 'loam_worms', qty: 3 } });
    await castAs(t, g, me, 1);
    let L = line(g, me);
    expect(L.phase).toBe('wait');
    expect(L.water).toBe('pond');
    expect(Math.floor(L.by / TILE)).toBeLessThan(10);
    expect((me.inventory.get(0)!.meta as { bait: { qty: number } }).bait.qty).toBe(2);

    forceBite(g, me, 'gilt_crucian');
    t.frames(3);
    L = line(g, me);
    expect(L.phase).toBe('bite');
    expect((await g.net.call<{ phase: string }>('fishing.hook', { seq: L.seq })).phase).toBe('fight');
    L = line(g, me);
    expect(L.fight?.pattern).toBe('bulldog');
    expect(L.fight?.difficulty).toBe(25); // gentle on-ramp: a new angler's first fights are capped at "easy" (d30 fish)

    const run = playFight(L.fight!, anglerBot());
    expect(run.outcome).toBe('caught');
    const t0 = g.now;
    g.debug.run('fish freeze on'); // the local client would otherwise play (and lose) the fight itself, hands off
    t.run(run.steps / 60 + 0.1); // real time must pass for the timing sanity check
    if (g.now - t0 < 1) throw new Error(`game.now did not advance: ${t0} -> ${g.now}`);
    const caught = t.record('fish:caught'), xp = t.record('skill:xp');
    const res = await g.net.call<{ outcome: string; size: number; quality: number; isNew: boolean }>('fishing.finish', { seq: L.seq, toggles: run.toggles, steps: run.steps });
    expect(res.outcome).toBe('caught');
    expect(res.isNew).toBe(true);
    expect(res.size).toBeGreaterThanOrEqual(12); expect(res.size).toBeLessThanOrEqual(26);
    expect(me.inventory.count('gilt_crucian')).toBe(1);
    expect(caught[0]).toMatchObject({ player: me.id, fish: 'gilt_crucian', mapId: 'test.pond', legendary: false });
    expect(xp.some((x) => x.skill === 'fishing' && x.source === 'catch' && x.amount >= 10)).toBe(true); // FishDef.xp 10
    expect(line(g, me).phase).toBe('landed');
    const rec = g.systems.get('fishing').records(me)!;
    expect(rec.caught.gilt_crucian).toBe(1);
    expect(rec.best.gilt_crucian).toBe(res.size);
    t.run(3);
    expect(line(g, me).phase).toBe('idle');
  });

  it('the local client plays the whole loop: the bot hooks on the bite, reels, and the catch lands', async () => {
    const { t, g, me } = await setup();
    stand(g, me, 14, 11, 'up'); holdRod(me);
    g.debug.run('fish bot on');
    await castAs(t, g, me);
    forceBite(g, me, 'rush_barb');
    const caught = t.record('fish:caught');
    for (let i = 0; i < 60 && !caught.length; i++) { t.run(1); await t.flush(); }
    expect(caught[0]?.fish).toBe('rush_barb');
    expect(me.locked).toBe(true); // still showing the catch
    t.run(3); await t.flush();
    expect(line(g, me).phase).toBe('idle');
    expect(me.locked).toBe(false);
  });

  it('refuses a faked win: the authority replays the inputs and the fish slips', async () => {
    const { t, g, me } = await setup();
    stand(g, me, 14, 11, 'up'); holdRod(me);
    await castAs(t, g, me);
    forceBite(g, me, 'gilt_crucian'); t.frames(2);
    const L0 = line(g, me);
    await g.net.call('fishing.hook', { seq: L0.seq });
    const L = line(g, me);
    const res = await g.net.call<{ outcome: string }>('fishing.finish', { seq: L.seq, toggles: [0], steps: 400 });
    expect(res.outcome).not.toBe('caught');
    expect(me.inventory.count('gilt_crucian')).toBe(0);
  });

  it('a perfect replay submitted instantly fails the timing check', async () => {
    const { t, g, me } = await setup();
    stand(g, me, 14, 11, 'up'); holdRod(me);
    await castAs(t, g, me);
    forceBite(g, me, 'duckweed_loach'); t.frames(2);
    await g.net.call('fishing.hook', { seq: line(g, me).seq });
    const L = line(g, me);
    const run = playFight(L.fight!, anglerBot());
    const res = await g.net.call<{ outcome: string }>('fishing.finish', { seq: L.seq, toggles: run.toggles, steps: run.steps });
    expect(res.outcome).toBe('slip');
  });

  it('missing the hook window loses the bait; pulling too early spooks the fish; junk lands instantly', async () => {
    const { t, g, me } = await setup();
    stand(g, me, 14, 11, 'up'); holdRod(me, { bait: { id: 'loam_worms', qty: 1 } });
    await castAs(t, g, me);
    expect(me.inventory.get(0)!.meta?.bait).toBeUndefined();
    const seq = line(g, me).seq;
    expect((await g.net.call<{ phase: string }>('fishing.hook', { seq })).phase).toBe('reel'); // too early
    expect(line(g, me).result?.outcome).toBe('early');
    t.run(1.5);
    await castAs(t, g, me);
    forceBite(g, me); t.frames(2);
    expect(line(g, me).phase).toBe('bite');
    t.run(3);
    expect(line(g, me).result?.outcome).toBe('missed');
    t.run(1.5);
    await castAs(t, g, me);
    forceBite(g, me, 'tangled_line'); t.frames(2);
    expect((await g.net.call<{ phase: string }>('fishing.hook', { seq: line(g, me).seq })).phase).toBe('landed');
    expect(me.inventory.count('tangled_line')).toBe(1);
  });

  it('casting at dry land does nothing; walking away reels the line in', async () => {
    const { t, g, me } = await setup();
    stand(g, me, 3, 15, 'down'); holdRod(me);
    await castAs(t, g, me);
    expect(line(g, me).phase).toBe('idle');
    stand(g, me, 14, 11, 'up');
    await castAs(t, g, me);
    expect(line(g, me).phase).toBe('wait');
    g.world.teleport(me.entity, 'test.pond', 3 * TILE, 15 * TILE);
    t.frames(2);
    expect(line(g, me).phase).toBe('reel');
  });

  it('two players fish the same pond independently', async () => {
    const { t, g, me } = await setup();
    t.addPlayer('p2');
    t.frames(2);
    const p2 = g.players.get('p2') as Player;
    stand(g, me, 12, 11, 'up'); stand(g, p2, 17, 11, 'up');
    holdRod(me); holdRod(p2);
    await castAs(t, g, me); await castAs(t, g, p2);
    expect(line(g, me).phase).toBe('wait'); expect(line(g, p2).phase).toBe('wait');
    expect(line(g, me).bx).not.toBe(line(g, p2).bx);
    forceBite(g, p2, 'duckweed_loach'); t.frames(2);
    expect(line(g, p2).phase).toBe('bite');
    expect(line(g, me).phase).toBe('wait');
    await t.actAs('p2', 'fishing.hook', { seq: line(g, p2).seq });
    const L = line(g, p2);
    const run = playFight(L.fight!, anglerBot());
    t.run(run.steps / 60 + 0.1);
    // p1 may not finish p2's fight (wrong seq for p1's line)
    await expect(g.net.call('fishing.finish', { seq: L.seq + 5, toggles: run.toggles, steps: run.steps })).rejects.toBeTruthy();
    const res = await t.actAs<{ outcome: string }>('p2', 'fishing.finish', { seq: L.seq, toggles: run.toggles, steps: run.steps });
    expect(res.outcome).toBe('caught');
    expect(p2.inventory.count('duckweed_loach')).toBe(1);
    expect(me.inventory.count('duckweed_loach')).toBe(0);
    expect(g.systems.get('fishing').records('p2')!.caught.duckweed_loach).toBe(1);
  });
});

describe('fishing: gear, traps, hooks', () => {
  it('using bait or tackle puts it on the rod; the worn rod has no tackle slot', async () => {
    const { t, g, me } = await setup();
    me.inventory.set(0, { id: 'fishing_rod_worn', qty: 1 });
    me.inventory.set(1, { id: 'bran_ball', qty: 5 });
    me.inventory.set(2, { id: 'cork_float', qty: 1 });
    await g.net.call('fishing.attach', { from: 1 });
    expect(me.inventory.get(1)).toBeNull();
    expect(me.inventory.get(0)!.meta).toEqual({ bait: { id: 'bran_ball', qty: 5 } });
    expect((await g.net.call<{ ok: boolean }>('fishing.attach', { from: 2 })).ok).toBe(false);
    me.inventory.set(0, { id: 'fishing_rod_copper', qty: 1, meta: me.inventory.get(0)!.meta });
    expect((await g.net.call<{ ok: boolean }>('fishing.attach', { from: 2 })).ok).toBe(true);
    expect((me.inventory.get(0)!.meta as { tackle: unknown[] }).tackle).toEqual([{ id: 'cork_float', uses: 20 }]);
    await g.net.call('fishing.detach', { what: 'bait' });
    expect(me.inventory.count('bran_ball')).toBe(5);
    t.frames(1);
  });

  it('a fish trap goes in water beside the bank, is baited, catches overnight and empties for xp', async () => {
    const { t, g, me } = await setup();
    const map = g.world.map('test.pond');
    expect(map.canPlace('craft.fish_trap', 12, 9)).toBe(true);   // water (tag shim)
    expect(map.canPlace('craft.fish_trap', 3, 15)).toBe(false);  // land
    const trap = map.placeObject('craft.fish_trap', 12, 9, {}, me)!;
    expect(trap.state.owner).toBe(me.id);
    stand(g, me, 12, 11, 'up');
    me.inventory.set(0, { id: 'loam_worms', qty: 2 });
    await g.net.call('player.use', { tx: 12, ty: 10 }); // too far? the trap is at y 9; use the tile in front
    await g.net.call('player.use', { tx: 12, ty: 9 });
    await t.flush();
    expect(map.object(trap.uid)!.state.bait).toBe('loam_worms');
    await t.endDay();
    const st = map.object(trap.uid)!.state as { catch?: { id: string } ; bait?: string };
    expect(st.bait).toBeUndefined();
    expect(['glass_shrimp', 'paddy_snail']).toContain(st.catch!.id);
    const xp = t.record('skill:xp');
    stand(g, me, 12, 10, 'up');
    await g.net.call('player.interact', { tx: 12, ty: 9 });
    expect(me.inventory.count(st.catch!.id)).toBe(1);
    expect(map.object(trap.uid)!.state.catch).toBeUndefined();
    expect(xp.some((x) => x.source === 'trap' && x.amount === 3)).toBe(true);
  });

  it('rollCatch hook for koi ponds and a contest that scores catches', async () => {
    const { t, g, me } = await setup();
    const api = g.systems.get('fishing');
    const r = api.rollCatch(me, 'test.pond', 12, 4, { noJunk: true });
    expect(r.kind).toBe('fish');
    expect(api.waterAt('test.pond', 12, 4)).toBe('pond');
    const c = api.startContest({ minutes: 60, scoring: 'size' });
    g.events.emit('fish:caught', { player: me.id, fish: 'gilt_crucian', size: 20, quality: 0, mapId: 'test.pond', legendary: false });
    g.events.emit('fish:caught', { player: me.id, fish: 'gilt_crucian', size: 14, quality: 0, mapId: 'test.pond', legendary: false });
    expect(c.scores()[me.id]).toMatchObject({ count: 2, best: 20, points: 20 });
    t.advanceMinutes(70); t.frames(2);
    expect(c.active).toBe(false);
    expect(c.end()[me.id].count).toBe(2);
  });

  it('legendaries are caught once per save', async () => {
    const { t, g, me } = await setup();
    const api = g.systems.get('fishing');
    g.state.shared<{ legends: Record<string, unknown> }>('fishing.world', () => ({ legends: {} })).update((d) => { d.legends.old_petalback = { by: me.id, day: 0 }; });
    expect(Object.keys(api.legends())).toEqual(['old_petalback']);
    t.frames(1);
  });
});
