/**
 * Co-op over an in-memory loopback: one host game + guest games (real kernels, real world model).
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import terrains from '@/content/terrains/base';
import { defineProvider, defineSystem, type Game, type Provider } from '@/core/game';
import { ActionError } from '@/core/net';
import type { ObjectDef } from '@/core/schema/world';
import type { Entity, IWorld } from '@/core/world';
import { sampleMap, sampleRoom } from '@/engine/world';
import worldProvider from '@/engine/world/provider';
import fxProvider from '@/engine/fx/provider';
import { fxExt } from '@/engine/fx';
import { createTestGame, type TestGame } from '@/kernel/testing';
import { avatarOf } from './avatars';
import { createLoopback, type Loopback } from './loopback';
import { coopOf, installCoop, type CoopTransport } from './transport';

const crate: ObjectDef = { id: 'test.crate', name: 'Crate', tags: ['anywhere'] } as ObjectDef;

/** Received signals per game (test bookkeeping only). */
const received = new WeakMap<Game, unknown[]>();

const testSystem = defineSystem({
  id: 'nettest',
  init(game) {
    game.state.shared('test.shared', () => ({ n: 0, list: [] as string[] }));
    game.state.perPlayer('test.secret', () => ({ code: '' }));
    game.state.perPlayer('test.badge', () => ({ title: '' }), { public: true });
    game.net.action('test.pay', (ctx, a: { n: number }) => {
      if (a.n < 0) throw new ActionError('Negative amounts are not allowed', 'bad_n');
      ctx.game.wallet.add(a.n, 'test');
      game.state.perPlayer<{ code: string }>('test.secret', () => ({ code: '' })).of(ctx.player).patch(['code'], `paid-${a.n}`);
      return { by: ctx.player.id };
    });
    game.net.action('test.crash', () => { throw new Error('boom'); });
    const ping = game.net.signal<{ msg: string }>('test.ping', (p) => {
      let l = received.get(game);
      if (!l) received.set(game, (l = []));
      l.push(p.msg);
    });
    return { ping };
  },
});

/** Minimal stand-in for the players provider: an avatar per player on 'player:join', removed on leave. */
const avatars: Provider = defineProvider({
  id: 'test-avatars',
  order: 90,
  create(game) {
    game.world.entityKinds.register({ id: 'player', netMove: 'owner' });
    game.world.entityKinds.register({ id: 'critter_test', netMove: 'authority' });
    const spawn = (pid: string) => {
      if (!game.net.isAuthority) return;
      game.world.spawn({ kind: 'player', mapId: 'dev.sample', x: 300, y: 320, data: { player: pid }, solid: false });
    };
    game.events.on('game:ready', () => { if (game.net.isAuthority && !avatarOf(game, game.net.localId)) spawn(game.net.localId); });
    game.events.onAuthority('player:join', (e) => spawn(e.player));
    game.events.onAuthority('player:leave', (e) => { const a = avatarOf(game, e.player); if (a) game.world.despawn(a); });
  },
});

function defineContent(g: Game): void {
  const warn = console.warn; console.warn = () => {};
  try {
    g.content.terrains.define(terrains);
    g.content.maps.define([sampleMap, sampleRoom]);
    g.content.objects.define([crate]);
  } finally { console.warn = warn; }
}

interface Peer { t: TestGame; net: CoopTransport }
const games: Peer[] = [];

async function makeGame(start: boolean, pid?: string): Promise<Peer> {
  const t = await createTestGame({ providers: [worldProvider, fxProvider, avatars], systems: [testSystem], start: false, params: pid ? { pid } : {} });
  defineContent(t.game);
  if (start) await t.kernel.save.newGame({ name: 'Host', farm: 'Test Farm', seed: 777 }, true);
  // the real provider would install a ws connector; tests drive the transport the same way (update every frame)
  t.kernel.providers.push({ id: 'net', order: 95, create() {}, update: (dt, game) => coopOf(game)?.update(dt) });
  const p = { t, net: null as unknown as CoopTransport };
  games.push(p);
  return p;
}

async function setup(guests = 1, prep?: (host: Peer) => void): Promise<{ lb: Loopback; host: Peer; gs: Peer[]; room: string; pump(n?: number): Promise<void> }> {
  const lb = createLoopback();
  const host = await makeGame(true);
  host.net = installCoop(host.t.game, { connect: () => lb })!;
  // world state that exists BEFORE anyone joins (must arrive via the join snapshot)
  host.t.game.world.map('dev.sample').placeObject('test.crate', 3, 3, { label: 'before' });
  prep?.(host);
  const { room } = await host.t.game.net.host({});
  const gs: Peer[] = [];
  const all = [host];
  const pump = async (n = 3) => {
    for (let i = 0; i < n; i++) {
      for (const p of all) p.t.frames(1);
      await lb.settle();
      await Promise.resolve();
    }
  };
  for (let i = 0; i < guests; i++) {
    const g = await makeGame(false, `g${i + 1}`);
    g.net = installCoop(g.t.game, { connect: () => lb })!;
    const joined = g.t.game.net.join(room);
    await lb.settle();
    await joined;
    gs.push(g);
    all.push(g);
    // guests move their own avatar locally (owner entity)
    const a = avatarOf(g.t.game, `g${i + 1}`);
    if (a) (g.t.game.world as IWorld).setLocalEntity?.(a);
    await pump();
  }
  return { lb, host, gs, room, pump };
}

afterEach(() => {
  for (const p of games.splice(0)) { try { p.t.game.net.leave(); } catch { /* */ } }
});

describe('co-op join', () => {
  it('guest receives mode, seed, stores and the map it stands on', async () => {
    const { host, gs: [g] } = await setup(1);
    expect(g!.t.game.net.mode).toBe('guest');
    expect(g!.t.game.net.localId).toBe('g1');
    expect(host.t.game.net.peers.map((p) => p.id)).toEqual(['g1']);
    expect(g!.t.game.net.peers.map((p) => p.id)).toEqual(['host']);
    expect(g!.t.game.world.seed).toBe(host.t.game.world.seed);
    expect(g!.t.kernel.save.session.value.seed).toBe(777);
    const o = g!.t.game.world.map('dev.sample').objectAt(3, 3);
    expect(o?.type).toBe('test.crate');
    expect(o?.state.label).toBe('before');
    // host created the guest's avatar; the guest sees both avatars
    expect(avatarOf(host.t.game, 'g1')).not.toBeNull();
    expect(avatarOf(g!.t.game, 'g1')?.id).toBe(avatarOf(host.t.game, 'g1')?.id);
    expect(avatarOf(g!.t.game, 'host')).not.toBeNull();
    expect(g!.t.recorded('game:ready')).toBeDefined();
    expect(g!.t.errors).toEqual([]);
    expect(host.t.errors).toEqual([]);
  });

  it('refuses a guest with another protocol version', async () => {
    const { lb, room } = await setup(0);
    const ch = await lb.openGuest(room);
    const got: unknown[] = [];
    ch.onMessage = (d) => got.push(d);
    ch.send([{ k: 'hello', v: 999, id: 'old', name: 'Old', look: {} }]);
    await lb.settle();
    expect(got).toEqual([[{ k: 'deny', code: 'version', message: expect.stringContaining('Version mismatch') }]]);
  });

  it('rejects joining an unknown room with a readable error', async () => {
    await setup(0);
    const g = await makeGame(false, 'g9');
    installCoop(g.t.game, { connect: () => createLoopback() });
    await expect(g.t.game.net.join('ZZZZ')).rejects.toThrow(/No game with code/);
    expect(g.t.game.net.mode).toBe('solo');
  });
});

describe('store replication', () => {
  it('replicates shared stores and keeps per-player stores private', async () => {
    const { host, gs: [g1, g2], pump } = await setup(2);
    const H = host.t.game;
    H.wallet.add(250, 'test');
    H.state.shared<{ n: number; list: string[] }>('test.shared', () => ({ n: 0, list: [] })).update((d) => { d.n = 5; d.list.push('a'); });
    const secret = H.state.perPlayer<{ code: string }>('test.secret', () => ({ code: '' }));
    const badge = H.state.perPlayer<{ title: string }>('test.badge', () => ({ title: '' }), { public: true });
    secret.of('host').patch(['code'], 'host-only');
    secret.of('g1').patch(['code'], 'g1-only');
    badge.of('g1').patch(['title'], 'Weeder');
    await pump();
    for (const g of [g1!, g2!]) {
      expect(g.t.game.wallet.money).toBe(H.wallet.money);
      expect(g.t.game.state.shared('test.shared', () => ({})).value).toEqual({ n: 5, list: ['a'] });
      expect(g.t.game.state.perPlayer<{ code: string }>('test.secret', () => ({ code: '' })).of('host').value.code).toBe('');
      expect(g.t.game.state.perPlayer<{ title: string }>('test.badge', () => ({ title: '' })).of('g1').value.title).toBe('Weeder');
    }
    expect(g1!.t.game.state.perPlayer<{ code: string }>('test.secret', () => ({ code: '' })).local.value.code).toBe('g1-only');
    expect(g2!.t.game.state.perPlayer<{ code: string }>('test.secret', () => ({ code: '' })).of('g1').value.code).toBe('');
    // guests cannot mutate
    expect(() => g1!.t.game.wallet.add(1)).toThrow();
  });
});

describe('actions', () => {
  it('round-trips results with ctx.player = the guest, state first', async () => {
    const { host, gs: [g], pump } = await setup(1);
    const before = host.t.game.wallet.money;
    const p = g!.t.game.net.call<{ by: string }>('test.pay', { n: 40 });
    await pump();
    const r = await p;
    expect(r).toEqual({ by: 'g1' });
    expect(host.t.game.wallet.money).toBe(before + 40);
    expect(g!.t.game.wallet.money).toBe(before + 40); // the patch arrived before the result
  });

  it('rejects with ActionError (code + message) and plain errors', async () => {
    const { gs: [g], pump } = await setup(1);
    const p1 = g!.t.game.net.call('test.pay', { n: -1 });
    const p2 = g!.t.game.net.call('test.crash', {});
    const p3 = g!.t.game.net.call('nope.missing', {});
    const all = Promise.allSettled([p1, p2, p3]);
    await pump();
    const [r1, r2, r3] = await all;
    expect(r1.status).toBe('rejected');
    const e1 = (r1 as PromiseRejectedResult).reason;
    expect(e1).toBeInstanceOf(ActionError);
    expect(e1.code).toBe('bad_n');
    expect(e1.message).toBe('Negative amounts are not allowed');
    expect((r2 as PromiseRejectedResult).reason).not.toBeInstanceOf(ActionError);
    expect((r2 as PromiseRejectedResult).reason.message).toBe('boom');
    expect((r3 as PromiseRejectedResult).reason.message).toMatch(/unknown action/);
  });
});

describe('signals', () => {
  it('targets all / player / except / map', async () => {
    const { host, gs: [g1, g2], pump } = await setup(2);
    const send = host.t.game.systems.get('nettest' as never) as unknown as { ping(p: { msg: string }, to?: object): void };
    send.ping({ msg: 'all' });
    send.ping({ msg: 'to-g1' }, { player: 'g1' });
    send.ping({ msg: 'not-g1' }, { except: 'g1' });
    send.ping({ msg: 'room' }, { map: 'dev.sample_room' });
    send.ping({ msg: 'sample' }, { map: 'dev.sample' });
    await pump();
    expect(received.get(g1!.t.game)).toEqual(['all', 'to-g1', 'sample']);
    expect(received.get(g2!.t.game)).toEqual(['all', 'not-g1', 'sample']);
  });
});

describe('world replication', () => {
  it('replicates object/tile ops on the subscribed map only', async () => {
    const { host, gs: [g], pump } = await setup(1);
    const hm = host.t.game.world.map('dev.sample');
    const obj = hm.placeObject('test.crate', 6, 6, { n: 1 })!;
    hm.patchObject(obj, { n: 2, extra: 'x' });
    hm.patchObject(obj, { extra: undefined });
    hm.setTile('soil', 7, 7, { wet: true });
    hm.removeObject(hm.objectAt(3, 3)!);
    host.t.game.world.map('dev.sample_room').placeObject('test.crate', 2, 2, {}); // not subscribed
    await pump();
    const gm = g!.t.game.world.map('dev.sample');
    expect(gm.objectAt(6, 6)?.state).toEqual({ n: 2 });
    expect(gm.getTile('soil', 7, 7)).toEqual({ wet: true });
    expect(gm.objectAt(3, 3)).toBeUndefined();
    hm.setTile('soil', 7, 7, undefined);
    await pump();
    expect(gm.getTile('soil', 7, 7)).toBeUndefined();
    expect(host.net.hostSession!.guestMap('g1')).toBe('dev.sample');
  });

  it('hands over to a new map: snapshot first, then ops; the avatar object survives', async () => {
    const { host, gs: [g], pump } = await setup(1);
    host.t.game.world.map('dev.sample_room').placeObject('test.crate', 2, 2, { pre: true });
    const gw = g!.t.game.world;
    const mine = avatarOf(g!.t.game, 'g1')!;
    gw.teleport(mine, 'dev.sample_room', 88, 100, 'up'); // guest walks through a door (owner move)
    await pump(4);
    expect(host.net.hostSession!.guestMap('g1')).toBe('dev.sample_room');
    expect(avatarOf(host.t.game, 'g1')?.mapId).toBe('dev.sample_room');
    expect(gw.map('dev.sample_room').objectAt(2, 2)?.state).toEqual({ pre: true });
    expect(gw.entity(mine.id)).toBe(mine); // same object: other modules' references stay valid
    expect(mine.mapId).toBe('dev.sample_room');
    host.t.game.world.map('dev.sample_room').placeObject('test.crate', 4, 2, { post: true });
    host.t.game.world.map('dev.sample').placeObject('test.crate', 9, 9, {});
    await pump();
    expect(gw.map('dev.sample_room').objectAt(4, 2)?.state).toEqual({ post: true });
    expect(gw.map('dev.sample').objectAt(9, 9)).toBeUndefined(); // no longer subscribed
    // the host's avatar left the guest's map -> removed there
    expect(gw.map('dev.sample_room').entities.some((e) => e.id === avatarOf(host.t.game, 'host')!.id)).toBe(false);
  });
});

describe('entity motion', () => {
  it('streams owner motion guest -> host -> other guests, and authority entities host -> guests', async () => {
    const { host, gs: [g1, g2], pump } = await setup(2);
    const a1 = avatarOf(g1!.t.game, 'g1')!;
    const critter = host.t.game.world.spawn({ kind: 'critter_test', mapId: 'dev.sample', x: 100, y: 100 });
    await pump();
    for (let i = 0; i < 40; i++) { // 2/3 s of walking right at 60 px/s
      a1.x += 1; a1.anim = 'walk.right'; a1.facing = 'right';
      critter.x += 1; critter.facing = 'left';
      await pump(1);
    }
    for (let i = 0; i < 20; i++) await pump(1); // settle past the interpolation delay
    const onHost = avatarOf(host.t.game, 'g1')!;
    const onG2 = avatarOf(g2!.t.game, 'g1')!;
    expect(onHost.x).toBeCloseTo(a1.x, 0);
    expect(onG2.x).toBeCloseTo(a1.x, 0);
    expect(onG2.facing).toBe('right');
    expect(onG2.anim).toBe('walk.right');
    const c2: Entity = g2!.t.game.world.entity(critter.id)!;
    expect(c2.x).toBeCloseTo(critter.x, 0);
    expect(c2.facing).toBe('left');
    // the guest's own avatar is never overwritten by the network
    expect(a1.x).toBe(300 + 40);
  });
});

describe('cosmetics', () => {
  it('mirrors positional sfx and fx from the host to guests on that map', async () => {
    const lbSfx: { id: string; o: Record<string, unknown> }[] = [];
    // fake audio engines (the real one needs WebAudio): the host's hook slot + the guest's player
    const hostAudio = { onPositional: undefined as undefined | ((id: string, o: object) => void), sfx(id: string, o: Record<string, unknown> = {}) { if (o.x !== undefined) hostAudio.onPositional?.(id, o); } };
    const { host, gs: [g], pump } = await setup(1, (h) => { (h.t.game as unknown as { audio: object }).audio = hostAudio; });
    (g!.t.game as unknown as { audio: object }).audio = { sfx: (id: string, o: Record<string, unknown>) => lbSfx.push({ id, o }) };
    const svc = fxExt(g!.t.game).service!;
    const applied = vi.spyOn(svc, 'applyRemote');
    hostAudio.sfx('tool.axe', { x: 10, y: 20, mapId: 'dev.sample' });
    hostAudio.sfx('tool.axe', { x: 10, y: 20, mapId: 'dev.sample_room' }); // other map: not sent
    hostAudio.sfx('ui.click', { x: 1, y: 1, local: true }); // local: never mirrored
    host.t.game.fx.emit('sparkle', 30, 40, { mapId: 'dev.sample' });
    await pump();
    expect(lbSfx).toEqual([{ id: 'tool.axe', o: { x: 10, y: 20, mapId: 'dev.sample', local: true } }]);
    expect(applied).toHaveBeenCalledTimes(1);
    expect(applied).toHaveBeenCalledWith(expect.objectContaining({ k: 'emit', id: 'sparkle', x: 30, y: 40, mapId: 'dev.sample' }));
  });
});

describe('leave and disconnect', () => {
  it('cleans up a dropped guest on the host and tells the others', async () => {
    const { lb, host, gs: [g1, g2], pump } = await setup(2);
    const leaves = g2!.t.record('player:leave');
    const peer = g1!.net.guestSession!.channel!.peer;
    lb.cut(peer);
    await pump();
    expect(avatarOf(host.t.game, 'g1')).toBeNull();
    expect(host.t.game.net.peers.map((p) => p.id)).toEqual(['g2']);
    expect(host.t.kernel.hub.hasPlayer('g1')).toBe(false);
    expect(host.t.kernel.hub.snapshot().players.g1).toBeDefined(); // data kept for the save / rejoin
    expect(leaves).toEqual([{ player: 'g1' }]);
    expect(avatarOf(g2!.t.game, 'g1')).toBeNull();
    g1!.t.game.net.leave(); // stop the reconnect loop
  });

  it('ends guests cleanly when the host leaves', async () => {
    const { host, gs: [g], pump } = await setup(1);
    const statuses: { mode: string; error?: string }[] = [];
    g!.t.game.net.onStatus((s) => statuses.push(s));
    host.t.game.net.leave();
    await pump();
    expect(host.t.game.net.mode).toBe('solo');
    expect(g!.t.game.net.mode).toBe('solo');
    expect(statuses.at(-1)?.error).toMatch(/host closed/i);
  });

  it('rejoining with the same id restores the player data', async () => {
    const { host, gs: [g], pump, room, lb } = await setup(1);
    host.t.game.state.perPlayer<{ code: string }>('test.secret', () => ({ code: '' })).of('g1').patch(['code'], 'keep-me');
    await pump();
    g!.t.game.net.leave();
    await pump();
    expect(host.t.kernel.hub.hasPlayer('g1')).toBe(false);
    const again = await makeGame(false, 'g1');
    again.net = installCoop(again.t.game, { connect: () => lb })!;
    const j = again.t.game.net.join(room);
    await lb.settle();
    await j;
    expect(again.t.game.state.perPlayer<{ code: string }>('test.secret', () => ({ code: '' })).local.value.code).toBe('keep-me');
  });
});
