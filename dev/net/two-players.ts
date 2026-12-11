/**
 * Two-player co-op smoke test in real browsers.
 *
 *   npm run shot -- --script dev/net/two-players.ts --size 960x540
 *
 * Starts its own relay on an ephemeral port (the shot tool's private Vite server has no relay mounted), opens a host
 * page (`?net=host&relay=...`), reads the room code from `window.__game.net.getTransport().room`, opens a guest
 * page (`?net=join&room=CODE&relay=...`), mutates state on the host (money + a placed object) and asserts the guest
 * sees it. Screenshots: .scratch/net/host.png, guest.png, side-by-side.png. Exits non-zero on failure.
 */
import { createServer } from 'node:http';
import { mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Page } from 'playwright-core';
import { attachRelay } from '../../server/relay.ts';
import type { ShotCtx } from '../../tools/shot.ts';

const OUT = '.scratch/net';

export default async function twoPlayers(ctx: ShotCtx): Promise<void> {
  mkdirSync(OUT, { recursive: true });
  const server = createServer();
  const relay = attachRelay(server, '/relay', { log: (m) => console.log(`[relay] ${m}`) });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', () => r()));
  const a = server.address();
  const relayUrl = `ws://127.0.0.1:${typeof a === 'object' && a ? a.port : 0}/relay`;
  const enc = encodeURIComponent(relayUrl);
  const failures: string[] = [];
  const check = (ok: boolean, what: string) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${what}`); if (!ok) failures.push(what); };

  // ~20 agents edit this tree at once: Vite's HMR would keep reloading both pages mid-test. Give the pages a silent
  // stand-in for the HMR socket (no reload messages) and pass every other socket (our relay) through untouched.
  await ctx.context.routeWebSocket(() => true, (ws) => {
    if (ws.url().includes('/relay')) ws.connectToServer();
  });

  try {
    const host = await ctx.newPage({ params: `net=host&relay=${enc}&name=Ana&seed=4242`});
    await host.waitForFunction(() => {
      const t = (window as unknown as { __game?: { net?: { getTransport?: () => { room?: string } | null } } }).__game?.net?.getTransport?.();
      return !!t?.room;
    }, undefined, { timeout: 20000 });
    const room = await host.evaluate(() => (window as unknown as { __game: { net: { getTransport(): { room: string } } } }).__game.net.getTransport().room);
    console.log(`room ${room}`);

    const guest = await ctx.newPage({ params: `net=join&room=${room}&relay=${enc}&name=Bo&pid=dev-guest` });
    await guest.waitForFunction(() => (window as unknown as { __game?: { net?: { mode?: string } } }).__game?.net?.mode === 'guest', undefined, { timeout: 20000 });
    check(true, 'guest joined');

    const peers = await host.evaluate(() => (window as unknown as { __game: { net: { peers: { id: string; name: string }[] } } }).__game.net.peers);
    check(peers.some((p) => p.id === 'dev-guest' && p.name === 'Bo'), `host sees the guest in peers (${JSON.stringify(peers)})`);

    // Mutate on the host: money via a debug command, an object via the world mutator.
    const placed = await host.evaluate(() => {
      type W = { current: { id: string; width: number; height: number; canPlace(t: string, x: number, y: number): boolean; placeObject(t: string, x: number, y: number, s?: object): { uid: number } | null } };
      const g = (window as unknown as { __game: { debug: { run(l: string): unknown }; world: W; content: { objects: { all(): { id: string; size?: number[] }[] } } } }).__game;
      g.debug.run('money 4321');
      const m = g.world.current;
      const types = g.content.objects.all().filter((d) => !d.size || (d.size[0] === 1 && d.size[1] === 1)).map((d) => d.id);
      const prefer = ['lantern.post', 'sign.wood', 'chest.wood', ...types];
      const cx = Math.floor(m.width / 2), cy = Math.floor(m.height / 2);
      for (const type of prefer) {
        for (let r = 0; r < 12; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
          const x = cx + dx, y = cy + dy;
          if (m.canPlace(type, x, y)) { const o = m.placeObject(type, x, y, { net: 'from-host' }); if (o) return { type, x, y, map: m.id }; }
        }
      }
      return null;
    });
    check(!!placed, `host placed an object (${JSON.stringify(placed)})`);

    const seen = await waitFor(guest, (p) => {
      const g = (window as unknown as { __game: { wallet: { money: number }; world: { map(id: string): { objectAt(x: number, y: number): { type: string; state: Record<string, unknown> } | undefined } } } }).__game;
      const o = p ? g.world.map(p.map).objectAt(p.x, p.y) : undefined;
      return g.wallet.money === 4321 && (!p || (o?.type === p.type && o.state.net === 'from-host')) ? { money: g.wallet.money, obj: o?.type ?? null } : null;
    }, placed);
    check(!!seen, `guest sees money 4321 and the object (${JSON.stringify(seen)})`);

    // Owner motion: walk the host's avatar 3 tiles right; the guest must see both avatars and the host's new spot.
    type PW = { __game: { net: { localId: string }; player?: { entity: { id: number; x: number; y: number; mapId: string } }; world: { entity(id: number): { x: number; y: number } | undefined; map(id: string): { entities: { kind: string }[] } } } };
    const moved = await host.evaluate(async () => {
      const g = (window as unknown as PW).__game;
      const e = g.player?.entity;
      if (!e || e.id < 0) return null;
      for (let i = 0; i < 48; i++) { e.x += 1; await new Promise((r) => setTimeout(r, 16)); }
      return { id: e.id, x: e.x, y: e.y, map: e.mapId };
    });
    check(!!moved, `host avatar moved (${JSON.stringify(moved)})`);
    if (moved) {
      const follow = await waitFor(guest, (m) => {
        const g = (window as unknown as PW).__game;
        const e = g.world.entity(m.id);
        const players = g.world.map(m.map).entities.filter((x) => x.kind === 'player').length;
        return e && Math.abs(e.x - m.x) < 1 && Math.abs(e.y - m.y) < 1 && players >= 2 ? { x: e.x, players } : null;
      }, moved);
      check(!!follow, `guest sees both avatars and the host's avatar at its new position (${JSON.stringify(follow)})`);
    }

    const stats = await guest.evaluate(() => (window as unknown as { __game: { net: { getTransport(): { stats(): unknown } } } }).__game.net.getTransport().stats());
    console.log('guest netStats', JSON.stringify(stats));
    const errors = await guest.evaluate(() => (window as unknown as { __errors?: unknown[] }).__errors ?? []);
    if ((errors as unknown[]).length) console.log('guest __errors', JSON.stringify(errors).slice(0, 2000));

    await ctx.sleep(600);
    const h = await ctx.shot(`${OUT}/host.png`, host);
    const g = await ctx.shot(`${OUT}/guest.png`, guest);
    await sideBySide(ctx, h, g, `${OUT}/side-by-side.png`, room);
  } finally {
    await relay.close();
    server.closeAllConnections();
    await new Promise<void>((r) => server.close(() => r()));
  }
  if (failures.length) { console.error(`two-players: ${failures.length} check(s) failed`); process.exitCode = 1; throw new Error(failures.join('; ')); }
  console.log('two-players: all checks passed');
}

async function waitFor<A, R>(page: Page, fn: (arg: A) => R | null, arg: A, ms = 10000): Promise<R | null> {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const r = (await page.evaluate(fn as (a: unknown) => unknown, arg as unknown)) as R | null;
    if (r) return r;
    await new Promise((res) => setTimeout(res, 100));
  }
  return null;
}

async function sideBySide(ctx: ShotCtx, left: string, right: string, out: string, room: string): Promise<void> {
  const page = await ctx.context.newPage();
  const img = (f: string) => `data:image/png;base64,${readFileSync(f).toString('base64')}`;
  await page.setViewportSize({ width: 1936, height: 580 });
  await page.setContent(`<body style="margin:0;background:#1b1622;color:#e8dcc0;font:14px sans-serif;display:flex;gap:16px;padding:8px">
    <figure style="margin:0"><figcaption>HOST (room ${room})</figcaption><img src="${img(left)}" width="952"></figure>
    <figure style="margin:0"><figcaption>GUEST</figcaption><img src="${img(right)}" width="952"></figure></body>`);
  await page.screenshot({ path: resolve(out) });
  console.log(`shot: saved ${resolve(out)}`);
  await page.close();
}
