/** Real-socket integration tests for the relay (ephemeral port, `ws` clients). */
import { createServer, type Server } from 'node:http';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import WebSocket from 'ws';
import { RELAY_VERSION, type RelayFrame } from '../src/net/relay-protocol.ts';
import { attachRelay, type Relay } from './relay.ts';

let server: Server;
let relay: Relay;
let url = '';
const sockets: WebSocket[] = [];

async function start(opts: Parameters<typeof attachRelay>[2] = {}): Promise<void> {
  server = createServer((_req, res) => { res.writeHead(404).end(); });
  relay = attachRelay(server, '/relay', opts);
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', () => r()));
  const a = server.address();
  url = `ws://127.0.0.1:${typeof a === 'object' && a ? a.port : 0}/relay`;
}

beforeEach(async () => { await start(); });
afterEach(async () => {
  for (const s of sockets.splice(0)) s.terminate();
  await relay.close();
  server.closeAllConnections();
  await new Promise<void>((r) => server.close(() => r()));
});

/** A test client that records every frame. */
async function client(): Promise<{ ws: WebSocket; frames: RelayFrame[]; send(f: object): void; next(t: string): Promise<RelayFrame>; closed: Promise<number> }> {
  const ws = new WebSocket(url);
  sockets.push(ws);
  const frames: RelayFrame[] = [];
  const waiters: { t: string; fn: (f: RelayFrame) => void }[] = [];
  let seen = 0;
  ws.on('message', (d) => {
    const f = JSON.parse(String(d)) as RelayFrame;
    frames.push(f);
    const i = waiters.findIndex((w) => w.t === f.t);
    if (i >= 0) { const [w] = waiters.splice(i, 1); seen = frames.length; w!.fn(f); }
  });
  const closed = new Promise<number>((r) => ws.on('close', (code) => r(code)));
  await new Promise<void>((r, j) => { ws.once('open', () => r()); ws.once('error', j); });
  return {
    ws, frames, closed,
    send: (f) => ws.send(JSON.stringify(f)),
    next: (t) => new Promise((r, j) => {
      const have = frames.slice(seen).find((f) => f.t === t);
      if (have) { seen = frames.indexOf(have) + 1; r(have); return; }
      waiters.push({ t, fn: r });
      setTimeout(() => j(new Error(`timeout waiting for ${t}; got ${JSON.stringify(frames)}`)), 2000);
    }),
  };
}

async function room(): Promise<{ host: Awaited<ReturnType<typeof client>>; code: string }> {
  const host = await client();
  host.send({ t: 'host', v: RELAY_VERSION });
  const f = await host.next('hosted') as Extract<RelayFrame, { t: 'hosted' }>;
  return { host, code: f.room };
}

describe('relay', () => {
  it('opens a room with a 4-letter code and relays messages both ways (targeted + broadcast)', async () => {
    const { host, code } = await room();
    expect(code).toMatch(/^[A-HJ-NP-Z]{4}$/);
    const g1 = await client(), g2 = await client();
    g1.send({ t: 'join', v: RELAY_VERSION, room: code.toLowerCase() });
    const j1 = await g1.next('joined') as Extract<RelayFrame, { t: 'joined' }>;
    g2.send({ t: 'join', v: RELAY_VERSION, room: code });
    const j2 = await g2.next('joined') as Extract<RelayFrame, { t: 'joined' }>;
    expect((await host.next('peer+') as { peer: string }).peer).toBe(j1.peer);
    expect((await host.next('peer+') as { peer: string }).peer).toBe(j2.peer);

    g1.send({ t: 'send', d: [{ k: 'hello', text: 'héllo ✓ 🌾' }] });
    expect(await host.next('msg')).toEqual({ t: 'msg', from: j1.peer, d: [{ k: 'hello', text: 'héllo ✓ 🌾' }] });

    host.send({ t: 'send', to: j2.peer, d: 'only-g2' });
    expect(await g2.next('msg')).toMatchObject({ d: 'only-g2' });
    host.send({ t: 'send', d: 'everyone' });
    expect(await g1.next('msg')).toMatchObject({ d: 'everyone' });
    expect(await g2.next('msg')).toMatchObject({ d: 'everyone' });
    expect(g1.frames.filter((f) => f.t === 'msg')).toHaveLength(1); // g1 never saw 'only-g2'

    host.send({ t: 'ping', n: 42 });
    expect(await host.next('pong')).toEqual({ t: 'pong', n: 42 });
    expect(relay.rooms()).toEqual([{ code, guests: 2 }]);
  });

  it('notifies the host when a guest leaves and closes the room when the host leaves', async () => {
    const { host, code } = await room();
    const g1 = await client(), g2 = await client();
    g1.send({ t: 'join', v: RELAY_VERSION, room: code }); const j1 = await g1.next('joined') as { peer: string };
    g2.send({ t: 'join', v: RELAY_VERSION, room: code }); await g2.next('joined');
    g1.ws.close();
    expect(await host.next('peer-')).toMatchObject({ peer: j1.peer });
    host.ws.close();
    expect(await g2.next('closed')).toEqual({ t: 'closed', reason: 'The host disconnected. The game has ended.' });
    expect(await g2.closed).toBe(4000);
    expect(relay.rooms()).toEqual([]);
  });

  it('refuses unknown rooms, full rooms, wrong versions and taken codes with readable errors', async () => {
    const { code } = await room();
    const lost = await client();
    lost.send({ t: 'join', v: RELAY_VERSION, room: 'QQQQ' });
    expect(await lost.next('error')).toMatchObject({ code: 'no_room', message: expect.stringContaining('QQQQ') });

    for (let i = 0; i < 3; i++) { const g = await client(); g.send({ t: 'join', v: RELAY_VERSION, room: code }); await g.next('joined'); }
    const fourth = await client();
    fourth.send({ t: 'join', v: RELAY_VERSION, room: code });
    expect(await fourth.next('error')).toMatchObject({ code: 'full', message: expect.stringContaining('4 players') });

    const old = await client();
    old.send({ t: 'join', v: RELAY_VERSION + 1, room: code });
    expect(await old.next('error')).toMatchObject({ code: 'version' });

    const twin = await client();
    twin.send({ t: 'host', v: RELAY_VERSION, room: code });
    expect(await twin.next('error')).toMatchObject({ code: 'taken' });
  });

  it('rate-limits floods and rejects oversized frames', async () => {
    await relay.close(); await new Promise<void>((r) => server.close(() => r()));
    await start({ msgsPerSec: 10, maxMessageBytes: 1024 });
    const { host, code } = await room();
    const g = await client();
    g.send({ t: 'join', v: RELAY_VERSION, room: code }); await g.next('joined');
    for (let i = 0; i < 60; i++) g.send({ t: 'send', d: i });
    expect(await g.next('error')).toMatchObject({ code: 'rate' });
    await new Promise((r) => setTimeout(r, 100));
    const got = host.frames.filter((f) => f.t === 'msg').length;
    expect(got).toBeGreaterThan(5);
    expect(got).toBeLessThan(60);
    g.send({ t: 'send', d: 'x'.repeat(4000) });
    expect(await g.closed).toBe(1009); // message too big
  });

  it('ignores upgrades on other paths (e.g. Vite HMR) and reaps dead sockets via heartbeat', async () => {
    await relay.close(); await new Promise<void>((r) => server.close(() => r()));
    await start({ heartbeatMs: 50 });
    const other = new WebSocket(url.replace('/relay', '/hmr'));
    sockets.push(other);
    const otherResult = await new Promise<string>((r) => { other.once('open', () => r('open')); other.once('error', () => r('error')); setTimeout(() => r('pending'), 300); });
    expect(otherResult).not.toBe('open');

    const { host, code } = await room();
    const g = await client();
    g.send({ t: 'join', v: RELAY_VERSION, room: code }); await g.next('joined');
    // stop answering pings: pause the socket so pongs are never sent
    (g.ws as unknown as { _socket: { pause(): void } })._socket.pause();
    g.ws.pong = () => {};
    expect(await host.next('peer-')).toMatchObject({ t: 'peer-' });
  });
});

describe('hardening (wave 5)', () => {
  const refused = (headers: Record<string, string> = {}) => new Promise<number>((r) => {
    const ws = new WebSocket(url, { headers });
    sockets.push(ws);
    ws.on('unexpected-response', (_req, res) => r(res.statusCode ?? 0));
    ws.on('open', () => r(101));
    ws.on('error', () => { /* reported via unexpected-response */ });
  });
  it('origin allow-list refuses other sites; no Origin header passes unless required', async () => {
    await relay.close(); await new Promise<void>((r) => server.close(() => r()));
    await start({ allowedOrigins: ['https://farm.example'] });
    expect(await refused({ Origin: 'https://evil.example' })).toBe(403);
    expect(await refused({ Origin: 'https://farm.example' })).toBe(101);
    expect(await refused()).toBe(101);
  });
  it('caps sockets per address', async () => {
    await relay.close(); await new Promise<void>((r) => server.close(() => r()));
    await start({ maxConnsPerIp: 2 });
    expect(await refused()).toBe(101);
    expect(await refused()).toBe(101);
    expect(await refused()).toBe(429);
  });
  it('closes idle rooms (stale tabs) and tells the guests', async () => {
    await relay.close(); await new Promise<void>((r) => server.close(() => r()));
    await start({ roomIdleMs: 60, heartbeatMs: 40 });
    const { code } = await room();
    const g = await client();
    g.send({ t: 'join', v: RELAY_VERSION, room: code });
    await g.next('joined');
    const closed = await g.next('closed') as Extract<RelayFrame, { t: 'closed' }>;
    expect(closed.reason).toMatch(/idle/);
    expect(relay.rooms()).toEqual([]);
  });
});
