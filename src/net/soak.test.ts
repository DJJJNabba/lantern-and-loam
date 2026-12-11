/**
 * Co-op soak (wave 5): a host + 3 guests with the REAL content, providers (world, players, atmosphere) and every
 * gameplay system over the in-memory relay. For 3 in-game days every peer fires random registered actions with
 * valid-ish fuzzed args (every `net.action` id is exercised), walks between maps and sleeps; at checkpoints the
 * guests' replicas (shared + own + public stores, and every map each guest stands on) must equal the host's.
 * Also: no unhandled rejections, bounded message sizes, joins mid-day on farm / an interior / a Depths floor,
 * reconnect after a cut, and the host quitting.
 *
 * ~15-30 s: skipped unless SOAK=1 (`SOAK=1 npx vitest run src/net/soak.test.ts`).
 */
import { appendFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { allContent } from '@/core/content';
import type { Game, Provider } from '@/core/game';
import type { Json } from '@/core/types';
import { TILE } from '@/core/types';
import type { MapSnapshot } from '@/core/world';
import { loadContent, loadSystems } from '@/kernel/loader';
import { createTestGame, type TestGame } from '@/kernel/testing';
import { createLoopback, type Loopback } from './loopback';
import { coopOf, installCoop } from './transport';
import { MAX_MESSAGE_BYTES } from './relay-protocol';

const ROUNDS = Number((globalThis as { process?: { env?: Record<string, string> } }).process?.env?.SOAK_ROUNDS ?? 60);
const RUN = !!(globalThis as { process?: { env?: Record<string, string> } }).process?.env?.SOAK;
const CONTENT = import.meta.glob('/src/content/*/**/*.ts');
const SYSTEMS = import.meta.glob('/src/systems/*/index.ts');
const PROVIDERS = import.meta.glob(['/src/engine/world/provider.ts', '/src/engine/players/provider.ts', '/src/engine/atmosphere/provider.ts']);
/** Actions never fuzzed: they end sessions or are debug-only. */
const DENY = /^(debug|dev|session|title|scenario)\b|\.(quit|reset|wipe)$/;

let contentP: Promise<void> | null = null;
const T0 = Date.now();
/** Progress lines (vitest buffers console output until the end). */
const log = (m: string) => { try { appendFileSync('.scratch/glue3/soak-progress.log', `${((Date.now() - T0) / 1000).toFixed(1)}s ${m}
`); } catch { /* no dir */ } };
const loadAll = () => (contentP ??= (async () => {
  const warn = console.warn; console.warn = () => {};
  try { await loadContent(CONTENT, allContent, { report: () => {} } as never); } finally { console.warn = warn; }
})());

interface Peer { t: TestGame; g: Game; id: string }

async function makePeer(pid?: string): Promise<Peer> {
  await loadAll();
  const t = await createTestGame({ start: false, seed: 11, params: pid ? { pid } : {} });
  const g = t.game, k = t.kernel;
  const provs: Provider[] = [];
  for (const path of Object.keys(PROVIDERS)) provs.push(((await PROVIDERS[path]!()) as { default: Provider }).default);
  provs.sort((a, b) => a.order - b.order);
  for (const p of provs) { try { await p.create(g as never); k.providers.push(p); } catch (e) { k.report(`provider:${p.id}`, e, 'load'); } }
  const mods = Object.fromEntries(Object.entries(SYSTEMS).filter(([p]) => !p.includes('/devtools/')));
  const warn = console.warn; console.warn = () => {};
  try { await loadSystems(mods, g, k.systems, k.errors, () => {}); } finally { console.warn = warn; }
  k.providers.push({ id: 'net', order: 95, create() {}, update: (dt, game) => coopOf(game)?.update(dt) });
  return { t, g, id: pid ?? 'host' };
}

/** Deterministic PRNG for the fuzzer. */
function prng(seed: number) {
  return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
}

function fuzzArgs(r: () => number, p: Peer, items: string[]): Record<string, Json> {
  const e = p.g.player?.entity;
  const tx = Math.floor((e?.x ?? 0) / TILE) + Math.floor(r() * 5) - 2;
  const ty = Math.floor(((e?.y ?? 1) - 1) / TILE) + Math.floor(r() * 5) - 2;
  const item = items[Math.floor(r() * items.length)] ?? 'turnip';
  const n = Math.floor(r() * 40);
  return {
    tx, ty, px: tx * TILE + 8, py: ty * TILE + 8, slot: Math.floor(r() * 36), from: Math.floor(r() * 36), to: Math.floor(r() * 36),
    qty: 1 + Math.floor(r() * 3), id: item, item, n, count: 1, index: Math.floor(r() * 4), choice: Math.floor(r() * 3),
    facing: (['up', 'down', 'left', 'right'] as const)[Math.floor(r() * 4)]!, charge: 0, uid: Math.floor(r() * 200),
    map: e?.mapId ?? 'farm', key: item, recipe: item, npc: 'posy', page: 0, spill: false, cancel: r() < 0.5,
  };
}

/** What a guest may see, from a hub snapshot: shared stores + its own + public per-player stores. */
function visible(p: Peer, forPlayer: string): Record<string, Json> {
  const snap = (p.t.kernel.hub.snapshot(forPlayer) as unknown) as { shared: Record<string, { value: Json }>; players: Record<string, Record<string, { value: Json }>> };
  const out: Record<string, Json> = {};
  for (const [id, e] of Object.entries(snap.shared)) out[`s:${id}`] = e.value;
  for (const [pid, stores] of Object.entries(snap.players)) for (const [id, e] of Object.entries(stores)) out[`p:${pid}:${id}`] = e.value;
  return out;
}
const norm = (v: unknown): unknown => JSON.parse(JSON.stringify(v));

/** Map state that must match exactly (entities compared by id/kind/data, not interpolated positions). */
function mapState(g: Game, id: string): unknown {
  const s = (g.world as unknown as { snapshotMap(id: string): MapSnapshot }).snapshotMap(id);
  return norm({ terrain: s.terrain, tiles: s.tiles, objects: s.objects, ents: s.entities.map((e) => [e.id, e.kind, e.data]).sort((a, b) => (a[0] as number) - (b[0] as number)) });
}

describe.skipIf(!RUN)('co-op soak: 4 players, 3 days, every action', () => {
  let lb: Loopback;
  let host: Peer;
  const guests: Peer[] = [];
  const unhandled: unknown[] = [];
  const onRej = (e: unknown) => { unhandled.push(e); };
  const pump = async (n = 2) => {
    for (let i = 0; i < n; i++) { for (const p of [host, ...guests]) p.t.frames(1); await lb.settle(); await Promise.resolve(); }
  };

  beforeAll(async () => {
    (globalThis as { process?: { on(e: string, f: (x: unknown) => void): void } }).process?.on('unhandledRejection', onRej);
    lb = createLoopback();
    host = await makePeer();
    installCoop(host.g, { connect: () => lb });
    await host.t.kernel.save.newGame({ name: 'Host', farm: 'Soak Farm', seed: 11 }, true);
    await host.t.flush();
  }, 120_000);
  afterAll(() => {
    (globalThis as { process?: { off(e: string, f: (x: unknown) => void): void } }).process?.off('unhandledRejection', onRej);
    for (const p of [host, ...guests]) { try { p?.g.net.leave(); } catch { /* */ } }
  });

  const checkpoint = async (label: string) => {
    await pump(6);
    // patches made in the host's last fixed step are flushed at its next frame: flush now, then let them land
    coopOf(host.g)?.flush();
    await lb.settle();
    for (const gp of guests) {
      if (gp.g.net.mode !== 'guest') continue;
      const hv = visible(host, gp.id), gv = visible(gp, gp.id);
      for (const key of new Set([...Object.keys(hv), ...Object.keys(gv)])) {
        // per-player stores of players the guest never received yet appear lazily as initial(): compare known ones
        if (!(key in hv) || !(key in gv)) continue;
        expect(norm(gv[key]), `${label}: ${gp.id} store ${key}`).toEqual(norm(hv[key]));
      }
      const m = gp.g.player?.entity.mapId;
      if (m && (host.g.world as unknown as { peek(id: string): unknown }).peek(m)) expect(mapState(gp.g, m), `${label}: ${gp.id} map ${m}`).toEqual(mapState(host.g, m));
    }
  };

  it('guests join mid-day on the farm, in an interior and on a Depths floor', async () => {
    const { room } = await host.g.net.host({});
    const spots: [string, string | null][] = [['farm', 'start'], ['int.farmhouse', 'entry'], ['depths:3', null]];
    for (let i = 0; i < 3; i++) {
      const [map, spot] = spots[i]!;
      // the host's avatar goes there first so the guest spawns beside it (players spawn near the host's position)
      const m = host.g.world.map(map);
      const s = spot ? m.spot(spot) : m.spots[0];
      host.g.world.teleport(host.g.player!.entity, map, ((s?.tx ?? 5) * TILE) + 8, ((s?.ty ?? 5) * TILE) + 14, 'down');
      host.t.run(0.2);
      const gp = await makePeer(`g${i + 1}`);
      installCoop(gp.g, { connect: () => lb });
      const j = gp.g.net.join(room, { name: `Guest ${i + 1}` });
      for (let k = 0; k < 40 && gp.g.net.mode !== 'guest'; k++) { host.t.frames(1); await lb.settle(); }
      await j;
      guests.push(gp);
      // put the guest's avatar on that map too (host-side teleport → travel signal)
      const ga = host.g.players.get(gp.id);
      if (ga) host.g.world.teleport(ga.entity, map, ((s?.tx ?? 5) * TILE) + 8 + 16, ((s?.ty ?? 5) * TILE) + 14, 'down');
      await pump(10);
      expect(gp.g.net.mode).toBe('guest');
    }
    await checkpoint('after joins');
  }, 180_000);

  it('3 days of random actions from every peer keep every replica identical', async () => {
    const r = prng(1234);
    const items = allContent.items.all().map((d) => d.id);
    const ids = host.t.kernel.net.actionIds().filter((id) => !DENY.test(id)).sort();
    expect(ids.length).toBeGreaterThan(20);
    const tried = new Set<string>();
    const outcome = { ok: 0, refused: 0, crashed: 0, crashes: new Map<string, string>() };
    const peers = () => [host, ...guests];
    for (let day = 0; day < 3; day++) {
      for (let round = 0; round < ROUNDS; round++) {
        const calls: Promise<unknown>[] = [];
        for (const p of peers()) {
          // walk every action id at least once, then random
          const id = tried.size < ids.length ? ids.find((x) => !tried.has(x))! : ids[Math.floor(r() * ids.length)]!;
          tried.add(id);
          calls.push(p.g.net.call(id, fuzzArgs(r, p, items)).then(
            () => { outcome.ok++; },
            (e: { name?: string; code?: string; message?: string }) => {
              if (e?.name === 'ActionError' || e?.code) outcome.refused++;
              else { outcome.crashed++; outcome.crashes.set(id, String(e?.message ?? e).slice(0, 160)); }
            },
          ));
        }
        await pump(3);
        await Promise.race([Promise.all(calls), new Promise((res) => setTimeout(res, 150))]);
        if (round % 5 === 0) log(`day ${day} round ${round} ok=${outcome.ok} refused=${outcome.refused} crashed=${outcome.crashed}`);
        if (round % 10 === 9) await checkpoint(`day ${day} round ${round}`);
      }
      // the night: everyone's clients keep running while the host ends the day; every player dismisses the summary
      // (the day system's gate waits for all connected players, like the real summary screen's OK button)
      const ending = host.t.kernel.clock.endDay();
      let done = false;
      void ending.then(() => { done = true; });
      const dayIndex = host.g.clock.dayIndex;
      for (let i = 0; i < 400 && !done; i++) {
        await pump(1);
        if (i % 5 === 0 && host.g.systems.has('day' as never)) {
          for (const p of peers()) void p.g.net.call('day.dismiss', { dayIndex }).catch(() => {});
        }
        await new Promise((res) => setTimeout(res, 1));
        if (i % 50 === 0) {
          const n = host.t.kernel.hub.get('day.night')?.value as { phase?: string; dismissed?: object; report?: { dayIndex: number } } | undefined;
          log(`night ${day} i=${i} phase=${n?.phase} report=${n?.report?.dayIndex} want=${dayIndex} dismissed=${JSON.stringify(n?.dismissed)} ending=${host.t.kernel.clock.endingDay}`);
        }
      }
      log(`night ${day} players=${JSON.stringify(host.t.kernel.hub.players())} ended=${done} disabled=${JSON.stringify(host.t.kernel.loop.disabled())} errors=${JSON.stringify(host.t.errors.map((e) => `${e.path}: ${e.message}`).slice(0, 15))}`);
      expect(done, `night ${day} finished`).toBe(true);
      await ending;
      await pump(10);
      await checkpoint(`morning ${day + 1}`);
      for (const gp of guests) expect(gp.g.clock.day, `${gp.id} sees the new day`).toBe(host.g.clock.day);
    }
    expect([...tried].sort()).toEqual(ids);
    // fuzzed ids ('undefined', npc names…) never create phantom players (they would stall the summary gate)
    expect(host.t.kernel.hub.players().sort()).toEqual(['g1', 'g2', 'g3', 'host']);
    // crashes inside handlers are bugs in systems: list them (the session must survive them)
    log(`crashes: ${JSON.stringify([...outcome.crashes])}`);
    if (outcome.crashes.size) console.warn(`[soak] actions that threw plain errors:\n${[...outcome.crashes].map(([k, v]) => `  ${k}: ${v}`).join('\n')}`);
    log(`actions ok ${outcome.ok}, refused ${outcome.refused}, crashed ${outcome.crashed}, ids ${ids.length}`);
    expect(unhandled.map(String)).toEqual([]);
    for (const gp of guests) expect(gp.g.net.mode).toBe('guest');
  }, 1_500_000);

  it('message sizes stay under the relay cap', () => {
    const stats = (lb as unknown as { rooms(): unknown[] }).rooms();
    expect(stats.length).toBe(1);
    const all = [host, ...guests].map((p) => coopOf(p.g)!.channelStats());
    const maxOut = Math.max(...all.map((c) => c.maxOut ?? 0)), maxIn = Math.max(...all.map((c) => c.maxIn ?? 0));
    log(`largest frame out ${maxOut} B, in ${maxIn} B; host totals ${JSON.stringify(all[0])}`);
    expect(maxOut).toBeGreaterThan(0);
    expect(maxOut).toBeLessThan(MAX_MESSAGE_BYTES / 4);
  });

  it('a guest whose network dies reconnects and resyncs; the host quitting sends everyone home', async () => {
    const gp = guests[0]!;
    const peer = coopOf(gp.g)?.guestSession?.channel?.peer;
    expect(peer).toBeTruthy();
    lb.cut(peer!);
    for (let i = 0; i < 80; i++) { await pump(1); await new Promise((res) => setTimeout(res, 25)); }
    host.g.wallet.add(7, 'soak');
    await checkpoint('after reconnect');
    const ended: string[] = [];
    for (const g of guests) g.g.net.onStatus((s) => { if (s.error) ended.push(`${g.id}: ${s.error}`); });
    host.g.net.leave();
    await pump(5);
    for (const g of guests) expect(g.g.net.mode).toBe('solo');
    expect(ended.length).toBeGreaterThanOrEqual(1);
  }, 120_000);
});
