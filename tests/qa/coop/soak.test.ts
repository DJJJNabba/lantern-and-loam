/**
 * Soak: host + 3 guest bots doing random things (walk, swing the held tool, interact, shuffle the bag, ship, talk,
 * eat, drop, sleep at night) with an equality checkpoint every game hour. Counts desyncs, errors and wire traffic.
 *
 *   npx vitest run tests/qa/coop/soak.test.ts               # short: 2 bots, ~6 game hours
 *   QA_LONG=1 npx vitest run tests/qa/coop/soak.test.ts     # long: 4 players, 3 game days
 * Results: .scratch/qa-coop/soak.json
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Player } from '@/engine/players';
import { createCoop, type Peer } from './_coop';

const LONG = !!process.env.QA_LONG;

function prng(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

describe('qa-coop soak', () => {
  it(LONG ? '4 players x 3 game days' : '3 players x 6 game hours', async () => {
    const t0 = Date.now();
    const c = await createCoop({ guests: LONG ? 3 : 2, seed: 99 });
    const H = c.host.g;
    H.clock.speed = 20; // 1 game hour = 2.25 s of frames
    const rnd = prng(1234);
    const pick = <T,>(l: readonly T[]): T => l[Math.floor(rnd() * l.length)]!;
    const farm = H.world.map('farm');
    const start = farm.spot('start')!;
    const crate = farm.objectsOf('shipping')[0];
    const npcs = H.content.npcs.all().map((d) => d.id);
    const tools = ['hoe_worn', 'watering_can_worn', 'axe_worn', 'pickaxe_worn', 'sickle_worn', 'radish_seeds'];
    const checkpoints: { day: number; hour: number; desync: number; sample: string[] }[] = [];
    const actions: Record<string, { ok: number; refused: number; crash: number }> = {};
    const crashes: string[] = [];
    const targetDays = LONG ? 3 : 0;
    const targetHour = LONG ? 99 : 12; // short run: until 12:00 day 0
    let lastHour = -1;

    const doAction = async (p: Peer) => {
      const me = p.g.player as Player;
      const e = me.entity;
      const tx = Math.floor(e.x / 16), ty = Math.floor((e.y - 1) / 16);
      const r = rnd();
      let id = '', args: unknown = {};
      if (me.asleep) return;
      if (r < 0.25) { // wander on the farm near the start
        const x = start.tx + Math.floor(rnd() * 24) - 12, y = start.ty + 4 + Math.floor(rnd() * 14);
        if (farm.isFree(x, y)) p.g.world.teleport(e, 'farm', x * 16 + 8, y * 16 + 14, pick(['up', 'down', 'left', 'right'] as const));
        return;
      } else if (r < 0.45) {
        await c.hold(p, pick(tools));
        const f = e.facing, dx = f === 'left' ? -1 : f === 'right' ? 1 : 0, dy = f === 'up' ? -1 : f === 'down' ? 1 : 0;
        id = 'player.use'; args = { tx: tx + dx, ty: ty + dy, charge: rnd() < 0.2 ? 1 : 0 };
      } else if (r < 0.55) {
        const f = e.facing, dx = f === 'left' ? -1 : f === 'right' ? 1 : 0, dy = f === 'up' ? -1 : f === 'down' ? 1 : 0;
        id = 'player.interact'; args = { tx: tx + dx, ty: ty + dy };
      } else if (r < 0.63) { id = 'menu.move'; args = { from: Math.floor(rnd() * 36), to: Math.floor(rnd() * 36) }; }
      else if (r < 0.68) { id = 'player.hotbar'; args = { slot: Math.floor(rnd() * 12) }; }
      else if (r < 0.72) { id = 'menu.sort'; args = {}; }
      else if (r < 0.78 && crate) { p.g.world.teleport(e, 'farm', (crate.tx) * 16 + 8, (crate.ty + 1) * 16 + 14, 'up'); await c.pump(4); id = 'day.ship'; args = { slot: Math.floor(rnd() * 12) }; }
      else if (r < 0.8 && crate) { p.g.world.teleport(e, 'farm', (crate.tx) * 16 + 8, (crate.ty + 1) * 16 + 14, 'up'); await c.pump(4); id = 'day.unship'; args = {}; }
      else if (r < 0.86) { id = 'npc.talk'; args = { npc: pick(npcs) }; }
      else if (r < 0.9) { id = 'menu.eat'; args = { slot: Math.floor(rnd() * 36) }; }
      else if (r < 0.93) { id = 'player.drop'; args = { slot: Math.floor(rnd() * 36), qty: 1 }; }
      else if (r < 0.96) { id = 'title.emote'; args = { emote: 'happy' }; }
      else { id = 'player.pickup'; args = { tx, ty: ty - 1 }; }
      const res = await c.act(p, id, args);
      const a = (actions[id] ??= { ok: 0, refused: 0, crash: 0 });
      if (res.ok) a.ok++;
      else if ((res.err as { name?: string }).name === 'ActionError' || 'code' in res.err) a.refused++;
      else { a.crash++; crashes.push(`${id} ${JSON.stringify(args)}: ${res.err.message}`); }
    };

    while (true) {
      const day = H.clock.dayIndex, hour = Math.floor(H.clock.minutes / 60);
      if (day > targetDays || (day === targetDays && hour >= targetHour)) break;
      for (const p of c.all) {
        if (H.clock.minutes >= 22 * 60 && !c.P(p).asleep && !(H.clock as unknown as { endingDay: boolean }).endingDay) { await c.act(p, 'player.sleep', {}); continue; }
        await doAction(p);
      }
      await c.pump(3);
      if (hour !== lastHour && !(H.clock as unknown as { endingDay: boolean }).endingDay) {
        lastHour = hour;
        const d = await c.check({ maps: ['farm'] });
        checkpoints.push({ day, hour, desync: d.length, sample: d.slice(0, 4) });
      }
      if (Date.now() - t0 > (LONG ? 3_000_000 : 240_000)) break;
    }
    const final = await c.check({ maps: ['farm'] });
    const stats = c.all.map((p) => ({ name: p.name, ...p.net.stats() }));
    const errors = c.all.flatMap((p) => p.t.errors.map((e) => `${p.name} ${e.path}: ${e.message}`.slice(0, 240)));
    const secs = (Date.now() - t0) / 1000;
    const gameSecs = (c.host.t.kernel.loop as unknown as { frames?: number }).frames;
    const out = { long: LONG, realSeconds: secs, reached: { day: H.clock.dayIndex, minutes: H.clock.minutes }, checkpoints, actions, crashes, final, stats, errors, gameSecs };
    mkdirSync('.scratch/qa-coop', { recursive: true });
    writeFileSync(`.scratch/qa-coop/soak${LONG ? '-long' : ''}.json`, JSON.stringify(out, null, 1));
    const bad = checkpoints.filter((x) => x.desync);
    console.log(`[soak] ${secs.toFixed(0)} s real, reached day ${H.clock.dayIndex} ${H.clock.minutes} min, ${checkpoints.length} checkpoints, ${bad.length} with desync, ${crashes.length} crashes, ${errors.length} errors`);
    for (const s of stats) console.log(`[soak] ${s.name} total in ${s.totalBytesIn} B out ${s.totalBytesOut} B`);
    for (const b of bad.slice(0, 5)) console.log(`[soak] desync d${b.day} h${b.hour}: ${b.sample.join(' | ').slice(0, 400)}`);
    for (const e of errors.slice(0, 10)) console.log(`[soak] error ${e}`);
    c.close();
    expect(final).toEqual([]);
    expect(bad.map((b) => `d${b.day}h${b.hour}: ${b.sample[0]}`)).toEqual([]);
    expect(crashes).toEqual([]);
    expect(errors).toEqual([]);
  }, LONG ? 3_600_000 : 300_000);
});
