/**
 * Two-game co-op over the in-memory loopback relay (real kernels, real world, the real players provider):
 * join + spawn offset, look replication (late join included), moving between maps, a guest's tool changing host
 * state, giving items, sleep gating, notify routing, session end, disconnect + rejoin.
 */
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { content } from '@/core/content';
import type { BakedSprite } from '@/core/art';
import type { Game } from '@/core/game';
import type { ItemDef } from '@/core/schema/item';
import type { ObjectDef } from '@/core/schema/world';
import { TILE } from '@/core/types';
import type { Entity } from '@/core/world';
import terrains from '@/content/terrains/base';
import { createTestGame, type TestGame } from '@/kernel/testing';
import worldProvider from '@/engine/world/provider';
import { sampleMap, sampleRoom } from '@/engine/world/sample-map';
import { coopOf, createLoopback, installCoop, type CoopTransport, type Loopback } from '@/net';
import playersProvider, { playersOf } from './provider';
import playerBasics from '@/systems/player-basics';
import type { Player } from './player';

const ITEMS: ItemDef[] = [
  { id: 'hoe_worn', name: 'Worn Hoe', description: '', category: 'tool', price: 0, tool: { kind: 'hoe', tier: 0, energy: 2 } },
  { id: 'watering_can_worn', name: 'Can', description: '', category: 'tool', price: 0, tool: { kind: 'watering_can', tier: 0, energy: 2 } },
  { id: 'axe_worn', name: 'Axe', description: '', category: 'tool', price: 0, tool: { kind: 'axe', tier: 0, energy: 2 } },
  { id: 'pickaxe_worn', name: 'Pick', description: '', category: 'tool', price: 0, tool: { kind: 'pickaxe', tier: 0, energy: 2 } },
  { id: 'sickle_worn', name: 'Sickle', description: '', category: 'tool', price: 0, tool: { kind: 'sickle', tier: 0, energy: 1 } },
  { id: 'radish_seeds', name: 'Radish Seeds', description: '', category: 'seed', price: 10, plants: 'radish' },
  { id: 'turnip', name: 'Turnip', description: '', category: 'crop', price: 30, edible: { energy: 20 } },
];
const OBJECTS: ObjectDef[] = [{ id: 'test.bed', name: 'Bed', behavior: 'bed', size: [1, 2] }];

beforeAll(() => {
  const warn = console.warn; console.warn = () => {};
  try {
    content.terrains.define(terrains);
    content.maps.define([sampleMap, sampleRoom]);
    content.objects.define(OBJECTS);
  } finally { console.warn = warn; }
});

interface Peer { t: TestGame; net: CoopTransport; toasts: string[]; sprites: ReturnType<typeof fakeSprites> }
const games: Peer[] = [];

function fakeSprites() {
  const ids = new Set<string>(['char.player']);
  return {
    ids,
    has: (id: string) => ids.has(id),
    add: (b: readonly BakedSprite[]) => { for (const x of b) ids.add(x.id); return {}; },
    frame: () => ({ sprite: 'x', index: 0, page: 0, x: 0, y: 0, w: 16, h: 16, ax: 8, ay: 16 }),
    frames: () => [], anim: () => undefined, missing: () => [],
  };
}

async function makeGame(start: boolean, pid?: string, prep?: (g: Game) => void): Promise<Peer> {
  const t = await createTestGame({ providers: [worldProvider, playersProvider], systems: [playerBasics], items: ITEMS, start: false, params: pid ? { pid } : {}, seed: 5 });
  const toasts: string[] = [];
  const sprites = fakeSprites();
  const g = t.game as unknown as { sprites: unknown; ui: unknown };
  g.sprites = sprites;
  g.ui = { toast: (s: string) => toasts.push(s), prompt() {}, ask: () => Promise.resolve(0), say: () => Promise.resolve(0), blocking: false, hud: { add: () => () => {}, visible: true } };
  prep?.(t.game);
  if (start) await t.kernel.save.newGame({ name: 'Host', farm: 'Test Farm', seed: 777 }, true);
  t.kernel.providers.push({ id: 'net', order: 95, create() {}, update: (dt, game) => coopOf(game)?.update(dt) });
  const p: Peer = { t, net: null as unknown as CoopTransport, toasts, sprites };
  games.push(p);
  return p;
}

async function setup(prep?: (host: Peer) => void) {
  const lb: Loopback = createLoopback();
  const host = await makeGame(true);
  host.net = installCoop(host.t.game, { connect: () => lb })!;
  prep?.(host);
  const { room } = await host.t.game.net.host({});
  const all: Peer[] = [host];
  const pump = async (n = 3) => {
    for (let i = 0; i < n; i++) {
      for (const p of all) p.t.frames(1);
      await lb.settle();
      await Promise.resolve();
    }
  };
  const join = async (pid: string): Promise<Peer> => {
    const g = await makeGame(false, pid);
    g.net = installCoop(g.t.game, { connect: () => lb })!;
    const joined = g.t.game.net.join(room);
    await lb.settle();
    await joined;
    all.push(g);
    await pump(4);
    return g;
  };
  const guest = await join('g1');
  return { lb, host, guest, room, pump, join, all };
}

afterEach(() => {
  for (const p of games.splice(0)) { try { p.t.game.net.leave(); } catch { /* */ } }
});

const H = (p: Peer) => p.t.game;
const ent = (p: Peer, pid: string): Entity | undefined => playersOf(H(p))!.service.worldEntityOf(pid);
const tileOf = (e: Entity) => `${Math.floor(e.x / TILE)},${Math.floor((e.y - 1) / TILE)}`;

describe('co-op: join', () => {
  it('spawns the guest beside (not on) the host; both clients see both avatars', async () => {
    const { host, guest } = await setup();
    const hostOnHost = ent(host, 'host')!, guestOnHost = ent(host, 'g1')!;
    expect(guestOnHost).toBeDefined();
    expect(tileOf(guestOnHost)).not.toBe(tileOf(hostOnHost));
    expect(ent(guest, 'g1')?.id).toBe(guestOnHost.id);
    expect(ent(guest, 'host')?.id).toBe(hostOnHost.id);
    expect(H(guest).player.id).toBe('g1');
    expect((H(guest).player as Player).inventory.size).toBe(36);
    expect(host.t.errors).toEqual([]);
    expect(guest.t.errors).toEqual([]);
  });

  it('replicates looks to every client, including a late joiner, and bakes them there', async () => {
    const { host, guest, pump, join } = await setup((h) => {
      (H(h).player as Player).avatarStore.patch(['look'], { body: 'broad', hair: { style: 'bun', color: 'plum' } });
    });
    await pump();
    expect(guest.sprites.ids.has('char.player.host')).toBe(true); // late join: the host's look came with the snapshot
    (H(host).players.get('g1') as Player).avatarStore.patch(['look'], { body: 'slim', skin: 'skin4' });
    await pump(4);
    expect(host.sprites.ids.has('char.player.g1')).toBe(true);
    expect(guest.sprites.ids.has('char.player.g1')).toBe(true);
    expect((H(guest).player as Player).sprite).toBe('char.player.g1');
    const g2 = await join('g2');
    await pump(4);
    expect(g2.sprites.ids.has('char.player.host')).toBe(true);
    expect(g2.sprites.ids.has('char.player.g1')).toBe(true);
  });
});

describe('co-op: maps, tools, gifts', () => {
  it('a guest moving to another map is seen there by the host; avatars on other maps are not on the guest map', async () => {
    const { host, guest, pump } = await setup();
    const maps = host.t.record('player:map');
    const mine = ent(guest, 'g1')!;
    H(guest).world.teleport(mine, 'dev.sample_room', 88, 100, 'up');
    await pump(40);
    expect(ent(host, 'g1')?.mapId).toBe('dev.sample_room');
    expect(H(host).players.get('g1')!.mapId).toBe('dev.sample_room');
    expect(maps.some((m) => m.player === 'g1' && m.mapId === 'dev.sample_room')).toBe(true);
    expect(H(guest).world.map('dev.sample_room').entities.some((e) => e.kind === 'player' && e.data.owner === 'host')).toBe(false);
  });

  it("a guest's tool swing changes host state, charges the guest's energy and is seen by the host as a swing", async () => {
    const { host, guest, pump } = await setup();
    const hits: string[] = [];
    H(host).world.onTool('hoe', (c) => { hits.push(`${c.player.id}@${c.tx},${c.ty}`); c.map.setTile('soil', c.tx, c.ty, { tilled: true }); return true; });
    const mine = ent(guest, 'g1')!;
    H(guest).world.teleport(mine, 'dev.sample', 6 * TILE + 8, 21 * TILE + 14, 'down');
    mine.facing = 'down';
    await pump(3);
    guest.t.tap('use');
    await pump(30);
    expect(hits).toEqual(['g1@6,22']);
    expect(H(guest).world.map('dev.sample').getTile('soil', 6, 22)).toEqual({ tilled: true });
    expect(H(guest).players.get('g1')!.energy).toBe(268);
    expect(H(host).players.get('host')!.energy).toBe(270);
    expect((H(host).players.get('g1') as Player).avatarStore.value.act).toMatchObject({ kind: 'use', item: 'hoe_worn' });
  });

  it('give: a guest hands the held stack to the host by interacting with the host avatar', async () => {
    const { host, guest, pump } = await setup();
    const me = H(host).players.get('g1') as Player;
    me.inventory.set(0, { id: 'turnip', qty: 3 });
    const he = ent(host, 'host')!;
    H(host).world.teleport(he, 'dev.sample', 6 * TILE + 8, 23 * TILE + 14, 'up');
    const mine = ent(guest, 'g1')!;
    H(guest).world.teleport(mine, 'dev.sample', 6 * TILE + 8, 22 * TILE + 14, 'down');
    await pump(8);
    await Promise.all([H(guest).net.call('player.interact', { tx: 6, ty: 23 }), pump(6)]);
    await pump(4);
    expect((H(host).player as Player).inventory.count('turnip')).toBe(3);
    expect((H(guest).player as Player).inventory.count('turnip')).toBe(0);
    expect(guest.toasts.some((s) => s.includes('You gave'))).toBe(true);
    expect(host.toasts.some((s) => s.includes('gave you'))).toBe(true);
  });

  it('notify reaches only the right client', async () => {
    const { host, guest, pump } = await setup();
    H(host).players.get('g1')!.notify('for the guest');
    H(host).players.get('host')!.notify('for the host');
    await pump(4);
    expect(guest.toasts).toContain('for the guest');
    expect(guest.toasts).not.toContain('for the host');
    expect(host.toasts).toContain('for the host');
    expect(host.toasts).not.toContain('for the guest');
  });
});

describe('co-op: sleep, session, rejoin', () => {
  it('the day ends only when both have gone to bed; poses replicate', async () => {
    const { host, guest, pump } = await setup();
    const starts = host.t.record('day:start');
    await Promise.all([H(guest).net.call('player.sleep', {}), pump(6)]);
    await pump(4);
    expect(H(host).players.get('g1')!.asleep).toBe(true);
    expect(playersOf(H(guest))!.service.poseOf('g1')?.anim).toBe('sleep');
    expect(starts).toHaveLength(0);
    await H(host).net.call('player.sleep', {});
    await host.t.flush();
    await pump(10);
    expect(starts).toHaveLength(1);
    expect(H(host).players.get('g1')!.asleep).toBe(false);
    expect(playersOf(H(guest))!.service.poseOf('g1')).toBeNull();
  });

  it('session end resets ready; disconnect keeps the data and a rejoin restores it', async () => {
    const { host, guest, pump, lb, room } = await setup();
    (H(host).players.get('g1') as Player).inventory.set(7, { id: 'turnip', qty: 9 });
    await pump();
    H(guest).net.leave();
    await pump(6);
    expect(ent(host, 'g1')).toBeUndefined();
    expect(host.t.kernel.hub.hasPlayer('g1')).toBe(false);
    expect(H(host).players.all().map((p) => p.id)).toEqual(['host']);
    // the day may end without the departed guest
    const starts = host.t.record('day:start');
    await H(host).net.call('player.sleep', {});
    await host.t.flush();
    expect(starts).toHaveLength(1);
    const again = await makeGame(false, 'g1');
    again.net = installCoop(again.t.game, { connect: () => lb })!;
    const j = again.t.game.net.join(room);
    await lb.settle();
    await j;
    expect((H(again).player as Player).inventory.get(7)).toEqual({ id: 'turnip', qty: 9 });
    const svc = playersOf(H(host))!.service;
    expect(svc.ready).toBe(true);
    H(host).events.emit('session:end', { reason: 'quit' });
    expect(svc.ready).toBe(false);
  });
});
