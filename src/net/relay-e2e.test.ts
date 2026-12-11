/** Two headless games talking through the REAL relay over WebSockets (Node's global WebSocket). */
import { createServer, type Server } from 'node:http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import terrains from '@/content/terrains/base';
import { defineSystem, type Game } from '@/core/game';
import type { ObjectDef } from '@/core/schema/world';
import { sampleMap, sampleRoom } from '@/engine/world';
import worldProvider from '@/engine/world/provider';
import { createTestGame, type TestGame } from '@/kernel/testing';
import { attachRelay, type Relay } from '../../server/relay';
import { coopOf, installCoop } from './transport';
import { wsConnector } from './ws-connector';

let server: Server;
let relay: Relay;
let url = '';

beforeAll(async () => {
  server = createServer();
  relay = attachRelay(server);
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', () => r()));
  const a = server.address();
  url = `ws://127.0.0.1:${typeof a === 'object' && a ? a.port : 0}/relay`;
});
afterAll(async () => {
  await relay.close();
  server.closeAllConnections();
  await new Promise<void>((r) => server.close(() => r()));
});

const sys = defineSystem({
  id: 'e2e',
  init(game) {
    game.net.action('e2e.place', (ctx, a: { tx: number; ty: number }) => {
      const o = ctx.game.world.map('dev.sample').placeObject('test.crate', a.tx, a.ty, { by: ctx.player.id });
      return { uid: o?.uid ?? -1 };
    });
  },
});

async function make(start: boolean, pid?: string): Promise<TestGame> {
  const t = await createTestGame({ providers: [worldProvider], systems: [sys], start: false, params: pid ? { pid } : {} });
  const warn = console.warn; console.warn = () => {};
  try {
    t.game.content.terrains.define(terrains);
    t.game.content.maps.define([sampleMap, sampleRoom]);
    t.game.content.objects.define([{ id: 'test.crate', tags: ['anywhere'] } as ObjectDef]);
  } finally { console.warn = warn; }
  t.kernel.providers.push({ id: 'net', order: 95, create() {}, update: (dt, game: Game) => coopOf(game)?.update(dt) });
  installCoop(t.game, { connect: (u) => wsConnector(u ?? url) });
  if (start) await t.kernel.save.newGame({ name: 'Host', farm: 'Farm', seed: 9 }, true);
  return t;
}

describe('co-op through the real relay', () => {
  it('joins, replicates money + world, runs a guest action, and ends cleanly', async () => {
    const host = await make(true);
    host.game.world.map('dev.sample').placeObject('test.crate', 2, 2, { early: true });
    const { room } = await host.game.net.host({ name: 'Ana' });
    expect(room).toMatch(/^[A-Z]{4}$/);

    const guest = await make(false, 'guest-1');
    await guest.game.net.join(room, { name: 'Bo' });
    expect(guest.game.net.mode).toBe('guest');
    expect(guest.game.world.map('dev.sample').objectAt(2, 2)?.state).toEqual({ early: true });

    const pump = async (ms = 150) => {
      const end = Date.now() + ms;
      while (Date.now() < end) { host.frames(1); guest.frames(1); await new Promise((r) => setTimeout(r, 10)); }
    };
    host.game.wallet.add(1234, 'test');
    host.game.world.map('dev.sample').placeObject('test.crate', 5, 5, { late: true });
    await pump();
    expect(guest.game.wallet.money).toBe(host.game.wallet.money);
    expect(guest.game.world.map('dev.sample').objectAt(5, 5)?.state).toEqual({ late: true });

    const r = guest.game.net.call<{ uid: number }>('e2e.place', { tx: 8, ty: 8 });
    await pump(100);
    expect((await r).uid).toBeGreaterThan(0);
    expect(guest.game.world.map('dev.sample').objectAt(8, 8)?.state).toEqual({ by: 'guest-1' });
    expect(host.game.net.peers).toEqual([{ id: 'guest-1', name: 'Bo', ping: expect.any(Number) }]);

    const st = coopOf(guest.game)!.stats();
    expect(st.totalBytesIn).toBeGreaterThan(1000);
    expect(st.room).toBe(room);

    const statuses: { error?: string }[] = [];
    guest.game.net.onStatus((s) => statuses.push(s));
    host.game.net.leave();
    for (let i = 0; i < 30 && guest.game.net.mode !== 'solo'; i++) await pump(20);
    expect(guest.game.net.mode).toBe('solo');
    expect(statuses.at(-1)?.error).toMatch(/host/i);
    expect(host.errors).toEqual([]);
  }, 20_000);

  it('reports a readable error for a missing relay', async () => {
    const g = await make(false, 'x1');
    await expect(g.game.net.join('ABCD', { url: 'ws://127.0.0.1:1/relay' })).rejects.toThrow(/relay/);
    expect(g.game.net.mode).toBe('solo');
  });
});
