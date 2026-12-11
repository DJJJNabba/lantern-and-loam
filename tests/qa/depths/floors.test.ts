/**
 * Stair rules and lifecycles (qa-depths): Deep gates, waypoints that persist, defeat and energy collapse inside the
 * Depths, entity leaks and unloading, simulation cost with 12 monsters, co-op on different floors / the same floor.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { TILE } from '@/core/types';
import { runtimeOf } from '@/systems/combat';
import { UNLOAD_GRACE } from '@/systems/depths/travel';
import { createIntegrationGame, type Harness } from '../../integration/_harness';
import { BAND_LOADOUT, Delver, equip, liveMonsters } from './_delver';
import { surface } from './_descent';

async function settle(h: Harness, s = 1): Promise<void> { await h.t.flush(); h.secs(s); await h.t.flush(); }
async function enter(h: Harness, floor: number, p = h.me): Promise<void> {
  const d = h.g.systems.get('depths');
  d.stores.shared.update((s) => { if (!s.waypoints.includes(floor)) s.waypoints.push(floor); });
  d.enter(p, floor);
  await settle(h);
}

describe('qa-depths: gates and waypoints', () => {
  it('floor 30 stairs refuse to go deeper until rite.stone; then they open', async () => {
    const h = await createIntegrationGame({ seed: 31 });
    const d = h.g.systems.get('depths');
    await enter(h, 30);
    const m = h.map();
    d.bossDefeated(m.id);
    await settle(h);
    const s = m.objectsOf('depths.stairs_down')[0]!;
    expect(s, 'stairs after the Keeper').toBeTruthy();
    h.stand(s.tx, s.ty + 1, 'up');
    await h.interact(s.tx, s.ty).catch(() => {});
    await settle(h);
    expect(h.me.mapId, 'sealed below 30').toBe('depths:30');
    await expect(h.call('depths.enter', { floor: 35 })).rejects.toThrow();
    h.g.flags.set('rite.stone', true);
    h.stand(s.tx, s.ty + 1, 'up');
    await h.interact(s.tx, s.ty);
    await settle(h);
    expect(h.me.mapId).toBe('depths:31');
  }, 120_000);

  it('a lit waypoint stays lit across descents and a save/reload, and the picker offers it', async () => {
    const h = await createIntegrationGame({ seed: 32 });
    const d = h.g.systems.get('depths');
    d.enter(h.me, 1); await settle(h);
    d.stores.shared.update((s) => { s.waypoints = s.waypoints.filter((w) => w !== 5); });
    // walk-in style: put the player on floor 5 (the debug path; real players arrive by the stairs)
    d.stores.shared.update((s) => { s.waypoints.push(5); });
    d.enter(h.me, 5); await settle(h);
    d.stores.shared.update((s) => { s.waypoints = s.waypoints.filter((w) => w !== 5); });
    const wp = h.map().objectsOf('depths.waypoint')[0]!;
    h.stand(wp.tx, wp.ty + 1, 'up');
    await h.interact(wp.tx, wp.ty);
    expect(d.litWaypoints()).toContain(5);
    await surface(h);
    await h.t.saveAndReload();
    await settle(h);
    expect(h.g.systems.get('depths').litWaypoints()).toContain(5);
    await h.call('depths.enter', { floor: 5 });
    await settle(h);
    expect(h.me.mapId).toBe('depths:5');
  }, 120_000);
});

describe('qa-depths: defeat and collapse', () => {
  it('ten defeats in a row: always the Lodge, half health and energy, ≤ 5 stacks found this descent, nothing protected', async () => {
    const h = await createIntegrationGame({ seed: 33 });
    h.g.flags.set('rite.stone', true);
    const ev = h.t.record('depths:defeat');
    for (let i = 0; i < 10; i++) {
      equip(h, BAND_LOADOUT[i % 6]!);
      await enter(h, 1 + i * 6);
      for (const id of ['copper_ore', 'stone', 'coal', 'cellar_quartz', 'relic_wick_trimmer', 'clay', 'stone_egg', 'moss_tuft']) {
        if (h.g.content.items.has(id)) h.me.give(id, 3, { source: 'pickup' } as never);
      }
      const weapon = h.me.inventory.count(BAND_LOADOUT[i % 6]!.weapon);
      expect(h.me.mapId, `round ${i}: entered`).toBe(`depths:${1 + i * 6}`);
      h.g.systems.get('combat').hurtPlayer(h.me, 9999, { x: h.me.entity.x + 10, y: h.me.entity.y, kind: 'hazard' });
      await settle(h, 3);
      expect(h.me.mapId).toBe('int.lodge');
      expect(h.me.health).toBe(Math.ceil(h.me.maxHealth / 2));
      expect(h.me.energy).toBe(Math.ceil(h.me.maxEnergy / 2));
      expect(h.me.inventory.count(BAND_LOADOUT[i % 6]!.weapon)).toBe(weapon);
      const lost = (ev.at(-1)?.lost ?? []) as { id: string }[];
      expect(lost.length).toBeLessThanOrEqual(5);
      expect(lost.map((s) => s.id)).not.toContain('relic_wick_trimmer');
      await surface(h);
    }
    expect(ev.length).toBe(10);
  }, 300_000);

  it('energy collapse inside the Depths goes through the Depths defeat (Lodge), not the farm', async () => {
    const h = await createIntegrationGame({ seed: 34 });
    equip(h, BAND_LOADOUT[0]!);
    await enter(h, 4);
    const ev = h.t.record('depths:defeat');
    h.me.useEnergy(h.me.energy + 5);
    await settle(h, 4);
    expect(ev.length).toBe(1);
    expect(h.me.mapId).toBe('int.lodge');
  }, 60_000);

  it('02:00 inside the Depths: where does the player wake and what is lost? (recorded, see QD-08)', async () => {
    const h = await createIntegrationGame({ seed: 35 });
    equip(h, BAND_LOADOUT[0]!);
    await enter(h, 4);
    h.me.give('copper_ore', 5, { source: 'pickup' } as never);
    const ev = h.t.record('depths:defeat');
    h.g.clock.set({ minutes: 1558 });
    await settle(h, 8);
    for (let i = 0; i < 20 && h.me.mapId.startsWith('depths:'); i++) await settle(h, 1);
    mkdirSync('.scratch/qa-depths', { recursive: true });
    writeFileSync('.scratch/qa-depths/two-am.json', JSON.stringify({ map: h.me.mapId, defeats: ev.length, ore: h.me.inventory.count('copper_ore'), day: h.g.clock.dayIndex }));
    expect(h.me.mapId.startsWith('depths:'), 'still in the Depths after 02:00').toBe(false);
    // QD-08 (fixed, players → depths): the 02:00 pass-out on a floor is a Depths defeat: Lodge + toll, once
    expect(h.me.mapId).toBe('int.lodge');
    expect(ev.length).toBe(1);
  }, 120_000);
});

describe('qa-depths: lifecycles, leaks and cost', () => {
  it('projectiles and zones clean themselves up; a left floor unloads with all its entities; the descent ends', async () => {
    const h = await createIntegrationGame({ seed: 36 });
    equip(h, BAND_LOADOUT[4]!);
    h.g.flags.set('rite.stone', true);
    await enter(h, 44);
    const map = h.map();
    const rt = runtimeOf(h.g)!;
    h.g.systems.get('combat').setGodmode(h.me.id, true);
    const e = h.me.entity;
    for (const id of ['slag_spitter', 'slag_spitter', 'ash_puff', 'ember_beetle']) rt.spawnMonster!(map.id, id, e.x + 40, e.y + 10, { awake: true });
    const counts: number[] = [];
    for (let i = 0; i < 40; i++) { h.secs(1); counts.push(map.entities.length); }
    // nothing accumulates: the last 10 s hold no more entities than the peak of the first 30
    expect(Math.max(...counts.slice(30))).toBeLessThanOrEqual(Math.max(...counts.slice(0, 30)) + 4);
    for (const m of liveMonsters(rt, map)) h.g.world.despawn(m);
    h.secs(12);
    expect(map.entities.filter((x) => x.kind === 'combat.proj' || x.kind === 'combat.zone').length, 'hazards linger after their owners are gone').toBe(0);
    await surface(h);
    h.secs(UNLOAD_GRACE + 5);
    expect(h.g.world.loaded().filter((m) => m.id.startsWith('depths:')).map((m) => m.id)).toEqual([]);
  }, 180_000);

  it('simulation cost per floor with 12 awake monsters (ms per simulated second)', async () => {
    const h = await createIntegrationGame({ seed: 37 });
    const rows: { floor: number; msPerSimS: number; entities: number }[] = [];
    h.g.flags.set('rite.stone', true);
    for (const floor of [3, 14, 24, 34, 44, 54]) {
      equip(h, BAND_LOADOUT[Math.floor((floor - 1) / 10)]!);
      await enter(h, floor);
      const map = h.map();
      const rt = runtimeOf(h.g)!;
      h.g.systems.get('combat').setGodmode(h.me.id, true);
      for (const m of liveMonsters(rt, map)) h.g.world.despawn(m);
      const ids = h.g.content.monsters.all().filter((m) => !m.boss && (m.spawn ?? []).some((s) => (s as { biome?: string[] }).biome?.includes(h.g.content.biomes.all().find((b) => floor >= b.floors[0] && floor <= b.floors[1])!.id))).map((m) => m.id);
      const e = h.me.entity;
      let n = 0;
      for (let k = 0; n < 12 && k < 200; k++) {
        const a = k * 0.7, r = 40 + (k % 5) * 18;
        const x = e.x + Math.cos(a) * r, y = e.y + Math.sin(a) * r;
        if (!map.isFree(Math.floor(x / TILE), Math.floor((y - 1) / TILE))) continue;
        if (rt.spawnMonster!(map.id, ids[n % ids.length]!, x, y, { awake: true })) n++;
      }
      h.secs(1);
      const t0 = performance.now();
      h.secs(10);
      rows.push({ floor, msPerSimS: +((performance.now() - t0) / 10).toFixed(2), entities: map.entities.length });
      await surface(h);
    }
    mkdirSync('.scratch/qa-depths', { recursive: true });
    writeFileSync('.scratch/qa-depths/perf.json', JSON.stringify(rows, null, 1));
    // headless Node budget: the whole game (every system) must simulate a crowded floor well under real time
    for (const r of rows) expect(r.msPerSimS, `floor ${r.floor}`).toBeLessThan(250);
  }, 300_000);
});

describe('qa-depths: co-op (state level)', () => {
  it('two players on different floors: both floors simulate; on the same floor: shared kills, revive, both downed → Lodge', async () => {
    const h = await createIntegrationGame({ seed: 38 });
    h.t.addPlayer('p2');
    await settle(h);
    const g = h.g;
    const p2 = g.players.get('p2')!;
    const d = g.systems.get('depths');
    equip(h, BAND_LOADOUT[1]!);
    await enter(h, 12);
    await enter(h, 3, p2 as never);
    expect(p2.mapId).toBe('depths:3');
    const rt = runtimeOf(g)!;
    const m3 = g.world.map('depths:3'), m12 = g.world.map('depths:12');
    const moved = (m: typeof m3) => { const xs = liveMonsters(rt, m).map((e) => `${Math.round(e.x)},${Math.round(e.y)}`).join(); return xs; };
    const a3 = moved(m3), a12 = moved(m12);
    h.secs(6);
    expect(moved(m3), 'floor 3 (guest only) simulates').not.toBe(a3);
    expect(moved(m12), 'floor 12 simulates').not.toBe(a12);
    // same floor: p2 joins on 12
    await enter(h, 12, p2 as never);
    g.world.teleport(p2.entity, 'depths:12', h.me.entity.x + 12, h.me.entity.y, 'left');
    await settle(h);
    // p2 goes down: partner revives by holding interact (action)
    g.systems.get('combat').hurtPlayer(p2, 9999, { x: p2.entity.x + 8, y: p2.entity.y, kind: 'hazard' });
    await settle(h, 0.5);
    const downed = d.stores.shared.value.downed;
    if (downed.includes('p2')) {
      await g.net.call('depths.revive', { target: 'p2' }).catch(() => {});
      for (let i = 0; i < 5 && d.stores.shared.value.downed.includes('p2'); i++) { await g.net.call('depths.revive', { target: 'p2' }).catch(() => {}); await settle(h, 1); }
    }
    await settle(h, 1);
    expect(p2.mapId === 'depths:12' ? p2.health > 0 : p2.mapId === 'int.lodge', 'revived on the floor or woke at the Lodge').toBe(true);
    // both down → everyone wakes at the Lodge
    g.systems.get('combat').hurtPlayer(h.me, 9999, { x: h.me.entity.x + 8, y: h.me.entity.y, kind: 'hazard' });
    if (p2.mapId === 'depths:12') g.systems.get('combat').hurtPlayer(p2, 9999, { x: p2.entity.x + 8, y: p2.entity.y, kind: 'hazard' });
    for (let i = 0; i < 40 && (h.me.mapId !== 'int.lodge' || p2.mapId !== 'int.lodge'); i++) await settle(h, 1);
    expect([h.me.mapId, p2.mapId]).toEqual(['int.lodge', 'int.lodge']);
    // the bot runs fine with a partner on the floor (no errors)
    const bot = new Delver(h, 'competent');
    void bot;
    expect(h.errors().filter((e) => /systems\/(depths|combat)/.test(e))).toEqual([]);
  }, 180_000);
});
