/**
 * Minimal fake Game for unit tests that need a world (no DOM, no kernel). Later agents may import it:
 *
 *   const { game, world } = makeWorldTestGame({ objects: [{ id: 'rock', size: [1, 1] }] });
 *   const farm = world.map('dev.sample');
 */
import type { Game, Mutable } from '@/core/game';
import type { Content } from '@/core/content';
import { content as coreContent } from '@/core/content';
import { Registry } from '@/core/registry';
import type { GameEvents, IEventBus, ListenOpts } from '@/core/events';
import type { INet, NetMode } from '@/core/net';
import type { IRng, IFlags, ISave, IDebug } from '@/core/services';
import type { IPlayer } from '@/core/player';
import type { Json, Unsub } from '@/core/types';
import type { MapDef, ObjectDef, TerrainDef } from '@/core/schema/world';
import type { Entity } from '@/core/world';
import terrains from '@/content/terrains/base';
import { createWorld, type World } from './world';
import { Rand, hashString } from './rng';
import { sampleMap, sampleRoom } from './sample-map';

type Handler = { fn: (e: never) => void | Promise<void>; opts: ListenOpts };

export class FakeEvents implements IEventBus {
  private readonly map = new Map<string, Handler[]>();
  readonly log: { type: string; payload: unknown }[] = [];
  constructor(private readonly isAuthority: () => boolean) {}
  on<K extends keyof GameEvents>(type: K, fn: (e: GameEvents[K]) => void | Promise<void>, opts: ListenOpts = {}): Unsub {
    const l = this.map.get(type) ?? [];
    const h: Handler = { fn: fn as Handler['fn'], opts };
    l.push(h);
    l.sort((a, b) => (b.opts.priority ?? 0) - (a.opts.priority ?? 0));
    this.map.set(type, l);
    return () => { const i = l.indexOf(h); if (i >= 0) l.splice(i, 1); };
  }
  onAuthority<K extends keyof GameEvents>(type: K, fn: (e: GameEvents[K]) => void | Promise<void>, priority?: number): Unsub {
    return this.on(type, fn, { authority: true, priority: priority ?? 0 });
  }
  emit<K extends keyof GameEvents>(type: K, payload: GameEvents[K]): void {
    this.log.push({ type, payload });
    for (const h of [...(this.map.get(type) ?? [])]) {
      if (h.opts.authority && !this.isAuthority()) continue;
      void (h.fn as (e: GameEvents[K]) => void)(payload);
    }
  }
  async emitAsync<K extends keyof GameEvents>(type: K, payload: GameEvents[K]): Promise<void> {
    this.log.push({ type, payload });
    for (const h of [...(this.map.get(type) ?? [])]) {
      if (h.opts.authority && !this.isAuthority()) continue;
      await (h.fn as (e: GameEvents[K]) => void | Promise<void>)(payload);
    }
  }
}

/** IRng over mulberry32 whose streams depend only on (seed, key). */
export function fakeRng(seed: number): IRng {
  const r = new Rand(seed);
  return {
    next: () => r.next(), int: (a, b) => r.int(a, b), range: (a, b) => r.range(a, b), chance: (p) => r.chance(p),
    pick: (a) => r.pick(a), weighted: (a, w) => r.weighted(a, w), shuffle: (a) => r.shuffle(a),
    stream: (key: string) => fakeRng(hashString(key, seed)),
  };
}

export function freshContent(): Content {
  const c: Record<string, unknown> = {};
  for (const k of Object.keys(coreContent)) {
    const v = (coreContent as Record<string, unknown>)[k];
    if (v instanceof Registry) c[k] = new Registry(v.kind);
  }
  const extra = new Map<string, Registry<{ id: string }>>();
  c.registry = <T extends { id: string }>(name: string): Registry<T> => {
    if (c[name] instanceof Registry) return c[name] as Registry<T>;
    let r = extra.get(name);
    if (!r) extra.set(name, (r = new Registry<{ id: string }>(name)));
    return r as unknown as Registry<T>;
  };
  return c as unknown as Content;
}

export interface WorldTestOpts {
  mode?: NetMode;
  seed?: number;
  objects?: ObjectDef[];
  maps?: MapDef[];
  terrains?: TerrainDef[];
  /** Include the dev sample maps (default true). */
  sample?: boolean;
}

export interface WorldTestGame {
  game: Game;
  world: World;
  events: FakeEvents;
  flags: Set<string>;
  /** Saved slices by id (filled by `saveAll`). */
  saveAll(): Record<string, Json>;
  loadAll(data: Record<string, Json> | undefined): void;
  setMode(mode: NetMode): void;
}

/** Build a fake game with a live world. Everything not needed by the world is absent. */
export function makeWorldTestGame(opts: WorldTestOpts = {}): WorldTestGame {
  let mode: NetMode = opts.mode ?? 'solo';
  const isAuthority = (): boolean => mode !== 'guest';
  const events = new FakeEvents(isAuthority);
  const content = freshContent();
  content.terrains.define([...terrains, ...(opts.terrains ?? [])]);
  if (opts.sample !== false) content.maps.define([sampleMap, sampleRoom]);
  if (opts.maps) content.maps.define(opts.maps);
  if (opts.objects) content.objects.define(opts.objects);
  const flags = new Set<string>();
  const slices = new Map<string, { save(): Json; load(d: Json | undefined): void }>();

  const net = {
    get mode() { return mode; },
    get isAuthority() { return isAuthority(); },
    localId: 'p1',
    peers: [],
    action: () => { throw new Error('fake net: actions not supported'); },
    call: () => Promise.reject(new Error('fake net')),
    signal: () => () => {},
    host: () => Promise.reject(new Error('fake net')),
    join: () => Promise.reject(new Error('fake net')),
    leave: () => {},
    onStatus: () => () => {},
  } as unknown as INet;
  const save = {
    registerSlice: (id: string, s: { save(): Json; load(d: Json | undefined): void }) => { slices.set(id, s); },
  } as unknown as ISave;
  const flagSvc: IFlags = { has: (f) => flags.has(f), set: (f, v = true) => { if (v) flags.add(f); else flags.delete(f); }, all: () => [...flags] };
  const debug: IDebug = { enabled: true, params: {}, command: () => {}, run: () => undefined, log: () => {} };

  const game = { events, content, net, rng: fakeRng(opts.seed ?? 1234), save, flags: flagSvc, debug } as unknown as Mutable<Game>;
  const world = createWorld(game);
  game.world = world;
  return {
    game, world, events, flags,
    saveAll: () => Object.fromEntries([...slices].map(([k, s]) => [k, s.save()])),
    loadAll: (d) => { for (const [k, s] of slices) s.load(d?.[k]); },
    setMode: (m) => { mode = m; },
  };
}

/** A stand-in IPlayer for UseCtx-based tests (only id/entity/name are meaningful). */
export function fakePlayer(entity: Entity, id = 'p1'): IPlayer {
  return { id, isLocal: true, name: id, entity, mapId: entity.mapId, facing: entity.facing } as unknown as IPlayer;
}
