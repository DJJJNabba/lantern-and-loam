/**
 * QA co-op harness (owner: qa-coop): a host + N guests, each a full headless game with the REAL content, the world,
 * players, atmosphere and fx providers and EVERY gameplay system (loaded like boot.ts), connected through the
 * in-memory loopback relay (`createLoopback` + `installCoop`, every message JSON round-tripped like the wire).
 *
 *   const c = await createCoop({ guests: 1, seed: 7 });
 *   c.place(c.guest, 'farm', 30, 51, 'up'); c.hold(c.guest, 'hoe_worn');
 *   await c.act(c.guest, 'player.use', { tx: 30, ty: 50 });
 *   expect(c.diff()).toEqual([]);          // host and every guest agree (stores + world of each guest's map)
 *
 * NOTE: every game in one Vitest file shares the module graph, so module-level state in a system would be SHARED by
 * host and guest here and hide rule-1 bugs. Those are found by the static audit (audit.test.ts), not by equality.
 */
import { allContent } from '@/core/content';
import type { Game, Provider } from '@/core/game';
import { TILE, type Dir } from '@/core/types';
import type { Entity, MapSnapshot } from '@/core/world';
import { createTestGame, type TestGame } from '@/kernel/testing';
import { loadContent, loadSystems } from '@/kernel/loader';
import { coopOf, createLoopback, installCoop, type CoopTransport, type Loopback } from '@/net';
import type { Player } from '@/engine/players';

const CONTENT = import.meta.glob('/src/content/*/**/*.ts');
const SYSTEMS = import.meta.glob('/src/systems/*/index.ts');
const PROVIDERS = import.meta.glob([
  '/src/engine/world/provider.ts', '/src/engine/players/provider.ts', '/src/engine/atmosphere/provider.ts', '/src/engine/fx/provider.ts',
]);
const SKIP_SYSTEMS = ['/src/systems/devtools/index.ts'];

let contentLoaded: Promise<void> | null = null;
export function loadAllContent(): Promise<void> {
  contentLoaded ??= (async () => {
    const warn = console.warn; console.warn = () => {};
    try { await loadContent(CONTENT, allContent, { report: () => {} } as never); } finally { console.warn = warn; }
  })();
  return contentLoaded;
}

export interface Peer {
  name: string;
  t: TestGame;
  g: Game;
  net: CoopTransport;
  /** Local player id. */
  id: string;
  /** Toasts / says shown on this client (fake UI). */
  toasts: string[];
  says: string[];
  /** Screens opened on this client (fake UI). */
  screens: string[];
  /** When true, dialogue (`ui.say/ask`) stays open (never resolves) — a player reading a conversation. */
  holdDialogue?: boolean;
}

export interface Coop {
  lb: Loopback;
  host: Peer;
  guests: Peer[];
  guest: Peer;
  all: Peer[];
  room: string;
  /** Run n frames on every peer and deliver the wire in between. */
  pump(n?: number): Promise<void>;
  /** Join one more guest. */
  join(pid: string): Promise<Peer>;
  /** Forget a peer that left (it stays out of pump/diff). */
  drop(p: Peer): void;
  /** Invoke an action from a peer, pumping until it settles. Resolves to {ok, r} or {ok:false, err}. */
  act<R = unknown>(p: Peer, id: string, args?: unknown): Promise<{ ok: true; r: R } | { ok: false; err: Error & { code?: string } }>;
  /** Place a peer's avatar on a map tile (owner teleport for guests, authority teleport for the host). */
  place(p: Peer, map: string, tx: number, ty: number, facing?: Dir): Promise<void>;
  /** Host-side Player object of a peer (authority view). */
  P(p: Peer | string): Player;
  /** Select a hotbar stack of item (authority writes the guest's inventory on the host). */
  hold(p: Peer, id: string, qty?: number): Promise<void>;
  /** Flush what the host has queued (patches made during this frame's simulate) and deliver it. */
  settle(): Promise<void>;
  /** Differences between the host's and each guest's view (empty = identical). Call `settle()` first. */
  diff(opts?: { maps?: string[]; positions?: boolean }): string[];
  /** Everyone connected goes to bed (player.sleep); pumps until the date advances. Returns the new dayIndex. */
  night(): Promise<number>;
  /** settle() + diff(). */
  check(opts?: { maps?: string[]; positions?: boolean }): Promise<string[]>;
  close(): void;
}

/** A headless IUi: screens register/open/close (recorded, never drawn), dialogue resolves at once. */
function fakeUi(p: { toasts: string[]; says: string[]; screens: string[]; holdDialogue?: boolean }): Record<string, unknown> {
  const noop = () => {};
  const open: string[] = [];
  return {
    w: 480, h: 270, touch: false,
    get blocking() { return false; },
    register: noop,
    open: (id: string) => { p.screens.push(id); open.push(id); return new Promise(() => {}); },
    close: (id?: string) => { const i = id ? open.lastIndexOf(id) : open.length - 1; if (i >= 0) open.splice(i, 1); },
    isOpen: (id?: string) => (id ? open.includes(id) : open.length > 0),
    get top() { return open.at(-1) ?? null; },
    hud: { add: () => noop, visible: true },
    toast: (s: string) => { p.toasts.push(String(s)); },
    prompt: noop,
    color: () => [1, 1, 1, 1],
    say: (s: unknown) => { p.says.push(typeof s === 'string' ? s : JSON.stringify(s).slice(0, 200)); return p.holdDialogue ? new Promise<number>(() => {}) : Promise.resolve(0); },
    ask: (q: string) => { p.says.push(`ASK ${q}`); return p.holdDialogue ? new Promise<number>(() => {}) : Promise.resolve(0); },
  };
}

async function makePeer(name: string, opts: { seed: number; pid?: string; host: boolean; ui: boolean }): Promise<Peer> {
  await loadAllContent();
  const t = await createTestGame({ start: false, seed: opts.seed, params: opts.pid ? { pid: opts.pid } : {} });
  const g = t.game;
  const k = t.kernel;
  const peer: Peer = { name, t, g, net: null as unknown as CoopTransport, id: '', toasts: [], says: [], screens: [] };
  if (opts.ui) (g as unknown as { ui: unknown }).ui = fakeUi(peer);
  const provs: Provider[] = [];
  for (const path of Object.keys(PROVIDERS)) {
    try { provs.push(((await PROVIDERS[path]!()) as { default: Provider }).default); } catch (e) { k.report(path, e, 'load'); }
  }
  provs.sort((a, b) => a.order - b.order);
  for (const p of provs) {
    try { await p.create(g as never); k.providers.push(p); } catch (e) { k.report(`provider:${p.id}`, e, 'load'); }
  }
  const mods = Object.fromEntries(Object.entries(SYSTEMS).filter(([p]) => !SKIP_SYSTEMS.includes(p)));
  const warn = console.warn; console.warn = () => {};
  try { await loadSystems(mods, g, k.systems, k.errors, () => {}); } finally { console.warn = warn; }
  if (opts.host) {
    await k.save.newGame({ name: 'Ada', farm: 'Ninth Step', seed: opts.seed }, false);
    await t.flush();
  }
  k.providers.push({ id: 'net', order: 95, create() {}, update: (dt, game) => coopOf(game)?.update(dt) });
  return peer;
}

export async function createCoop(o: { guests?: number; seed?: number; ui?: boolean; prep?: (host: Peer) => Promise<void> | void; delayMs?: number } = {}): Promise<Coop> {
  const seed = o.seed ?? 7;
  const ui = o.ui ?? true;
  const lb = createLoopback({ delayMs: o.delayMs });
  const host = await makePeer('host', { seed, host: true, ui });
  host.net = installCoop(host.g, { connect: () => lb })!;
  host.id = host.g.net.localId;
  await o.prep?.(host);
  const { room } = await host.g.net.host({});
  const all: Peer[] = [host];
  const guests: Peer[] = [];

  const pump = async (n = 3) => {
    for (let i = 0; i < n; i++) {
      for (const p of all) p.t.frames(1);
      await lb.settle();
      await Promise.resolve();
    }
  };
  const join = async (pid: string): Promise<Peer> => {
    const p = await makePeer(pid, { seed, pid, host: false, ui });
    p.net = installCoop(p.g, { connect: () => lb })!;
    const joined = p.g.net.join(host.net.room ?? room);
    for (let i = 0; i < 50; i++) { await lb.settle(); await new Promise((r) => setTimeout(r, 0)); }
    await joined;
    p.id = p.g.net.localId;
    all.push(p); guests.push(p);
    await pump(6);
    return p;
  };
  for (let i = 0; i < (o.guests ?? 1); i++) await join(`g${i + 1}`);

  const P = (p: Peer | string): Player => host.g.players.get(typeof p === 'string' ? p : p.id) as Player;

  const act: Coop['act'] = async (p, id, args) => {
    let done = false;
    let out: { ok: true; r: never } | { ok: false; err: Error & { code?: string } } = { ok: false, err: new Error('pending') };
    p.g.net.call(id, args ?? {}).then((r) => { out = { ok: true, r: r as never }; done = true; }, (err: Error) => { out = { ok: false, err }; done = true; });
    for (let i = 0; i < 400 && !done; i++) { await pump(1); await new Promise((r) => setTimeout(r, 0)); }
    await pump(3);
    return out as never;
  };

  const place: Coop['place'] = async (p, map, tx, ty, facing = 'down') => {
    const me = p.g.player as Player;
    p.g.world.teleport(me.entity, map, tx * TILE + 8, ty * TILE + 14, facing);
    await pump(8);
  };

  const hold: Coop['hold'] = async (p, id, qty = 1) => {
    const pl = P(p);
    let slot = -1;
    for (let i = 0; i < 12; i++) if (pl.inventory.get(i)?.id === id) { slot = i; break; }
    if (slot < 0) { slot = 11; pl.inventory.set(11, { id, qty } as never); }
    pl.setHotbar(slot);
    await pump(3);
  };

  const diff: Coop['diff'] = (d = {}) => {
    const out: string[] = [];
    const H = host.t.kernel.hub;
    for (const gp of guests) {
      if (gp.g.net.mode !== 'guest') { out.push(`${gp.name}: not connected (${gp.g.net.mode})`); continue; }
      const a = H.snapshot(gp.id), b = gp.t.kernel.hub.snapshot(gp.id);
      for (const id of new Set([...Object.keys(a.shared), ...Object.keys(b.shared)])) {
        const x = JSON.stringify(a.shared[id]?.value), y = JSON.stringify(b.shared[id]?.value);
        if (x !== y) out.push(`${gp.name}: shared store ${id} differs: host=${short(x)} guest=${short(y)}`);
      }
      for (const pid of new Set([...Object.keys(a.players), ...Object.keys(b.players)])) {
        const sa = a.players[pid] ?? {}, sb = b.players[pid] ?? {};
        for (const id of new Set([...Object.keys(sa), ...Object.keys(sb)])) {
          const x = JSON.stringify(sa[id]?.value), y = JSON.stringify(sb[id]?.value);
          if (x !== y) out.push(`${gp.name}: player store ${pid}/${id} differs: host=${short(x)} guest=${short(y)}`);
        }
      }
      const maps = d.maps ?? [(gp.g.player as Player).entity.mapId];
      for (const m of maps) {
        if (!host.g.world.hasMap(m) || !gp.g.world.hasMap(m)) continue;
        out.push(...mapDiff(`${gp.name}@${m}`, host.g.world.snapshotMap!(m), gp.g.world.snapshotMap!(m), !!d.positions));
      }
    }
    return out;
  };

  const settle = async () => {
    host.net.hostSession?.flush();
    for (let i = 0; i < 3; i++) { await lb.settle(); await Promise.resolve(); }
  };

  const night = async (): Promise<number> => {
    for (let i = 0; i < 200 && (host.g.clock as unknown as { endingDay: boolean }).endingDay; i++) { await pump(2); await host.t.flush(); }
    const d0 = host.g.clock.dayIndex;
    for (const p of all) if (p.g.net.mode !== 'solo' || p === host) await act(p, 'player.sleep', {});
    for (let i = 0; i < 400 && host.g.clock.dayIndex === d0; i++) { await pump(2); await host.t.flush(); }
    await pump(10);
    return host.g.clock.dayIndex;
  };

  return {
    drop(p) { for (const l of [all, guests]) { const i = l.indexOf(p); if (i >= 0) l.splice(i, 1); } },
    lb, host, guests, night, get guest() { return guests[0]!; }, all, room, pump, join, act, place, P, hold, diff, settle,
    async check(o) { await settle(); return diff(o); },
    close() { for (const p of all) { try { p.g.net.leave(); } catch { /* */ } } },
  };
}

function short(s: string | undefined, n = 300): string { return s === undefined ? 'undefined' : s.length > n ? `${s.slice(0, n)}…(${s.length})` : s; }

export function mapDiff(tag: string, a: MapSnapshot, b: MapSnapshot, positions: boolean): string[] {
  const out: string[] = [];
  if (JSON.stringify(a.terrain) !== JSON.stringify(b.terrain)) out.push(`${tag}: terrain differs`);
  for (const layer of new Set([...Object.keys(a.tiles), ...Object.keys(b.tiles)])) {
    const x = tileMap(a.tiles[layer] ?? []), y = tileMap(b.tiles[layer] ?? []);
    for (const k of new Set([...x.keys(), ...y.keys()])) if (x.get(k) !== y.get(k)) out.push(`${tag}: tile ${layer}@${k} host=${short(x.get(k), 120)} guest=${short(y.get(k), 120)}`);
  }
  const oa = new Map(a.objects.map((o) => [o.uid, o])), ob = new Map(b.objects.map((o) => [o.uid, o]));
  for (const uid of new Set([...oa.keys(), ...ob.keys()])) {
    const x = oa.get(uid), y = ob.get(uid);
    if (!x || !y) { out.push(`${tag}: object #${uid} ${x ? `${x.type}@${x.tx},${x.ty} missing on guest` : `${y!.type}@${y!.tx},${y!.ty} only on guest`}`); continue; }
    const sx = JSON.stringify([x.type, x.tx, x.ty, x.state]), sy = JSON.stringify([y.type, y.tx, y.ty, y.state]);
    if (sx !== sy) out.push(`${tag}: object #${uid} host=${short(sx, 200)} guest=${short(sy, 200)}`);
  }
  const ea = new Map(a.entities.map((e) => [e.id as number, e])), eb = new Map(b.entities.map((e) => [e.id as number, e]));
  for (const id of new Set([...ea.keys(), ...eb.keys()])) {
    const x = ea.get(id), y = eb.get(id);
    if (!x || !y) { out.push(`${tag}: entity #${id} ${x ? `${String(x.kind)} missing on guest` : `${String(y!.kind)} only on guest`}`); continue; }
    if (x.kind !== y.kind || JSON.stringify(x.data) !== JSON.stringify(y.data)) out.push(`${tag}: entity #${id} ${String(x.kind)} data host=${short(JSON.stringify(x.data), 160)} guest=${short(JSON.stringify(y.data), 160)}`);
    if (positions && (Math.abs((x.x as number) - (y.x as number)) > 2 || Math.abs((x.y as number) - (y.y as number)) > 2)) out.push(`${tag}: entity #${id} ${String(x.kind)} at host ${String(x.x)},${String(x.y)} guest ${String(y.x)},${String(y.y)}`);
  }
  return out;
}

function tileMap(flat: unknown[]): Map<string, string> {
  const m = new Map<string, string>();
  for (let i = 0; i + 2 < flat.length; i += 3) m.set(`${String(flat[i])},${String(flat[i + 1])}`, JSON.stringify(flat[i + 2]));
  return m;
}

/** Entities of a kind on a map (any peer). */
export function ents(p: Peer, map: string, kind?: string): Entity[] {
  if (!p.g.world.hasMap(map)) return [];
  return p.g.world.map(map).entities.filter((e) => !kind || e.kind === kind);
}

export { TILE };
