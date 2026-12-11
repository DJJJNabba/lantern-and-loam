/** The WebSocket connector against a scripted socket: what it asks for when connecting, and its keepalive. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { builtInRelayUrl, defaultRelayUrl, wsConnector } from './ws-connector';

class FakeSocket {
  static last: FakeSocket | null = null;
  /** When false the "relay" stops answering keepalives (a dead connection that never reports closing). */
  static answerPings = true;
  readyState = 0;
  sent: string[] = [];
  closed = false;
  onopen: ((ev: unknown) => void) | null = null;
  onmessage: ((ev: { data: unknown }) => void) | null = null;
  onclose: ((ev: { code: number; reason: string }) => void) | null = null;
  onerror: ((ev: unknown) => void) | null = null;

  constructor(readonly url: string) {
    FakeSocket.last = this;
    setTimeout(() => { this.readyState = 1; this.onopen?.({}); }, 0);
  }
  private reply(f: object): void { setTimeout(() => this.onmessage?.({ data: JSON.stringify(f) }), 0); }
  send(data: string): void {
    this.sent.push(data);
    const f = JSON.parse(data) as { t: string; room?: string; n?: number };
    if (f.t === 'host') this.reply({ t: 'hosted', room: f.room ?? 'ABCD', peer: 'c1' });
    else if (f.t === 'join') this.reply({ t: 'joined', room: f.room, peer: 'c2', host: 'c1' });
    else if (f.t === 'ping' && FakeSocket.answerPings) this.reply({ t: 'pong', n: f.n });
  }
  close(): void { this.closed = true; this.readyState = 3; }
}

beforeEach(() => { vi.useFakeTimers(); FakeSocket.last = null; FakeSocket.answerPings = true; });
afterEach(() => { vi.useRealTimers(); });

const pings = (s: FakeSocket): number => s.sent.filter((x) => x === '{"t":"ping","n":0}').length;

describe('wsConnector', () => {
  it('says what the socket is for in the query, so a relay can pick the room before it opens', async () => {
    const c = wsConnector('wss://relay.example/relay', FakeSocket);
    const h = c.openHost({});
    await vi.advanceTimersByTimeAsync(10);
    const host = await h;
    expect(FakeSocket.last!.url).toBe('wss://relay.example/relay?host=1');
    expect(host.room).toBe('ABCD');

    const g = c.openGuest('ab cd');
    await vi.advanceTimersByTimeAsync(10);
    await g;
    expect(FakeSocket.last!.url).toBe('wss://relay.example/relay?room=ABCD');

    const named = wsConnector('ws://lan:8080/relay?token=1', FakeSocket).openHost({ room: 'QQQQ' });
    await vi.advanceTimersByTimeAsync(10);
    await named;
    expect(FakeSocket.last!.url).toBe('ws://lan:8080/relay?token=1&host=1&room=QQQQ');
  });

  it('pings a quiet link with the exact keepalive frame and stays up while the relay answers', async () => {
    const h = wsConnector('wss://relay.example/relay', FakeSocket).openHost({});
    await vi.advanceTimersByTimeAsync(10);
    const host = await h;
    const s = FakeSocket.last!;
    let ended: string | null = null;
    host.onClose = (_reason, kind) => { ended = kind; };
    await vi.advanceTimersByTimeAsync(5 * 60_000);
    expect(pings(s)).toBeGreaterThanOrEqual(11);
    expect(ended).toBeNull();
    expect(s.closed).toBe(false);
  });

  it('gives a dead connection up after three unanswered keepalives', async () => {
    const h = wsConnector('wss://relay.example/relay', FakeSocket).openHost({});
    await vi.advanceTimersByTimeAsync(10);
    const host = await h;
    const s = FakeSocket.last!;
    let ended: { reason: string; kind: string } | null = null;
    host.onClose = (reason, kind) => { ended = { reason, kind }; };
    await vi.advanceTimersByTimeAsync(60_000);
    expect(ended).toBeNull();
    FakeSocket.answerPings = false;
    await vi.advanceTimersByTimeAsync(4 * 25_000 + 1000);
    expect(ended).toEqual({ reason: 'Lost connection to the relay.', kind: 'lost' });
    expect(s.closed).toBe(true);
    const sentAtLoss = s.sent.length;
    await vi.advanceTimersByTimeAsync(5 * 60_000);
    expect(s.sent.length).toBe(sentAtLoss);   // the timer is gone
  });

  it('stops pinging once the player leaves', async () => {
    const h = wsConnector('wss://relay.example/relay', FakeSocket).openHost({});
    await vi.advanceTimersByTimeAsync(10);
    const host = await h;
    const s = FakeSocket.last!;
    host.close();
    const n = s.sent.length;
    await vi.advanceTimersByTimeAsync(5 * 60_000);
    expect(s.sent.length).toBe(n);
  });

  it('uses the same origin unless a relay address was built in', () => {
    expect(builtInRelayUrl()).toBeNull();
    expect(defaultRelayUrl()).toMatch(/^wss?:\/\/.+\/relay$/);
  });
});
